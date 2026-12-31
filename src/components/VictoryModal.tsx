import React from 'react';
import { Award, Check, ChevronLeft, Compass, RotateCcw, Star, Trophy } from 'lucide-react';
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
  onEnterNextStage?: (stageId: string) => void;
}

export const VictoryModal: React.FC<VictoryModalProps> = ({
  summary,
  hasNextLevel,
  onNextLevel,
  onReplay,
  onReturnMap,
  onEnterNextStage,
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
    explanationAr,
    answerLabelAr,
    completedSection,
    completedStage,
    stageCompletedPuzzles,
    nextUnlockedStage,
    stageBonusCoins = 0,
    isFinalJourneyVictory,
    totalJourneyLevels = 1596,
    totalJourneySections = 532,
    totalJourneyRegions = 76,
  } = summary;

  const isInteractive = Boolean(level.content);
  const displayAnswer = answerLabelAr ?? location.name;
  const charCount = normalizeWordChars(location.name).length;

  // --- GRAND FINAL VICTORY: إرسل & ALL 76 STAGES / 532 SECTIONS / ALL PUZZLES COMPLETED ---
  if (isFinalJourneyVictory) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 overflow-y-auto">
        <div className="relative w-full max-w-lg rounded-3xl bg-[var(--bg-surface)] text-[var(--text-primary)] border-2 border-[#d9a441] shadow-2xl overflow-hidden animate-scale-pop my-auto">
          {/* Celebratory burst animation */}
          <div className="pointer-events-none absolute inset-x-0 top-0 h-36 overflow-hidden z-10" aria-hidden="true">
            {[...Array(18)].map((_, i) => (
              <span
                key={i}
                className="absolute top-12 left-1/2 w-2.5 h-2.5 rounded-full"
                style={{
                  backgroundColor: i % 3 === 0 ? '#f0c766' : i % 3 === 1 ? '#cf4a40' : '#7ed4ab',
                  ['--tx' as string]: `${(i - 8.5) * 24}px`,
                  ['--ty' as string]: `${-34 - (i % 5) * 14}px`,
                  animation: `burstFloat 1200ms cubic-bezier(0.16, 1, 0.3, 1) ${i * 35}ms forwards`,
                }}
              />
            ))}
          </div>

          <div className="relative bg-gradient-to-br from-[#143227] via-[#1c4b39] to-[#2c1a18] px-6 py-8 text-center text-white space-y-3">
            <div className="flex justify-center opacity-95">
              <SaqdriLogo size="sm" inverted />
            </div>

            <div className="mx-auto w-20 h-20 rounded-3xl bg-[#d9a441]/20 border-2 border-[#f0c766] flex items-center justify-center shadow-lg animate-scale-pop">
              <Trophy className="w-11 h-11 text-[#f0c766]" />
            </div>

            <div className="text-xs font-bold tracking-wide text-[#f3cb74] font-mono-num">
              {totalJourneyRegions} منطقة · {totalJourneySections} قسماً · {totalJourneyLevels} لغزاً مكتملة
            </div>

            <h2 className="font-display text-2xl sm:text-3xl font-extrabold leading-snug text-balance">
              مبروك! أكملت رحلة استكشاف جزيرة سقطرى بالكامل.
            </h2>

            <p className="text-sm sm:text-base text-[#f0e3cb] leading-relaxed">
              لقد اجتزت جميع المراحل واكتشفت أسرار الجزيرة ومناطقها.
            </p>
          </div>

          <div className="p-5 sm:p-6 space-y-5">
            {/* Final Trophy Metrics */}
            <div className="grid grid-cols-3 gap-2 text-center border-y border-[var(--border-subtle)] py-3.5">
              <div>
                <div className="text-xs text-[var(--text-muted)]">المناطق المكتملة</div>
                <div className="font-mono-num text-lg font-extrabold text-[#c69f63]">
                  {totalJourneyRegions}/{totalJourneyRegions}
                </div>
              </div>
              <div>
                <div className="text-xs text-[var(--text-muted)]">الأقسام المكتملة</div>
                <div className="font-mono-num text-lg font-extrabold text-[var(--accent-ocean)]">
                  {totalJourneySections}/{totalJourneySections}
                </div>
              </div>
              <div>
                <div className="text-xs text-[var(--text-muted)]">الألغاز المكتملة</div>
                <div className="font-mono-num text-lg font-extrabold text-[var(--accent-forest)] dark:text-[#7ed4ab]">
                  {totalJourneyLevels}/{totalJourneyLevels}
                </div>
              </div>
            </div>

            {/* Final Stage Credit */}
            <div className="rounded-2xl bg-[var(--bg-surface-muted)]/60 border border-[var(--border-subtle)] px-4 py-3 text-center space-y-1">
              <div className="text-xs text-[var(--text-muted)]">المحطة الختامية المكتملة · إرسل</div>
              <div className="flex items-center justify-center gap-1 pt-0.5">
                {[1, 2, 3].map((n) => (
                  <Star
                    key={n}
                    className={`w-5 h-5 ${
                      stars >= n ? 'text-[#d9a441] fill-[#d9a441]' : 'text-[var(--border-subtle)]'
                    }`}
                  />
                ))}
              </div>
              {coinsEarned + stageBonusCoins + worldBonusEarned > 0 && (
                <div className="text-xs font-mono-num font-bold text-[var(--accent-crimson)]">
                  مكافأة الختام: +{coinsEarned + stageBonusCoins + worldBonusEarned} عملة ذهبية
                </div>
              )}
            </div>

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

            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              <button
                type="button"
                onClick={onReturnMap}
                className="flex-1 min-h-[50px] rounded-2xl bg-[var(--accent-forest)] hover:bg-[var(--accent-forest-hover)] text-white font-display font-bold text-sm sm:text-base inline-flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <Compass className="w-5 h-5" />
                <span>مراجعة وإعادة جميع المراحل</span>
              </button>
              <button
                type="button"
                onClick={onReplay}
                className="min-h-[50px] px-5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] font-semibold text-sm inline-flex items-center justify-center gap-1.5 hover:bg-[var(--bg-surface-muted)] transition cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>إعادة</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // --- STAGE COMPLETION CELEBRATION (ALL 7 SECTIONS DONE, NEXT REGION UNLOCKED) ---
  const isStageComplete = Boolean(completedStage);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="relative w-full max-w-lg rounded-3xl bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-subtle)] shadow-2xl overflow-hidden animate-scale-pop my-auto">
        {/* Decorative celebration burst dots */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-28 overflow-hidden z-10" aria-hidden="true">
          {[...Array(isStageComplete ? 14 : 10)].map((_, i) => (
            <span
              key={i}
              className="absolute top-8 left-1/2 w-2 h-2 rounded-full"
              style={{
                backgroundColor: i % 3 === 0 ? '#d9a441' : i % 3 === 1 ? '#b4382f' : '#2d7a5b',
                ['--tx' as string]: `${(i - (isStageComplete ? 6.5 : 4.5)) * 28}px`,
                ['--ty' as string]: `${-24 - (i % 4) * 14}px`,
                animation: `burstFloat 950ms cubic-bezier(0.16, 1, 0.3, 1) ${i * 35}ms forwards`,
              }}
            />
          ))}
        </div>

        {/* Clean typographic header */}
        <div className="relative bg-gradient-to-br from-[#143227] via-[#1c4b39] to-[#0f242c] px-6 py-7 text-center text-white">
          <div className="flex justify-center mb-2 opacity-90">
            <SaqdriLogo size="sm" inverted />
          </div>

          {isStageComplete && completedStage ? (
            <>
              <p className="text-xs font-bold text-[#f3cb74]">
                تهانينا! اكتملت المرحلة {completedStage.order} (جميع الأقسام السبعة)
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold leading-tight mt-1">
                {completedStage.titleAr}
              </h2>
              <p className="text-xs sm:text-sm text-[#e6dac3] mt-2 font-mono-num">
                أنجزت {stageCompletedPuzzles ?? completedStage.levelIds.length} لغزاً بنجاح!
              </p>
            </>
          ) : (
            <>
              <p className="text-xs text-[#e8d9bc]">أحسنت! إجابة موفّقة</p>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold leading-tight mt-1">
                {displayAnswer}
              </h2>
              <p className="text-xs text-[#d6c8ad] mt-2">
                {isInteractive
                  ? `${DIFFICULTY_LABELS_AR[level.difficulty]} · ${MODE_LABELS_AR[level.mode]}`
                  : `${charCount} أحرف · ${DIFFICULTY_LABELS_AR[level.difficulty]} · ${MODE_LABELS_AR[level.mode]}`}
              </p>
            </>
          )}
        </div>

        <div className="p-5 sm:p-6 space-y-4">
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

          {/* Section Completion Note */}
          {completedSection && !isStageComplete && (
            <div className="rounded-2xl border border-[var(--accent-forest)]/40 bg-[var(--accent-forest)]/12 px-4 py-2.5 text-center text-xs sm:text-sm font-bold text-[var(--accent-forest)] dark:text-[#7ed4ab] flex items-center justify-center gap-2">
              <Check className="w-4 h-4 shrink-0" />
              <span>اكتمل القسم {completedSection.order} من 7: {completedSection.titleAr}</span>
            </div>
          )}

          {/* Brief Verified Educational Takeaway */}
          {explanationAr && !isStageComplete && (
            <div className="rounded-2xl bg-[var(--bg-surface-muted)]/60 border border-[var(--border-subtle)] px-4 py-3 text-xs sm:text-sm font-medium text-[var(--text-primary)] leading-relaxed">
              {explanationAr}
            </div>
          )}

          {/* Newly Unlocked Next Region Callout */}
          {nextUnlockedStage && (
            <div className="rounded-2xl border-2 border-[#d9a441]/60 bg-[#d9a441]/12 p-4 text-center space-y-1 animate-fade-up">
              <div className="text-xs font-bold text-[var(--accent-crimson)]">
                تم فتح مرحلة جديدة في الرحلة!
              </div>
              <div className="font-display text-2xl font-extrabold text-[var(--text-primary)]">
                {nextUnlockedStage.titleAr}
              </div>
              <div className="text-xs text-[var(--text-secondary)]">
                {nextUnlockedStage.subtitleAr}
              </div>
            </div>
          )}

          {/* Reward metrics */}
          <div className="grid grid-cols-3 gap-2 text-center border-y border-[var(--border-subtle)] py-3">
            <div>
              <div className="text-xs text-[var(--text-muted)]">النقاط</div>
              <div className="font-mono-num text-lg font-bold text-[var(--text-primary)]">{score}</div>
            </div>
            <div>
              <div className="text-xs text-[var(--text-muted)]">عملات ذهبية</div>
              <div className="font-mono-num text-lg font-bold text-[#c69f63]">
                +{coinsEarned + stageBonusCoins + worldBonusEarned}
              </div>
            </div>
            <div>
              <div className="text-xs text-[var(--text-muted)]">نقاط الخبرة</div>
              <div className="font-mono-num text-lg font-bold text-[var(--accent-forest)] dark:text-[#7ed4ab]">+{xpEarned}</div>
            </div>
          </div>

          {stageBonusCoins > 0 && completedStage && (
            <div className="text-sm font-semibold text-center text-[var(--accent-forest)] dark:text-[#7ed4ab] bg-[var(--accent-forest)]/10 rounded-xl px-4 py-2.5">
              مكافأة إتمام مرحلة {completedStage.titleAr}: +{stageBonusCoins} عملة ذهبية!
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
            {nextUnlockedStage && onEnterNextStage ? (
              <button
                type="button"
                onClick={() => onEnterNextStage(nextUnlockedStage.id)}
                className="flex-1 min-h-[48px] rounded-2xl bg-[var(--accent-crimson)] hover:bg-[var(--accent-crimson-hover)] text-white font-display font-bold text-base inline-flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <span>الانتقال إلى {nextUnlockedStage.titleAr}</span>
                <ChevronLeft className="w-5 h-5" />
              </button>
            ) : hasNextLevel ? (
              <button
                type="button"
                onClick={onNextLevel}
                className="flex-1 min-h-[48px] rounded-2xl bg-[var(--accent-crimson)] hover:bg-[var(--accent-crimson-hover)] text-white font-display font-bold text-base inline-flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <span>اللغز التالي</span>
                <ChevronLeft className="w-5 h-5" />
              </button>
            ) : null}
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
              خريطة الرحلة
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
