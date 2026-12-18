import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  ChevronDown,
  ChevronUp,
  Coins,
  Crown,
  Dices,
  Eye,
  EyeOff,
  Flame,
  Home,
  ListOrdered,
  LogOut,
  MessageSquare,
  Pause,
  Play,
  RotateCcw,
  Send,
  Settings,
  Shield,
  ShoppingBag,
  Snowflake,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  Waves,
  Wind,
  Zap,
} from 'lucide-react';
import { WIN_CHEST_COINS } from '../game/shopCatalog';
import type { EmoteType, RoomState } from '../game/types';
import type { CameraPreset } from '../three/GameSceneManager';
import { MAP_THEME_OPTIONS } from './TitleScreen';

interface GameHudProps {
  room: RoomState;
  playerId: string;
  isSpectator?: boolean;
  queuedForNext?: boolean;
  isPaused: boolean;
  muted: boolean;
  cameraPreset: CameraPreset;
  onRollDice: () => void;
  onDismissWildCard: () => void;
  onPickDoubleDice: (choice: 'A' | 'B') => void;
  onPickSwapTarget: (targetId: string) => void;
  onToggleQueueNext: (queued: boolean) => void;
  onSendEmote: (emote: EmoteType) => void;
  onSendChat: (text: string) => void;
  onToggleMute: () => void;
  onTogglePause: () => void;
  onCycleCamera: () => void;
  onOpenShop: () => void;
  onOpenLeaderboard: () => void;
  onOpenFriends: () => void;
  pendingSocialCount?: number;
  onPlayAgain: () => void;
  onLeaveMatch: () => void;
  onGoHome: () => void;
}

export function GameHud({
  room,
  playerId,
  isSpectator = false,
  queuedForNext = false,
  isPaused,
  muted,
  cameraPreset,
  onRollDice,
  onDismissWildCard,
  onPickDoubleDice,
  onPickSwapTarget,
  onToggleQueueNext,
  onSendEmote,
  onSendChat,
  onToggleMute,
  onTogglePause,
  onCycleCamera,
  onOpenShop,
  onOpenLeaderboard,
  onOpenFriends,
  pendingSocialCount = 0,
  onPlayAgain,
  onLeaveMatch,
  onGoHome,
}: GameHudProps) {
  const [hudCollapsed, setHudCollapsed] = useState(false);
  const [showLeaderboard, setShowLeaderboard] = useState(true);
  const [showChat, setShowChat] = useState(false);
  const [chatText, setChatText] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(25);
  const [showVictoryModal, setShowVictoryModal] = useState(false);
  const [celebrationLeft, setCelebrationLeft] = useState(6);
  const [settingsMenuOpen, setSettingsMenuOpen] = useState(false);
  const [pendingExitAction, setPendingExitAction] = useState<'home' | 'leave' | null>(null);
  const settingsDropdownRef = useRef<HTMLDivElement | null>(null);

  const requestExit = (action: 'home' | 'leave') => {
    setSettingsMenuOpen(false);
    if (room.phase === 'finished') {
      if (action === 'home') {
        onGoHome();
      } else {
        onLeaveMatch();
      }
      return;
    }
    setPendingExitAction(action);
  };

  const confirmPendingExit = () => {
    const action = pendingExitAction;
    setPendingExitAction(null);
    if (action === 'home') {
      onGoHome();
    } else if (action === 'leave') {
      onLeaveMatch();
    }
  };

  const activePlayer = room.players[room.currentTurnIndex];
  const isMyTurn = !isSpectator && activePlayer?.id === playerId;
  const isHost = !isSpectator && room.hostId === playerId;
  const canRoll = !isSpectator && room.phase === 'rolling' && isMyTurn && !isPaused;

  // Delay Victory Modal for 6 seconds on Tile 100 win so confetti & fireworks celebration is clearly visible
  useEffect(() => {
    if (room.phase !== 'finished') {
      setShowVictoryModal(false);
      setCelebrationLeft(6);
      return;
    }
    setShowVictoryModal(false);
    setCelebrationLeft(6);
    const start = Date.now();
    const tick = setInterval(() => {
      const elapsed = Math.floor((Date.now() - start) / 1000);
      const rem = Math.max(0, 6 - elapsed);
      setCelebrationLeft(rem);
      if (rem <= 0) {
        setShowVictoryModal(true);
        clearInterval(tick);
      }
    }, 250);
    return () => clearInterval(tick);
  }, [room.phase, room.winnerId]);

  useEffect(() => {
    const updateClock = () => {
      const rem = Math.max(0, Math.ceil((room.turnExpiresAt - Date.now()) / 1000));
      setSecondsLeft(rem);
    };
    updateClock();
    const id = setInterval(updateClock, 300);
    return () => clearInterval(id);
  }, [room.turnExpiresAt]);

  const revealedCardId =
    room.phase === 'wild_card' ? room.wildCardSession?.revealedCard?.id ?? null : null;
  const canLocalDismissWildCard =
    room.phase === 'wild_card' &&
    Boolean(room.wildCardSession?.revealedCard) &&
    (room.wildCardSession?.playerId === playerId || isHost);
  const [tapDismissReady, setTapDismissReady] = useState(false);

  useEffect(() => {
    if (!revealedCardId || !canLocalDismissWildCard) {
      setTapDismissReady(false);
      return;
    }
    const timer = window.setTimeout(() => setTapDismissReady(true), 320);
    return () => window.clearTimeout(timer);
  }, [revealedCardId, canLocalDismissWildCard]);

  useEffect(() => {
    if (!settingsMenuOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (
        settingsDropdownRef.current &&
        !settingsDropdownRef.current.contains(e.target as Node)
      ) {
        setSettingsMenuOpen(false);
      }
    };
    window.addEventListener('mousedown', handlePointerDown);
    return () => window.removeEventListener('mousedown', handlePointerDown);
  }, [settingsMenuOpen]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.code === 'Escape') {
        if (pendingExitAction) {
          e.preventDefault();
          setPendingExitAction(null);
          return;
        }
        if (settingsMenuOpen) {
          e.preventDefault();
          setSettingsMenuOpen(false);
          return;
        }
        onTogglePause();
      } else if ((e.code === 'Space' || e.code === 'Enter') && tapDismissReady && canLocalDismissWildCard) {
        e.preventDefault();
        onDismissWildCard();
      } else if (e.code === 'Space' && canRoll && !pendingExitAction) {
        e.preventDefault();
        onRollDice();
      } else if (e.code === 'KeyM') {
        onToggleMute();
      } else if (e.code === 'KeyP') {
        onTogglePause();
      } else if (e.code === 'KeyH') {
        setHudCollapsed((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    canRoll,
    tapDismissReady,
    canLocalDismissWildCard,
    onDismissWildCard,
    onRollDice,
    onToggleMute,
    onTogglePause,
    pendingExitAction,
    settingsMenuOpen,
  ]);

  // Sorted podium standings for Victory modal & leader detection
  const standings = [...room.players].sort((a, b) => b.tile - a.tile);
  const winner = room.players.find((p) => p.id === room.winnerId);
  const maxTile = room.players.reduce((max, p) => Math.max(max, p.tile), 1);
  const hasLeader = room.phase !== 'lobby' && maxTile > 1;

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-2.5 sm:p-4">
      {tapDismissReady && canLocalDismissWildCard && (
        <button
          type="button"
          onClick={onDismissWildCard}
          aria-label="Tap anywhere to close wild card"
          className="fixed inset-0 z-30 pointer-events-auto bg-transparent cursor-pointer"
        />
      )}
      {/* Top Bar: Active Turn + Top-Left Leaderboard | Right Utility Controls */}
      <div className="flex flex-wrap sm:flex-nowrap items-start justify-between gap-2 sm:gap-3">
        <div className="flex flex-col items-start gap-2 min-w-0 max-w-full">
          <div className="pointer-events-auto bg-white/95 border border-slate-200 rounded-xl px-3 sm:px-4 py-2 sm:py-2.5 shadow-md flex items-center gap-2.5 sm:gap-4 max-w-full">
            <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
              <span
                className="w-3 h-3 sm:w-3.5 sm:h-3.5 rounded-full shrink-0"
                style={{ backgroundColor: activePlayer?.avatar.outfitColor ?? '#0EA5E9' }}
              />
              <div className="min-w-0">
                <div className="text-[10px] sm:text-[11px] font-semibold text-slate-500 truncate">
                  Turn <span className="font-mono-num">{room.turnNumber}</span> ·{' '}
                  <span className="uppercase">{room.settings.mode}</span> ·{' '}
                  <span>
                    {room.settings.randomWeather ? 'Random · ' : ''}
                    {MAP_THEME_OPTIONS.find((t) => t.id === room.settings.mapTheme)?.label ?? 'Summer'}
                  </span>
                  {room.spectators.length > 0 && (
                    <span className="ml-1.5 text-sky-700 font-bold">
                      · {room.spectators.length} Spectating
                    </span>
                  )}
                </div>
                <div className="text-xs sm:text-sm font-extrabold text-slate-900 truncate flex items-center gap-1.5">
                  {isSpectator && (
                    <span className="px-1.5 py-0.5 rounded bg-sky-600 text-white text-[10px] font-extrabold uppercase tracking-wide shrink-0 flex items-center gap-1">
                      <Eye className="w-3 h-3" />
                      Spectating
                    </span>
                  )}
                  {hasLeader && activePlayer && activePlayer.tile === maxTile && (
                    <Crown className="w-3.5 h-3.5 text-amber-500 shrink-0" aria-label="1st place leader" />
                  )}
                  <span className="truncate">
                    {isMyTurn ? 'Your Turn!' : `${activePlayer?.name ?? 'Player'}'s Turn`}
                  </span>
                </div>
              </div>
            </div>

            <span className="text-slate-200" aria-hidden="true">|</span>

            <div className="text-right shrink-0">
              <div className="text-[10px] font-semibold text-slate-500">Clock</div>
              <div
                className={`text-sm sm:text-base font-extrabold font-mono-num ${
                  secondsLeft <= 6 ? 'text-rose-600' : 'text-slate-900'
                }`}
              >
                {secondsLeft}s
              </div>
            </div>

            {room.eventLog[0] && (
              <>
                <span className="hidden md:inline text-slate-200" aria-hidden="true">|</span>
                <div className="hidden md:block max-w-xs truncate text-xs font-medium text-slate-700">
                  {room.eventLog[0]}
                </div>
              </>
            )}
          </div>

          {/* Top-Left Live 1 to 100 Race Leaderboard */}
          {!hudCollapsed && showLeaderboard && room.phase !== 'finished' && (
            <aside
              aria-label="1 to 100 Leaderboard"
              className="pointer-events-auto w-48 sm:w-56 bg-white/95 border border-slate-200 rounded-xl p-2 sm:p-2.5 shadow-md space-y-1 sm:space-y-1.5"
            >
              <div className="flex items-center justify-between text-[11px] font-extrabold text-slate-700 px-0.5">
                <span className="flex items-center gap-1">
                  <Trophy className="w-3.5 h-3.5 text-amber-500" />
                  1–100 Leaderboard
                </span>
                <span className="text-[10px] font-mono-num text-slate-500">GOAL 100</span>
              </div>
              <div className="space-y-1 max-h-52 overflow-y-auto pr-0.5">
                {standings.map((p, idx) => (
                  <div
                    key={p.id}
                    className={`rounded-lg px-2 py-1 border text-[11px] ${
                      p.id === playerId
                        ? 'bg-amber-50 border-amber-300'
                        : 'bg-slate-50/90 border-slate-200/80'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5 mb-0.5">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="font-mono-num font-bold text-slate-500 w-4 shrink-0">
                          {idx === 0 || (hasLeader && p.tile === maxTile) ? (
                            <Crown className="w-3 h-3 text-amber-500 inline" />
                          ) : (
                            `#${idx + 1}`
                          )}
                        </span>
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: p.avatar.outfitColor }}
                        />
                        <span className="font-bold text-slate-900 truncate">{p.name}</span>
                        {p.statusEffect === 'paralyzed' && (
                          <Zap
                            className="w-3 h-3 text-amber-500 shrink-0"
                            aria-label="Paralyzed"
                          />
                        )}
                        {p.statusEffect === 'frozen' && (
                          <Snowflake
                            className="w-3 h-3 text-sky-500 shrink-0"
                            aria-label="Frozen"
                          />
                        )}
                      </div>
                      <span className="font-mono-num font-extrabold text-slate-800 shrink-0">
                        {p.tile}/100
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${Math.max(2, Math.min(100, p.tile))}%`,
                          backgroundColor: p.avatar.outfitColor,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </aside>
          )}
        </div>

        {/* Consolidated Top-Right Settings Dropdown */}
        <div
          ref={settingsDropdownRef}
          className="pointer-events-auto relative shrink-0 ml-auto"
        >
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              setSettingsMenuOpen((v) => !v);
            }}
            aria-label="Match settings"
            aria-haspopup="menu"
            aria-expanded={settingsMenuOpen}
            data-testid="hud-settings-dropdown-btn"
            className="relative px-3 py-2.5 rounded-xl bg-white/95 hover:bg-white border border-slate-200 text-slate-800 flex items-center gap-1.5 shadow-md cursor-pointer"
          >
            <Settings className="w-4 h-4 text-slate-800" />
            <ChevronDown
              className={`w-3.5 h-3.5 text-slate-500 transition-transform ${
                settingsMenuOpen ? 'rotate-180' : ''
              }`}
            />
            {pendingSocialCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-extrabold font-mono-num">
                {pendingSocialCount}
              </span>
            )}
          </button>

          {settingsMenuOpen && (
            <div
              role="menu"
              aria-label="Match settings menu"
              data-testid="hud-settings-menu"
              className="absolute right-0 mt-2 w-60 bg-white/95 backdrop-blur-sm border border-slate-200 rounded-2xl shadow-2xl p-1.5 z-40 max-h-[calc(100vh-5rem)] overflow-y-auto space-y-0.5"
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setSettingsMenuOpen(false);
                  onTogglePause();
                }}
                className="w-full px-3 py-2 rounded-xl hover:bg-slate-100 text-slate-800 text-xs font-bold flex items-center justify-between gap-2 cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  {isPaused ? <Play className="w-4 h-4 text-amber-600" /> : <Pause className="w-4 h-4 text-slate-700" />}
                  <span>{isPaused ? 'Resume Match' : 'Pause Match'}</span>
                </span>
                <span className="text-[10px] font-semibold text-slate-400">P</span>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onToggleMute();
                }}
                className="w-full px-3 py-2 rounded-xl hover:bg-slate-100 text-slate-800 text-xs font-bold flex items-center justify-between gap-2 cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  {muted ? (
                    <VolumeX className="w-4 h-4 text-rose-600" />
                  ) : (
                    <Volume2 className="w-4 h-4 text-slate-700" />
                  )}
                  <span>Sound</span>
                </span>
                <span className="text-[11px] font-semibold text-slate-500">
                  {muted ? 'Muted' : 'On'}
                </span>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onCycleCamera();
                }}
                className="w-full px-3 py-2 rounded-xl hover:bg-slate-100 text-slate-800 text-xs font-bold flex items-center justify-between gap-2 cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <Camera className="w-4 h-4 text-sky-600" />
                  <span>Camera</span>
                </span>
                <span className="text-[11px] font-semibold text-slate-500 capitalize">
                  {cameraPreset === 'free' ? 'Still' : cameraPreset}
                </span>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setShowLeaderboard((v) => !v);
                }}
                className="w-full px-3 py-2 rounded-xl hover:bg-slate-100 text-slate-800 text-xs font-bold flex items-center justify-between gap-2 cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <ListOrdered className="w-4 h-4 text-amber-600" />
                  <span>1–100 Rank</span>
                </span>
                <span className="text-[11px] font-semibold text-slate-500">
                  {showLeaderboard ? 'Shown' : 'Hidden'}
                </span>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setHudCollapsed((v) => !v);
                }}
                className="w-full px-3 py-2 rounded-xl hover:bg-slate-100 text-slate-800 text-xs font-bold flex items-center justify-between gap-2 cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  {hudCollapsed ? (
                    <ChevronUp className="w-4 h-4 text-slate-700" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-700" />
                  )}
                  <span>HUD Panels</span>
                </span>
                <span className="text-[11px] font-semibold text-slate-500">
                  {hudCollapsed ? 'Hidden' : 'Shown'}
                </span>
              </button>

              <div className="my-1 border-t border-slate-200" />

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setSettingsMenuOpen(false);
                  onOpenFriends();
                }}
                className="w-full px-3 py-2 rounded-xl hover:bg-slate-100 text-slate-800 text-xs font-bold flex items-center justify-between gap-2 cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-sky-600" />
                  <span>Friends</span>
                </span>
                {pendingSocialCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-extrabold font-mono-num">
                    {pendingSocialCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setSettingsMenuOpen(false);
                  onOpenLeaderboard();
                }}
                className="w-full px-3 py-2 rounded-xl hover:bg-slate-100 text-slate-800 text-xs font-bold flex items-center gap-2 cursor-pointer"
              >
                <Trophy className="w-4 h-4 text-amber-500" />
                <span>Leaderboard</span>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setSettingsMenuOpen(false);
                  onOpenShop();
                }}
                className="w-full px-3 py-2 rounded-xl hover:bg-slate-100 text-slate-800 text-xs font-bold flex items-center gap-2 cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4 text-amber-600" />
                <span>Skin Shop</span>
              </button>

              <div className="my-1 border-t border-slate-200" />

              <button
                type="button"
                role="menuitem"
                data-testid="hud-leave-match-btn"
                onClick={() => requestExit('leave')}
                className="w-full px-3 py-2 rounded-xl hover:bg-rose-50 text-rose-700 text-xs font-bold flex items-center gap-2 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Leave Match</span>
              </button>

              <button
                type="button"
                role="menuitem"
                data-testid="hud-home-btn"
                onClick={() => requestExit('home')}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold flex items-center gap-2 cursor-pointer"
              >
                <Home className="w-4 h-4" />
                <span>Home</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Natural Disaster Alert Banner */}
      {room.phase === 'disaster' && room.activeDisaster && (
        <div
          data-testid="disaster-alert-banner"
          className="pointer-events-none mx-auto mt-2 bg-slate-950/95 border-2 border-amber-400 rounded-2xl px-5 py-3.5 shadow-2xl max-w-lg w-full text-white space-y-2"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-400/50 flex items-center justify-center shrink-0 text-amber-300">
              {room.activeDisaster.type === 'lightning_strike' ? (
                <Zap className="w-5 h-5" />
              ) : room.activeDisaster.type === 'tsunami' ? (
                <Waves className="w-5 h-5 text-sky-400" />
              ) : room.activeDisaster.type === 'tornado' ? (
                <Wind className="w-5 h-5 text-slate-200" />
              ) : room.activeDisaster.type === 'meteor_shower' ? (
                <Flame className="w-5 h-5 text-orange-400" />
              ) : room.activeDisaster.type === 'blizzard' ? (
                <Snowflake className="w-5 h-5 text-sky-300" />
              ) : (
                <Zap className="w-5 h-5 text-amber-400" />
              )}
            </div>
            <div>
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-amber-300">
                Natural Disaster!
              </div>
              <div className="text-lg font-extrabold leading-tight">{room.activeDisaster.name}</div>
              <div className="text-xs text-slate-200">{room.activeDisaster.description}</div>
            </div>
          </div>

          {room.activeDisaster.targetPlayerIds.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1 border-t border-slate-800">
              {room.activeDisaster.targetPlayerIds.map((pid) => {
                const targetPlayer = room.players.find((p) => p.id === pid);
                const moveInfo = room.activeDisaster?.playerMoves.find((m) => m.playerId === pid);
                const isParalyzed = room.activeDisaster?.paralyzedPlayerIds.includes(pid);
                const isFrozen = room.activeDisaster?.frozenPlayerIds.includes(pid);
                const isShielded = !moveInfo && !isParalyzed && !isFrozen;
                return (
                  <span
                    key={pid}
                    className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${
                      isShielded
                        ? 'bg-emerald-900/90 text-emerald-200 border border-emerald-500/50'
                        : isParalyzed
                        ? 'bg-amber-900/90 text-amber-200 border border-amber-400/60'
                        : isFrozen
                        ? 'bg-sky-900/90 text-sky-200 border border-sky-400/60'
                        : 'bg-rose-900/90 text-rose-100 border border-rose-500/50'
                    }`}
                  >
                    {targetPlayer?.name ?? 'Player'}:{' '}
                    {isShielded
                      ? 'Shield Blocked!'
                      : isParalyzed
                      ? '⚡ Paralyzed (Skip Roll)'
                      : isFrozen
                      ? `❄️ Frozen (${moveInfo ? `${moveInfo.fromTile}→${moveInfo.toTile}` : 'Skip Roll'})`
                      : moveInfo
                      ? `${moveInfo.fromTile} → ${moveInfo.toTile}`
                      : 'Hit!'}
                  </span>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Tile 100 Treasure Chest & Fireworks Showcase Banner */}
      {room.phase === 'finished' && winner && !showVictoryModal && (
        <div className="pointer-events-auto mx-auto mt-2 bg-slate-950/95 border-2 border-amber-400 rounded-2xl px-5 py-3 shadow-2xl flex flex-wrap items-center gap-4 text-white">
          <Trophy className="w-6 h-6 text-amber-400 shrink-0" />
          <div>
            <div className="text-base font-extrabold text-amber-300 flex items-center gap-2">
              <span>{winner.name} Reached Tile 100!</span>
              <span className="inline-flex items-center gap-1 bg-amber-400 text-slate-950 px-2 py-0.5 rounded-full text-xs font-extrabold font-mono-num">
                <Coins className="w-3.5 h-3.5" />
                +{WIN_CHEST_COINS.toLocaleString()} COINS
              </span>
            </div>
            <div className="text-xs text-slate-200">
              {winner.id === playerId
                ? `Treasure Chest opened! +${WIN_CHEST_COINS.toLocaleString()} Coins added to your wallet · `
                : 'Treasure Chest opened with fireworks! '}
              Results in <span className="font-mono-num font-bold">{celebrationLeft}s</span>
            </div>
          </div>
          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={() => setShowVictoryModal(true)}
              className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs cursor-pointer"
            >
              Show Results
            </button>
            <button
              type="button"
              onClick={onLeaveMatch}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs cursor-pointer"
            >
              Leave Lobby
            </button>
          </div>
        </div>
      )}

      {/* Center Overlays for Special Card Choices — only 3D cards shown while picking! */}
      {room.phase === 'wild_card' && room.wildCardSession && (() => {
        const picker = room.players.find((p) => p.id === room.wildCardSession?.playerId);
        const revealed = room.wildCardSession.revealedCard;
        const isFirstPlaceSwap =
          revealed?.id === 'player_swap' &&
          picker !== undefined &&
          !room.players.some((o) => o.id !== picker.id && o.tile > picker.tile);

        return (
          <div className="pointer-events-none mx-auto mt-auto mb-20 sm:mb-28 px-2 flex flex-col items-center gap-2.5">
            {revealed ? (
              <div
                className={`pointer-events-none px-4 sm:px-6 py-3 sm:py-4 rounded-2xl border-2 shadow-2xl text-center max-w-sm sm:max-w-md ${
                  room.wildCardSession.blockedByShield || revealed.polarity === 'good'
                    ? 'bg-emerald-950/95 border-amber-400 text-white'
                    : 'bg-rose-950/95 border-rose-400 text-white'
                }`}
              >
                <div className="text-[11px] sm:text-xs font-mono-num font-bold text-amber-300 mb-0.5">
                  {room.wildCardSession.blockedByShield
                    ? 'GOLDEN SHIELD DEFLECTED!'
                    : isFirstPlaceSwap
                    ? '1ST PLACE BONUS · EXTRA ROLL!'
                    : revealed.polarity === 'good'
                    ? 'GOOD WILD CARD'
                    : 'BAD WILD CARD'}
                </div>
                <div className="text-lg sm:text-xl font-extrabold mb-0.5">{revealed.name}</div>
                <div className="text-xs sm:text-sm text-white/95">
                  {room.wildCardSession.blockedByShield
                    ? 'Negative effect blocked by Golden Shield!'
                    : isFirstPlaceSwap
                    ? picker.id === playerId
                      ? "You're in 1st place! Granted an Extra Roll instead of swapping."
                      : `${picker.name} is in 1st place! Granted an Extra Roll instead of swapping.`
                    : revealed.description}
                </div>
                {canLocalDismissWildCard && (
                  <div className="mt-1.5 text-[11px] font-bold text-amber-300/95">
                    Tap anywhere to continue
                  </div>
                )}
              </div>
            ) : room.wildCardSession.playerId === playerId ? (
              <div className="pointer-events-none bg-slate-950/85 border border-amber-400/50 rounded-full px-4 py-1.5 text-amber-300 text-xs font-bold shadow-lg">
                Tap any 3D card above to reveal
              </div>
            ) : (
              <div className="pointer-events-none bg-slate-950/85 border border-slate-700 rounded-xl px-5 py-2 text-white text-xs font-semibold">
                {picker?.name} is choosing a Wild Card...
              </div>
            )}
          </div>
        );
      })()}

      {room.phase === 'double_dice' && room.doubleDiceSession && (
        <div className="pointer-events-auto mx-auto my-auto bg-white border border-slate-200 rounded-2xl p-6 shadow-2xl max-w-sm w-full text-center">
          <h3 className="text-lg font-extrabold text-slate-900 mb-1">Double Dice!</h3>
          {room.doubleDiceSession.playerId === playerId ? (
            <>
              <p className="text-xs text-slate-600 mb-4">Choose which dice result to move:</p>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => onPickDoubleDice('A')}
                  className="py-4 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-extrabold text-2xl font-mono-num cursor-pointer"
                >
                  {room.doubleDiceSession.rollA}
                </button>
                <button
                  type="button"
                  onClick={() => onPickDoubleDice('B')}
                  className="py-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-2xl font-mono-num cursor-pointer"
                >
                  {room.doubleDiceSession.rollB}
                </button>
              </div>
            </>
          ) : (
            <p className="text-sm text-slate-700">
              Waiting for {activePlayer?.name} to choose between {room.doubleDiceSession.rollA} and{' '}
              {room.doubleDiceSession.rollB}...
            </p>
          )}
        </div>
      )}

      {room.phase === 'swap_target' && room.swapTargetSession && (
        <div className="pointer-events-auto mx-auto my-auto bg-white border border-slate-200 rounded-2xl p-6 shadow-2xl max-w-md w-full">
          <h3 className="text-lg font-extrabold text-slate-900 mb-1">Player Swap</h3>
          {room.swapTargetSession.playerId === playerId ? (
            <>
              <p className="text-xs text-slate-600 mb-3">Choose a player to trade board positions with:</p>
              <div className="space-y-1.5 max-h-60 overflow-y-auto">
                {room.players
                  .filter((p) => p.id !== playerId)
                  .map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => onPickSwapTarget(p.id)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 hover:border-sky-500 hover:bg-sky-50 flex items-center justify-between text-sm font-bold text-slate-900 cursor-pointer"
                    >
                      <span>{p.name}</span>
                      <span className="font-mono-num text-sky-700">Tile {p.tile}</span>
                    </button>
                  ))}
              </div>
            </>
          ) : (
            <p className="text-sm text-slate-700">
              {activePlayer?.name} is picking someone to swap positions with...
            </p>
          )}
        </div>
      )}

      {/* Bottom Unified Dock */}
      {!hudCollapsed && room.phase !== 'finished' && (
        <div className="pointer-events-auto w-full max-w-6xl mx-auto space-y-2">
          {showChat && (
            <div className="bg-white/95 border border-slate-200 rounded-xl p-3 shadow-lg max-w-sm ml-auto">
              <div className="h-24 overflow-y-auto text-xs space-y-1 mb-2">
                {room.chat.length === 0 ? (
                  <div className="text-slate-400">No chat messages yet.</div>
                ) : (
                  room.chat.slice(-8).map((c) => (
                    <div key={c.id}>
                      <span className="font-bold" style={{ color: c.color }}>
                        {c.playerName}:
                      </span>{' '}
                      <span className="text-slate-800">{c.text}</span>
                    </div>
                  ))
                )}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (chatText.trim()) {
                    onSendChat(chatText);
                    setChatText('');
                  }
                }}
                className="flex gap-1.5"
              >
                <input
                  type="text"
                  maxLength={140}
                  value={chatText}
                  onChange={(e) => setChatText(e.target.value)}
                  placeholder="Message..."
                  aria-label="Match chat input"
                  className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs"
                />
                <button
                  type="submit"
                  aria-label="Send match chat"
                  className="px-3 py-1.5 rounded-lg bg-slate-900 text-white cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>
            </div>
          )}

          <div className="bg-white/95 border border-slate-200 rounded-2xl px-3 sm:px-4 py-2.5 sm:py-3 shadow-xl flex flex-wrap lg:flex-nowrap items-center justify-between gap-2.5 sm:gap-3">
            {/* All up to 10 Players Compact Strip */}
            <div className="flex flex-nowrap lg:flex-wrap items-center gap-1.5 flex-1 min-w-0 overflow-x-auto pb-0.5 lg:pb-0">
              {room.players.map((p, idx) => {
                const isTurn = idx === room.currentTurnIndex;
                const isLeader = hasLeader && p.tile === maxTile;
                return (
                  <div
                    key={p.id}
                    className={`shrink-0 px-2.5 py-1 rounded-lg border text-xs flex items-center gap-1.5 ${
                      isTurn
                        ? 'bg-slate-900 text-white border-amber-400'
                        : isLeader
                        ? 'bg-amber-50 text-slate-900 border-amber-300'
                        : 'bg-slate-50 text-slate-800 border-slate-200'
                    }`}
                  >
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: p.avatar.outfitColor }}
                    />
                    {isLeader && (
                      <Crown className="w-3 h-3 text-amber-500 shrink-0" aria-label="1st place leader" />
                    )}
                    <span className="font-semibold truncate max-w-[76px]">{p.name}</span>
                    <span
                      className={`font-mono-num font-bold ${
                        isTurn ? 'text-amber-300' : 'text-slate-600'
                      }`}
                    >
                      {p.tile}
                    </span>
                    {(p.goldenShields > 0 || p.snakeShields > 0) && (
                      <Shield className="w-3 h-3 text-emerald-500 shrink-0" />
                    )}
                    {p.statusEffect === 'paralyzed' && (
                      <Zap className="w-3 h-3 text-amber-500 shrink-0" />
                    )}
                    {p.statusEffect === 'frozen' && (
                      <Snowflake className="w-3 h-3 text-sky-500 shrink-0" />
                    )}
                    {!p.connected && !p.isBot && (
                      <EyeOff className="w-3 h-3 text-rose-500 shrink-0" />
                    )}
                  </div>
                );
              })}
            </div>

            {/* Emotes + Chat + Primary ROLL DICE CTA */}
            <div className="flex items-center gap-2 shrink-0">
              <div className="hidden sm:flex items-center gap-1">
                {(['wave', 'cheer', 'laugh', 'flex'] as EmoteType[]).map((em) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => onSendEmote(em)}
                    className="px-2 py-1.5 rounded-lg bg-slate-100 hover:bg-amber-100 text-slate-800 text-[11px] font-bold capitalize cursor-pointer"
                  >
                    {em}
                  </button>
                ))}
              </div>

              <button
                type="button"
                aria-label="Toggle match chat"
                onClick={() => setShowChat((v) => !v)}
                className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 cursor-pointer"
              >
                <MessageSquare className="w-4 h-4" />
              </button>

              {isSpectator ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onToggleQueueNext(!queuedForNext)}
                    data-testid="queue-next-match-btn"
                    className={`px-3.5 py-2.5 rounded-xl font-extrabold text-xs sm:text-sm flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                      queuedForNext
                        ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                        : 'bg-sky-600 hover:bg-sky-500 text-white'
                    }`}
                  >
                    <Eye className="w-4 h-4" />
                    {queuedForNext ? 'Joined Next Lobby ✓' : 'Join Next Match'}
                  </button>
                  <button
                    type="button"
                    onClick={() => requestExit('leave')}
                    aria-label="Leave spectate"
                    className="px-3 py-2.5 rounded-xl bg-slate-200 hover:bg-rose-100 text-slate-800 hover:text-rose-700 font-bold text-xs flex items-center gap-1 cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    <span className="hidden sm:inline">Exit</span>
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={!canRoll}
                  onClick={onRollDice}
                  data-testid="roll-dice-btn"
                  className={`px-5 py-2.5 rounded-xl font-extrabold text-sm flex items-center gap-2 transition-colors whitespace-nowrap ${
                    canRoll
                      ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-sm cursor-pointer'
                      : 'bg-slate-200 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  <Dices className="w-4 h-4" />
                  {canRoll
                    ? 'ROLL DICE'
                    : room.phase === 'disaster'
                    ? 'Disaster!'
                    : room.phase === 'moving'
                    ? 'Moving...'
                    : `${activePlayer?.name ?? 'Wait'}'s Turn`}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Pause Modal */}
      {isPaused && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Game Paused"
          className="fixed inset-0 z-40 bg-slate-950/70 pointer-events-auto flex items-center justify-center p-4"
        >
          <div className="bg-white border border-slate-200 rounded-2xl p-6 max-w-sm w-full shadow-2xl space-y-4 text-center">
            <h2 className="text-2xl font-extrabold text-slate-900">Match Paused</h2>
            <p className="text-xs text-slate-500">
              Room {room.code} · {room.players.length} Players
            </p>
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={onTogglePause}
                className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                Resume Match
              </button>
              <button
                type="button"
                onClick={onOpenShop}
                className="w-full py-2.5 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-950 border border-amber-300 font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4" />
                Skin Shop
              </button>
              <button
                type="button"
                onClick={() => requestExit('leave')}
                className="w-full py-2.5 rounded-xl bg-slate-100 hover:bg-rose-50 text-slate-800 hover:text-rose-700 font-bold text-sm cursor-pointer"
              >
                Leave Match
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Leave Game Warning Confirmation Dialog */}
      {pendingExitAction && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Leave Game Confirmation"
          data-testid="leave-game-warning-modal"
          className="fixed inset-0 z-50 bg-slate-950/75 pointer-events-auto flex items-center justify-center p-4"
        >
          <div className="bg-white border border-slate-200 rounded-2xl p-6 max-w-sm w-full shadow-2xl space-y-4 text-center">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-amber-100 text-amber-600 mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-xl font-extrabold text-slate-900">
                Are you sure you want to leave the game?
              </h2>
              <p className="text-xs text-slate-600">
                Your current match progress in this room will end if you return to the{' '}
                {pendingExitAction === 'home' ? 'home screen' : 'lobby finder'} now.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                data-testid="cancel-leave-game-btn"
                onClick={() => setPendingExitAction(null)}
                className="py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 font-bold text-sm cursor-pointer"
              >
                Stay in Game
              </button>
              <button
                type="button"
                data-testid="confirm-leave-game-btn"
                onClick={confirmPendingExit}
                className="py-2.5 px-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-extrabold text-sm cursor-pointer"
              >
                Yes, Leave Game
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Victory Modal (appears after 6s celebration showcase) */}
      {room.phase === 'finished' && winner && showVictoryModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Match Complete"
          className="fixed inset-0 z-40 bg-slate-950/65 pointer-events-auto flex items-center justify-center p-4"
        >
          <div className="bg-white border border-slate-200 rounded-2xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="text-center">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-amber-100 text-amber-600 mb-2">
                <Trophy className="w-6 h-6" />
              </div>
              <h2 className="text-2xl font-extrabold text-slate-900">{winner.name} Wins!</h2>
              {winner.id === playerId && (
                <div className="inline-flex items-center gap-1.5 mt-1.5 px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-extrabold font-mono-num">
                  <Coins className="w-3.5 h-3.5" />
                  Treasure Chest Reward: +{WIN_CHEST_COINS.toLocaleString()} Coins
                </div>
              )}
              <p className="text-xs text-slate-600 mt-1">
                1–100 Final Leaderboard · {room.turnNumber} turns ·{' '}
                <span className="uppercase font-bold">{room.settings.mode}</span> Mode
              </p>
            </div>

            <div className="max-h-60 overflow-y-auto space-y-2 border border-slate-200 rounded-xl p-3 bg-slate-50/60">
              {standings.map((p, idx) => (
                <div key={p.id} className="space-y-1 text-xs">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-mono-num font-bold text-slate-500 w-5">#{idx + 1}</span>
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: p.avatar.outfitColor }}
                      />
                      <span className="font-bold text-slate-900">{p.name}</span>
                    </div>
                    <span className="font-mono-num font-bold text-slate-800">{p.tile} / 100</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.max(2, Math.min(100, p.tile))}%`,
                        backgroundColor: p.avatar.outfitColor,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-3 gap-2">
              {isHost ? (
                <button
                  type="button"
                  data-start="true"
                  onClick={onPlayAgain}
                  className="py-2.5 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs sm:text-sm flex items-center justify-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4 shrink-0" />
                  <span>Play Again</span>
                </button>
              ) : (
                <div className="py-2.5 px-2 rounded-xl bg-slate-100 text-slate-500 text-xs font-semibold flex items-center justify-center text-center">
                  Host restarts
                </div>
              )}
              <button
                type="button"
                onClick={onOpenShop}
                className="py-2.5 px-3 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-950 border border-amber-300 font-extrabold text-xs sm:text-sm flex items-center justify-center gap-1 cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4 shrink-0" />
                <span>Shop</span>
              </button>
              <button
                type="button"
                onClick={onLeaveMatch}
                className="py-2.5 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs sm:text-sm cursor-pointer"
              >
                Leave Lobby
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
