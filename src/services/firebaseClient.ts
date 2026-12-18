import { initializeApp } from 'firebase/app';
import {
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  serverTimestamp,
  setDoc,
  updateDoc,
  query,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { DEFAULT_AVATAR, type AvatarConfig, type GameMode } from '../game/types';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

const googleProvider = new GoogleAuthProvider();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export interface UserProfileData {
  uid: string;
  displayName: string;
  avatar: AvatarConfig;
  wins: number;
  gamesPlayed: number;
  coins: number;
  unlockedSkins: string[];
}

export interface MatchHistoryRecord {
  matchId: string;
  mode: GameMode;
  placement: number;
  playerCount: number;
  winnerName: string;
}

const LOCAL_PROFILE_KEY = 'slw_local_profile_v1';

export function sanitizeDisplayName(name: string): string {
  const trimmed = (name || '').trim().replace(/\s+/g, ' ').slice(0, 32);
  return trimmed || 'Player';
}

export function sanitizeAvatar(avatar: Partial<AvatarConfig>): AvatarConfig {
  const hex = (val: string | undefined, fallback: string) =>
    val && /^#[0-9a-fA-F]{6}$/.test(val) ? val : fallback;
  return {
    hairstyle: avatar.hairstyle ?? DEFAULT_AVATAR.hairstyle,
    hairColor: hex(avatar.hairColor, DEFAULT_AVATAR.hairColor),
    skinTone: hex(avatar.skinTone, DEFAULT_AVATAR.skinTone),
    outfit: avatar.outfit ?? DEFAULT_AVATAR.outfit,
    outfitColor: hex(avatar.outfitColor, DEFAULT_AVATAR.outfitColor),
    hat: avatar.hat ?? DEFAULT_AVATAR.hat,
    glasses: avatar.glasses ?? DEFAULT_AVATAR.glasses,
    accessory: avatar.accessory ?? DEFAULT_AVATAR.accessory,
    shoes: avatar.shoes ?? DEFAULT_AVATAR.shoes,
    emote: avatar.emote ?? DEFAULT_AVATAR.emote,
    victoryDance: avatar.victoryDance ?? DEFAULT_AVATAR.victoryDance,
  };
}

function sanitizeUnlockedSkins(list: unknown): string[] {
  if (!Array.isArray(list)) return [];
  return Array.from(new Set(list.filter((x): x is string => typeof x === 'string' && x.length <= 48))).slice(
    0,
    64
  );
}

export function loadLocalProfile(): {
  displayName: string;
  avatar: AvatarConfig;
  coins: number;
  unlockedSkins: string[];
  wins: number;
  gamesPlayed: number;
} {
  try {
    const raw = localStorage.getItem(LOCAL_PROFILE_KEY);
    if (!raw) {
      return {
        displayName: 'Player',
        avatar: { ...DEFAULT_AVATAR },
        coins: 0,
        unlockedSkins: [],
        wins: 0,
        gamesPlayed: 0,
      };
    }
    const parsed = JSON.parse(raw) as {
      displayName?: string;
      avatar?: Partial<AvatarConfig>;
      coins?: number;
      unlockedSkins?: string[];
      wins?: number;
      gamesPlayed?: number;
    };
    return {
      displayName: sanitizeDisplayName(parsed.displayName ?? 'Player'),
      avatar: sanitizeAvatar(parsed.avatar ?? {}),
      coins: Math.max(0, Math.round(Number(parsed.coins || 0))),
      unlockedSkins: sanitizeUnlockedSkins(parsed.unlockedSkins),
      wins: Math.max(0, Math.round(Number(parsed.wins || 0))),
      gamesPlayed: Math.max(0, Math.round(Number(parsed.gamesPlayed || 0))),
    };
  } catch {
    return {
      displayName: 'Player',
      avatar: { ...DEFAULT_AVATAR },
      coins: 0,
      unlockedSkins: [],
      wins: 0,
      gamesPlayed: 0,
    };
  }
}

export function saveLocalProfile(
  displayName: string,
  avatar: AvatarConfig,
  coins?: number,
  unlockedSkins?: string[],
  stats?: { wins?: number; gamesPlayed?: number }
) {
  try {
    const current = loadLocalProfile();
    localStorage.setItem(
      LOCAL_PROFILE_KEY,
      JSON.stringify({
        displayName: sanitizeDisplayName(displayName),
        avatar: sanitizeAvatar(avatar),
        coins: typeof coins === 'number' ? Math.max(0, Math.round(coins)) : current.coins,
        unlockedSkins:
          unlockedSkins !== undefined ? sanitizeUnlockedSkins(unlockedSkins) : current.unlockedSkins,
        wins: typeof stats?.wins === 'number' ? Math.max(0, Math.round(stats.wins)) : current.wins,
        gamesPlayed:
          typeof stats?.gamesPlayed === 'number'
            ? Math.max(0, Math.round(stats.gamesPlayed))
            : current.gamesPlayed,
      })
    );
  } catch {
    // ignore storage quota failures
  }
}

export function subscribeAuth(cb: (user: User | null) => void): () => void {
  void getRedirectResult(auth).catch(() => {});
  return onAuthStateChanged(auth, cb);
}

export function formatAuthError(err: unknown): string | null {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code || '')
      : '';
  const msg = err instanceof Error ? err.message : String(err || '');

  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return null;
  }
  if (code === 'auth/unauthorized-domain' || msg.includes('unauthorized-domain')) {
    const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
    return `Google Sign-In is not enabled for "${host}" yet. Add "${host}" in Firebase Console → Authentication → Settings → Authorized domains, or play without signing in (your avatar & coins still save on this device).`;
  }
  if (code === 'auth/popup-blocked' || msg.includes('popup-blocked')) {
    return 'Sign-in popup was blocked by your browser. Please allow popups for this site or open the game directly in Chrome/Safari.';
  }
  if (code === 'auth/operation-not-supported-in-this-environment') {
    return 'Google Sign-In is not supported inside this in-app browser. Open the game in Chrome or Safari to sign in.';
  }
  if (code === 'auth/network-request-failed') {
    return 'Network error while signing in. Check your internet connection and try again.';
  }
  return msg || 'Could not sign in with Google. You can still play right away without an account.';
}

export async function signInWithGoogle(): Promise<User | null> {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    return result.user;
  } catch (err) {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code || '')
        : '';
    const isTopLevelWindow =
      typeof window !== 'undefined' && (() => { try { return window.self === window.top; } catch { return false; } })();

    if (
      isTopLevelWindow &&
      (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment')
    ) {
      await signInWithRedirect(auth, googleProvider);
      return null;
    }

    const friendly = formatAuthError(err);
    if (!friendly) return null;
    throw new Error(friendly);
  }
}

export async function signOutAccount(): Promise<void> {
  await signOut(auth);
}

export async function loadOrCreateUserProfile(
  user: User,
  fallbackAvatar: AvatarConfig
): Promise<UserProfileData> {
  const path = `users/${user.uid}`;
  const docRef = doc(db, 'users', user.uid);
  const local = loadLocalProfile();
  try {
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      const data = snap.data();
      const mergedWins = Math.max(local.wins, Number(data.wins || 0));
      const mergedGames = Math.max(local.gamesPlayed, Number(data.gamesPlayed || 0), mergedWins);
      const mergedCoins = Math.max(local.coins, Number(data.coins || 0));
      const remoteSkins = sanitizeUnlockedSkins(data.unlockedSkins);
      const mergedSkins = Array.from(new Set([...local.unlockedSkins, ...remoteSkins]));
      const mergedName = sanitizeDisplayName(String(data.displayName || user.displayName || 'Player'));
      const mergedAvatar = sanitizeAvatar((data.avatar || fallbackAvatar) as Partial<AvatarConfig>);

      if (
        mergedWins > Number(data.wins || 0) ||
        mergedGames > Number(data.gamesPlayed || 0) ||
        mergedCoins > Number(data.coins || 0) ||
        mergedSkins.length > remoteSkins.length
      ) {
        await updateDoc(docRef, {
          wins: mergedWins,
          gamesPlayed: mergedGames,
          coins: mergedCoins,
          unlockedSkins: mergedSkins,
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      }

      return {
        uid: user.uid,
        displayName: mergedName,
        avatar: mergedAvatar,
        wins: mergedWins,
        gamesPlayed: mergedGames,
        coins: mergedCoins,
        unlockedSkins: mergedSkins,
      };
    }

    const displayName = sanitizeDisplayName(user.displayName || 'Player');
    const avatar = sanitizeAvatar(fallbackAvatar);
    await setDoc(docRef, {
      uid: user.uid,
      displayName,
      avatar,
      wins: local.wins,
      gamesPlayed: local.gamesPlayed,
      coins: local.coins,
      unlockedSkins: local.unlockedSkins,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      uid: user.uid,
      displayName,
      avatar,
      wins: local.wins,
      gamesPlayed: local.gamesPlayed,
      coins: local.coins,
      unlockedSkins: local.unlockedSkins,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveUserProfile(
  user: User,
  displayName: string,
  avatar: AvatarConfig,
  wallet?: { coins: number; unlockedSkins: string[] }
): Promise<void> {
  const path = `users/${user.uid}`;
  const docRef = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(docRef);
    const cleanName = sanitizeDisplayName(displayName);
    const cleanAvatar = sanitizeAvatar(avatar);
    const local = loadLocalProfile();
    const nextCoins = Math.max(0, Math.round(wallet?.coins ?? local.coins));
    const nextSkins = sanitizeUnlockedSkins(wallet?.unlockedSkins ?? local.unlockedSkins);
    if (!snap.exists()) {
      await setDoc(docRef, {
        uid: user.uid,
        displayName: cleanName,
        avatar: cleanAvatar,
        wins: local.wins,
        gamesPlayed: local.gamesPlayed,
        coins: nextCoins,
        unlockedSkins: nextSkins,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(docRef, {
        displayName: cleanName,
        avatar: cleanAvatar,
        coins: nextCoins,
        unlockedSkins: nextSkins,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveUserWallet(
  user: User,
  coins: number,
  unlockedSkins: string[]
): Promise<void> {
  const path = `users/${user.uid}`;
  const docRef = doc(db, 'users', user.uid);
  try {
    await updateDoc(docRef, {
      coins: Math.max(0, Math.round(coins)),
      unlockedSkins: sanitizeUnlockedSkins(unlockedSkins),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function recordMatchHistory(
  user: User,
  record: MatchHistoryRecord,
  won: boolean,
  currentProfile: UserProfileData | null,
  coinsEarned = 0,
  totalsOverride?: { wins?: number; gamesPlayed?: number; coins?: number }
): Promise<{ wins: number; gamesPlayed: number; coins: number }> {
  const userRef = doc(db, 'users', user.uid);
  const matchRef = doc(db, 'users', user.uid, 'matches', record.matchId);
  const path = `users/${user.uid}/matches/${record.matchId}`;
  try {
    const snap = await getDoc(userRef);
    const local = loadLocalProfile();
    const remote = snap.exists() ? snap.data() : null;
    const baseWins = Math.max(Number(remote?.wins ?? 0), currentProfile?.wins ?? 0);
    const baseGames = Math.max(Number(remote?.gamesPlayed ?? 0), currentProfile?.gamesPlayed ?? 0);
    const baseCoins = Math.max(Number(remote?.coins ?? 0), currentProfile?.coins ?? 0);

    const wins = Math.max(baseWins + (won ? 1 : 0), totalsOverride?.wins ?? 0);
    const gamesPlayed = Math.max(baseGames + 1, totalsOverride?.gamesPlayed ?? 0, wins);
    const coins = Math.max(baseCoins + Math.max(0, Math.round(coinsEarned)), totalsOverride?.coins ?? 0);

    if (!snap.exists()) {
      await setDoc(userRef, {
        uid: user.uid,
        displayName: sanitizeDisplayName(currentProfile?.displayName || local.displayName || user.displayName || 'Player'),
        avatar: sanitizeAvatar(currentProfile?.avatar ?? local.avatar),
        wins,
        gamesPlayed,
        coins,
        unlockedSkins: currentProfile?.unlockedSkins ?? local.unlockedSkins,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(userRef, {
        wins,
        gamesPlayed,
        coins,
        updatedAt: serverTimestamp(),
      });
    }

    await setDoc(matchRef, {
      matchId: record.matchId,
      ownerId: user.uid,
      mode: record.mode,
      placement: Math.max(1, Math.min(10, Math.round(record.placement))),
      playerCount: Math.max(2, Math.min(10, Math.round(record.playerCount))),
      winnerName: sanitizeDisplayName(record.winnerName),
      createdAt: serverTimestamp(),
    });
    return { wins, gamesPlayed, coins };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function syncLeaderboardEntry(
  user: User,
  displayName: string,
  outfitColor: string,
  wins: number,
  gamesPlayed: number
): Promise<void> {
  const path = `leaderboard/${user.uid}`;
  const docRef = doc(db, 'leaderboard', user.uid);
  const cleanName = sanitizeDisplayName(displayName);
  const safeColor = /^#[0-9a-fA-F]{6}$/.test(outfitColor) ? outfitColor : '#0EA5E9';
  const safeWins = Math.max(0, Math.min(100000, Math.round(wins)));
  const safeGames = Math.max(safeWins, Math.min(100000, Math.round(gamesPlayed)));
  try {
    const snap = await getDoc(docRef);
    if (!snap.exists()) {
      await setDoc(docRef, {
        uid: user.uid,
        displayName: cleanName,
        outfitColor: safeColor,
        wins: safeWins,
        gamesPlayed: safeGames,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(docRef, {
        displayName: cleanName,
        outfitColor: safeColor,
        wins: safeWins,
        gamesPlayed: safeGames,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchFirestoreLeaderboard(): Promise<
  Array<{
    accountId: string;
    displayName: string;
    outfitColor: string;
    wins: number;
    gamesPlayed: number;
  }>
> {
  const path = 'leaderboard';
  try {
    const q = query(
      collection(db, 'leaderboard'),
      where('wins', '>=', 0),
      orderBy('wins', 'desc'),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        accountId: String(data.uid || d.id),
        displayName: sanitizeDisplayName(String(data.displayName || 'Player')),
        outfitColor:
          typeof data.outfitColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(data.outfitColor)
            ? data.outfitColor
            : '#0EA5E9',
        wins: Math.max(0, Number(data.wins || 0)),
        gamesPlayed: Math.max(0, Number(data.gamesPlayed || 0)),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchMatchHistory(user: User): Promise<MatchHistoryRecord[]> {
  const path = `users/${user.uid}/matches`;
  try {
    const q = query(
      collection(db, 'users', user.uid, 'matches'),
      orderBy('createdAt', 'desc'),
      limit(10)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        matchId: String(data.matchId || d.id),
        mode: (data.mode as GameMode) || 'wild',
        placement: Number(data.placement || 1),
        playerCount: Number(data.playerCount || 2),
        winnerName: String(data.winnerName || 'Winner'),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}
