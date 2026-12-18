import { ArrowLeft, Crown, RefreshCw, Trophy } from 'lucide-react';
import type { LeaderboardEntry } from '../game/types';

interface LeaderboardModalProps {
  entries: LeaderboardEntry[];
  currentAccountId: string;
  loading?: boolean;
  onRefresh: () => void;
  onClose: () => void;
}

export function LeaderboardModal({
  entries,
  currentAccountId,
  loading = false,
  onRefresh,
  onClose,
}: LeaderboardModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Global Leaderboard"
      className="fixed inset-0 z-40 bg-slate-950/60 flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden my-auto">
        <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-100 border border-amber-300 flex items-center justify-center text-amber-600">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">Player Leaderboard</h2>
              <p className="text-xs text-slate-600">Total Wins, Matches Played &amp; Online Status</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onRefresh}
              aria-label="Refresh leaderboard"
              className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close leaderboard"
              className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-6 space-y-4">
          {entries[0] && entries[0].wins > 0 && (
            <div
              data-testid="leaderboard-top-leader"
              className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 rounded-xl bg-amber-50 border border-amber-300"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-8 h-8 rounded-lg bg-amber-400 text-slate-950 flex items-center justify-center shrink-0">
                  <Crown className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-amber-800">
                    Current No. 1 on Leaderboard
                  </div>
                  <div className="text-sm font-extrabold text-slate-950 truncate flex items-center gap-1.5">
                    <span>#1 {entries[0].displayName}</span>
                    {entries[0].accountId === currentAccountId && (
                      <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-amber-300 text-amber-950">
                        YOU
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <div className="text-xs font-mono-num font-extrabold text-amber-900">
                {entries[0].wins} {entries[0].wins === 1 ? 'Win' : 'Wins'} · {entries[0].gamesPlayed}{' '}
                {entries[0].gamesPlayed === 1 ? 'Match' : 'Matches'}
              </div>
            </div>
          )}

          {entries.length === 0 ? (
            <div className="text-center py-10 text-sm text-slate-500">
              No matches recorded yet. Finish a match to climb the rankings!
            </div>
          ) : (
            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <div className="grid grid-cols-12 gap-2 px-4 py-2.5 bg-slate-100 text-[11px] font-extrabold uppercase tracking-wider text-slate-600">
                <div className="col-span-2">Rank</div>
                <div className="col-span-5">Player</div>
                <div className="col-span-2 text-right">Wins</div>
                <div className="col-span-3 text-right">Matches</div>
              </div>
              <div className="divide-y divide-slate-100 max-h-[55vh] overflow-y-auto">
                {entries.map((entry, idx) => {
                  const isMe = entry.accountId === currentAccountId;
                  const winRate =
                    entry.gamesPlayed > 0
                      ? Math.round((entry.wins / entry.gamesPlayed) * 100)
                      : 0;
                  return (
                    <div
                      key={entry.accountId}
                      data-testid={`leaderboard-row-${idx}`}
                      className={`grid grid-cols-12 gap-2 items-center px-4 py-3 text-sm ${
                        isMe ? 'bg-amber-50/90' : 'bg-white hover:bg-slate-50'
                      }`}
                    >
                      <div className="col-span-2 flex items-center gap-1.5 font-mono-num font-extrabold">
                        <span
                          className={`inline-flex items-center justify-center gap-0.5 min-w-7 h-7 px-1.5 rounded-lg text-xs ${
                            idx === 0 && entry.wins > 0
                              ? 'bg-amber-400 text-slate-950'
                              : idx === 1
                              ? 'bg-slate-300 text-slate-900'
                              : idx === 2
                              ? 'bg-orange-200 text-orange-950'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {idx === 0 && entry.wins > 0 && <Crown className="w-3.5 h-3.5 shrink-0" />}
                          <span>#{idx + 1}</span>
                        </span>
                      </div>

                      <div className="col-span-5 flex items-center gap-2.5 min-w-0">
                        <span
                          className="w-3 h-3 rounded-full shrink-0 border border-slate-900/15"
                          style={{ backgroundColor: entry.outfitColor }}
                        />
                        <div className="min-w-0">
                          <div className="font-bold text-slate-900 truncate flex items-center gap-1.5">
                            <span className="truncate">{entry.displayName}</span>
                            {isMe && (
                              <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-amber-200 text-amber-950">
                                YOU
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5 text-[11px]">
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                entry.online ? 'bg-emerald-500' : 'bg-slate-300'
                              }`}
                            />
                            <span className={entry.online ? 'text-emerald-700 font-semibold' : 'text-slate-400'}>
                              {entry.online ? 'Online' : 'Offline'}
                            </span>
                            {entry.friendCode && (
                              <span className="text-slate-400 font-mono-num">· {entry.friendCode}</span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="col-span-2 text-right font-mono-num font-extrabold text-amber-700">
                        {entry.wins}
                      </div>

                      <div className="col-span-3 text-right font-mono-num">
                        <span className="font-bold text-slate-900">{entry.gamesPlayed}</span>
                        <span className="text-[11px] text-slate-500 ml-1">({winRate}%)</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
