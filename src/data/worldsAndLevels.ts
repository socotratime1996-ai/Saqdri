import type {
  AchievementDef,
  Difficulty,
  GameLevel,
  LeaderboardEntry,
  PuzzleMode,
  WorldDefinition,
} from '../types/game';
import { INITIAL_LOCATIONS } from './locations';

export const UNIFIED_WORLD_ID = 'socotra';

/**
 * Single unified progression container — zero geographical terrain categories.
 */
export const INITIAL_WORLDS: WorldDefinition[] = [
  {
    id: UNIFIED_WORLD_ID,
    titleAr: 'رحلة ساقطري الموحّدة',
    titleEn: 'رحلة ساقطري الموحّدة',
    subtitleAr: 'اكتشف جميع أسماء مناطق سقطرى في مسار واحد متدرج حسب صعوبة الكلمة فقط.',
    imageKey: 'hero_day',
    defaultTheme: 'day',
    unlockStarsRequired: 0,
    completionBonusCoins: 600,
    completionBonusXp: 900,
    accentHex: '#144232',
    plannedLevelCount: INITIAL_LOCATIONS.length,
  },
];

const DIFFICULTY_RANK: Record<Difficulty, number> = {
  easy: 0,
  medium: 1,
  hard: 2,
  expert: 3,
};

// Rotates across all active word puzzle modes — zero multiple-choice or picture modes
const MODE_ROTATION: PuzzleMode[] = [
  'word_search',
  'missing',
  'unscramble',
  'complete_name',
  'word_challenge',
  'advanced_letters',
];

function rewardForDifficulty(difficulty: Difficulty): { coins: number; xp: number; timeLimitSec?: number } {
  switch (difficulty) {
    case 'easy':
      return { coins: 45, xp: 55 };
    case 'medium':
      return { coins: 65, xp: 80 };
    case 'hard':
      return { coins: 90, xp: 115 };
    case 'expert':
      return { coins: 125, xp: 160, timeLimitSec: 90 };
  }
}

/**
 * Unified sequential level list spanning ALL 76 exact Socotra location names,
 * ordered purely by word complexity (easy -> medium -> hard -> expert).
 * Showcases Arabic Word Search (RTL & TTB only), Missing Letters, Unscramble,
 * Complete Name, Word Challenge, Advanced Letters, and Time Challenge.
 */
export const INITIAL_LEVELS: GameLevel[] = (() => {
  const ordered = [...INITIAL_LOCATIONS].sort((a, b) => {
    const dDiff = DIFFICULTY_RANK[a.difficulty] - DIFFICULTY_RANK[b.difficulty];
    if (dDiff !== 0) return dDiff;
    const lenA = Array.from(a.name.trim()).filter((c) => c !== ' ').length;
    const lenB = Array.from(b.name.trim()).filter((c) => c !== ' ').length;
    if (lenA !== lenB) return lenA - lenB;
    return a.id.localeCompare(b.id);
  });

  return ordered.map((loc, idx) => {
    const order = idx + 1;
    let mode: PuzzleMode = MODE_ROTATION[idx % MODE_ROTATION.length];
    // Every 8th level is a timed word challenge
    if (order % 8 === 0) mode = 'time_attack';
    // Keep very short 2-letter words on word_search/unscramble/missing
    if (loc.difficulty === 'easy' && mode === 'advanced_letters') mode = 'word_search';

    const reward = rewardForDifficulty(loc.difficulty);
    const isTimeAttack = mode === 'time_attack';
    const environment = loc.difficulty === 'expert' || order % 5 === 0 ? 'night' : 'day';

    return {
      id: `lvl-${String(order).padStart(2, '0')}`,
      order,
      worldId: UNIFIED_WORLD_ID,
      locationId: loc.id,
      mode,
      difficulty: loc.difficulty,
      environment,
      timeLimitSec: isTimeAttack ? 70 : reward.timeLimitSec,
      targetCount: isTimeAttack ? (loc.difficulty === 'expert' ? 4 : 3) : undefined,
      rewardCoins: isTimeAttack ? reward.coins + 25 : reward.coins,
      rewardXp: isTimeAttack ? reward.xp + 30 : reward.xp,
    };
  });
})();

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first_step',
    titleAr: 'بداية الرحلة',
    descriptionAr: 'أكمل أول مستوى في ساقطري.',
    target: 1,
    rewardCoins: 40,
    category: 'progress',
  },
  {
    id: 'explorer_5',
    titleAr: 'خطوات أولى',
    descriptionAr: 'اكتشف 5 أسماء مواقع.',
    target: 5,
    rewardCoins: 80,
    category: 'progress',
  },
  {
    id: 'explorer_15',
    titleAr: 'جامع الأسماء',
    descriptionAr: 'اكتشف 15 اسم موقع.',
    target: 15,
    rewardCoins: 160,
    category: 'progress',
  },
  {
    id: 'perfect_3',
    titleAr: 'دقة متناهية',
    descriptionAr: 'احصل على 3 نجوم في 3 مستويات.',
    target: 3,
    rewardCoins: 100,
    category: 'mastery',
  },
  {
    id: 'perfect_10',
    titleAr: 'حافظ الكلمات',
    descriptionAr: 'احصل على 3 نجوم في 10 مستويات.',
    target: 10,
    rewardCoins: 220,
    category: 'mastery',
  },
  {
    id: 'streak_3',
    titleAr: 'عودة يومية',
    descriptionAr: 'حافظ على سلسلة لعب لـ 3 أيام متتالية.',
    target: 3,
    rewardCoins: 90,
    category: 'streak',
  },
  {
    id: 'world_clear_1',
    titleAr: 'اجتياز المرحلة الأولى',
    descriptionAr: 'أكمل 10 مستويات في المسار الموحّد.',
    target: 10,
    rewardCoins: 140,
    category: 'progress',
  },
  {
    id: 'picture_master',
    titleAr: 'خبير البحث والكلمات',
    descriptionAr: 'أكمل 3 ألغاز من البحث عن الكلمة أو الأنماط المتقدمة.',
    target: 3,
    rewardCoins: 100,
    category: 'mode',
  },
  {
    id: 'speed_runner',
    titleAr: 'تحدي الوقت',
    descriptionAr: 'اربح تحدي الوقت مرة واحدة على الأقل.',
    target: 1,
    rewardCoins: 110,
    category: 'mode',
  },
  {
    id: 'master_20',
    titleAr: 'خبير ساقطري',
    descriptionAr: 'أكمل 20 مستوى من المسار الموحّد.',
    target: 20,
    rewardCoins: 350,
    category: 'progress',
  },
];

export const SEEDED_WEEKLY_BENCHMARKS: LeaderboardEntry[] = [];

export const MODE_LABELS_AR: Record<string, string> = {
  word_search: 'البحث عن الكلمة',
  missing: 'الحروف الناقصة',
  unscramble: 'رتّب الحروف',
  complete_name: 'أكمل اسم الموقع',
  word_challenge: 'تحدي الكلمة',
  time_attack: 'تحدي الوقت',
  advanced_letters: 'لغز الحروف المتقدم',
};

export const DIFFICULTY_LABELS_AR: Record<string, string> = {
  easy: 'سهل',
  medium: 'متوسط',
  hard: 'صعب',
  expert: 'خبير',
};
