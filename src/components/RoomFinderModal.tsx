import { useEffect, useState } from 'react';
import {
  Bot,
  Eye,
  Globe,
  Home,
  KeyRound,
  Palette,
  Plus,
  RefreshCw,
  ShoppingBag,
  Shuffle,
  Trophy,
  Users,
} from 'lucide-react';
import type { GameMode, MapTheme, PublicRoomListing, RoomSettings } from '../game/types';
import { MAP_THEME_OPTIONS } from './TitleScreen';

interface RoomFinderModalProps {
  playerName: string;
  mapTheme: MapTheme;
  randomWeather: boolean;
  onMapThemeChange: (theme: MapTheme) => void;
  onRandomWeatherChange: (enabled: boolean) => void;
  publicRooms: PublicRoomListing[];
  errorMsg: string | null;
  onClearError: () => void;
  onRefreshRooms: () => void;
  onCreateRoom: (settings: RoomSettings) => void;
  onJoinRoom: (code: string) => void;
  onSpectateRoom: (code: string) => void;
  onQuickMatch: (mode: GameMode, mapTheme: MapTheme, randomWeather: boolean) => void;
  onStartAIPractice: (
    mode: GameMode,
    botCount: number,
    mapTheme: MapTheme,
    randomWeather: boolean
  ) => void;
  onOpenCustomizer: () => void;
  onOpenShop: () => void;
  onOpenLeaderboard: () => void;
  onOpenFriends: () => void;
  pendingSocialCount?: number;
  onBackToTitle: () => void;
}

export function RoomFinderModal({
  playerName,
  mapTheme,
  randomWeather,
  onMapThemeChange,
  onRandomWeatherChange,
  publicRooms,
  errorMsg,
  onClearError,
  onRefreshRooms,
  onCreateRoom,
  onJoinRoom,
  onSpectateRoom,
  onQuickMatch,
  onStartAIPractice,
  onOpenCustomizer,
  onOpenShop,
  onOpenLeaderboard,
  onOpenFriends,
  pendingSocialCount = 0,
  onBackToTitle,
}: RoomFinderModalProps) {
  const [joinCode, setJoinCode] = useState('');
  const [mode, setMode] = useState<GameMode>('wild');
  const [maxPlayers, setMaxPlayers] = useState(10);
  const [turnTimeoutSec, setTurnTimeoutSec] = useState(25);
  const [isPrivate, setIsPrivate] = useState(true);
  const [aiBotCount, setAiBotCount] = useState(3);

  useEffect(() => {
    onRefreshRooms();
  }, [onRefreshRooms]);

  return (
    <div className="fixed inset-0 z-30 bg-slate-950/45 md:bg-transparent md:pointer-events-none flex items-center justify-center md:justify-start p-2.5 sm:p-4 md:p-6 lg:p-8 overflow-y-auto">
      <div className="pointer-events-auto bg-white/95 border border-slate-200 rounded-2xl w-full md:w-[375px] lg:w-[460px] xl:w-[500px] shadow-2xl overflow-hidden my-auto max-h-[92dvh] flex flex-col">
        {/* Top Header */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 px-4 py-3 sm:px-5 sm:py-3.5 border-b border-slate-200 bg-slate-50 shrink-0">
          <div className="min-w-0">
            <h1 className="text-lg sm:text-xl font-bold text-slate-900 truncate">Multiplayer Hub</h1>
            <p className="text-xs text-slate-600 truncate">
              Playing as <strong className="text-slate-900">{playerName}</strong> · Up to 10 players
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={onOpenLeaderboard}
              className="px-3 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-900 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Trophy className="w-4 h-4 text-amber-500" />
              Leaderboard
            </button>
            <button
              type="button"
              onClick={onOpenFriends}
              className="px-3 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-900 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Users className="w-4 h-4 text-sky-600" />
              Friends
              {pendingSocialCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-extrabold font-mono-num">
                  {pendingSocialCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={onOpenShop}
              className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              Shop
            </button>
            <button
              type="button"
              onClick={onOpenCustomizer}
              className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-900 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Palette className="w-4 h-4 text-violet-600" />
              Customize Avatar
            </button>
            <button
              type="button"
              onClick={onBackToTitle}
              data-testid="roomfinder-home-btn"
              className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-sm cursor-pointer"
            >
              <Home className="w-4 h-4" />
              Home
            </button>
          </div>
        </div>

        {errorMsg && (
          <div className="mx-6 mt-4 px-4 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-center justify-between">
            <span>{errorMsg}</span>
            <button
              type="button"
              onClick={onClearError}
              className="text-xs font-bold text-rose-700 hover:underline cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* Create Room & AI Practice */}
          <div className="space-y-4">
            <div className="border border-slate-200 rounded-xl p-4 space-y-3.5">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Plus className="w-4 h-4 text-amber-500" />
                  Create Room
                </h2>
                <span className="text-xs text-slate-500 font-medium">Host controls</span>
              </div>

              <div>
                <div className="text-xs font-semibold text-slate-600 mb-1.5">Map &amp; Weather</div>
                <div className="grid grid-cols-4 sm:grid-cols-7 gap-1">
                  <button
                    type="button"
                    onClick={() => onRandomWeatherChange(true)}
                    className={`py-1.5 px-1 rounded-lg text-[10px] font-bold flex flex-col items-center gap-0.5 border cursor-pointer ${
                      randomWeather
                        ? 'bg-sky-700 text-white border-sky-700'
                        : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
                    }`}
                  >
                    <Shuffle className="w-3.5 h-3.5" />
                    <span>Random</span>
                  </button>
                  {MAP_THEME_OPTIONS.map(({ id, label, Icon }) => {
                    const active = !randomWeather && mapTheme === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => {
                          onRandomWeatherChange(false);
                          onMapThemeChange(id);
                        }}
                        className={`py-1.5 px-1 rounded-lg text-[10px] font-bold flex flex-col items-center gap-0.5 border cursor-pointer ${
                          active
                            ? 'bg-slate-900 text-amber-300 border-slate-900'
                            : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        <span>{label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="text-xs font-semibold text-slate-600 mb-1.5">Game Mode</div>
                <div className="grid grid-cols-3 gap-1.5 bg-slate-100 p-1 rounded-lg">
                  {(
                    [
                      { id: 'classic', label: 'Classic' },
                      { id: 'wild', label: 'Wild' },
                      { id: 'chaos', label: 'Chaos' },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setMode(m.id)}
                      className={`py-1.5 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                        mode === m.id
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  {mode === 'classic'
                    ? 'Traditional 100-tile Snakes & Ladders (randomized every match).'
                    : mode === 'wild'
                    ? '10 random Wild Card tiles spawn 3 floating 3D cards with mixed effects.'
                    : '18 random Wild Card tiles with higher odds of swaps, traps, and curses.'}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="max-players-select" className="block text-xs font-semibold text-slate-600 mb-1">
                    Max Players
                  </label>
                  <select
                    id="max-players-select"
                    value={maxPlayers}
                    onChange={(e) => setMaxPlayers(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold bg-white"
                  >
                    {[2, 4, 6, 8, 10].map((n) => (
                      <option key={n} value={n}>
                        {n} Players
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="timeout-select" className="block text-xs font-semibold text-slate-600 mb-1">
                    Turn Timeout
                  </label>
                  <select
                    id="timeout-select"
                    value={turnTimeoutSec}
                    onChange={(e) => setTurnTimeoutSec(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold bg-white"
                  >
                    <option value={15}>15 seconds</option>
                    <option value={25}>25 seconds</option>
                    <option value={45}>45 seconds</option>
                    <option value={60}>60 seconds</option>
                  </select>
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isPrivate}
                  onChange={(e) => setIsPrivate(e.target.checked)}
                  className="rounded border-slate-300"
                />
                Private Room (invite friends via 6-letter code)
              </label>

              <button
                type="button"
                onClick={() =>
                  onCreateRoom({
                    mode,
                    mapTheme,
                    randomWeather,
                    isPrivate,
                    maxPlayers,
                    turnTimeoutSec,
                  })
                }
                className="w-full py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm transition-colors cursor-pointer"
              >
                Create {isPrivate ? 'Private' : 'Public'} Room
              </button>
            </div>

            {/* AI Practice */}
            <div className="border border-slate-200 rounded-xl p-4 space-y-3">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Bot className="w-4 h-4 text-sky-600" />
                AI Practice Match
              </h2>
              <div className="flex items-center justify-between gap-3">
                <label htmlFor="ai-bots-select" className="text-xs font-semibold text-slate-600">
                  AI Opponents (1–9)
                </label>
                <select
                  id="ai-bots-select"
                  value={aiBotCount}
                  onChange={(e) => setAiBotCount(Number(e.target.value))}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold bg-white"
                >
                  {[1, 2, 3, 5, 7, 9].map((n) => (
                    <option key={n} value={n}>
                      {n} Bot{n > 1 ? 's' : ''} ({n + 1} total)
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                onClick={() => onStartAIPractice(mode, aiBotCount, mapTheme, randomWeather)}
                className="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm transition-colors cursor-pointer"
              >
                Launch AI Practice ({mode.toUpperCase()} ·{' '}
                {randomWeather
                  ? 'Random Weather'
                  : MAP_THEME_OPTIONS.find((t) => t.id === mapTheme)?.label}
                )
              </button>
            </div>
          </div>

          {/* Join by Code & Public Matchmaking */}
          <div className="space-y-4">
            <div className="border border-slate-200 rounded-xl p-4 space-y-3">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-emerald-600" />
                Join by Room Code
              </h2>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (joinCode.trim().length >= 4) {
                    onJoinRoom(joinCode.trim().toUpperCase());
                  }
                }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  maxLength={6}
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  placeholder="ENTER CODE (e.g. K7M2XP)"
                  aria-label="Room invitation code"
                  className="flex-1 min-w-0 px-3 sm:px-3.5 py-2 rounded-xl border border-slate-300 font-mono-num uppercase text-sm font-bold tracking-wider"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm cursor-pointer"
                >
                  Join
                </button>
              </form>
            </div>

            <div className="border border-slate-200 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Globe className="w-4 h-4 text-sky-600" />
                  Public Matchmaking
                </h2>
                <button
                  type="button"
                  onClick={onRefreshRooms}
                  aria-label="Refresh public rooms"
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => onQuickMatch(mode, mapTheme, randomWeather)}
                className="w-full py-2.5 px-4 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-sm transition-colors cursor-pointer"
              >
                Quick Match ({mode.toUpperCase()})
              </button>

              <div className="max-h-48 overflow-y-auto divide-y divide-slate-100 border-t border-slate-100 pt-2">
                {publicRooms.length === 0 ? (
                  <p className="text-xs text-slate-500 py-4 text-center">
                    No open or live public rooms yet. Click Quick Match to open one!
                  </p>
                ) : (
                  publicRooms.map((r) => (
                    <div key={r.code} className="py-2.5 flex items-center justify-between gap-2">
                      <div>
                        <div className="text-sm font-bold text-slate-900 font-mono-num flex items-center gap-1.5">
                          <span>
                            {r.code} · {r.hostName}
                          </span>
                          <span
                            className={`text-[10px] font-sans font-extrabold px-1.5 py-0.5 rounded ${
                              r.phase === 'lobby'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {r.phase === 'lobby' ? 'LOBBY' : 'LIVE'}
                          </span>
                        </div>
                        <div className="text-xs text-slate-500 flex items-center gap-2">
                          <span className="uppercase">{r.mode}</span>
                          <span aria-hidden="true">·</span>
                          <span className="flex items-center gap-1 font-mono-num">
                            <Users className="w-3 h-3" />
                            {r.playerCount}/{r.maxPlayers}
                          </span>
                          {r.spectatorCount > 0 && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="flex items-center gap-1 font-mono-num text-sky-700">
                                <Eye className="w-3 h-3" />
                                {r.spectatorCount}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {r.phase === 'lobby' && r.playerCount < r.maxPlayers && (
                          <button
                            type="button"
                            onClick={() => onJoinRoom(r.code)}
                            className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
                          >
                            Join
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onSpectateRoom(r.code)}
                          className="px-2.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Spectate
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
