import { useState } from 'react';
import {
  ArrowLeft,
  Bot,
  Check,
  Copy,
  Crown,
  Home,
  LogOut,
  MessageSquare,
  Palette,
  Play,
  Send,
  ShoppingBag,
  Shuffle,
  Trash2,
  Trophy,
  UserPlus,
  Users,
} from 'lucide-react';
import type { EmoteType, GameMode, RoomSettings, RoomState } from '../game/types';
import { MAP_THEME_OPTIONS } from './TitleScreen';

interface LobbyOverlayProps {
  room: RoomState;
  playerId: string;
  isSpectator?: boolean;
  onToggleReady: () => void;
  onStartMatch: () => void;
  onUpdateSettings: (patch: Partial<RoomSettings>) => void;
  onAddBot: (count?: number) => void;
  onRemoveBot: (botId: string) => void;
  onKickPlayer: (targetId: string) => void;
  onSendEmote: (emote: EmoteType) => void;
  onSendChat: (text: string) => void;
  onOpenCustomizer: () => void;
  onOpenShop: () => void;
  onOpenLeaderboard: () => void;
  onOpenFriends: () => void;
  pendingSocialCount?: number;
  topLeaderAccountId?: string | null;
  onLeaveRoom: () => void;
  onGoHome: () => void;
}

export function LobbyOverlay({
  room,
  playerId,
  isSpectator = false,
  onToggleReady,
  onStartMatch,
  onUpdateSettings,
  onAddBot,
  onRemoveBot,
  onKickPlayer,
  onSendEmote,
  onSendChat,
  onOpenCustomizer,
  onOpenShop,
  onOpenLeaderboard,
  onOpenFriends,
  pendingSocialCount = 0,
  topLeaderAccountId = null,
  onLeaveRoom,
  onGoHome,
}: LobbyOverlayProps) {
  const [copied, setCopied] = useState(false);
  const [chatText, setChatText] = useState('');
  const [showChat, setShowChat] = useState(true);

  const me = room.players.find((p) => p.id === playerId);
  const isHost = room.hostId === playerId;
  const slotsOpen = room.settings.maxPlayers - room.players.length;

  const copyInvite = async () => {
    const url = `${window.location.origin}/?room=${room.code}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-4">
      {/* Top Perimeter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pointer-events-auto">
        <div className="bg-white/95 border border-slate-200 rounded-xl px-4 py-2.5 shadow-sm flex items-center gap-4">
          <div>
            <div className="text-[11px] font-semibold text-slate-500">Room Code</div>
            <div className="text-lg font-extrabold text-slate-900 font-mono-num tracking-wider">
              {room.code}
            </div>
          </div>
          <button
            type="button"
            onClick={copyInvite}
            className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied Invite' : 'Copy Invite'}
          </button>
          <span className="text-slate-300" aria-hidden="true">|</span>
          <div className="text-xs font-semibold text-slate-700">
            <span className="uppercase font-bold text-slate-900">{room.settings.mode}</span>
            <span className="mx-1.5 text-slate-400">·</span>
            <span className="font-bold text-slate-900">
              {room.settings.randomWeather
                ? `Random (${MAP_THEME_OPTIONS.find((t) => t.id === room.settings.mapTheme)?.label ?? 'Summer'})`
                : MAP_THEME_OPTIONS.find((t) => t.id === room.settings.mapTheme)?.label ?? 'Summer'}
            </span>
            <span className="mx-1.5 text-slate-400">·</span>
            <span className="font-mono-num">{room.players.length}/{room.settings.maxPlayers} Players</span>
            {room.spectators.length > 0 && (
              <>
                <span className="mx-1.5 text-slate-400">·</span>
                <span className="font-mono-num text-sky-700 font-bold">
                  {room.spectators.length} Spectating
                </span>
              </>
            )}
            <span className="mx-1.5 text-slate-400">·</span>
            <span>{room.settings.isPrivate ? 'Private' : 'Public'}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenLeaderboard}
            className="px-3 py-2 rounded-xl bg-white/95 hover:bg-white border border-slate-200 text-slate-900 text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer"
          >
            <Trophy className="w-4 h-4 text-amber-500" />
            Leaderboard
          </button>
          <button
            type="button"
            onClick={onOpenFriends}
            className="px-3 py-2 rounded-xl bg-white/95 hover:bg-white border border-slate-200 text-slate-900 text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer"
          >
            <Users className="w-4 h-4 text-sky-600" />
            Friends / Invite
            {pendingSocialCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-extrabold font-mono-num">
                {pendingSocialCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={onOpenShop}
            className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 shadow-sm cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4" />
            Shop
          </button>
          <button
            type="button"
            onClick={onOpenCustomizer}
            className="px-3.5 py-2 rounded-xl bg-white/95 hover:bg-white border border-slate-200 text-slate-900 text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer"
          >
            <Palette className="w-4 h-4 text-violet-600" />
            Customize
          </button>
          <button
            type="button"
            onClick={onLeaveRoom}
            className="px-3.5 py-2 rounded-xl bg-white/95 hover:bg-rose-50 border border-slate-200 text-slate-700 hover:text-rose-700 text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>
          <button
            type="button"
            onClick={onGoHome}
            data-testid="lobby-home-btn"
            className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-sm cursor-pointer"
          >
            <Home className="w-4 h-4" />
            Home
          </button>
        </div>
      </div>

      {/* Bottom Dock: 10-Player Roster, Host Settings, Chat & Emotes, Start CTA */}
      <div className="w-full max-w-6xl mx-auto pointer-events-auto">
        <div className="bg-white/95 border border-slate-200 rounded-2xl p-3 sm:p-4 shadow-xl max-h-[46vh] overflow-y-auto lg:max-h-none lg:overflow-visible space-y-2.5">
          <div className="text-[11px] font-semibold text-slate-500 text-center border-b border-slate-100 pb-1.5">
            Walk around the island plaza with WASD / Arrow Keys or click the sand
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-4">
          {/* 10-Player Slots */}
          <div className="lg:col-span-5 space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 font-mono-num">
                Players ({room.players.length}/10)
              </h2>
              {isHost && slotsOpen > 0 && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onAddBot(1)}
                    className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    +1 Bot
                  </button>
                  <button
                    type="button"
                    onClick={() => onAddBot(slotsOpen)}
                    className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold cursor-pointer"
                  >
                    Fill to {room.settings.maxPlayers}
                  </button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-1.5 max-h-28 sm:max-h-40 overflow-y-auto pr-1">
              {room.players.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs"
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: p.avatar.outfitColor }}
                    />
                    <span className="font-semibold text-slate-900 truncate">{p.name}</span>
                    {topLeaderAccountId && p.accountId === topLeaderAccountId && (
                      <span
                        title="No. 1 on Leaderboard"
                        className="px-1 py-0.5 rounded bg-amber-400 text-slate-950 text-[10px] font-extrabold font-mono-num shrink-0"
                      >
                        #1
                      </span>
                    )}
                    {p.isHost && <Crown className="w-3.5 h-3.5 text-amber-500 shrink-0" />}
                    {p.isBot && <Bot className="w-3.5 h-3.5 text-sky-600 shrink-0" />}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <span className={p.isReady ? 'text-emerald-700 font-bold' : 'text-slate-400'}>
                      {p.isReady ? 'Ready' : 'Wait'}
                    </span>
                    {isHost && p.id !== playerId && (
                      <button
                        type="button"
                        aria-label={`Remove ${p.name}`}
                        onClick={() => (p.isBot ? onRemoveBot(p.id) : onKickPlayer(p.id))}
                        className="p-0.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Match Settings & Emotes / Chat */}
          <div className="lg:col-span-4 space-y-2.5 border-t lg:border-t-0 lg:border-l border-slate-200 pt-3 lg:pt-0 lg:pl-4">
            {isHost ? (
              <div className="space-y-2">
                <div className="text-xs font-bold text-slate-700">Match Settings</div>
                <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-lg">
                  {(['classic', 'wild', 'chaos'] as GameMode[]).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => onUpdateSettings({ mode: m })}
                      className={`py-1 rounded-md text-xs font-bold uppercase cursor-pointer ${
                        room.settings.mode === m ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-4 sm:grid-cols-7 gap-1">
                  <button
                    type="button"
                    onClick={() => onUpdateSettings({ randomWeather: true })}
                    className={`py-1 px-1 rounded-md text-[10px] font-bold flex flex-col items-center gap-0.5 border cursor-pointer ${
                      room.settings.randomWeather
                        ? 'bg-sky-700 text-white border-sky-700'
                        : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
                    }`}
                  >
                    <Shuffle className="w-3 h-3" />
                    <span>Random</span>
                  </button>
                  {MAP_THEME_OPTIONS.map(({ id, label, Icon }) => {
                    const active = !room.settings.randomWeather && room.settings.mapTheme === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => onUpdateSettings({ mapTheme: id, randomWeather: false })}
                        className={`py-1 px-1 rounded-md text-[10px] font-bold flex flex-col items-center gap-0.5 border cursor-pointer ${
                          active
                            ? 'bg-slate-900 text-amber-300 border-slate-900'
                            : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
                        }`}
                      >
                        <Icon className="w-3 h-3" />
                        <span>{label}</span>
                      </button>
                    );
                  })}
                </div>
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  <select
                    aria-label="Max players"
                    value={room.settings.maxPlayers}
                    onChange={(e) => onUpdateSettings({ maxPlayers: Number(e.target.value) })}
                    className="px-2 py-1 rounded-lg border border-slate-300 font-semibold bg-white"
                  >
                    {[2, 3, 4, 5, 6, 7, 8, 9, 10]
                      .filter((n) => n >= room.players.length)
                      .map((n) => (
                        <option key={n} value={n}>
                          Max {n}p
                        </option>
                      ))}
                  </select>
                  <select
                    aria-label="Turn timeout"
                    value={room.settings.turnTimeoutSec}
                    onChange={(e) => onUpdateSettings({ turnTimeoutSec: Number(e.target.value) })}
                    className="px-2 py-1 rounded-lg border border-slate-300 font-semibold bg-white"
                  >
                    <option value={15}>15s turn</option>
                    <option value={25}>25s turn</option>
                    <option value={45}>45s turn</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => onUpdateSettings({ isPrivate: !room.settings.isPrivate })}
                    className="px-2.5 py-1 rounded-lg border border-slate-300 font-semibold bg-white hover:bg-slate-50 cursor-pointer"
                  >
                    {room.settings.isPrivate ? 'Private' : 'Public'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="text-xs text-slate-600">
                Map:{' '}
                <strong className="text-slate-900">
                  {room.settings.randomWeather
                    ? 'Random Weather'
                    : MAP_THEME_OPTIONS.find((t) => t.id === room.settings.mapTheme)?.label ?? 'Summer'}
                </strong>{' '}
                · Waiting for host to configure and start the match.
              </div>
            )}

            {/* Emotes & Chat */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1">
                  {(['wave', 'cheer', 'laugh', 'flex'] as EmoteType[]).map((em) => (
                    <button
                      key={em}
                      type="button"
                      onClick={() => onSendEmote(em)}
                      className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-amber-100 text-slate-800 text-[11px] font-bold capitalize cursor-pointer"
                    >
                      {em}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  aria-label="Toggle lobby chat"
                  onClick={() => setShowChat((s) => !s)}
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
                >
                  <MessageSquare className="w-4 h-4" />
                </button>
              </div>

              {showChat && (
                <div className="space-y-1">
                  <div className="h-16 overflow-y-auto bg-slate-50 rounded-lg px-2.5 py-1.5 text-xs space-y-0.5 border border-slate-200">
                    {room.chat.length === 0 ? (
                      <div className="text-slate-400">Say hello to the lobby...</div>
                    ) : (
                      room.chat.slice(-6).map((c) => (
                        <div key={c.id} className="truncate">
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
                      placeholder="Chat message..."
                      aria-label="Lobby chat message"
                      className="flex-1 px-2.5 py-1 rounded-lg border border-slate-300 text-xs"
                    />
                    <button
                      type="submit"
                      aria-label="Send chat"
                      className="px-2.5 py-1 rounded-lg bg-slate-900 text-white cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                    </button>
                  </form>
                </div>
              )}
            </div>
          </div>

          {/* Primary Start / Ready Action */}
          <div className="lg:col-span-3 flex flex-col justify-center gap-2 border-t lg:border-t-0 lg:border-l border-slate-200 pt-3 lg:pt-0 lg:pl-4">
            {isSpectator ? (
              <div className="w-full py-3 px-4 rounded-xl bg-sky-50 border border-sky-200 text-sky-900 font-bold text-xs text-center">
                Spectating Lobby · Watching match setup
              </div>
            ) : isHost ? (
              <button
                type="button"
                disabled={room.players.length < 2}
                onClick={onStartMatch}
                className="w-full py-3.5 px-5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:bg-slate-200 disabled:text-slate-400 text-slate-950 font-extrabold text-base flex items-center justify-center gap-2 transition-colors shadow-sm cursor-pointer"
              >
                <Play className="w-5 h-5 fill-current" />
                Start Match
              </button>
            ) : (
              <button
                type="button"
                onClick={onToggleReady}
                className={`w-full py-3.5 px-5 rounded-xl font-extrabold text-base transition-colors cursor-pointer ${
                  me?.isReady
                    ? 'bg-emerald-600 text-white hover:bg-emerald-500'
                    : 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                }`}
              >
                {me?.isReady ? 'Ready ✓' : 'Mark Ready'}
              </button>
            )}
            {room.players.length < 2 && (
              <p className="text-[11px] text-center text-slate-500">
                Add an AI bot or invite a friend to start (2–10 players)
              </p>
            )}
          </div>
        </div>
        </div>
      </div>
    </div>
  );
}
