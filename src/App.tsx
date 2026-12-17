import { Component, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import type { User } from 'firebase/auth';
import { soundEngine } from './audio/soundEngine';
import { CustomizerModal } from './components/CustomizerModal';
import { GameHud } from './components/GameHud';
import { LobbyOverlay } from './components/LobbyOverlay';
import { RoomFinderModal } from './components/RoomFinderModal';
import { TitleScreen } from './components/TitleScreen';
import {
  WIN_CHEST_COINS,
  purchaseCoinSkin,
  type SkinCategory,
} from './game/shopCatalog';
import type { AvatarConfig, GameMode, MapTheme, RoomSettings } from './game/types';
import {
  loadLocalProfile,
  loadOrCreateUserProfile,
  recordMatchHistory,
  saveLocalProfile,
  saveUserProfile,
  saveUserWallet,
  signInWithGoogle,
  signOutAccount,
  subscribeAuth,
  type UserProfileData,
} from './services/firebaseClient';
import { useMultiplayer } from './services/useMultiplayer';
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
  const [playerName, setPlayerName] = useState(initialLocal.current.displayName);
  const [avatar, setAvatar] = useState<AvatarConfig>(initialLocal.current.avatar);
  const [coins, setCoins] = useState<number>(initialLocal.current.coins);
  const [unlockedSkins, setUnlockedSkins] = useState<string[]>(initialLocal.current.unlockedSkins);
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfileData | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [inHub, setInHub] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('autostart') === '1' || Boolean(params.get('room'));
  });
  const [showCustomizer, setShowCustomizer] = useState(false);
  const [customizerTab, setCustomizerTab] = useState<'shop' | 'studio'>('studio');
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

  const mp = useMultiplayer({
    onDiceRolled: (pid, diceValue, move) => {
      sceneRef.current?.triggerDiceRoll(pid, diceValue, move);
    },
    onWildCardRevealed: (_pid, selectedIndex, card, blockedByShield) => {
      sceneRef.current?.triggerWildCardReveal(selectedIndex, card, blockedByShield);
    },
    onNaturalDisaster: (disaster) => {
      sceneRef.current?.triggerNaturalDisaster(disaster);
    },
  });

  // Subscribe to Firebase Auth & load persistent avatar profile
  useEffect(() => {
    return subscribeAuth(async (authUser) => {
      setUser(authUser);
      if (authUser) {
        try {
          const profile = await loadOrCreateUserProfile(authUser, avatar);
          setUserProfile(profile);
          setPlayerName(profile.displayName);
          setAvatar(profile.avatar);
          setCoins(profile.coins);
          setUnlockedSkins(profile.unlockedSkins);
          saveLocalProfile(profile.displayName, profile.avatar, profile.coins, profile.unlockedSkins);
        } catch {
          // handled by handleFirestoreError logging
        }
      } else {
        setUserProfile(null);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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

  // Award +1,000 Coins from Tile 100 Treasure Chest & record match history once
  useEffect(() => {
    if (mp.room?.phase === 'finished' && mp.room.winnerId && mp.playerId) {
      const key = `${mp.room.code}:${mp.room.turnNumber}:${mp.room.winnerId}`;
      if (recordedMatchKeyRef.current === key) return;
      recordedMatchKeyRef.current = key;

      const won = mp.room.winnerId === mp.playerId;
      const earned = won ? WIN_CHEST_COINS : 0;
      if (earned > 0) {
        setCoins((prev) => {
          const nextCoins = prev + earned;
          saveLocalProfile(playerName, avatar, nextCoins, unlockedSkins);
          return nextCoins;
        });
      }

      if (user) {
        const sorted = [...mp.room.players].sort((a, b) => b.tile - a.tile);
        const placement = Math.max(1, sorted.findIndex((p) => p.id === mp.playerId) + 1);
        const winner = mp.room.players.find((p) => p.id === mp.room?.winnerId);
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
          earned
        ).catch(() => {});
      }
    }
  }, [mp.room, mp.playerId, user, userProfile, playerName, avatar, unlockedSkins]);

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
    sceneRef.current?.setSuspended(showCustomizer);
  }, [showCustomizer]);

  const handleSaveAvatar = useCallback(
    (nextAvatar: AvatarConfig, nextName: string) => {
      soundEngine.playClick();
      setAvatar(nextAvatar);
      setPlayerName(nextName);
      saveLocalProfile(nextName, nextAvatar, coins, unlockedSkins);
      if (mp.room) {
        mp.updateAvatar(nextAvatar, nextName);
      }
      if (user) {
        void saveUserProfile(user, nextName, nextAvatar, { coins, unlockedSkins }).catch(() => {});
      }
      setShowCustomizer(false);
    },
    [mp, user, coins, unlockedSkins]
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
          coins={coins}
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
          onNameChange={(name) => {
            setPlayerName(name);
            saveLocalProfile(name, avatar, coins, unlockedSkins);
          }}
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
          onEnterLobby={() => {
            soundEngine.playClick();
            setInHub(true);
          }}
          onQuickAIPractice={() => handleQuickAIPractice('wild', 3, mapTheme, randomWeather)}
          onOpenCustomizer={() => openCustomizer('studio')}
          onOpenShop={() => openCustomizer('shop')}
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
          onQuickMatch={(mode, selectedMap, useRandom) => {
            soundEngine.playClick();
            mp.quickMatch(playerName, avatar, mode, selectedMap, useRandom);
          }}
          onStartAIPractice={handleQuickAIPractice}
          onOpenCustomizer={() => openCustomizer('studio')}
          onOpenShop={() => openCustomizer('shop')}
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
          onLeaveRoom={() => {
            soundEngine.playClick();
            mp.leaveRoom();
          }}
        />
      )}

      {(appScreen === 'playing' || appScreen === 'paused' || appScreen === 'gameover') &&
        mp.room &&
        mp.playerId && (
          <GameHud
            room={mp.room}
            playerId={mp.playerId}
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
            onSendEmote={handleSendEmote}
            onSendChat={mp.sendChat}
            onToggleMute={handleToggleMute}
            onTogglePause={() => setIsPaused((p) => !p)}
            onCycleCamera={handleCycleCamera}
            onOpenShop={() => openCustomizer('shop')}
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
          />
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
