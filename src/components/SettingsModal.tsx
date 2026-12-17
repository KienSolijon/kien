import { useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Coins,
  Copy,
  LogOut,
  Palette,
  Settings,
  ShoppingBag,
  Shuffle,
  Trophy,
  User as UserIcon,
  UserCheck,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { AvatarConfig, MapTheme } from '../game/types';
import { MAP_THEME_OPTIONS } from './TitleScreen';

interface SettingsModalProps {
  playerName: string;
  avatar: AvatarConfig;
  friendCode: string;
  coins: number;
  wins: number;
  gamesPlayed: number;
  user: User | null;
  signingIn?: boolean;
  authError?: string | null;
  onDismissAuthError?: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
  muted: boolean;
  onToggleMute: () => void;
  mapTheme: MapTheme;
  randomWeather: boolean;
  onMapThemeChange: (theme: MapTheme) => void;
  onRandomWeatherChange: (enabled: boolean) => void;
  onSaveName: (name: string) => void;
  onOpenAvatarStudio: () => void;
  onOpenShop: () => void;
  onClose: () => void;
}

export function SettingsModal({
  playerName,
  avatar,
  friendCode,
  coins,
  wins,
  gamesPlayed,
  user,
  signingIn = false,
  authError = null,
  onDismissAuthError,
  onSignIn,
  onSignOut,
  muted,
  onToggleMute,
  mapTheme,
  randomWeather,
  onMapThemeChange,
  onRandomWeatherChange,
  onSaveName,
  onOpenAvatarStudio,
  onOpenShop,
  onClose,
}: SettingsModalProps) {
  const [nameDraft, setNameDraft] = useState(playerName);
  const [copiedCode, setCopiedCode] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const winRate = gamesPlayed > 0 ? Math.round((wins / gamesPlayed) * 100) : 0;

  const copyCode = async () => {
    if (!friendCode) return;
    try {
      await navigator.clipboard.writeText(friendCode);
    } catch {
      // ignore clipboard errors
    }
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1800);
  };

  const handleSave = () => {
    const clean = nameDraft.trim().replace(/\s+/g, ' ').slice(0, 24) || 'Player';
    setNameDraft(clean);
    onSaveName(clean);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 1800);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Player Settings and Info"
      className="fixed inset-0 z-40 bg-slate-950/60 flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden my-auto">
        {/* Top Header with top-right Back button */}
        <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-slate-900 flex items-center justify-center text-amber-400">
              <Settings className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">Settings &amp; Your Info</h2>
              <p className="text-xs text-slate-600">
                Change your name, profile info, audio &amp; default map
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            data-testid="settings-back-btn"
            aria-label="Back to home"
            className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-5 max-h-[76vh] overflow-y-auto">
          {/* Edit Player Name */}
          <section className="space-y-2">
            <label
              htmlFor="settings-player-name-input"
              className="block text-xs font-extrabold uppercase tracking-wider text-slate-600"
            >
              Change Player Name
            </label>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSave();
              }}
              className="flex gap-2"
            >
              <input
                id="settings-player-name-input"
                data-testid="settings-name-input"
                type="text"
                maxLength={24}
                value={nameDraft}
                onChange={(e) => setNameDraft(e.target.value)}
                placeholder="Enter your name"
                className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl border border-slate-300 bg-slate-50 text-slate-900 font-semibold text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
              <button
                type="submit"
                data-testid="settings-save-name-btn"
                className="shrink-0 px-3.5 sm:px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs sm:text-sm flex items-center gap-1.5 cursor-pointer"
              >
                {savedNotice ? <Check className="w-4 h-4" /> : null}
                {savedNotice ? 'Saved' : 'Save Name'}
              </button>
            </form>
          </section>

          {/* Player Info Summary Card */}
          <section className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className="w-4 h-4 rounded-full shrink-0 border border-slate-900/20"
                  style={{ backgroundColor: avatar.outfitColor }}
                />
                <div className="min-w-0">
                  <div className="text-sm font-extrabold text-slate-900 truncate">
                    {playerName}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {user ? `Signed in · ${user.email || user.displayName || 'Google'}` : 'Guest Profile (saved on this device)'}
                  </div>
                </div>
              </div>

              {friendCode && (
                <button
                  type="button"
                  onClick={copyCode}
                  className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-xs font-bold text-slate-800 flex items-center gap-1.5 cursor-pointer"
                >
                  <span className="text-slate-500">Friend Code:</span>
                  <span className="font-mono-num text-slate-950">{friendCode}</span>
                  {copiedCode ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 text-slate-500" />
                  )}
                </button>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2 pt-1">
              <div className="rounded-lg bg-white border border-slate-200 px-3 py-2">
                <div className="text-[10px] font-bold uppercase text-slate-500 flex items-center gap-1">
                  <Trophy className="w-3 h-3 text-amber-500" />
                  Wins
                </div>
                <div className="text-base font-extrabold font-mono-num text-slate-900">{wins}</div>
              </div>
              <div className="rounded-lg bg-white border border-slate-200 px-3 py-2">
                <div className="text-[10px] font-bold uppercase text-slate-500">Matches</div>
                <div className="text-base font-extrabold font-mono-num text-slate-900">
                  {gamesPlayed} <span className="text-[11px] text-slate-500">({winRate}%)</span>
                </div>
              </div>
              <div className="rounded-lg bg-white border border-slate-200 px-3 py-2">
                <div className="text-[10px] font-bold uppercase text-slate-500 flex items-center gap-1">
                  <Coins className="w-3 h-3 text-amber-600" />
                  Coins
                </div>
                <div className="text-base font-extrabold font-mono-num text-amber-700">
                  {coins.toLocaleString()}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={onOpenAvatarStudio}
                className="py-2 px-3 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-900 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Palette className="w-4 h-4 text-violet-600" />
                Customize Avatar
              </button>
              <button
                type="button"
                onClick={onOpenShop}
                className="py-2 px-3 rounded-xl bg-amber-100 hover:bg-amber-200 border border-amber-300 text-amber-950 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4 text-amber-700" />
                Skin Shop
              </button>
            </div>
          </section>

          {/* Google Account Sync */}
          <section className="space-y-2">
            <div className="text-xs font-extrabold uppercase tracking-wider text-slate-600">
              Account Sync
            </div>
            {user ? (
              <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5">
                <div className="flex items-center gap-2 min-w-0">
                  <UserCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  <div className="text-xs text-emerald-950 truncate">
                    Connected as <strong>{user.displayName || playerName}</strong>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="px-3 py-1 rounded-lg bg-white border border-slate-200 hover:bg-rose-50 text-xs font-bold text-slate-700 hover:text-rose-700 flex items-center gap-1 cursor-pointer"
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
                className="w-full py-2.5 px-4 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-slate-900 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
              >
                <UserIcon className="w-4 h-4 text-sky-600" />
                {signingIn ? 'Signing in...' : 'Sign in with Google to save avatar & stats'}
              </button>
            )}

            {authError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 bg-rose-50 border border-rose-200 text-rose-900 rounded-xl px-3.5 py-2.5 text-xs font-medium"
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
          </section>

          {/* Audio & Map Weather Preferences */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold uppercase tracking-wider text-slate-600">
                Sound Effects
              </span>
              <button
                type="button"
                onClick={onToggleMute}
                className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                  muted
                    ? 'bg-rose-50 border-rose-200 text-rose-700'
                    : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                }`}
              >
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                {muted ? 'Muted' : 'Sound On'}
              </button>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs font-extrabold uppercase tracking-wider text-slate-600 mb-1.5">
                <span>Default Island Weather &amp; Map</span>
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
          </section>
        </div>
      </div>
    </div>
  );
}
