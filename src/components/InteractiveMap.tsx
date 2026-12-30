import React, { useMemo, useState } from 'react';
import { Lock, Play, Shuffle, Star } from 'lucide-react';
import { DIFFICULTY_LABELS_AR, MODE_LABELS_AR } from '../data/worldsAndLevels';
import type { Difficulty, GameLevel, PlayerProgress, SocotraLocation, WorldDefinition, WorldId } from '../types/game';
import { normalizeWordChars } from '../utils/puzzleEngine';
import { getTotalStars } from '../utils/storage';

interface InteractiveMapProps {
  worlds: WorldDefinition[];
  levels: GameLevel[];
  locations: SocotraLocation[];
  progress: PlayerProgress;
  onSelectLevel: (level: GameLevel) => void;
  onPlayRandom: () => void;
  initialWorldId?: WorldId | 'all';
  initialDifficulty?: Difficulty | 'all';
}

const DIFFICULTY_FILTERS: Array<{ id: Difficulty | 'all'; label: string }> = [
  { id: 'all', label: 'الكل' },
  { id: 'easy', label: 'سهل' },
  { id: 'medium', label: 'متوسط' },
  { id: 'hard', label: 'صعب' },
  { id: 'expert', label: 'خبير' },
];

export const InteractiveMap: React.FC<InteractiveMapProps> = ({
  levels,
  locations,
  progress,
  onSelectLevel,
  onPlayRandom,
  initialDifficulty = 'all',
}) => {
  const [selectedDifficulty, setSelectedDifficulty] = useState<Difficulty | 'all'>(initialDifficulty);
  const [focusedLevelId, setFocusedLevelId] = useState<string | null>(levels[0]?.id ?? null);

  const totalStars = getTotalStars(progress);
  const completedCount = Object.keys(progress.completedLevels).length;

  const locMap = useMemo(() => {
    const map = new Map<string, SocotraLocation>();
    locations.forEach((l) => map.set(l.id, l));
    return map;
  }, [locations]);

  const sortedLevels = useMemo(
    () => [...levels].sort((a, b) => a.order - b.order),
    [levels]
  );

  // All levels in the unified system unlock sequentially, plus the first 3 of each difficulty tier stay accessible
  const isLevelUnlocked = (level: GameLevel) => {
    if (level.order <= 3) return true;
    const prev = sortedLevels.find((l) => l.order === level.order - 1);
    if (prev && progress.completedLevels[prev.id]) return true;
    if (progress.completedLevels[level.id]) return true;
    // Allow players to try the opening level of any difficulty tier immediately
    const firstOfDiff = sortedLevels.find((l) => l.difficulty === level.difficulty);
    if (firstOfDiff?.id === level.id) return true;
    return false;
  };

  const visibleLevels = useMemo(() => {
    return selectedDifficulty === 'all'
      ? sortedLevels
      : sortedLevels.filter((l) => l.difficulty === selectedDifficulty);
  }, [sortedLevels, selectedDifficulty]);

  const focusedLevel =
    sortedLevels.find((l) => l.id === focusedLevelId) ?? visibleLevels[0] ?? null;
  const focusedLoc = focusedLevel ? locMap.get(focusedLevel.locationId) : null;
  const focusedProg = focusedLevel ? progress.completedLevels[focusedLevel.id] : null;
  const focusedUnlocked = focusedLevel ? isLevelUnlocked(focusedLevel) : false;

  return (
    <div className="space-y-5 animate-fade-up">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--text-primary)]">
            المسار الموحّد لمستويات سقطرى
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-0.5">
            جميع المواقع الـ {locations.length} في فئة واحدة متدرجة حسب صعوبة الكلمة فقط · مكتمل {completedCount}/{sortedLevels.length}
          </p>
        </div>

        <button
          type="button"
          onClick={onPlayRandom}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-xl bg-[var(--accent-forest)] hover:bg-[var(--accent-forest-hover)] text-white text-sm font-semibold whitespace-nowrap shrink-0 transition active:scale-[0.98] cursor-pointer"
        >
          <Shuffle className="w-4 h-4" />
          <span>اختيار عشوائي</span>
        </button>
      </div>

      {/* Difficulty Filter Tabs (Word Complexity Only) */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {DIFFICULTY_FILTERS.map((f) => {
            const count =
              f.id === 'all'
                ? sortedLevels.length
                : sortedLevels.filter((l) => l.difficulty === f.id).length;
            const active = selectedDifficulty === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setSelectedDifficulty(f.id)}
                className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 min-h-[40px] transition cursor-pointer ${
                  active
                    ? 'bg-[var(--accent-forest)] text-white'
                    : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
                }`}
              >
                {f.label} ({count})
              </button>
            );
          })}
        </div>

        <span className="text-sm font-mono-num text-[var(--text-secondary)]">
          {totalStars}★ نجوم مكتسبة
        </span>
      </div>

      {/* Highlighted Level Panel */}
      {focusedLevel && focusedLoc && (
        <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
              <span>المستوى {focusedLevel.order}</span>
              <span aria-hidden="true">·</span>
              <span>صعوبة الكلمة: {DIFFICULTY_LABELS_AR[focusedLevel.difficulty]}</span>
              <span aria-hidden="true">·</span>
              <span>{focusedLevel.environment === 'night' ? 'أجواء ليلية' : 'أجواء نهارية'}</span>
            </div>

            <h2 className="font-display text-2xl font-extrabold text-[var(--text-primary)]">
              {focusedProg ? focusedLoc.name : `اسم من ${normalizeWordChars(focusedLoc.name).length} أحرف`}
            </h2>

            <p className="text-sm text-[var(--text-secondary)]">
              النمط: <strong>{MODE_LABELS_AR[focusedLevel.mode]}</strong> · المكافأة:{' '}
              <span className="font-mono-num">{focusedLevel.rewardCoins} عملة</span>
              {' · '}
              <span className="font-mono-num">{focusedLevel.rewardXp} خبرة</span>
              {focusedLevel.timeLimitSec ? ` · ${focusedLevel.timeLimitSec} ثانية` : ''}
            </p>

            <div className="flex items-center gap-1 pt-0.5">
              {[1, 2, 3].map((n) => (
                <Star
                  key={n}
                  className={`w-5 h-5 ${
                    (focusedProg?.stars ?? 0) >= n
                      ? 'text-[#d9a441] fill-[#d9a441]'
                      : 'text-[var(--border-subtle)]'
                  }`}
                />
              ))}
              {focusedProg && (
                <span className="text-xs text-[var(--text-muted)] font-mono-num mr-2">
                  أفضل نتيجة: {focusedProg.bestScore}
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            disabled={!focusedUnlocked}
            onClick={() => onSelectLevel(focusedLevel)}
            className="w-full sm:w-auto min-w-[180px] min-h-[50px] px-6 rounded-2xl bg-[var(--accent-crimson)] hover:bg-[var(--accent-crimson-hover)] disabled:opacity-45 disabled:cursor-not-allowed text-white font-display font-bold text-base inline-flex items-center justify-center gap-2 transition active:scale-[0.98] cursor-pointer"
          >
            {focusedUnlocked ? (
              <>
                <Play className="w-5 h-5 fill-current" />
                <span>{focusedProg ? 'إعادة اللعب' : 'ابدأ المستوى'}</span>
              </>
            ) : (
              <>
                <Lock className="w-4 h-4" />
                <span>مستوى مغلق</span>
              </>
            )}
          </button>
        </div>
      )}

      {/* Unified Sequential Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
        {visibleLevels.map((lvl) => {
          const loc = locMap.get(lvl.locationId);
          const prog = progress.completedLevels[lvl.id];
          const unlocked = isLevelUnlocked(lvl);
          const isSelected = focusedLevel?.id === lvl.id;
          return (
            <button
              key={lvl.id}
              type="button"
              onClick={() => {
                setFocusedLevelId(lvl.id);
                if (unlocked && isSelected) onSelectLevel(lvl);
              }}
              className={`text-right rounded-2xl border p-4 flex items-center justify-between gap-3 min-h-[76px] transition cursor-pointer ${
                isSelected
                  ? 'bg-[var(--bg-surface)] border-[var(--accent-forest)] shadow-sm'
                  : unlocked
                  ? 'bg-[var(--bg-surface)] border-[var(--border-subtle)] hover:border-[var(--accent-forest)]'
                  : 'bg-[var(--bg-surface-muted)]/60 border-[var(--border-subtle)] opacity-65'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center font-mono-num font-bold text-sm shrink-0 ${
                    prog
                      ? 'bg-[var(--accent-forest)] text-white'
                      : unlocked
                      ? 'bg-[var(--accent-crimson)] text-white'
                      : 'bg-[var(--bg-surface-muted)] text-[var(--text-muted)]'
                  }`}
                >
                  {unlocked ? lvl.order : <Lock className="w-4 h-4" />}
                </div>
                <div className="min-w-0">
                  <div className="font-display font-bold text-sm text-[var(--text-primary)] truncate">
                    {prog && loc ? loc.name : `المستوى ${lvl.order}`}
                  </div>
                  <div className="text-xs text-[var(--text-muted)] truncate">
                    {DIFFICULTY_LABELS_AR[lvl.difficulty]} · {MODE_LABELS_AR[lvl.mode]}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-0.5 shrink-0">
                {[1, 2, 3].map((n) => (
                  <Star
                    key={n}
                    className={`w-4 h-4 ${
                      (prog?.stars ?? 0) >= n
                        ? 'text-[#d9a441] fill-[#d9a441]'
                        : 'text-[var(--border-subtle)]'
                    }`}
                  />
                ))}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
