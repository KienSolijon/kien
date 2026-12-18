import { Component, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { User } from 'firebase/auth';
import { soundEngine } from './audio/soundEngine';
import { CustomizerModal } from './components/CustomizerModal';
import { FriendsModal } from './components/FriendsModal';
import { GameGuideModal } from './components/GameGuideModal';
import { GameHud } from './components/GameHud';
import { LeaderboardModal } from './components/LeaderboardModal';
import { LoadingScreen } from './components/LoadingScreen';
import { LobbyOverlay } from './components/LobbyOverlay';
import { RoomFinderModal } from './components/RoomFinderModal';
import { SettingsModal } from './components/SettingsModal';
import { TitleScreen } from './components/TitleScreen';
import {
  WIN_CHEST_COINS,
  purchaseCoinSkin,
  type SkinCategory,
} from './game/shopCatalog';
import type {
  AvatarConfig,
  GameMode,
  LeaderboardEntry,
  MapTheme,
  RoomSettings,
} from './game/types';
import {
  fetchFirestoreLeaderboard,
  loadLocalProfile,
  loadOrCreateUserProfile,
  recordMatchHistory,
  saveLocalProfile,
  saveUserProfile,
  saveUserWallet,
  signInWithGoogle,
  signOutAccount,
  subscribeAuth,
  syncLeaderboardEntry,
  type UserProfileData,
} from './services/firebaseClient';
import { getOrCreateGuestAccountId, useMultiplayer } from './services/useMultiplayer';
import { GameSceneManager, type CameraPreset } from './three/GameSceneManager';

class ErrorBoundary extends Component<{ children: ReactNode }, { error: string | null }> {
  state = { error: null as string | null };
  static getDerivedStateFromError(err: Error) {
    return { error: err.message || 'Unexpected application error.' };
  }
  render() {
    if (this.state.error) {
      return (
        <div className="fixed inset-0 bg-slate-950 text-white flex items-center justify-center p-6">
          <div className="max-w-md bg-slate-900 border border-slate-700 rounded-2xl p-6 space-y-3 text-center">
            <h1 className="text-xl font-bold">Something went wrong</h1>
            <p className="text-xs text-slate-300 break-words">{this.state.error}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-xl bg-amber-500 text-slate-950 font-bold text-sm cursor-pointer"
            >
              Reload Game
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

type AppScreenState = 'title' | 'lobby' | 'playing' | 'paused' | 'gameover';

function MainApp() {
  const initialLocal = useRef(loadLocalProfile());
  const guestAccountIdRef = useRef(getOrCreateGuestAccountId());
  const [playerName, setPlayerName] = useState(initialLocal.current.displayName);
  const [avatar, setAvatar] = useState<AvatarConfig>(initialLocal.current.avatar);
  const [coins, setCoins] = useState<number>(initialLocal.current.coins);
  const [unlockedSkins, setUnlockedSkins] = useState<string[]>(initialLocal.current.unlockedSkins);
  const [wins, setWins] = useState<number>(initialLocal.current.wins);
  const [gamesPlayed, setGamesPlayed] = useState<number>(initialLocal.current.gamesPlayed);
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [userProfile, setUserProfile] = useState<UserProfileData | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const isAutostart = useMemo(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('autostart') === '1' || Boolean(params.get('room'));
  }, []);
  const [showSplash, setShowSplash] = useState(() => !isAutostart);
  const [splashFading, setSplashFading] = useState(false);
  const [splashMinDone, setSplashMinDone] = useState(() => isAutostart);
  const [splashProgress, setSplashProgress] = useState(12);
  const [splashStatus, setSplashStatus] = useState('Exploring the wild board...');

  const [inHub, setInHub] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('autostart') === '1' || Boolean(params.get('room'));
  });
  const [showCustomizer, setShowCustomizer] = useState(false);
  const [customizerTab, setCustomizerTab] = useState<'shop' | 'studio'>('studio');
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [showFriends, setShowFriends] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [firestoreLeaderboard, setFirestoreLeaderboard] = useState<
    Array<{
      accountId: string;
      displayName: string;
      outfitColor: string;
      wins: number;
      gamesPlayed: number;
    }>
  >([]);
  const [leaderboardLoading, setLeaderboardLoading] = useState(false);
  const [mapTheme, setMapTheme] = useState<MapTheme>('summer');
  const [randomWeather, setRandomWeather] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [muted, setMuted] = useState(false);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('free');

  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const labelHostRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<GameSceneManager | null>(null);
  const pendingBotsRef = useRef<number>(0);
  const recordedMatchKeyRef = useRef<string>('');

  const accountId = user?.uid ?? guestAccountIdRef.current;
  const presence = useMemo(
    () => ({
      accountId,
      previousGuestId: user ? guestAccountIdRef.current : undefined,
      ready: authReady,
      displayName: playerName,
      avatar,
      wins,
      gamesPlayed,
    }),
    [accountId, user, authReady, playerName, avatar, wins, gamesPlayed]
  );

  const mp = useMultiplayer(
    {
      onDiceRolled: (pid, diceValue, move) => {
        sceneRef.current?.triggerDiceRoll(pid, diceValue, move);
      },
      onWildCardRevealed: (_pid, selectedIndex, card, blockedByShield) => {
        sceneRef.current?.triggerWildCardReveal(selectedIndex, card, blockedByShield);
      },
      onNaturalDisaster: (disaster) => {
        sceneRef.current?.triggerNaturalDisaster(disaster);
      },
    },
    presence
  );

  const latestStatsRef = useRef({
    playerName,
    avatar,
    wins,
    gamesPlayed,
  });
  latestStatsRef.current = { playerName, avatar, wins, gamesPlayed };

  // Subscribe to Firebase Auth & load persistent avatar profile
  useEffect(() => {
    const safetyTimer = window.setTimeout(() => {
      setAuthReady(true);
    }, 2400);

    const unsubscribe = subscribeAuth(async (authUser) => {
      window.clearTimeout(safetyTimer);
      setUser(authUser);
      setAuthReady(true);
      if (authUser) {
        const current = latestStatsRef.current;
        let lbName = current.playerName;
        let lbColor = current.avatar.outfitColor;
        let lbWins = current.wins;
        let lbGames = Math.max(current.gamesPlayed, current.wins);

        try {
          const profile = await loadOrCreateUserProfile(authUser, current.avatar);
          const mergedWins = Math.max(profile.wins, current.wins);
          const mergedGames = Math.max(profile.gamesPlayed, current.gamesPlayed, mergedWins);
          const nextProfile = { ...profile, wins: mergedWins, gamesPlayed: mergedGames };
          setUserProfile(nextProfile);
          setPlayerName(profile.displayName);
          setAvatar(profile.avatar);
          setCoins(profile.coins);
          setUnlockedSkins(profile.unlockedSkins);
          setWins(mergedWins);
          setGamesPlayed(mergedGames);
          saveLocalProfile(profile.displayName, profile.avatar, profile.coins, profile.unlockedSkins, {
            wins: mergedWins,
            gamesPlayed: mergedGames,
          });
          lbName = profile.displayName;
          lbColor = profile.avatar.outfitColor;
          lbWins = mergedWins;
          lbGames = mergedGames;
        } catch {
          // handled by handleFirestoreError logging; still sync leaderboard with current stats
        }

        try {
          await syncLeaderboardEntry(authUser, lbName, lbColor, lbWins, lbGames);
          const rows = await fetchFirestoreLeaderboard();
          setFirestoreLeaderboard(rows);
        } catch {
          // handled by handleFirestoreError logging
        }
      } else {
        setUserProfile(null);
      }
    });

    return () => {
      window.clearTimeout(safetyTimer);
      unsubscribe();
    };
  }, []);

  // Animate splash loading progress & dismiss cleanly once Firebase auth state resolves
  useEffect(() => {
    if (!showSplash) return;
    let minTimer = 0;
    const rafId = window.requestAnimationFrame(() => {
      minTimer = window.setTimeout(() => {
        setSplashMinDone(true);
      }, 1500);
    });
    const progInterval = window.setInterval(() => {
      setSplashProgress((prev) => {
        if (prev >= 92) return prev;
        const step = prev < 50 ? 12 : prev < 80 ? 8 : 4;
        const next = Math.min(92, prev + step);
        if (next >= 70) {
          setSplashStatus('Checking adventurer account...');
        } else if (next >= 35) {
          setSplashStatus('Slithering into the wild...');
        }
        return next;
      });
    }, 85);
    return () => {
      window.cancelAnimationFrame(rafId);
      if (minTimer) window.clearTimeout(minTimer);
      window.clearInterval(progInterval);
    };
  }, [showSplash]);

  useEffect(() => {
    if (!showSplash || !splashMinDone || !authReady) return;
    setSplashProgress(100);
    setSplashStatus('Ready to roll!');
    const fadeTimer = window.setTimeout(() => setSplashFading(true), 400);
    const hideTimer = window.setTimeout(() => setShowSplash(false), 820);
    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(hideTimer);
    };
  }, [showSplash, splashMinDone, authReady]);

  // Auto-join room from ?room=XXXXXX invite URL once WebSocket connects
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const inviteCode = params.get('room');
    if (inviteCode && mp.connected && !mp.room) {
      mp.joinRoom(inviteCode, playerName, avatar);
      params.delete('room');
      const next = params.toString();
      window.history.replaceState({}, '', next ? `/?${next}` : '/');
    }
  }, [mp.connected, mp.room, mp.joinRoom, playerName, avatar]);

  // Spawn pending AI bots right after AI Practice room creation
  useEffect(() => {
    if (mp.room && pendingBotsRef.current > 0 && mp.room.hostId === mp.playerId) {
      const count = pendingBotsRef.current;
      pendingBotsRef.current = 0;
      mp.addBot(count);
    }
  }, [mp.room, mp.playerId, mp.addBot]);

  // Compute current game state machine string
  const appScreen: AppScreenState = !mp.room
    ? inHub
      ? 'lobby'
      : 'title'
    : mp.room.phase === 'lobby'
    ? 'lobby'
    : mp.room.phase === 'finished'
    ? 'gameover'
    : isPaused
    ? 'paused'
    : 'playing';

  useEffect(() => {
    document.body.dataset.state = appScreen;
  }, [appScreen]);

  // Award +1,000 Coins from Tile 100 Treasure Chest & record match stats once (skip if spectating)
  useEffect(() => {
    if (mp.room?.phase === 'finished' && mp.room.winnerId && mp.playerId && !mp.isSpectator) {
      const key = `${mp.room.code}:${mp.room.turnNumber}:${mp.room.winnerId}`;
      if (recordedMatchKeyRef.current === key) return;
      recordedMatchKeyRef.current = key;

      const won = mp.room.winnerId === mp.playerId;
      const earned = won ? WIN_CHEST_COINS : 0;
      const nextWins = wins + (won ? 1 : 0);
      const nextGames = gamesPlayed + 1;
      const nextCoins = coins + earned;

      setWins(nextWins);
      setGamesPlayed(nextGames);
      if (earned > 0) {
        setCoins(nextCoins);
      }
      saveLocalProfile(playerName, avatar, nextCoins, unlockedSkins, {
        wins: nextWins,
        gamesPlayed: nextGames,
      });

      if (user) {
        const sorted = [...mp.room.players].sort((a, b) => b.tile - a.tile);
        const placement = Math.max(1, sorted.findIndex((p) => p.id === mp.playerId) + 1);
        const winner = mp.room.players.find((p) => p.id === mp.room?.winnerId);
        setUserProfile((prev) =>
          prev
            ? {
                ...prev,
                wins: nextWins,
                gamesPlayed: nextGames,
                coins: nextCoins,
              }
            : prev
        );
        void recordMatchHistory(
          user,
          {
            matchId: `m_${Date.now()}`,
            mode: mp.room.settings.mode,
            placement,
            playerCount: mp.room.players.length,
            winnerName: winner?.name ?? 'Winner',
          },
          won,
          userProfile,
          earned,
          { wins: nextWins, gamesPlayed: nextGames, coins: nextCoins }
        ).catch(() => {});
        void syncLeaderboardEntry(
          user,
          playerName,
          avatar.outfitColor,
          nextWins,
          nextGames
        )
          .then(() => fetchFirestoreLeaderboard())
          .then((rows) => setFirestoreLeaderboard(rows))
          .catch(() => {});
      }
    }
  }, [mp.room, mp.playerId, mp.isSpectator, user, userProfile, playerName, avatar, unlockedSkins, coins, wins, gamesPlayed]);

  const refreshServerLeaderboard = mp.refreshLeaderboard;
  const refreshAllLeaderboards = useCallback(() => {
    refreshServerLeaderboard();
    setLeaderboardLoading(true);
    void fetchFirestoreLeaderboard()
      .then((rows) => setFirestoreLeaderboard(rows))
      .catch(() => {})
      .finally(() => setLeaderboardLoading(false));
  }, [refreshServerLeaderboard]);

  useEffect(() => {
    void fetchFirestoreLeaderboard()
      .then((rows) => setFirestoreLeaderboard(rows))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (showLeaderboard) {
      refreshAllLeaderboards();
    }
  }, [showLeaderboard, refreshAllLeaderboards]);

  const mergedLeaderboard = useMemo<LeaderboardEntry[]>(() => {
    const byId = new Map<string, LeaderboardEntry>();
    const staleGuestId = user ? guestAccountIdRef.current : null;

    for (const row of mp.socialState.leaderboard) {
      if (staleGuestId && row.accountId === staleGuestId) continue;
      byId.set(row.accountId, { ...row });
    }
    for (const fRow of firestoreLeaderboard) {
      if (staleGuestId && fRow.accountId === staleGuestId) continue;
      const existing = byId.get(fRow.accountId);
      if (existing) {
        existing.wins = Math.max(existing.wins, fRow.wins);
        existing.gamesPlayed = Math.max(existing.gamesPlayed, fRow.gamesPlayed, existing.wins);
        if (!existing.online && fRow.displayName) {
          existing.displayName = fRow.displayName;
          existing.outfitColor = fRow.outfitColor;
        }
      } else {
        byId.set(fRow.accountId, {
          accountId: fRow.accountId,
          displayName: fRow.displayName,
          friendCode: '',
          outfitColor: fRow.outfitColor,
          wins: fRow.wins,
          gamesPlayed: Math.max(fRow.gamesPlayed, fRow.wins),
          online: fRow.accountId === accountId,
          updatedAt: Date.now(),
        });
      }
    }

    // Ensure the current player's own stats are never stale or hidden
    const selfEntry = byId.get(accountId);
    if (selfEntry) {
      selfEntry.displayName = playerName || selfEntry.displayName;
      selfEntry.outfitColor = avatar.outfitColor || selfEntry.outfitColor;
      selfEntry.wins = Math.max(selfEntry.wins, wins);
      selfEntry.gamesPlayed = Math.max(selfEntry.gamesPlayed, gamesPlayed, selfEntry.wins);
      selfEntry.online = true;
    } else if (wins > 0 || gamesPlayed > 0) {
      byId.set(accountId, {
        accountId,
        displayName: playerName,
        friendCode: mp.socialState.myFriendCode,
        outfitColor: avatar.outfitColor,
        wins,
        gamesPlayed: Math.max(gamesPlayed, wins),
        online: true,
        updatedAt: Date.now(),
      });
    }

    return Array.from(byId.values())
      .filter((entry) => entry.wins > 0 || entry.gamesPlayed > 0)
      .sort(
        (a, b) =>
          b.wins - a.wins ||
          b.gamesPlayed - a.gamesPlayed ||
          Number(b.online) - Number(a.online) ||
          a.accountId.localeCompare(b.accountId)
      );
  }, [
    mp.socialState.leaderboard,
    mp.socialState.myFriendCode,
    firestoreLeaderboard,
    accountId,
    user,
    playerName,
    avatar.outfitColor,
    wins,
    gamesPlayed,
  ]);

  const pendingSocialCount =
    mp.socialState.incomingFriendRequests.length +
    mp.socialState.incomingInvites.length +
    mp.socialState.incomingJoinRequests.length;

  const isLocalQueuedSpectator = Boolean(
    mp.isSpectator &&
      mp.room?.spectators.find((s) => s.id === mp.playerId)?.queuedForNextMatch
  );

  const pickWildCardRef = useRef(mp.pickWildCard);
  const moveLobbyRef = useRef(mp.moveLobby);
  pickWildCardRef.current = mp.pickWildCard;
  moveLobbyRef.current = mp.moveLobby;

  // Mount Three.js WebGL scene once
  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const manager = new GameSceneManager(
      mount,
      {
        onPickWildCard: (idx) => pickWildCardRef.current(idx),
        onLobbyMove: (x, z, rotY) => moveLobbyRef.current(x, z, rotY),
      },
      labelHostRef.current
    );
    sceneRef.current = manager;

    return () => {
      manager.dispose();
      sceneRef.current = null;
    };
  }, []);

  // Sync React room state & preview map theme into the persistent 3D scene
  useEffect(() => {
    sceneRef.current?.syncState(appScreen, mp.room, mp.playerId);
  }, [appScreen, mp.room, mp.playerId]);

  useEffect(() => {
    sceneRef.current?.setPreviewMapTheme(mapTheme);
  }, [mapTheme]);

  useEffect(() => {
    sceneRef.current?.setSuspended(
      showSplash || showCustomizer || showLeaderboard || showFriends || showSettings
    );
  }, [showSplash, showCustomizer, showLeaderboard, showFriends, showSettings]);

  const handleSaveAvatar = useCallback(
    (nextAvatar: AvatarConfig, nextName: string) => {
      soundEngine.playClick();
      setAvatar(nextAvatar);
      setPlayerName(nextName);
      saveLocalProfile(nextName, nextAvatar, coins, unlockedSkins, { wins, gamesPlayed });
      if (mp.room && !mp.isSpectator) {
        mp.updateAvatar(nextAvatar, nextName);
      }
      if (user) {
        void saveUserProfile(user, nextName, nextAvatar, { coins, unlockedSkins }).catch(() => {});
        void syncLeaderboardEntry(user, nextName, nextAvatar.outfitColor, wins, gamesPlayed)
          .then(() => fetchFirestoreLeaderboard())
          .then((rows) => setFirestoreLeaderboard(rows))
          .catch(() => {});
      }
      setShowCustomizer(false);
    },
    [mp, user, coins, unlockedSkins, wins, gamesPlayed]
  );

  const handleSavePlayerName = useCallback(
    (nextName: string) => {
      soundEngine.playClick();
      setPlayerName(nextName);
      saveLocalProfile(nextName, avatar, coins, unlockedSkins, { wins, gamesPlayed });
      if (mp.room && !mp.isSpectator) {
        mp.updateAvatar(avatar, nextName);
      }
      if (user) {
        void saveUserProfile(user, nextName, avatar, { coins, unlockedSkins }).catch(() => {});
        void syncLeaderboardEntry(user, nextName, avatar.outfitColor, wins, gamesPlayed)
          .then(() => fetchFirestoreLeaderboard())
          .then((rows) => setFirestoreLeaderboard(rows))
          .catch(() => {});
      }
    },
    [mp, user, avatar, coins, unlockedSkins, wins, gamesPlayed]
  );

  const handlePurchaseCoinSkin = useCallback(
    (category: SkinCategory, id: string) => {
      const res = purchaseCoinSkin({ coins, unlockedSkins, category, id });
      if (!res.ok) return { ok: false, error: res.error };
      soundEngine.playWildCardReveal(true);
      setCoins(res.coins);
      setUnlockedSkins(res.unlockedSkins);
      saveLocalProfile(playerName, avatar, res.coins, res.unlockedSkins);
      if (user) {
        void saveUserWallet(user, res.coins, res.unlockedSkins).catch(() => {});
      }
      return { ok: true };
    },
    [coins, unlockedSkins, playerName, avatar, user]
  );

  const openCustomizer = useCallback((tab: 'shop' | 'studio') => {
    soundEngine.playClick();
    setCustomizerTab(tab);
    setShowCustomizer(true);
  }, []);

  const handleQuickAIPractice = useCallback(
    (
      mode: GameMode = 'wild',
      botCount = 3,
      selectedMap: MapTheme = mapTheme,
      useRandomWeather = randomWeather
    ) => {
      soundEngine.playClick();
      setInHub(true);
      pendingBotsRef.current = botCount;
      mp.createRoom(playerName, avatar, {
        mode,
        mapTheme: selectedMap,
        randomWeather: useRandomWeather,
        isPrivate: true,
        maxPlayers: 10,
        turnTimeoutSec: 25,
      });
    },
    [mp, playerName, avatar, mapTheme, randomWeather]
  );

  const handleCreateRoom = useCallback(
    (settings: RoomSettings) => {
      soundEngine.playClick();
      mp.createRoom(playerName, avatar, settings);
    },
    [mp, playerName, avatar]
  );

  const handleCycleCamera = useCallback(() => {
    const order: CameraPreset[] = ['free', 'overview', 'follow'];
    const next = order[(order.indexOf(cameraPreset) + 1) % order.length];
    setCameraPreset(next);
    sceneRef.current?.setCameraPreset(next);
  }, [cameraPreset]);

  const handleToggleMute = useCallback(() => {
    const next = !muted;
    setMuted(next);
    soundEngine.setMuted(next);
  }, [muted]);

  const handleSendEmote = useCallback(
    (emote: Parameters<typeof mp.sendEmote>[0]) => {
      soundEngine.playEmote(emote);
      mp.sendEmote(emote);
    },
    [mp]
  );

  const handleGoHome = useCallback(() => {
    soundEngine.playClick();
    pendingBotsRef.current = 0;
    setIsPaused(false);
    setShowCustomizer(false);
    setShowLeaderboard(false);
    setShowFriends(false);
    setShowSettings(false);
    if (mp.room) {
      mp.leaveRoom();
    }
    setInHub(false);
  }, [mp]);

  return (
    <div className="relative w-full h-full overflow-hidden select-none">
      {/* Isolated WebGL Mount Container */}
      <div
        ref={canvasMountRef}
        data-testid="game-canvas-mount"
        className="fixed inset-0 z-0"
      />

      {/* Projected 3D Player Nameplate Overlay */}
      <div
        ref={labelHostRef}
        className="fixed inset-0 z-10 pointer-events-none overflow-hidden"
      />

      {/* Screen Overlays */}
      {appScreen === 'title' && (
        <TitleScreen
          playerName={playerName}
          outfitColor={avatar.outfitColor}
          coins={coins}
          showSignInButton={authReady && !user}
          signingIn={signingIn}
          authError={authError}
          onDismissAuthError={() => setAuthError(null)}
          onSignIn={() => {
            setAuthError(null);
            setSigningIn(true);
            void signInWithGoogle()
              .catch((err) => {
                setAuthError(err instanceof Error ? err.message : 'Google Sign-In failed.');
              })
              .finally(() => {
                setSigningIn(false);
              });
          }}
          onPlay={() => handleQuickAIPractice('wild', 3, mapTheme, randomWeather)}
          onMultiplayer={() => {
            soundEngine.playClick();
            setInHub(true);
          }}
          onOpenSettings={() => {
            soundEngine.playClick();
            setShowSettings(true);
          }}
          onOpenShop={() => openCustomizer('shop')}
          onOpenLeaderboard={() => {
            soundEngine.playClick();
            setShowLeaderboard(true);
          }}
          onOpenFriends={() => {
            soundEngine.playClick();
            setShowFriends(true);
          }}
          onOpenGuide={() => {
            soundEngine.playClick();
            setShowGuide(true);
          }}
          pendingSocialCount={pendingSocialCount}
          keyboardActive={
            !showSplash &&
            !showGuide &&
            !showSettings &&
            !showLeaderboard &&
            !showFriends &&
            !showCustomizer
          }
        />
      )}

      {appScreen === 'lobby' && !mp.room && (
        <RoomFinderModal
          playerName={playerName}
          mapTheme={mapTheme}
          randomWeather={randomWeather}
          onMapThemeChange={(theme) => {
            soundEngine.playClick();
            setMapTheme(theme);
          }}
          onRandomWeatherChange={(enabled) => {
            soundEngine.playClick();
            setRandomWeather(enabled);
          }}
          publicRooms={mp.publicRooms}
          errorMsg={mp.errorMsg}
          onClearError={mp.clearError}
          onRefreshRooms={mp.refreshPublicRooms}
          onCreateRoom={handleCreateRoom}
          onJoinRoom={(code) => {
            soundEngine.playClick();
            mp.joinRoom(code, playerName, avatar);
          }}
          onSpectateRoom={(code) => {
            soundEngine.playClick();
            mp.spectateRoom(code, playerName, avatar, false);
          }}
          onQuickMatch={(mode, selectedMap, useRandom) => {
            soundEngine.playClick();
            mp.quickMatch(playerName, avatar, mode, selectedMap, useRandom);
          }}
          onStartAIPractice={handleQuickAIPractice}
          onOpenCustomizer={() => openCustomizer('studio')}
          onOpenShop={() => openCustomizer('shop')}
          onOpenLeaderboard={() => {
            soundEngine.playClick();
            setShowLeaderboard(true);
          }}
          onOpenFriends={() => {
            soundEngine.playClick();
            setShowFriends(true);
          }}
          pendingSocialCount={pendingSocialCount}
          onBackToTitle={() => {
            soundEngine.playClick();
            setInHub(false);
          }}
        />
      )}

      {appScreen === 'lobby' && mp.room && mp.playerId && (
        <LobbyOverlay
          room={mp.room}
          playerId={mp.playerId}
          isSpectator={mp.isSpectator}
          topLeaderAccountId={
            mergedLeaderboard[0] && mergedLeaderboard[0].wins > 0
              ? mergedLeaderboard[0].accountId
              : null
          }
          onToggleReady={() => {
            soundEngine.playClick();
            mp.toggleReady();
          }}
          onStartMatch={() => {
            soundEngine.playClick();
            mp.startMatch();
          }}
          onUpdateSettings={mp.updateSettings}
          onAddBot={mp.addBot}
          onRemoveBot={mp.removeBot}
          onKickPlayer={mp.kickPlayer}
          onSendEmote={handleSendEmote}
          onSendChat={mp.sendChat}
          onOpenCustomizer={() => openCustomizer('studio')}
          onOpenShop={() => openCustomizer('shop')}
          onOpenLeaderboard={() => {
            soundEngine.playClick();
            setShowLeaderboard(true);
          }}
          onOpenFriends={() => {
            soundEngine.playClick();
            setShowFriends(true);
          }}
          pendingSocialCount={pendingSocialCount}
          onLeaveRoom={() => {
            soundEngine.playClick();
            mp.leaveRoom();
          }}
          onGoHome={handleGoHome}
        />
      )}

      {(appScreen === 'playing' || appScreen === 'paused' || appScreen === 'gameover') &&
        mp.room &&
        mp.playerId && (
          <GameHud
            room={mp.room}
            playerId={mp.playerId}
            isSpectator={mp.isSpectator}
            queuedForNext={isLocalQueuedSpectator}
            isPaused={isPaused}
            muted={muted}
            cameraPreset={cameraPreset}
            onRollDice={() => {
              soundEngine.playClick();
              mp.rollDice();
            }}
            onDismissWildCard={() => {
              soundEngine.playClick();
              mp.dismissWildCard();
            }}
            onPickDoubleDice={(choice) => {
              soundEngine.playClick();
              mp.pickDoubleDice(choice);
            }}
            onPickSwapTarget={(targetId) => {
              soundEngine.playClick();
              mp.pickSwapTarget(targetId);
            }}
            onToggleQueueNext={(queued) => {
              soundEngine.playClick();
              mp.queueNextMatch(queued);
            }}
            onSendEmote={handleSendEmote}
            onSendChat={mp.sendChat}
            onToggleMute={handleToggleMute}
            onTogglePause={() => setIsPaused((p) => !p)}
            onCycleCamera={handleCycleCamera}
            onOpenShop={() => openCustomizer('shop')}
            onOpenLeaderboard={() => {
              soundEngine.playClick();
              setShowLeaderboard(true);
            }}
            onOpenFriends={() => {
              soundEngine.playClick();
              setShowFriends(true);
            }}
            pendingSocialCount={pendingSocialCount}
            onPlayAgain={() => {
              soundEngine.playClick();
              mp.playAgain();
            }}
            onLeaveMatch={() => {
              soundEngine.playClick();
              pendingBotsRef.current = 0;
              setIsPaused(false);
              mp.leaveRoom();
            }}
            onGoHome={handleGoHome}
          />
        )}

      {/* Non-intrusive live toast for mid-match Join Requests / Invites / Social feedback */}
      {!showFriends &&
        (mp.socialState.incomingJoinRequests.length > 0 ||
          mp.socialState.incomingInvites.length > 0 ||
          mp.socialNotice) && (
          <div className="fixed top-3 left-1/2 -translate-x-1/2 z-50 flex flex-col items-center gap-2 max-w-md w-[92vw] pointer-events-none">
            {mp.socialState.incomingJoinRequests[0] && (
              <div className="pointer-events-auto w-full bg-slate-950 text-white border border-amber-400 rounded-xl px-4 py-2.5 shadow-xl flex items-center justify-between gap-2">
                <div className="text-xs truncate">
                  <strong className="text-amber-300">
                    {mp.socialState.incomingJoinRequests[0].fromName}
                  </strong>{' '}
                  wants to join room{' '}
                  <span className="font-mono-num font-bold">
                    {mp.socialState.incomingJoinRequests[0].roomCode}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      mp.respondJoinRequest(mp.socialState.incomingJoinRequests[0].id, true)
                    }
                    className="px-2.5 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold cursor-pointer"
                  >
                    Accept
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      mp.respondJoinRequest(mp.socialState.incomingJoinRequests[0].id, false)
                    }
                    className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
                  >
                    Decline
                  </button>
                </div>
              </div>
            )}

            {mp.socialState.incomingInvites[0] && (
              <div className="pointer-events-auto w-full bg-slate-950 text-white border border-sky-400 rounded-xl px-4 py-2.5 shadow-xl flex items-center justify-between gap-2">
                <div className="text-xs truncate">
                  Invite from{' '}
                  <strong className="text-sky-300">{mp.socialState.incomingInvites[0].fromName}</strong>{' '}
                  · Room{' '}
                  <span className="font-mono-num font-bold">
                    {mp.socialState.incomingInvites[0].roomCode}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      const inv = mp.socialState.incomingInvites[0];
                      mp.dismissInvite(inv.id);
                      if (inv.roomPhase === 'lobby') {
                        mp.joinRoom(inv.roomCode, playerName, avatar);
                      } else {
                        mp.spectateRoom(inv.roomCode, playerName, avatar, true);
                      }
                    }}
                    className="px-2.5 py-1 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-extrabold cursor-pointer"
                  >
                    {mp.socialState.incomingInvites[0].roomPhase === 'lobby' ? 'Join' : 'Spectate'}
                  </button>
                  <button
                    type="button"
                    onClick={() => mp.dismissInvite(mp.socialState.incomingInvites[0].id)}
                    className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

      {mp.socialNotice && (
        <div className="fixed top-3 left-1/2 -translate-x-1/2 z-50 pointer-events-auto max-w-md w-[92vw] flex justify-center">
          <div
            role="status"
            className={`rounded-xl px-4 py-2 shadow-lg flex items-center gap-3 text-xs font-semibold border ${
              mp.socialNotice.level === 'error'
                ? 'bg-rose-950 text-rose-100 border-rose-400'
                : mp.socialNotice.level === 'success'
                ? 'bg-emerald-950 text-emerald-100 border-emerald-400'
                : 'bg-slate-900 text-white border-slate-700'
            }`}
          >
            <span>{mp.socialNotice.message}</span>
            <button
              type="button"
              onClick={mp.dismissSocialNotice}
              className="text-slate-300 hover:text-white font-bold cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {showCustomizer && (
        <CustomizerModal
          avatar={avatar}
          playerName={playerName}
          coins={coins}
          unlockedSkins={unlockedSkins}
          initialTab={customizerTab}
          onPurchaseCoinSkin={handlePurchaseCoinSkin}
          onSave={handleSaveAvatar}
          onClose={() => setShowCustomizer(false)}
        />
      )}

      {showLeaderboard && (
        <LeaderboardModal
          entries={mergedLeaderboard}
          currentAccountId={accountId}
          loading={leaderboardLoading}
          onRefresh={refreshAllLeaderboards}
          onClose={() => setShowLeaderboard(false)}
        />
      )}

      {showFriends && (
        <FriendsModal
          myFriendCode={mp.socialState.myFriendCode}
          currentRoomCode={mp.room?.code ?? null}
          friends={mp.socialState.friends}
          incomingFriendRequests={mp.socialState.incomingFriendRequests}
          outgoingFriendRequests={mp.socialState.outgoingFriendRequests}
          incomingInvites={mp.socialState.incomingInvites}
          incomingJoinRequests={mp.socialState.incomingJoinRequests}
          onSendFriendRequest={mp.sendFriendRequest}
          onRespondFriendRequest={mp.respondFriendRequest}
          onRemoveFriend={mp.removeFriend}
          onInviteFriend={mp.sendLobbyInvite}
          onRequestJoinFriend={mp.sendJoinRequest}
          onRespondJoinRequest={mp.respondJoinRequest}
          onJoinRoom={(code) => mp.joinRoom(code, playerName, avatar)}
          onSpectateRoom={(code, queueForNext = false) =>
            mp.spectateRoom(code, playerName, avatar, queueForNext)
          }
          onDismissInvite={mp.dismissInvite}
          onClose={() => setShowFriends(false)}
        />
      )}

      {showSettings && (
        <SettingsModal
          playerName={playerName}
          avatar={avatar}
          friendCode={mp.socialState.myFriendCode}
          coins={coins}
          wins={wins}
          gamesPlayed={gamesPlayed}
          user={user}
          signingIn={signingIn}
          authError={authError}
          onDismissAuthError={() => setAuthError(null)}
          onSignIn={() => {
            setAuthError(null);
            setSigningIn(true);
            void signInWithGoogle()
              .catch((err) => {
                setAuthError(err instanceof Error ? err.message : 'Google Sign-In failed.');
              })
              .finally(() => {
                setSigningIn(false);
              });
          }}
          onSignOut={() => void signOutAccount().catch(() => {})}
          muted={muted}
          onToggleMute={handleToggleMute}
          mapTheme={mapTheme}
          randomWeather={randomWeather}
          onMapThemeChange={(theme) => {
            soundEngine.playClick();
            setMapTheme(theme);
          }}
          onRandomWeatherChange={(enabled) => {
            soundEngine.playClick();
            setRandomWeather(enabled);
          }}
          onSaveName={handleSavePlayerName}
          onOpenAvatarStudio={() => {
            setShowSettings(false);
            openCustomizer('studio');
          }}
          onOpenShop={() => {
            setShowSettings(false);
            openCustomizer('shop');
          }}
          onClose={() => {
            soundEngine.playClick();
            setShowSettings(false);
          }}
        />
      )}

      {showGuide && (
        <GameGuideModal
          onClose={() => {
            soundEngine.playClick();
            setShowGuide(false);
          }}
        />
      )}

      {showSplash && (
        <LoadingScreen
          progress={splashProgress}
          statusText={splashStatus}
          fadingOut={splashFading}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MainApp />
    </ErrorBoundary>
  );
}
