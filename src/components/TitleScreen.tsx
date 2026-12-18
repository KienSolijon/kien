import { useEffect } from 'react';
import {
  Play,
  Users,
  Settings,
  Coins,
  ShoppingBag,
  Sun,
  Snowflake,
  Leaf,
  CloudRain,
  CloudLightning,
  Flower2,
  Trophy,
  User as UserIcon,
  AlertCircle,
  BookOpen,
  X,
} from 'lucide-react';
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
  outfitColor: string;
  coins: number;
  showSignInButton?: boolean;
  signingIn?: boolean;
  authError?: string | null;
  onSignIn?: () => void;
  onDismissAuthError?: () => void;
  onPlay: () => void;
  onMultiplayer: () => void;
  onOpenSettings: () => void;
  onOpenShop: () => void;
  onOpenLeaderboard: () => void;
  onOpenFriends: () => void;
  onOpenGuide: () => void;
  pendingSocialCount?: number;
  keyboardActive?: boolean;
}

export function TitleScreen({
  playerName,
  outfitColor,
  coins,
  showSignInButton = false,
  signingIn = false,
  authError = null,
  onSignIn,
  onDismissAuthError,
  onPlay,
  onMultiplayer,
  onOpenSettings,
  onOpenShop,
  onOpenLeaderboard,
  onOpenFriends,
  onOpenGuide,
  pendingSocialCount = 0,
  keyboardActive = true,
}: TitleScreenProps) {
  useEffect(() => {
    if (!keyboardActive) return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        onPlay();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onPlay, keyboardActive]);

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between gap-3 p-3 sm:p-6 md:p-8 lg:p-10 overflow-y-auto">
      {/* Top right quick guide, social, leaderboard, shop & coins bar */}
      <div className="flex flex-wrap justify-center sm:justify-end items-center gap-1.5 sm:gap-2 pointer-events-auto shrink-0">
        <button
          type="button"
          onClick={onOpenGuide}
          data-testid="title-guide-btn"
          className="flex items-center gap-1.5 bg-white/95 hover:bg-white text-slate-900 border border-slate-200 rounded-xl px-3 sm:px-3.5 py-2 min-h-[40px] text-xs sm:text-sm font-bold shadow-sm transition-colors cursor-pointer"
        >
          <BookOpen className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>Cards &amp; Disasters</span>
        </button>
        <button
          type="button"
          onClick={onOpenLeaderboard}
          data-testid="title-leaderboard-btn"
          className="flex items-center gap-1.5 bg-white/95 hover:bg-white text-slate-900 border border-slate-200 rounded-xl px-3 sm:px-3.5 py-2 min-h-[40px] text-xs sm:text-sm font-bold shadow-sm transition-colors cursor-pointer"
        >
          <Trophy className="w-4 h-4 text-amber-500 shrink-0" />
          <span>Leaderboard</span>
        </button>
        <button
          type="button"
          onClick={onOpenFriends}
          data-testid="title-friends-btn"
          className="relative flex items-center gap-1.5 bg-white/95 hover:bg-white text-slate-900 border border-slate-200 rounded-xl px-3 sm:px-3.5 py-2 min-h-[40px] text-xs sm:text-sm font-bold shadow-sm transition-colors cursor-pointer"
        >
          <Users className="w-4 h-4 text-sky-600 shrink-0" />
          <span>Friends</span>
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
          className="flex items-center gap-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl px-3 sm:px-4 py-2 min-h-[40px] text-xs sm:text-sm font-extrabold shadow-sm transition-colors cursor-pointer"
        >
          <ShoppingBag className="w-4 h-4 shrink-0" />
          <span>Shop</span>
        </button>
        <div className="flex items-center gap-1.5 bg-amber-100/95 border border-amber-300 rounded-xl px-3 sm:px-3.5 py-2 min-h-[40px] text-amber-900 text-xs sm:text-sm font-extrabold font-mono-num shadow-sm">
          <Coins className="w-4 h-4 text-amber-600 shrink-0" />
          <span>{coins.toLocaleString()} Coins</span>
        </div>
      </div>

      {/* Home Menu Card: centered on phones, middle-left on tablets and PCs so background board shows */}
      <div className="w-full max-w-[360px] md:max-w-[330px] lg:max-w-[390px] xl:max-w-[410px] mx-auto md:mx-0 my-auto bg-white/95 border border-slate-200 rounded-2xl p-4 sm:p-5 lg:p-6 shadow-xl pointer-events-auto">
        <div className="mb-3 sm:mb-4 rounded-xl overflow-hidden bg-[#0E1622] border border-slate-800/80 shadow-md">
          <img
            src="/assets/aistudio/image_2f2dee65.png"
            alt="Snakes & Ladders: Wild Edition"
            referrerPolicy="no-referrer"
            className="w-full h-auto block select-none"
            draggable={false}
          />
        </div>

        <div className="mb-3 sm:mb-4 flex items-center justify-between gap-2 px-3 sm:px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="w-3 h-3 rounded-full shrink-0 border border-slate-900/15"
              style={{ backgroundColor: outfitColor }}
            />
            <span className="text-xs text-slate-500 font-semibold shrink-0">Player:</span>
            <span className="text-sm font-extrabold text-slate-900 truncate">{playerName}</span>
          </div>
          <button
            type="button"
            onClick={onOpenSettings}
            className="text-xs font-bold text-sky-700 hover:underline shrink-0 py-1 px-1 cursor-pointer"
          >
            Edit Info
          </button>
        </div>

        <div className="flex flex-col gap-2.5 sm:gap-3">
          <button
            type="button"
            data-start="true"
            data-testid="home-play-btn"
            onClick={onPlay}
            className="w-full min-h-[46px] py-3 sm:py-3.5 px-5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-sm sm:text-base flex items-center justify-center gap-2.5 transition-colors shadow-sm cursor-pointer"
          >
            <Play className="w-5 h-5 fill-current" />
            <span>Play</span>
          </button>

          <button
            type="button"
            data-testid="home-multiplayer-btn"
            onClick={onMultiplayer}
            className="w-full min-h-[46px] py-3 sm:py-3.5 px-5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-sm sm:text-base flex items-center justify-center gap-2.5 transition-colors shadow-sm cursor-pointer"
          >
            <Users className="w-5 h-5 text-sky-400" />
            <span>Multiplayer</span>
          </button>

          <button
            type="button"
            data-testid="home-settings-btn"
            onClick={onOpenSettings}
            className="w-full min-h-[44px] py-2.5 sm:py-3 px-5 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-900 font-bold text-sm sm:text-base flex items-center justify-center gap-2.5 transition-colors cursor-pointer"
          >
            <Settings className="w-5 h-5 text-slate-700" />
            <span>Settings</span>
          </button>

          {/* Show Sign-In only for new / non-signed-in players; hidden once signed in */}
          {showSignInButton && onSignIn && (
            <button
              type="button"
              data-testid="home-signin-btn"
              onClick={onSignIn}
              disabled={signingIn}
              className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-white hover:bg-sky-50 border border-sky-300 text-sky-900 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <UserIcon className="w-4 h-4 text-sky-600 shrink-0" />
              <span>{signingIn ? 'Signing in...' : 'Sign in with Google'}</span>
            </button>
          )}
        </div>

        {showSignInButton && authError && (
          <div
            role="alert"
            className="mt-3 flex items-start gap-2 bg-rose-50 border border-rose-200 text-rose-900 rounded-xl px-3 py-2 text-xs font-medium"
          >
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <p className="flex-1 leading-relaxed">{authError}</p>
            {onDismissAuthError && (
              <button
                type="button"
                onClick={onDismissAuthError}
                aria-label="Dismiss sign-in message"
                className="text-rose-500 hover:text-rose-800 p-0.5 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Bottom flat borderless control hint & creator attribution */}
      <div className="text-center space-y-0.5 shrink-0 [text-shadow:0_1px_2px_rgba(255,255,255,0.65)]">
        <div className="text-[11px] sm:text-xs font-semibold text-slate-800/90 px-2">
          Randomized Board Every Match · 6 Weather Maps + Random · Natural Disasters · Drag Orbit
        </div>
        <div className="text-xs font-bold text-slate-900">
          Created by: Kien Jomer Solijon
        </div>
      </div>
    </div>
  );
}
