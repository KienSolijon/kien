import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DEFAULT_AVATAR, type AvatarConfig, type FriendEntry, type FriendRequestItem, type FriendStatus, type JoinRequestItem, type LeaderboardEntry, type LobbyInviteItem, type MatchPhase, type RoomState } from '../game/types.ts';

interface StoredProfile {
  accountId: string;
  displayName: string;
  friendCode: string;
  outfitColor: string;
  avatar?: AvatarConfig;
  wins: number;
  gamesPlayed: number;
  friends: string[];
  updatedAt: number;
}

interface PersistedSocialData {
  profiles: StoredProfile[];
  friendRequests: FriendRequestItem[];
}

export interface LivePresenceMeta {
  accountId: string;
  clientToken: string;
  roomCode: string | null;
  playerId: string | null;
}

export class SocialManager {
  private profiles = new Map<string, StoredProfile>();
  private codeToAccount = new Map<string, string>();
  private friendRequests = new Map<string, FriendRequestItem>();
  private lobbyInvites = new Map<string, LobbyInviteItem[]>(); // targetAccountId -> list
  private joinRequests = new Map<string, JoinRequestItem[]>(); // targetAccountId -> list
  private persistPath: string | null = null;
  private saveTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(options?: { persistPath?: string | null }) {
    this.persistPath =
      options?.persistPath === undefined
        ? path.resolve(process.cwd(), '.data', 'social-state.json')
        : options.persistPath;
    this.loadFromDisk();
  }

  private loadFromDisk() {
    if (!this.persistPath) return;
    try {
      if (!fs.existsSync(this.persistPath)) return;
      const raw = fs.readFileSync(this.persistPath, 'utf8');
      const parsed = JSON.parse(raw) as Partial<PersistedSocialData>;
      for (const p of parsed.profiles ?? []) {
        if (!p.accountId || !p.friendCode) continue;
        this.profiles.set(p.accountId, {
          ...p,
          wins: Math.max(0, Number(p.wins || 0)),
          gamesPlayed: Math.max(0, Number(p.gamesPlayed || 0)),
          friends: Array.isArray(p.friends) ? Array.from(new Set(p.friends)) : [],
        });
        this.codeToAccount.set(p.friendCode.toUpperCase(), p.accountId);
      }
      for (const req of parsed.friendRequests ?? []) {
        if (req?.id) this.friendRequests.set(req.id, req);
      }
    } catch {
      // ignore corrupt or inaccessible disk store
    }
  }

  private scheduleSave() {
    if (!this.persistPath) return;
    if (this.saveTimer) return;
    this.saveTimer = setTimeout(() => {
      this.saveTimer = null;
      if (!this.persistPath) return;
      try {
        fs.mkdirSync(path.dirname(this.persistPath), { recursive: true });
        const payload: PersistedSocialData = {
          profiles: Array.from(this.profiles.values()),
          friendRequests: Array.from(this.friendRequests.values()),
        };
        fs.writeFileSync(this.persistPath, JSON.stringify(payload), 'utf8');
      } catch {
        // ignore read-only FS failures in serverless/restricted environments
      }
    }, 300);
    this.saveTimer.unref?.();
  }

  private allocateFriendCode(preferred?: string): string {
    const clean = (preferred || '')
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 8);
    if (clean.length >= 5 && !this.codeToAccount.has(clean)) {
      return clean;
    }
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    do {
      code = '';
      for (let i = 0; i < 6; i++) {
        code += chars[crypto.randomInt(0, chars.length)];
      }
    } while (this.codeToAccount.has(code));
    return code;
  }

  public migrateGuestProfile(guestAccountId: string | undefined, targetAccountId: string) {
    if (
      !guestAccountId ||
      !guestAccountId.startsWith('guest_') ||
      !targetAccountId ||
      targetAccountId.startsWith('guest_') ||
      guestAccountId === targetAccountId
    ) {
      return;
    }

    const guest = this.profiles.get(guestAccountId);
    if (!guest) return;

    const target = this.profiles.get(targetAccountId);
    if (target) {
      target.wins = Math.max(target.wins, guest.wins);
      target.gamesPlayed = Math.max(target.gamesPlayed, guest.gamesPlayed);
      const mergedFriends = new Set<string>(target.friends);
      for (const fid of guest.friends) {
        if (fid && fid !== targetAccountId && fid !== guestAccountId) {
          mergedFriends.add(fid);
        }
      }
      target.friends = Array.from(mergedFriends);
    }

    // Re-point any friends and friend requests referencing the old guest ID
    for (const p of this.profiles.values()) {
      if (p.friends.includes(guestAccountId)) {
        p.friends = Array.from(
          new Set(
            p.friends
              .map((fid) => (fid === guestAccountId ? targetAccountId : fid))
              .filter((fid) => fid !== p.accountId)
          )
        );
      }
    }
    for (const req of this.friendRequests.values()) {
      if (req.fromAccountId === guestAccountId) req.fromAccountId = targetAccountId;
      if (req.toAccountId === guestAccountId) req.toAccountId = targetAccountId;
    }

    this.codeToAccount.delete(guest.friendCode.toUpperCase());
    this.profiles.delete(guestAccountId);
    this.scheduleSave();
  }

  public registerPresence(args: {
    accountId: string;
    previousGuestId?: string;
    displayName: string;
    friendCode: string;
    avatar: AvatarConfig;
    wins: number;
    gamesPlayed: number;
    savedFriendIds?: string[];
  }): StoredProfile {
    let migratedGuest: StoredProfile | undefined;
    if (
      args.previousGuestId &&
      args.previousGuestId.startsWith('guest_') &&
      !args.accountId.startsWith('guest_') &&
      args.previousGuestId !== args.accountId
    ) {
      migratedGuest = this.profiles.get(args.previousGuestId);
    }

    const existing = this.profiles.get(args.accountId);
    const cleanName = (args.displayName || '').trim().replace(/\s+/g, ' ').slice(0, 24) || 'Player';
    const nextFriends = new Set<string>([
      ...(existing?.friends ?? []),
      ...(migratedGuest?.friends ?? []),
    ]);
    for (const fid of args.savedFriendIds ?? []) {
      if (fid && fid !== args.accountId && fid !== args.previousGuestId) nextFriends.add(fid);
    }

    const incomingWins = Math.max(0, Math.round(args.wins || 0));
    const incomingGames = Math.max(incomingWins, Math.round(args.gamesPlayed || 0));

    if (existing) {
      existing.displayName = cleanName;
      existing.outfitColor = args.avatar.outfitColor || existing.outfitColor;
      existing.avatar = { ...DEFAULT_AVATAR, ...args.avatar };
      existing.wins = Math.max(existing.wins, migratedGuest?.wins ?? 0, incomingWins);
      existing.gamesPlayed = Math.max(
        existing.gamesPlayed,
        migratedGuest?.gamesPlayed ?? 0,
        incomingGames,
        existing.wins
      );
      existing.friends = Array.from(nextFriends);
      existing.updatedAt = Date.now();
      this.codeToAccount.set(existing.friendCode.toUpperCase(), existing.accountId);
      if (migratedGuest) {
        this.migrateGuestProfile(args.previousGuestId, args.accountId);
      } else {
        this.scheduleSave();
      }
      return existing;
    }

    const code = this.allocateFriendCode(args.friendCode);
    const bestWins = Math.max(migratedGuest?.wins ?? 0, incomingWins);
    const bestGames = Math.max(migratedGuest?.gamesPlayed ?? 0, incomingGames, bestWins);
    const created: StoredProfile = {
      accountId: args.accountId,
      displayName: cleanName,
      friendCode: code,
      outfitColor: args.avatar.outfitColor || '#0EA5E9',
      avatar: { ...DEFAULT_AVATAR, ...args.avatar },
      wins: bestWins,
      gamesPlayed: bestGames,
      friends: Array.from(nextFriends),
      updatedAt: Date.now(),
    };
    this.profiles.set(args.accountId, created);
    this.codeToAccount.set(code.toUpperCase(), args.accountId);
    if (migratedGuest) {
      this.migrateGuestProfile(args.previousGuestId, args.accountId);
    } else {
      this.scheduleSave();
    }
    return created;
  }

  public getProfile(accountId: string): StoredProfile | undefined {
    return this.profiles.get(accountId);
  }

  public recordMatchStats(
    players: Array<{ id: string; accountId?: string; name: string; isBot: boolean; outfitColor: string }>,
    winnerId: string
  ) {
    let changed = false;
    const now = Date.now();
    for (const p of players) {
      if (p.isBot || !p.accountId) continue;
      let profile = this.profiles.get(p.accountId);
      if (!profile) {
        const code = this.allocateFriendCode();
        profile = {
          accountId: p.accountId,
          displayName: p.name,
          friendCode: code,
          outfitColor: p.outfitColor,
          wins: 0,
          gamesPlayed: 0,
          friends: [],
          updatedAt: now,
        };
        this.profiles.set(p.accountId, profile);
        this.codeToAccount.set(code, p.accountId);
      }
      profile.gamesPlayed += 1;
      if (p.id === winnerId) profile.wins += 1;
      profile.updatedAt = now;
      changed = true;
    }
    if (changed) this.scheduleSave();
  }

  public findAccountByQuery(query: string, excludeAccountId: string): StoredProfile | null {
    const clean = (query || '').trim();
    if (!clean) return null;
    const upper = clean.toUpperCase();
    const byCodeId = this.codeToAccount.get(upper);
    if (byCodeId && byCodeId !== excludeAccountId) {
      return this.profiles.get(byCodeId) ?? null;
    }
    const lower = clean.toLowerCase();
    for (const profile of this.profiles.values()) {
      if (profile.accountId === excludeAccountId) continue;
      if (profile.accountId === clean || profile.displayName.toLowerCase() === lower) {
        return profile;
      }
    }
    return null;
  }

  public sendFriendRequest(
    fromAccountId: string,
    query: string
  ): { ok: true; targetAccountId: string; targetName: string } | { ok: false; error: string } {
    const sender = this.profiles.get(fromAccountId);
    if (!sender) return { ok: false, error: 'Profile not registered yet.' };
    const target = this.findAccountByQuery(query, fromAccountId);
    if (!target) {
      return { ok: false, error: `No player found matching "${query.trim()}". Ask them for their Friend Code.` };
    }
    if (sender.friends.includes(target.accountId)) {
      return { ok: false, error: `${target.displayName} is already your friend.` };
    }

    // If target already sent us a request, auto-accept both ways!
    for (const req of this.friendRequests.values()) {
      if (req.fromAccountId === target.accountId && req.toAccountId === fromAccountId) {
        this.respondFriendRequest(fromAccountId, req.id, true);
        return { ok: true, targetAccountId: target.accountId, targetName: target.displayName };
      }
      if (req.fromAccountId === fromAccountId && req.toAccountId === target.accountId) {
        return { ok: false, error: `Friend request already sent to ${target.displayName}.` };
      }
    }

    const req: FriendRequestItem = {
      id: `fr_${crypto.randomBytes(5).toString('hex')}`,
      fromAccountId: sender.accountId,
      fromName: sender.displayName,
      fromCode: sender.friendCode,
      fromColor: sender.outfitColor,
      toAccountId: target.accountId,
      toName: target.displayName,
      toCode: target.friendCode,
      createdAt: Date.now(),
    };
    this.friendRequests.set(req.id, req);
    this.scheduleSave();
    return { ok: true, targetAccountId: target.accountId, targetName: target.displayName };
  }

  public respondFriendRequest(
    accountId: string,
    requestId: string,
    accept: boolean
  ): { ok: boolean; fromAccountId?: string; toName?: string } {
    const req = this.friendRequests.get(requestId);
    if (!req || req.toAccountId !== accountId) return { ok: false };
    this.friendRequests.delete(requestId);

    if (accept) {
      const sender = this.profiles.get(req.fromAccountId);
      const receiver = this.profiles.get(req.toAccountId);
      if (sender && !sender.friends.includes(req.toAccountId)) {
        sender.friends.push(req.toAccountId);
      }
      if (receiver && !receiver.friends.includes(req.fromAccountId)) {
        receiver.friends.push(req.fromAccountId);
      }
    }
    this.scheduleSave();
    return { ok: true, fromAccountId: req.fromAccountId, toName: req.toName };
  }

  public removeFriend(accountId: string, targetAccountId: string) {
    const me = this.profiles.get(accountId);
    const other = this.profiles.get(targetAccountId);
    if (me) me.friends = me.friends.filter((id) => id !== targetAccountId);
    if (other) other.friends = other.friends.filter((id) => id !== accountId);
    this.scheduleSave();
  }

  public addLobbyInvite(
    fromAccountId: string,
    targetAccountId: string,
    room: RoomState
  ): { ok: true; invite: LobbyInviteItem } | { ok: false; error: string } {
    const sender = this.profiles.get(fromAccountId);
    if (!sender) return { ok: false, error: 'Profile not ready.' };
    const existing = this.lobbyInvites.get(targetAccountId) ?? [];
    const filtered = existing.filter(
      (i) => !(i.fromAccountId === fromAccountId && i.roomCode === room.code)
    );
    const invite: LobbyInviteItem = {
      id: `inv_${crypto.randomBytes(4).toString('hex')}`,
      fromAccountId,
      fromName: sender.displayName,
      roomCode: room.code,
      roomPhase: room.phase,
      mode: room.settings.mode,
      createdAt: Date.now(),
    };
    this.lobbyInvites.set(targetAccountId, [invite, ...filtered].slice(0, 10));
    return { ok: true, invite };
  }

  public addJoinRequest(
    fromAccountId: string,
    targetAccountId: string,
    roomCode: string
  ): { ok: true; request: JoinRequestItem } | { ok: false; error: string } {
    const sender = this.profiles.get(fromAccountId);
    if (!sender) return { ok: false, error: 'Profile not ready.' };
    const existing = this.joinRequests.get(targetAccountId) ?? [];
    const filtered = existing.filter(
      (r) => !(r.fromAccountId === fromAccountId && r.roomCode === roomCode)
    );
    const request: JoinRequestItem = {
      id: `jr_${crypto.randomBytes(4).toString('hex')}`,
      fromAccountId,
      fromName: sender.displayName,
      fromColor: sender.outfitColor,
      roomCode,
      createdAt: Date.now(),
    };
    this.joinRequests.set(targetAccountId, [request, ...filtered].slice(0, 10));
    return { ok: true, request };
  }

  public popJoinRequest(targetAccountId: string, requestId: string): JoinRequestItem | null {
    const list = this.joinRequests.get(targetAccountId) ?? [];
    const idx = list.findIndex((r) => r.id === requestId);
    if (idx === -1) return null;
    const [req] = list.splice(idx, 1);
    this.joinRequests.set(targetAccountId, list);
    return req;
  }

  public clearInvitesForRoom(roomCode: string) {
    for (const [k, list] of this.lobbyInvites.entries()) {
      this.lobbyInvites.set(
        k,
        list.filter((i) => i.roomCode !== roomCode)
      );
    }
    for (const [k, list] of this.joinRequests.entries()) {
      this.joinRequests.set(
        k,
        list.filter((r) => r.roomCode !== roomCode)
      );
    }
  }

  public getLeaderboard(liveClients: Iterable<LivePresenceMeta>, _getRoom: (code: string) => RoomState | undefined): LeaderboardEntry[] {
    const onlineIds = new Set<string>();
    for (const c of liveClients) {
      if (c.accountId) onlineIds.add(c.accountId);
    }

    return Array.from(this.profiles.values())
      .filter((p) => p.wins > 0 || p.gamesPlayed > 0)
      .map((p) => ({
        accountId: p.accountId,
        displayName: p.displayName,
        friendCode: p.friendCode,
        outfitColor: p.outfitColor,
        wins: p.wins,
        gamesPlayed: p.gamesPlayed,
        online: onlineIds.has(p.accountId),
        updatedAt: p.updatedAt,
      }))
      .sort((a, b) => {
        if (b.wins !== a.wins) return b.wins - a.wins;
        if (b.gamesPlayed !== a.gamesPlayed) return b.gamesPlayed - a.gamesPlayed;
        if (a.online !== b.online) return a.online ? -1 : 1;
        return a.displayName.localeCompare(b.displayName);
      })
      .slice(0, 50);
  }

  public buildSocialStateFor(
    accountId: string,
    liveClients: Iterable<LivePresenceMeta>,
    getRoom: (code: string) => RoomState | undefined
  ) {
    const me = this.profiles.get(accountId);
    const presenceByAccount = new Map<string, { status: FriendStatus; roomCode: string | null; roomPhase: MatchPhase | null }>();

    for (const c of liveClients) {
      if (!c.accountId) continue;
      let status: FriendStatus = 'menu';
      let roomCode: string | null = null;
      let roomPhase: MatchPhase | null = null;
      if (c.roomCode) {
        const room = getRoom(c.roomCode);
        if (room) {
          roomCode = room.code;
          roomPhase = room.phase;
          status = room.phase === 'lobby' ? 'lobby' : 'playing';
        }
      }
      // Prefer active room presence if user has multiple tabs
      const prev = presenceByAccount.get(c.accountId);
      if (!prev || status !== 'menu') {
        presenceByAccount.set(c.accountId, { status, roomCode, roomPhase });
      }
    }

    const friends: FriendEntry[] = (me?.friends ?? [])
      .map((fid) => {
        const fp = this.profiles.get(fid);
        if (!fp) return null;
        const live = presenceByAccount.get(fid);
        return {
          accountId: fp.accountId,
          displayName: fp.displayName,
          friendCode: fp.friendCode,
          outfitColor: fp.outfitColor,
          status: live ? live.status : 'offline',
          roomCode: live ? live.roomCode : null,
          roomPhase: live ? live.roomPhase : null,
        } satisfies FriendEntry;
      })
      .filter((x): x is FriendEntry => x !== null)
      .sort((a, b) => {
        const rank = (s: FriendStatus) => (s === 'lobby' ? 0 : s === 'playing' ? 1 : s === 'menu' ? 2 : 3);
        const diff = rank(a.status) - rank(b.status);
        return diff !== 0 ? diff : a.displayName.localeCompare(b.displayName);
      });

    const incomingFriendRequests: FriendRequestItem[] = [];
    const outgoingFriendRequests: FriendRequestItem[] = [];
    for (const req of this.friendRequests.values()) {
      if (req.toAccountId === accountId) incomingFriendRequests.push(req);
      if (req.fromAccountId === accountId) outgoingFriendRequests.push(req);
    }

    const now = Date.now();
    const rawInvites = (this.lobbyInvites.get(accountId) ?? []).filter(
      (i) => now - i.createdAt < 10 * 60 * 1000 && getRoom(i.roomCode)
    );
    const rawJoinReqs = (this.joinRequests.get(accountId) ?? []).filter(
      (r) => now - r.createdAt < 10 * 60 * 1000 && getRoom(r.roomCode)
    );

    return {
      myFriendCode: me?.friendCode ?? '',
      friends,
      incomingFriendRequests,
      outgoingFriendRequests,
      incomingInvites: rawInvites,
      incomingJoinRequests: rawJoinReqs,
      leaderboard: this.getLeaderboard(liveClients, getRoom),
    };
  }
}
