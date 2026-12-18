import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CloudLightning,
  CloudRain,
  Flame,
  Shield,
  Snowflake,
  Sparkles,
  Skull,
  Waves,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import { NATURAL_DISASTER_CATALOG } from '../game/disasters';
import type { NaturalDisasterId } from '../game/types';
import { BAD_CARD_IDS, GOOD_CARD_IDS, WILD_CARD_CATALOG } from '../game/wildCards';

interface GameGuideModalProps {
  onClose: () => void;
}

type GuideFilter = 'all' | 'good' | 'bad' | 'disasters';

const DISASTER_META: Record<
  NaturalDisasterId,
  {
    weatherHint: string;
    effectTag: string;
    Icon: typeof Zap;
    iconClass: string;
  }
> = {
  earthquake: {
    weatherHint: 'Any Weather',
    effectTag: 'ALL SCATTER 3–94',
    Icon: AlertTriangle,
    iconClass: 'text-amber-600 bg-amber-100',
  },
  lightning_strike: {
    weatherHint: 'Storm Favorite',
    effectTag: 'PARALYZED · SKIP 1',
    Icon: CloudLightning,
    iconClass: 'text-yellow-600 bg-yellow-100',
  },
  tsunami: {
    weatherHint: 'Rain Favorite',
    effectTag: 'LEADERS -4 TO -7',
    Icon: Waves,
    iconClass: 'text-sky-600 bg-sky-100',
  },
  tornado: {
    weatherHint: 'Fall Favorite',
    effectTag: 'SWAP / SCRAMBLE',
    Icon: Wind,
    iconClass: 'text-slate-700 bg-slate-200',
  },
  meteor_shower: {
    weatherHint: 'Summer Favorite',
    effectTag: 'BLAST -4 TO -6',
    Icon: Flame,
    iconClass: 'text-orange-600 bg-orange-100',
  },
  blizzard: {
    weatherHint: 'Snow Favorite',
    effectTag: 'FROZEN -3 · SKIP 1',
    Icon: Snowflake,
    iconClass: 'text-cyan-700 bg-cyan-100',
  },
};

export function GameGuideModal({ onClose }: GameGuideModalProps) {
  const [filter, setFilter] = useState<GuideFilter>('all');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const goodCards = GOOD_CARD_IDS.map((id) => WILD_CARD_CATALOG[id]);
  const badCards = BAD_CARD_IDS.map((id) => WILD_CARD_CATALOG[id]);
  const disasters = Object.values(NATURAL_DISASTER_CATALOG);

  const showGood = filter === 'all' || filter === 'good';
  const showBad = filter === 'all' || filter === 'bad';
  const showDisasters = filter === 'all' || filter === 'disasters';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Cards and Natural Disasters Guide"
      data-testid="game-guide-modal"
      className="fixed inset-0 z-50 bg-slate-950/75 flex items-center justify-center p-3 sm:p-4"
    >
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 sm:px-6 py-4 border-b border-slate-200">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <BookOpen className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 truncate">
                Wild Cards &amp; Natural Disasters Guide
              </h2>
              <p className="text-xs text-slate-500">
                Learn every card effect, shield rule, and weather disaster before you roll
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close guide"
            data-testid="close-guide-btn"
            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Filter Bar + Quick Board Tips */}
        <div className="px-5 sm:px-6 py-3 bg-slate-50 border-b border-slate-200 space-y-2.5">
          <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Guide sections">
            {(
              [
                { id: 'all', label: 'All Effects (22)' },
                { id: 'good', label: `Good Cards (${goodCards.length})` },
                { id: 'bad', label: `Bad Cards (${badCards.length})` },
                { id: 'disasters', label: `Natural Disasters (${disasters.length})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={filter === tab.id}
                data-testid={`guide-tab-${tab.id}`}
                onClick={() => setFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  filter === tab.id
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-medium text-slate-600">
            <span className="inline-flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-amber-600" />
              Landing on a glowing Wild Tile deals 3 hidden cards (all Good or all Bad).
            </span>
            <span className="inline-flex items-center gap-1">
              <Shield className="w-3.5 h-3.5 text-emerald-600" />
              Golden Shield blocks 1 Bad Card or 1 Natural Disaster!
            </span>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
          {showGood && (
            <section aria-label="Good Wild Cards" className="space-y-3">
              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center">
                  <Sparkles className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                    Good Wild Cards ({goodCards.length})
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Boosts, shields, extra rolls, and rival swaps
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {goodCards.map((card) => (
                  <div
                    key={card.id}
                    className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-extrabold text-slate-900">{card.name}</span>
                      <span className="px-2 py-0.5 rounded-md bg-emerald-600 text-white text-[10px] font-extrabold font-mono-num shrink-0">
                        {card.badgeText}
                      </span>
                    </div>
                    <p className="text-xs text-slate-700 leading-relaxed">{card.description}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {showBad && (
            <section aria-label="Bad Wild Cards" className="space-y-3">
              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-lg bg-rose-100 text-rose-700 flex items-center justify-center">
                  <Skull className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                    Bad Wild Cards ({badCards.length})
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Curses, turn skips, and setbacks (blocked if you hold a Golden Shield)
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {badCards.map((card) => (
                  <div
                    key={card.id}
                    className="rounded-xl border border-rose-200 bg-rose-50/60 p-3.5 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-extrabold text-slate-900">{card.name}</span>
                      <span className="px-2 py-0.5 rounded-md bg-rose-600 text-white text-[10px] font-extrabold font-mono-num shrink-0">
                        {card.badgeText}
                      </span>
                    </div>
                    <p className="text-xs text-slate-700 leading-relaxed">{card.description}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {showDisasters && (
            <section aria-label="Natural Disasters" className="space-y-3">
              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center">
                  <CloudRain className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                    Natural Disasters ({disasters.length})
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Strike every 3 minutes based on the map&apos;s weather — Golden Shields block them!
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {disasters.map((dis) => {
                  const meta = DISASTER_META[dis.id];
                  const Icon = meta.Icon;
                  return (
                    <div
                      key={dis.id}
                      className="rounded-xl border border-amber-200 bg-amber-50/50 p-3.5 space-y-1.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${meta.iconClass}`}
                          >
                            <Icon className="w-4 h-4" />
                          </span>
                          <div className="min-w-0">
                            <div className="text-sm font-extrabold text-slate-900 truncate">
                              {dis.name}
                            </div>
                            <div className="text-[10px] font-semibold text-slate-500">
                              {meta.weatherHint}
                            </div>
                          </div>
                        </div>
                        <span className="px-2 py-0.5 rounded-md bg-slate-900 text-amber-300 text-[10px] font-extrabold font-mono-num shrink-0">
                          {meta.effectTag}
                        </span>
                      </div>
                      <p className="text-xs text-slate-700 leading-relaxed">{dis.description}</p>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 sm:px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
          <span className="text-xs text-slate-500">
            Exact roll required on Tile 100 — excess steps bounce backward!
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-bold cursor-pointer shrink-0"
          >
            Got It
          </button>
        </div>
      </div>
    </div>
  );
}
