import { useEffect } from 'react';
import {
  Palette,
  Play,
  Bot,
  UserCheck,
  LogOut,
  Coins,
  ShoppingBag,
  Sun,
  Snowflake,
  Leaf,
  CloudRain,
  CloudLightning,
  Flower2,
  Shuffle,
  AlertCircle,
  X,
  Trophy,
  Users,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type { MapTheme } from '../game/types';

export const MAP_THEME_OPTIONS: Array<{
  id: MapTheme;
  label: string;
  Icon: typeof Sun;
}> = [
  { id: 'spring', label: 'Spring', Icon: Flower2 },
  { id: 'summer', label: 'Summer', Icon: Sun },
  { id: 'fall', label: 'Fall', Icon: Leaf },
  { id: 'snow', label: 'Snow', Icon: Snowflake },
  { id: 'rain', label: 'Raining', Icon: CloudRain },
  { id: 'storm', label: 'Storm', Icon: CloudLightning },
];

interface TitleScreenProps {
  playerName: string;
  coins: number;
  mapTheme: MapTheme;
  randomWeather: boolean;
  onMapThemeChange: (theme: MapTheme) => void;
  onRandomWeatherChange: (enabled: boolean) => void;
  onNameChange: (name: string) => void;
  user: User | null;
  signingIn?: boolean;
  authError?: string | null;
  onDismissAuthError?: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
  onEnterLobby: () => void;
  onQuickAIPractice: () => void;
  onOpenCustomizer: () => void;
  onOpenShop: () => void;
  onOpenLeaderboard: () => void;
  onOpenFriends: () => void;
  pendingSocialCount?: number;
}

export function TitleScreen({
  playerName,
  coins,
  mapTheme,
  randomWeather,
  onMapThemeChange,
  onRandomWeatherChange,
  onNameChange,
  user,
  signingIn = false,
  authError = null,
  onDismissAuthError,
  onSignIn,
  onSignOut,
  onEnterLobby,
  onQuickAIPractice,
  onOpenCustomizer,
  onOpenShop,
  onOpenLeaderboard,
  onOpenFriends,
  pendingSocialCount = 0,
}: TitleScreenProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && target.tagName === 'INPUT') return;
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        onEnterLobby();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onEnterLobby]);

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-6 md:p-10">
      {/* Top right coin wallet, Shop button & account link */}
      <div className="flex flex-col items-end gap-2 pointer-events-auto">
        <div className="flex flex-wrap justify-end items-center gap-2">
          <button
            type="button"
            onClick={onOpenLeaderboard}
            data-testid="title-leaderboard-btn"
            className="flex items-center gap-1.5 bg-white/95 hover:bg-white text-slate-900 border border-slate-200 rounded-xl px-3.5 py-2 text-sm font-bold shadow-sm transition-colors cursor-pointer"
          >
            <Trophy className="w-4 h-4 text-amber-500" />
            Leaderboard
          </button>
          <button
            type="button"
            onClick={onOpenFriends}
            data-testid="title-friends-btn"
            className="relative flex items-center gap-1.5 bg-white/95 hover:bg-white text-slate-900 border border-slate-200 rounded-xl px-3.5 py-2 text-sm font-bold shadow-sm transition-colors cursor-pointer"
          >
            <Users className="w-4 h-4 text-sky-600" />
            Friends
            {pendingSocialCount > 0 && (
              <span className="ml-0.5 px-1.5 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-extrabold font-mono-num">
                {pendingSocialCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={onOpenShop}
            data-testid="title-shop-btn"
            className="flex items-center gap-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl px-4 py-2 text-sm font-extrabold shadow-sm transition-colors cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4" />
            Shop
          </button>
          <div className="flex items-center gap-1.5 bg-amber-100/95 border border-amber-300 rounded-xl px-3.5 py-2 text-amber-900 text-sm font-extrabold font-mono-num shadow-sm">
            <Coins className="w-4 h-4 text-amber-600" />
            {coins.toLocaleString()} Coins
          </div>
          {user ? (
            <div className="flex items-center gap-3 bg-white/95 border border-slate-200 rounded-xl px-4 py-2 shadow-sm">
              <UserCheck className="w-4 h-4 text-emerald-600" />
              <span className="text-sm font-semibold text-slate-900">{user.displayName || playerName}</span>
              <span className="text-slate-300" aria-hidden="true">·</span>
              <button
                type="button"
                onClick={onSignOut}
                className="text-xs font-semibold text-slate-600 hover:text-rose-600 flex items-center gap-1 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign out
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              disabled={signingIn}
              className="bg-white/95 hover:bg-white disabled:opacity-60 text-slate-900 border border-slate-200 rounded-xl px-4 py-2 text-sm font-semibold shadow-sm transition-colors cursor-pointer"
            >
              {signingIn ? 'Signing in...' : 'Sign in with Google to save avatar'}
            </button>
          )}
        </div>
        {authError && (
          <div
            role="alert"
            className="max-w-md flex items-start gap-2.5 bg-rose-50/95 border border-rose-200 text-rose-900 rounded-xl px-3.5 py-2.5 text-xs font-medium shadow-md"
          >
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <p className="flex-1 leading-relaxed">{authError}</p>
            {onDismissAuthError && (
              <button
                type="button"
                onClick={onDismissAuthError}
                aria-label="Dismiss sign-in message"
                className="text-rose-500 hover:text-rose-800 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Left-third Title Lockup & Actions over negative space */}
      <div className="max-w-md bg-white/95 border border-slate-200 rounded-2xl p-6 md:p-7 shadow-xl pointer-events-auto">
        <div className="mb-4 rounded-xl overflow-hidden bg-[#0E1622] border border-slate-800/80 shadow-md">
          <img
            src="/assets/aistudio/image_2f2dee65.png"
            alt="Snakes & Ladders: Wild Edition"
            className="w-full h-auto block select-none"
            draggable={false}
          />
        </div>

        <div className="mb-3.5">
          <label htmlFor="player-name-input" className="block text-xs font-semibold text-slate-600 mb-1">
            Player Name
          </label>
          <input
            id="player-name-input"
            type="text"
            maxLength={24}
            value={playerName}
            onChange={(e) => onNameChange(e.target.value)}
            placeholder="Enter your name"
            className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-slate-50 text-slate-900 font-semibold text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
          />
        </div>

        {/* Random + 6 Seasonal & Weather Maps Selector */}
        <div className="mb-4">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-600 mb-1.5">
            <span>Island Weather &amp; Map</span>
            {randomWeather && <span className="text-[11px] font-bold text-sky-700">Random Active</span>}
          </div>
          <div className="grid grid-cols-4 sm:grid-cols-7 gap-1">
            <button
              type="button"
              onClick={() => onRandomWeatherChange(true)}
              data-testid="weather-random-btn"
              className={`py-1.5 px-1 rounded-lg text-[10px] font-bold flex flex-col items-center gap-0.5 border transition-colors cursor-pointer ${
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
                  data-testid={`weather-${id}-btn`}
                  onClick={() => {
                    onRandomWeatherChange(false);
                    onMapThemeChange(id);
                  }}
                  className={`py-1.5 px-1 rounded-lg text-[10px] font-bold flex flex-col items-center gap-0.5 border transition-colors cursor-pointer ${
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

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            data-start="true"
            onClick={onEnterLobby}
            className="w-full py-3 px-5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-base flex items-center justify-center gap-2 transition-colors shadow-sm cursor-pointer"
          >
            <Play className="w-5 h-5 fill-current" />
            Enter 3D Multiplayer Lobby
          </button>

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={onQuickAIPractice}
              className="py-2.5 px-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs flex items-center justify-center gap-1 transition-colors cursor-pointer"
            >
              <Bot className="w-4 h-4 text-sky-400 shrink-0" />
              <span>AI Match</span>
            </button>
            <button
              type="button"
              onClick={onOpenShop}
              className="py-2.5 px-2 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-950 border border-amber-300 font-bold text-xs flex items-center justify-center gap-1 transition-colors cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4 text-amber-700 shrink-0" />
              <span>Shop</span>
            </button>
            <button
              type="button"
              onClick={onOpenCustomizer}
              className="py-2.5 px-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 font-semibold text-xs flex items-center justify-center gap-1 transition-colors cursor-pointer"
            >
              <Palette className="w-4 h-4 text-violet-600 shrink-0" />
              <span>Avatar</span>
            </button>
          </div>
        </div>
      </div>

      {/* Bottom flat borderless control hint & creator attribution */}
      <div className="text-center space-y-0.5 [text-shadow:0_1px_2px_rgba(255,255,255,0.65)]">
        <div className="text-xs font-semibold text-slate-800/90">
          Randomized Board Every Match · 6 Weather Maps + Random · Natural Disasters · Drag Orbit
        </div>
        <div className="text-xs font-bold text-slate-900">
          Created by: Kien Jomer Solijon
        </div>
      </div>
    </div>
  );
}
