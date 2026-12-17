import { useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Eye,
  MailPlus,
  Send,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import type {
  FriendEntry,
  FriendRequestItem,
  JoinRequestItem,
  LobbyInviteItem,
} from '../game/types';

interface FriendsModalProps {
  myFriendCode: string;
  currentRoomCode: string | null;
  friends: FriendEntry[];
  incomingFriendRequests: FriendRequestItem[];
  outgoingFriendRequests: FriendRequestItem[];
  incomingInvites: LobbyInviteItem[];
  incomingJoinRequests: JoinRequestItem[];
  onSendFriendRequest: (query: string) => void;
  onRespondFriendRequest: (requestId: string, accept: boolean) => void;
  onRemoveFriend: (accountId: string) => void;
  onInviteFriend: (accountId: string) => void;
  onRequestJoinFriend: (accountId: string) => void;
  onRespondJoinRequest: (requestId: string, accept: boolean) => void;
  onJoinRoom: (roomCode: string) => void;
  onSpectateRoom: (roomCode: string, queueForNext?: boolean) => void;
  onDismissInvite: (inviteId: string) => void;
  onClose: () => void;
}

const STATUS_META: Record<
  FriendEntry['status'],
  { label: string; dotClass: string; textClass: string }
> = {
  lobby: {
    label: 'Online · In Lobby',
    dotClass: 'bg-emerald-500',
    textClass: 'text-emerald-700',
  },
  playing: {
    label: 'Online · Playing Match',
    dotClass: 'bg-amber-500',
    textClass: 'text-amber-700',
  },
  menu: {
    label: 'Online · In Menu',
    dotClass: 'bg-sky-500',
    textClass: 'text-sky-700',
  },
  offline: {
    label: 'Offline',
    dotClass: 'bg-slate-300',
    textClass: 'text-slate-400',
  },
};

export function FriendsModal({
  myFriendCode,
  currentRoomCode,
  friends,
  incomingFriendRequests,
  outgoingFriendRequests,
  incomingInvites,
  incomingJoinRequests,
  onSendFriendRequest,
  onRespondFriendRequest,
  onRemoveFriend,
  onInviteFriend,
  onRequestJoinFriend,
  onRespondJoinRequest,
  onJoinRoom,
  onSpectateRoom,
  onDismissInvite,
  onClose,
}: FriendsModalProps) {
  const [query, setQuery] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);

  const copyCode = async () => {
    if (!myFriendCode) return;
    try {
      await navigator.clipboard.writeText(myFriendCode);
    } catch {
      // ignore clipboard restrictions
    }
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1800);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Friends & Match Invites"
      className="fixed inset-0 z-40 bg-slate-950/60 flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden my-auto">
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-sky-100 border border-sky-300 flex items-center justify-center text-sky-700">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">Friends &amp; Spectate</h2>
              <p className="text-xs text-slate-600">
                Invite friends, request to join, or spectate live matches
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {myFriendCode && (
              <button
                type="button"
                onClick={copyCode}
                className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-xs font-bold text-slate-800 flex items-center gap-1.5 cursor-pointer"
              >
                <span className="text-slate-500">Code:</span>
                <span className="font-mono-num text-slate-900">{myFriendCode}</span>
                {copiedCode ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                ) : (
                  <Copy className="w-3.5 h-3.5 text-slate-500" />
                )}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close friends modal"
              className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back
            </button>
          </div>
        </div>

        <div className="p-5 space-y-5 max-h-[72vh] overflow-y-auto">
          {/* Add Friend */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (query.trim()) {
                onSendFriendRequest(query.trim());
                setQuery('');
              }
            }}
            className="flex flex-col sm:flex-row gap-2"
          >
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Enter Friend Code or Player Name..."
              aria-label="Friend Code or Player Name"
              className="flex-1 px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              Add Friend
            </button>
          </form>

          {/* Incoming Join Requests (Works even mid-match!) */}
          {incomingJoinRequests.length > 0 && (
            <section className="space-y-2">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-amber-700">
                Join Requests ({incomingJoinRequests.length})
              </h3>
              <div className="space-y-2">
                {incomingJoinRequests.map((req) => (
                  <div
                    key={req.id}
                    className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-amber-50 border border-amber-200"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-3 h-3 rounded-full shrink-0"
                        style={{ backgroundColor: req.fromColor }}
                      />
                      <div className="text-xs text-slate-800 truncate">
                        <strong className="text-slate-950">{req.fromName}</strong> wants to join your
                        room (<span className="font-mono-num font-bold">{req.roomCode}</span>)
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onRespondJoinRequest(req.id, true)}
                        className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                      >
                        Accept
                      </button>
                      <button
                        type="button"
                        onClick={() => onRespondJoinRequest(req.id, false)}
                        className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-semibold cursor-pointer"
                      >
                        Decline
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Incoming Lobby Invites */}
          {incomingInvites.length > 0 && (
            <section className="space-y-2">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-emerald-700">
                Lobby Invites ({incomingInvites.length})
              </h3>
              <div className="space-y-2">
                {incomingInvites.map((inv) => (
                  <div
                    key={inv.id}
                    className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200"
                  >
                    <div className="text-xs text-slate-800">
                      <strong className="text-slate-950">{inv.fromName}</strong> invited you to{' '}
                      <span className="font-mono-num font-bold">{inv.roomCode}</span> (
                      <span className="uppercase font-bold">{inv.mode}</span> ·{' '}
                      {inv.roomPhase === 'lobby' ? 'In Lobby' : 'Playing'})
                    </div>
                    <div className="flex items-center gap-1.5">
                      {inv.roomPhase === 'lobby' ? (
                        <button
                          type="button"
                          onClick={() => {
                            onDismissInvite(inv.id);
                            onJoinRoom(inv.roomCode);
                            onClose();
                          }}
                          className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                        >
                          Join Lobby
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            onDismissInvite(inv.id);
                            onSpectateRoom(inv.roomCode, true);
                            onClose();
                          }}
                          className="px-3 py-1 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Join &amp; Spectate
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onDismissInvite(inv.id)}
                        className="px-2 py-1 rounded-lg bg-white border border-slate-200 text-slate-600 text-xs font-semibold cursor-pointer"
                      >
                        Dismiss
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Incoming Friend Requests */}
          {incomingFriendRequests.length > 0 && (
            <section className="space-y-2">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-sky-700">
                Friend Requests ({incomingFriendRequests.length})
              </h3>
              <div className="space-y-2">
                {incomingFriendRequests.map((req) => (
                  <div
                    key={req.id}
                    className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-sky-50 border border-sky-200"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-3 h-3 rounded-full shrink-0"
                        style={{ backgroundColor: req.fromColor }}
                      />
                      <span className="text-xs font-bold text-slate-900 truncate">{req.fromName}</span>
                      <span className="text-[11px] font-mono-num text-slate-500">{req.fromCode}</span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onRespondFriendRequest(req.id, true)}
                        className="px-3 py-1 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold cursor-pointer"
                      >
                        Accept
                      </button>
                      <button
                        type="button"
                        onClick={() => onRespondFriendRequest(req.id, false)}
                        className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 text-xs font-semibold cursor-pointer"
                      >
                        Decline
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Friends List */}
          <section className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-600">
                Friends ({friends.length})
              </h3>
              {outgoingFriendRequests.length > 0 && (
                <span className="text-[11px] text-slate-500">
                  {outgoingFriendRequests.length} pending sent
                </span>
              )}
            </div>

            {friends.length === 0 ? (
              <div className="text-center py-8 px-4 rounded-xl border border-dashed border-slate-200 text-xs text-slate-500">
                No friends added yet. Share your Friend Code{' '}
                <strong className="font-mono-num text-slate-800">{myFriendCode}</strong> or search a
                player above.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                {friends.map((friend) => {
                  const meta = STATUS_META[friend.status];
                  const canInvite =
                    Boolean(currentRoomCode) &&
                    friend.status !== 'offline' &&
                    friend.roomCode !== currentRoomCode;
                  const canRequestJoin =
                    (friend.status === 'lobby' || friend.status === 'playing') &&
                    Boolean(friend.roomCode) &&
                    friend.roomCode !== currentRoomCode;
                  const canSpectate =
                    (friend.status === 'playing' || friend.status === 'lobby') &&
                    Boolean(friend.roomCode) &&
                    friend.roomCode !== currentRoomCode;

                  return (
                    <div
                      key={friend.accountId}
                      data-testid={`friend-row-${friend.accountId}`}
                      className="flex flex-wrap items-center justify-between gap-2.5 px-4 py-3 bg-white"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="w-3.5 h-3.5 rounded-full shrink-0 border border-slate-900/15"
                          style={{ backgroundColor: friend.outfitColor }}
                        />
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-slate-900 truncate flex items-center gap-1.5">
                            <span className="truncate">{friend.displayName}</span>
                            {friend.friendCode && (
                              <span className="text-[11px] font-mono-num font-semibold text-slate-400">
                                {friend.friendCode}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5 text-xs">
                            <span className={`w-2 h-2 rounded-full ${meta.dotClass}`} />
                            <span className={`font-semibold ${meta.textClass}`}>{meta.label}</span>
                            {friend.roomCode && friend.status !== 'offline' && (
                              <span className="text-[11px] font-mono-num text-slate-400">
                                · Room {friend.roomCode}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {canInvite && (
                          <button
                            type="button"
                            onClick={() => onInviteFriend(friend.accountId)}
                            className="px-2.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold flex items-center gap-1 cursor-pointer"
                          >
                            <Send className="w-3.5 h-3.5" />
                            Invite
                          </button>
                        )}

                        {canRequestJoin && (
                          <button
                            type="button"
                            onClick={() => onRequestJoinFriend(friend.accountId)}
                            className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                          >
                            <MailPlus className="w-3.5 h-3.5" />
                            Request Join
                          </button>
                        )}

                        {canSpectate && friend.roomCode && (
                          <button
                            type="button"
                            onClick={() => {
                              onSpectateRoom(friend.roomCode!, false);
                              onClose();
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            Spectate
                          </button>
                        )}

                        {friend.roomCode && friend.roomCode === currentRoomCode && (
                          <span className="px-2 py-1 rounded-lg bg-slate-100 text-slate-600 text-[11px] font-bold flex items-center gap-1">
                            <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
                            In Your Room
                          </span>
                        )}

                        <button
                          type="button"
                          aria-label={`Remove ${friend.displayName}`}
                          onClick={() => onRemoveFriend(friend.accountId)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
