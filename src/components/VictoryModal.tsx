import React from 'react';
import { Award, ChevronLeft, RotateCcw, Star } from 'lucide-react';
import { DIFFICULTY_LABELS_AR, MODE_LABELS_AR } from '../data/worldsAndLevels';
import type { VictorySummary } from '../types/game';
import { normalizeWordChars } from '../utils/puzzleEngine';
import { SaqdriLogo } from './SaqdriLogo';

interface VictoryModalProps {
  summary: VictorySummary;
  defaultShowInfo: boolean;
  hasNextLevel: boolean;
  onNextLevel: () => void;
  onReplay: () => void;
  onReturnMap: () => void;
}

export const VictoryModal: React.FC<VictoryModalProps> = ({
  summary,
  hasNextLevel,
  onNextLevel,
  onReplay,
  onReturnMap,
}) => {
  const {
    level,
    location,
    stars,
    score,
    coinsEarned,
    xpEarned,
    worldBonusEarned,
    newlyUnlockedAchievements,
  } = summary;

  const charCount = normalizeWordChars(location.name).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="relative w-full max-w-lg rounded-3xl bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-subtle)] shadow-2xl overflow-hidden animate-scale-pop my-auto">
        {/* Decorative celebration burst dots */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-24 overflow-hidden z-10" aria-hidden="true">
          {[...Array(10)].map((_, i) => (
            <span
              key={i}
              className="absolute top-8 left-1/2 w-2 h-2 rounded-full"
              style={{
                backgroundColor: i % 3 === 0 ? '#d9a441' : i % 3 === 1 ? '#b4382f' : '#2d7a5b',
                ['--tx' as string]: `${(i - 4.5) * 32}px`,
                ['--ty' as string]: `${-24 - (i % 4) * 14}px`,
                animation: `burstFloat 900ms cubic-bezier(0.16, 1, 0.3, 1) ${i * 35}ms forwards`,
              }}
            />
          ))}
        </div>

        {/* Clean typographic header — zero geographical labels or location images */}
        <div className="relative bg-gradient-to-br from-[#143227] via-[#1c4b39] to-[#0f242c] px-6 py-7 text-center text-white">
          <div className="flex justify-center mb-2 opacity-90">
            <SaqdriLogo size="sm" inverted />
          </div>
          <p className="text-xs text-[#e8d9bc]">أحسنت! تم اكتشاف الاسم الصحيح</p>
          <h2 className="font-display text-3xl sm:text-4xl font-extrabold leading-tight mt-1">
            {location.name}
          </h2>
          <p className="text-xs text-[#d6c8ad] mt-2">
            {charCount} أحرف · {DIFFICULTY_LABELS_AR[level.difficulty]} · {MODE_LABELS_AR[level.mode]}
          </p>
        </div>

        <div className="p-5 sm:p-6 space-y-5">
          {/* Stars */}
          <div className="flex items-center justify-center gap-2">
            {[1, 2, 3].map((n) => (
              <Star
                key={n}
                className={`w-10 h-10 transition-transform ${
                  stars >= n
                    ? 'text-[#d9a441] fill-[#d9a441] scale-110'
                    : 'text-[var(--border-subtle)]'
                }`}
              />
            ))}
          </div>

          {/* Reward metrics */}
          <div className="grid grid-cols-3 gap-2 text-center border-y border-[var(--border-subtle)] py-3">
            <div>
              <div className="text-xs text-[var(--text-muted)]">النقاط</div>
              <div className="font-mono-num text-lg font-bold text-[var(--text-primary)]">{score}</div>
            </div>
            <div>
              <div className="text-xs text-[var(--text-muted)]">عملات ذهبية</div>
              <div className="font-mono-num text-lg font-bold text-[#c69f63]">+{coinsEarned + worldBonusEarned}</div>
            </div>
            <div>
              <div className="text-xs text-[var(--text-muted)]">نقاط الخبرة</div>
              <div className="font-mono-num text-lg font-bold text-[var(--accent-forest)] dark:text-[#7ed4ab]">+{xpEarned}</div>
            </div>
          </div>

          {worldBonusEarned > 0 && (
            <div className="text-sm font-semibold text-center text-[var(--accent-forest)] dark:text-[#7ed4ab] bg-[var(--accent-forest)]/10 rounded-xl px-4 py-2.5">
              مكافأة إتمام المسار الموحّد: +{worldBonusEarned} عملة ذهبية!
            </div>
          )}

          {newlyUnlockedAchievements.length > 0 && (
            <div className="rounded-xl bg-[#d9a441]/12 px-4 py-2.5 space-y-1">
              {newlyUnlockedAchievements.map((ach) => (
                <div key={ach.id} className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
                  <Award className="w-4 h-4 text-[#d9a441] shrink-0" />
                  <span>شارة جديدة: {ach.titleAr} (+{ach.rewardCoins} عملة)</span>
                </div>
              ))}
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
            {hasNextLevel && (
              <button
                type="button"
                onClick={onNextLevel}
                className="flex-1 min-h-[48px] rounded-2xl bg-[var(--accent-crimson)] hover:bg-[var(--accent-crimson-hover)] text-white font-display font-bold text-base inline-flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <span>المستوى التالي</span>
                <ChevronLeft className="w-5 h-5" />
              </button>
            )}
            <button
              type="button"
              onClick={onReplay}
              className="min-h-[48px] px-5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] font-semibold text-sm inline-flex items-center justify-center gap-1.5 hover:bg-[var(--bg-surface-muted)] transition cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>إعادة</span>
            </button>
            <button
              type="button"
              onClick={onReturnMap}
              className="min-h-[48px] px-5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] font-semibold text-sm inline-flex items-center justify-center hover:bg-[var(--bg-surface-muted)] transition cursor-pointer"
            >
              المستويات
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
