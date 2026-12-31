import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronUp,
  Compass,
  Flag,
  Lock,
  Play,
  Search,
  Star,
  Trophy,
  X,
} from 'lucide-react';
import { computeJourneyProgress } from '../data/journeyStages';
import { SOCOTRA_MEDIA } from '../data/socotraMedia';
import { DIFFICULTY_LABELS_AR, MODE_LABELS_AR } from '../data/worldsAndLevels';
import type {
  GameLevel,
  PlayerProgress,
  SocotraLocation,
  StageDefinition,
} from '../types/game';
import { getTotalStars } from '../utils/storage';

interface InteractiveMapProps {
  stages: StageDefinition[];
  levels: GameLevel[];
  locations: SocotraLocation[];
  progress: PlayerProgress;
  initialStageId?: string | null;
  onSelectLevel: (level: GameLevel) => void;
  onOpenFinalVictory: () => void;
}

type StageFilter = 'all' | 'unlocked' | 'completed' | 'locked';

export const InteractiveMap: React.FC<InteractiveMapProps> = ({
  stages,
  levels,
  locations,
  progress,
  initialStageId = null,
  onSelectLevel,
  onOpenFinalVictory,
}) => {
  const [selectedStageId, setSelectedStageId] = useState<string | null>(initialStageId);
  const [expandedSectionId, setExpandedSectionId] = useState<string | null>(null);
  const [lockedNotice, setLockedNotice] = useState<string>('');
  const [shakingStageId, setShakingStageId] = useState<string | null>(null);
  const [filter, setFilter] = useState<StageFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const currentCardRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setSelectedStageId(initialStageId);
  }, [initialStageId]);

  const locMap = useMemo(() => {
    const map = new Map<string, SocotraLocation>();
    locations.forEach((l) => map.set(l.id, l));
    return map;
  }, [locations]);

  const levelMap = useMemo(() => {
    const map = new Map<string, GameLevel>();
    levels.forEach((lv) => map.set(lv.id, lv));
    return map;
  }, [levels]);

  const journey = useMemo(
    () => computeJourneyProgress(stages, levels, progress.completedLevels),
    [stages, levels, progress.completedLevels]
  );

  const totalStars = getTotalStars(progress);
  const activeStageSummary = selectedStageId
    ? journey.perStage.find((s) => s.stage.id === selectedStageId) ?? null
    : null;

  // Strict guard: never allow entering a locked stage
  const safeSelectedSummary =
    activeStageSummary && activeStageSummary.isUnlocked ? activeStageSummary : null;

  // Auto-expand the first incomplete section whenever entering a stage
  useEffect(() => {
    if (!safeSelectedSummary) {
      setExpandedSectionId(null);
      return;
    }
    const firstIncomplete =
      safeSelectedSummary.sectionSummaries.find((s) => !s.isCompleted) ??
      safeSelectedSummary.sectionSummaries[0];
    setExpandedSectionId(firstIncomplete?.section.id ?? null);
  }, [safeSelectedSummary?.stage.id]);

  const handleStageClick = (stageId: string) => {
    const idx = journey.perStage.findIndex((s) => s.stage.id === stageId);
    if (idx === -1) return;
    const entry = journey.perStage[idx];
    if (!entry.isUnlocked) {
      const prevStage = journey.perStage[idx - 1]?.stage;
      setShakingStageId(entry.stage.id);
      setLockedNotice(
        prevStage
          ? `مرحلة «${entry.stage.titleAr}» مغلقة حالياً — أكمل جميع الأقسام السبعة في «${prevStage.titleAr}» أولاً لفتحها.`
          : 'هذه المرحلة مغلقة حالياً.'
      );
      window.setTimeout(() => setShakingStageId(null), 420);
      return;
    }
    setLockedNotice('');
    setSelectedStageId(entry.stage.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleContinueCurrent = () => {
    const current =
      journey.perStage.find((s) => s.isCurrent && s.isUnlocked) ?? journey.perStage[0];
    if (!current) return;
    const stageLevels = current.stage.levelIds
      .map((id) => levelMap.get(id))
      .filter((lv): lv is GameLevel => Boolean(lv))
      .sort((a, b) => a.order - b.order);
    const nextUnsolved = stageLevels.find((lv) => !progress.completedLevels[lv.id]) ?? stageLevels[0];
    if (nextUnsolved) {
      onSelectLevel(nextUnsolved);
    }
  };

  const handleJumpToCurrent = () => {
    setFilter('all');
    setSearchQuery('');
    window.setTimeout(() => {
      currentCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 60);
  };

  // --- STAGE DETAIL VIEW: 7 DISTINCT THEMATIC SECTIONS PER STAGE ---
  if (safeSelectedSummary) {
    const {
      stage,
      sectionSummaries,
      completedSections,
      totalSections,
      completedCount,
      totalCount,
      isCompleted,
      percent,
    } = safeSelectedSummary;

    const stageLevels = stage.levelIds
      .map((id) => levelMap.get(id))
      .filter((lv): lv is GameLevel => Boolean(lv))
      .sort((a, b) => a.order - b.order);

    const nextUnsolved = stageLevels.find((lv) => !progress.completedLevels[lv.id]) ?? null;
    const backdrop = SOCOTRA_MEDIA[stage.imageKey]?.src ?? SOCOTRA_MEDIA.hero_day.src;
    const stageIdx = journey.perStage.findIndex((s) => s.stage.id === stage.id);
    const nextStageEntry = stageIdx >= 0 ? journey.perStage[stageIdx + 1] : undefined;

    return (
      <div className="space-y-5 animate-fade-up max-w-3xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <button
            type="button"
            onClick={() => {
              setSelectedStageId(null);
              setLockedNotice('');
            }}
            className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)] transition cursor-pointer whitespace-nowrap"
          >
            <ArrowRight className="w-4 h-4" />
            <span>العودة إلى خريطة الرحلة</span>
          </button>

          <div className="text-xs sm:text-sm font-semibold text-[var(--text-secondary)] font-mono-num">
            المراحل: {journey.completedStageIds.length}/{stages.length} · الأقسام: {journey.completedSectionsTotal}/{journey.totalSectionsCount}
          </div>
        </div>

        {/* Stage Hero Card */}
        <section className="relative rounded-3xl overflow-hidden border border-[var(--border-subtle)] shadow-md">
          <img
            src={backdrop}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-35"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-l from-[#0f241c]/94 via-[#143227]/86 to-[#143227]/74"
          />

          <div className="relative z-10 p-5 sm:p-7 text-white space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1.5 max-w-lg">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#e8d9bc]">
                  <span>المرحلة {stage.order} من {stages.length}</span>
                  <span aria-hidden="true">·</span>
                  <span>صعوبة: {DIFFICULTY_LABELS_AR[stage.difficultyBand]}</span>
                  {stage.milestoneLabelAr && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-[#f3cb74]">{stage.milestoneLabelAr}</span>
                    </>
                  )}
                </div>
                <h1 className="font-display text-3xl sm:text-4xl font-extrabold flex items-center gap-2.5">
                  <span>{stage.titleAr}</span>
                  {isCompleted && (
                    <span
                      className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-[#2d7a5b] text-white shrink-0"
                      aria-label="مرحلة مكتملة"
                    >
                      <Check className="w-5 h-5" />
                    </span>
                  )}
                </h1>
                <p className="text-xs sm:text-sm text-[#e6dac3] leading-relaxed">
                  {stage.subtitleAr}
                </p>
              </div>

              {nextUnsolved ? (
                <button
                  type="button"
                  onClick={() => onSelectLevel(nextUnsolved)}
                  className="w-full sm:w-auto min-h-[48px] px-6 rounded-2xl bg-[#b4382f] hover:bg-[#c94338] text-white font-display font-bold text-sm sm:text-base inline-flex items-center justify-center gap-2 shadow-lg transition active:scale-[0.98] cursor-pointer shrink-0 whitespace-nowrap"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>{completedCount === 0 ? 'ابدأ القسم الأول' : 'متابعة المرحلة'}</span>
                </button>
              ) : nextStageEntry?.isUnlocked ? (
                <button
                  type="button"
                  onClick={() => setSelectedStageId(nextStageEntry.stage.id)}
                  className="w-full sm:w-auto min-h-[48px] px-6 rounded-2xl bg-[#2d7a5b] hover:bg-[#358e6a] text-white font-display font-bold text-sm inline-flex items-center justify-center gap-2 shadow-lg transition cursor-pointer shrink-0 whitespace-nowrap"
                >
                  <span>المرحلة التالية: {nextStageEntry.stage.titleAr}</span>
                  <ChevronLeft className="w-4 h-4" />
                </button>
              ) : journey.journeyCompleted ? (
                <button
                  type="button"
                  onClick={onOpenFinalVictory}
                  className="w-full sm:w-auto min-h-[48px] px-6 rounded-2xl bg-[#c69f63] hover:bg-[#b89050] text-[#14221d] font-display font-extrabold text-sm inline-flex items-center justify-center gap-2 shadow-lg transition cursor-pointer shrink-0 whitespace-nowrap"
                >
                  <Trophy className="w-4 h-4" />
                  <span>شهادة إتمام الرحلة</span>
                </button>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#e8d9bc]">
                <span>
                  الأقسام المكتملة: <strong className="font-mono-num">{completedSections}/{totalSections}</strong>
                </span>
                <span className="font-mono-num font-bold">
                  الألغاز: {completedCount}/{totalCount} ({percent}%)
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-white/20 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-l from-[#7ed4ab] via-[#d9a441] to-[#c94338] transition-all duration-500"
                  style={{ width: `${percent}%` }}
                />
              </div>
            </div>
          </div>
        </section>

        {/* Seven Independent Thematic Sections inside this Stage */}
        <section aria-label="الأقسام السبعة للمرحلة" className="space-y-3">
          {sectionSummaries.map((secSummary) => {
            const {
              section,
              completedCount: secDone,
              totalCount: secTotal,
              isCompleted: secComplete,
              percent: secPct,
            } = secSummary;

            const isExpanded = expandedSectionId === section.id;
            const secLevels = section.levelIds
              .map((id) => levelMap.get(id))
              .filter((lv): lv is GameLevel => Boolean(lv))
              .sort((a, b) => a.order - b.order);

            return (
              <div
                key={section.id}
                className={`rounded-2xl border-2 overflow-hidden transition bg-[var(--bg-surface)] ${
                  secComplete
                    ? 'border-[var(--accent-forest)]/60'
                    : isExpanded
                    ? 'border-[var(--accent-crimson)]/65 shadow-sm'
                    : 'border-[var(--border-subtle)] hover:border-[var(--accent-forest)]/50'
                }`}
              >
                {/* Section Accordion Header */}
                <button
                  type="button"
                  onClick={() => setExpandedSectionId(isExpanded ? null : section.id)}
                  aria-expanded={isExpanded}
                  className="w-full text-right p-4 sm:p-5 flex items-center justify-between gap-3 cursor-pointer"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center font-mono-num font-extrabold text-sm shrink-0 mt-0.5 ${
                        secComplete
                          ? 'bg-[var(--accent-forest)] text-white'
                          : isExpanded
                          ? 'bg-[var(--accent-crimson)] text-white'
                          : 'bg-[var(--bg-surface-muted)] text-[var(--text-primary)]'
                      }`}
                    >
                      {secComplete ? <Check className="w-5 h-5" /> : section.order}
                    </div>

                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-[var(--text-muted)]">
                        <span>القسم {section.order}</span>
                        <span aria-hidden="true">·</span>
                        <span>{section.themeLabelAr}</span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={
                            section.difficulty === 'expert'
                              ? 'text-[var(--accent-crimson)] font-bold'
                              : ''
                          }
                        >
                          {section.difficultyLabelAr}
                        </span>
                      </div>

                      <h2 className="font-display font-extrabold text-base sm:text-lg text-[var(--text-primary)] leading-snug">
                        {section.titleAr}
                      </h2>

                      <div className="text-xs text-[var(--text-secondary)]">
                        محور الاستكشاف: <strong className="text-[var(--text-primary)]">{section.focusLocationName}</strong>
                        <span aria-hidden="true"> · </span>
                        <span className="font-mono-num">{secDone}/{secTotal} ألغاز</span>
                        {secComplete && (
                          <span className="text-[var(--accent-forest)] dark:text-[#7ed4ab] font-bold"> · مكتمل</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="hidden sm:inline font-mono-num text-xs font-bold text-[var(--text-muted)]">
                      {secPct}%
                    </span>
                    {isExpanded ? (
                      <ChevronUp className="w-5 h-5 text-[var(--text-muted)]" />
                    ) : (
                      <ChevronDown className="w-5 h-5 text-[var(--text-muted)]" />
                    )}
                  </div>
                </button>

                {/* Thin progress hairline */}
                <div className="h-1 bg-[var(--bg-surface-muted)]">
                  <div
                    className={`h-full transition-all duration-300 ${
                      secComplete ? 'bg-[var(--accent-forest)]' : 'bg-[var(--accent-crimson)]'
                    }`}
                    style={{ width: `${secPct}%` }}
                  />
                </div>

                {/* Multiple Puzzles inside this Section */}
                {isExpanded && (
                  <div className="p-3 sm:p-4 space-y-2.5 bg-[var(--bg-surface-muted)]/30">
                    {secLevels.map((lvl, pIdx) => {
                      const loc = locMap.get(lvl.locationId);
                      const prog = progress.completedLevels[lvl.id];
                      const isNext = nextUnsolved?.id === lvl.id;
                      const displayTitle =
                        lvl.titleAr ?? `${MODE_LABELS_AR[lvl.mode]} · ${loc?.name ?? section.focusLocationName}`;

                      return (
                        <button
                          key={lvl.id}
                          type="button"
                          onClick={() => onSelectLevel(lvl)}
                          className={`w-full text-right rounded-2xl border p-3.5 sm:p-4 flex items-center justify-between gap-3 min-h-[72px] transition active:scale-[0.99] cursor-pointer ${
                            prog
                              ? 'bg-[var(--bg-surface)] border-[var(--accent-forest)]/45 hover:border-[var(--accent-forest)]'
                              : isNext
                              ? 'bg-[var(--bg-surface)] border-[var(--accent-crimson)] shadow-sm hover:shadow-md'
                              : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] hover:border-[var(--accent-forest)]'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div
                              className={`w-9 h-9 rounded-xl flex items-center justify-center font-mono-num font-bold text-xs shrink-0 ${
                                prog
                                  ? 'bg-[var(--accent-forest)] text-white'
                                  : isNext
                                  ? 'bg-[var(--accent-crimson)] text-white'
                                  : 'bg-[var(--bg-surface-muted)] text-[var(--text-primary)]'
                              }`}
                            >
                              {prog ? <Check className="w-4 h-4" /> : `${section.order}.${pIdx + 1}`}
                            </div>

                            <div className="min-w-0 space-y-0.5">
                              <div className="font-display font-bold text-sm sm:text-base text-[var(--text-primary)] truncate">
                                {displayTitle}
                              </div>
                              <div className="text-[11px] sm:text-xs text-[var(--text-muted)] truncate">
                                {MODE_LABELS_AR[lvl.mode]} · صعوبة: {DIFFICULTY_LABELS_AR[lvl.difficulty]}
                                {lvl.timeLimitSec ? ` · ${lvl.timeLimitSec}ث` : ''}
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-col items-end gap-1 shrink-0">
                            <div className="flex items-center gap-0.5">
                              {[1, 2, 3].map((n) => (
                                <Star
                                  key={n}
                                  className={`w-3.5 h-3.5 ${
                                    (prog?.stars ?? 0) >= n
                                      ? 'text-[#d9a441] fill-[#d9a441]'
                                      : 'text-[var(--border-subtle)]'
                                  }`}
                                />
                              ))}
                            </div>
                            <span className="text-[11px] font-mono-num text-[var(--text-muted)]">
                              +{lvl.rewardCoins} عملة
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </section>
      </div>
    );
  }

  // --- MAIN REGION-BY-REGION VERTICAL JOURNEY MAP (ALL 76 STAGES × 7 SECTIONS) ---
  const trimmedQuery = searchQuery.trim();
  const visibleStages = journey.perStage.filter((entry) => {
    if (filter === 'unlocked' && (!entry.isUnlocked || entry.isCompleted)) return false;
    if (filter === 'completed' && !entry.isCompleted) return false;
    if (filter === 'locked' && entry.isUnlocked) return false;
    if (trimmedQuery && !entry.stage.titleAr.includes(trimmedQuery)) return false;
    return true;
  });

  const currentEntry = journey.perStage.find((s) => s.isCurrent);

  return (
    <div className="space-y-5 animate-fade-up max-w-3xl mx-auto">
      {/* Overall Journey Progress Banner */}
      <section className="relative rounded-3xl overflow-hidden border border-[var(--border-subtle)] shadow-md">
        <img
          src={SOCOTRA_MEDIA.hero_day.src}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-28 dark:opacity-25"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[var(--bg-surface)]/82 via-[var(--bg-surface)]/92 to-[var(--bg-surface)]/96 backdrop-blur-[2px]"
        />

        <div className="relative z-10 p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-forest)] dark:text-[#7ed4ab]">
                <Compass className="w-4 h-4" />
                <span>
                  {stages.length} مرحلة · {journey.totalSectionsCount} قسماً · {journey.overallTotal} لغز
                </span>
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--text-primary)]">
                حديبو ← قلنسية ← إرسل
              </h1>
              <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
                كل مرحلة تضم 7 أقسام متنوعة تمزج بين مناطق سقطرى المختلفة وتحدياتها.
              </p>
            </div>

            {journey.journeyCompleted ? (
              <button
                type="button"
                onClick={onOpenFinalVictory}
                className="w-full sm:w-auto min-h-[48px] px-5 rounded-2xl bg-[#c69f63] hover:bg-[#b89050] text-[#14221d] font-display font-extrabold text-sm inline-flex items-center justify-center gap-2 shadow-md transition cursor-pointer shrink-0 whitespace-nowrap"
              >
                <Trophy className="w-5 h-5" />
                <span>شهادة إتمام الرحلة</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleContinueCurrent}
                className="w-full sm:w-auto min-h-[48px] px-5 rounded-2xl bg-[var(--accent-crimson)] hover:bg-[var(--accent-crimson-hover)] text-white font-display font-bold text-sm inline-flex items-center justify-center gap-2 shadow-md transition active:scale-[0.98] cursor-pointer shrink-0 whitespace-nowrap"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>
                  {journey.overallCompleted === 0
                    ? 'ابدأ من حديبو'
                    : currentEntry
                    ? `تابع: ${currentEntry.stage.titleAr}`
                    : 'متابعة الرحلة'}
                </span>
              </button>
            )}
          </div>

          <div className="space-y-2 pt-1">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm font-semibold">
              <span className="text-[var(--text-primary)]">
                المراحل:{' '}
                <strong className="font-mono-num">
                  {journey.completedStageIds.length}/{stages.length}
                </strong>
                <span aria-hidden="true"> · </span>
                الأقسام:{' '}
                <strong className="font-mono-num">
                  {journey.completedSectionsTotal}/{journey.totalSectionsCount}
                </strong>
              </span>
              <span className="text-[var(--text-secondary)] font-mono-num">
                الألغاز: {journey.overallCompleted}/{journey.overallTotal} · {totalStars}★ · {journey.overallPercent}%
              </span>
            </div>
            <div className="h-3 rounded-full bg-[var(--bg-surface-muted)] overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-l from-[var(--accent-forest)] via-[#d9a441] to-[var(--accent-crimson)] transition-all duration-500"
                style={{ width: `${journey.overallPercent}%` }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Search + Filter Bar */}
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 sm:p-4 space-y-3">
        <div className="relative">
          <Search
            aria-hidden="true"
            className="pointer-events-none w-4 h-4 text-[var(--text-muted)] absolute right-3.5 top-1/2 -translate-y-1/2"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ابحث عن مرحلة بالاسم العربي..."
            aria-label="ابحث عن مرحلة بالاسم العربي"
            dir="rtl"
            className="w-full min-h-[44px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/55 pr-10 pl-10 text-sm font-medium text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-forest)] transition"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="مسح البحث"
              className="absolute left-2 top-1/2 -translate-y-1/2 min-w-[30px] min-h-[30px] rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {(
              [
                { id: 'all', label: `الكل (${stages.length})` },
                {
                  id: 'unlocked',
                  label: `المتاحة (${journey.perStage.filter((s) => s.isUnlocked && !s.isCompleted).length})`,
                },
                { id: 'completed', label: `المكتملة (${journey.completedStageIds.length})` },
                {
                  id: 'locked',
                  label: `المغلقة (${stages.length - journey.unlockedStageIds.length})`,
                },
              ] as Array<{ id: StageFilter; label: string }>
            ).map((f) => {
              const active = filter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilter(f.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 min-h-[36px] transition cursor-pointer ${
                    active
                      ? 'bg-[var(--accent-forest)] text-white'
                      : 'bg-[var(--bg-surface-muted)]/70 text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>

          {!journey.journeyCompleted && (
            <button
              type="button"
              onClick={handleJumpToCurrent}
              className="text-xs font-bold text-[var(--accent-crimson)] hover:underline cursor-pointer whitespace-nowrap"
            >
              الانتقال للمرحلة الحالية
            </button>
          )}
        </div>
      </section>

      {/* Locked Stage Notice */}
      {lockedNotice && (
        <div
          role="status"
          className="rounded-2xl border border-[var(--accent-crimson)]/40 bg-[var(--accent-crimson)]/10 px-4 py-3 text-sm font-semibold text-[var(--accent-crimson)] flex items-center gap-2 animate-fade-up"
        >
          <Lock className="w-4 h-4 shrink-0" />
          <span>{lockedNotice}</span>
        </div>
      )}

      {/* Connected Stage Path */}
      {visibleStages.length === 0 ? (
        <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-12 text-center space-y-1.5">
          <p className="font-display font-bold text-base text-[var(--text-primary)]">
            لا توجد مراحل مطابقة لهذا البحث أو التصفية
          </p>
          <p className="text-xs text-[var(--text-secondary)]">
            غيّر التصفية أو ابحث بالتهجئة العربية الدقيقة.
          </p>
        </div>
      ) : (
        <section aria-label="مسار جميع مراحل سقطرى" className="space-y-3 pb-2">
          {visibleStages.map((entry, visIdx) => {
            const {
              stage,
              completedSections,
              totalSections,
              completedCount,
              totalCount,
              isUnlocked,
              isCompleted,
              isCurrent,
              percent,
            } = entry;

            const globalIdx = journey.perStage.findIndex((s) => s.stage.id === stage.id);
            const prevStage = globalIdx > 0 ? journey.perStage[globalIdx - 1].stage : null;
            const isLast = visIdx === visibleStages.length - 1;
            const isFinalStage = stage.order === stages.length;
            const isShaking = shakingStageId === stage.id;
            const backdrop = SOCOTRA_MEDIA[stage.imageKey]?.src ?? SOCOTRA_MEDIA.hero_day.src;

            return (
              <div
                key={stage.id}
                ref={isCurrent ? currentCardRef : undefined}
                className="relative flex items-stretch gap-3 sm:gap-4"
              >
                {/* Vertical Spine & Stage Number Node */}
                <div className="flex flex-col items-center shrink-0 w-11">
                  <div
                    className={`relative z-10 w-11 h-11 rounded-2xl flex items-center justify-center font-mono-num font-extrabold text-sm border-2 transition-all shrink-0 ${
                      isCompleted
                        ? 'bg-[var(--accent-forest)] border-[var(--accent-forest)] text-white'
                        : isCurrent
                        ? 'bg-[var(--accent-crimson)] border-[#f3cb74] text-white shadow-md ring-4 ring-[var(--accent-crimson)]/20'
                        : isUnlocked
                        ? 'bg-[var(--bg-surface)] border-[var(--accent-forest)] text-[var(--text-primary)]'
                        : 'bg-[var(--bg-surface-muted)] border-[var(--border-subtle)] text-[var(--text-muted)]'
                    }`}
                  >
                    {isCompleted ? (
                      <Check className="w-5 h-5" />
                    ) : isUnlocked ? (
                      isFinalStage ? <Flag className="w-5 h-5" /> : stage.order
                    ) : (
                      <Lock className="w-4 h-4" />
                    )}
                  </div>

                  {!isLast && (
                    <div
                      aria-hidden="true"
                      className={`flex-1 min-h-[20px] mt-1 rounded-full ${
                        isCompleted
                          ? 'w-1 bg-[var(--accent-forest)]'
                          : isCurrent
                          ? 'w-1 bg-gradient-to-b from-[var(--accent-crimson)] to-[var(--border-subtle)]'
                          : 'w-0 border-r-2 border-dashed border-[var(--border-subtle)]'
                      }`}
                    />
                  )}
                </div>

                {/* Stage Card */}
                <button
                  type="button"
                  onClick={() => handleStageClick(stage.id)}
                  aria-disabled={!isUnlocked}
                  className={`relative flex-1 text-right rounded-2xl border-2 overflow-hidden transition duration-150 cursor-pointer ${
                    isShaking ? 'animate-shake' : ''
                  } ${
                    isCompleted
                      ? 'border-[var(--accent-forest)] bg-[var(--bg-surface)] hover:shadow-sm'
                      : isCurrent
                      ? 'border-[var(--accent-crimson)] bg-[var(--bg-surface)] shadow-md hover:shadow-lg'
                      : isUnlocked
                      ? 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--accent-forest)]'
                      : 'border-dashed border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/55 opacity-75 hover:opacity-90'
                  }`}
                >
                  {isUnlocked && (
                    <>
                      <img
                        src={backdrop}
                        alt=""
                        aria-hidden="true"
                        referrerPolicy="no-referrer"
                        className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-12 dark:opacity-16"
                      />
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 bg-gradient-to-l from-[var(--bg-surface)]/84 via-[var(--bg-surface)]/92 to-[var(--bg-surface)]/96"
                      />
                    </>
                  )}

                  <div className="relative z-10 px-4 py-3.5 sm:px-5 sm:py-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
                          <span className="text-[var(--text-muted)] font-mono-num">
                            مرحلة {stage.order}
                          </span>
                          <span className="text-[var(--text-muted)]">
                            · {DIFFICULTY_LABELS_AR[stage.difficultyBand]}
                          </span>
                          {stage.milestoneLabelAr && (
                            <span className="text-[var(--accent-crimson)] font-bold">
                              · {stage.milestoneLabelAr}
                            </span>
                          )}
                          {isCurrent && !isCompleted && (
                            <span className="text-[var(--accent-forest)] dark:text-[#7ed4ab] font-bold">
                              · المرحلة الحالية
                            </span>
                          )}
                          {isCompleted && (
                            <span className="text-[var(--accent-forest)] dark:text-[#7ed4ab] font-bold">
                              · مكتملة ✓
                            </span>
                          )}
                        </div>

                        <h2 className="font-display text-lg sm:text-xl font-extrabold text-[var(--text-primary)] truncate">
                          {stage.titleAr}
                        </h2>
                        <p className="text-[11px] sm:text-xs text-[var(--text-secondary)] truncate">
                          {isUnlocked
                            ? `الأقسام: ${completedSections}/${totalSections} · الألغاز: ${completedCount}/${totalCount}`
                            : prevStage
                            ? `مغلقة — أكمل «${prevStage.titleAr}» لفتحها`
                            : stage.subtitleAr}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono-num text-xs sm:text-sm font-extrabold text-[var(--text-primary)]">
                          {completedSections}/{totalSections}
                        </span>
                        {isUnlocked ? (
                          <ChevronLeft className="w-4 h-4 text-[var(--text-muted)]" />
                        ) : (
                          <Lock className="w-4 h-4 text-[var(--text-muted)]" />
                        )}
                      </div>
                    </div>

                    <div className="h-1.5 rounded-full bg-[var(--bg-surface-muted)] overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          isCompleted
                            ? 'bg-[var(--accent-forest)]'
                            : 'bg-gradient-to-l from-[var(--accent-forest)] to-[var(--accent-crimson)]'
                        }`}
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  </div>
                </button>
              </div>
            );
          })}
        </section>
      )}
    </div>
  );
};
