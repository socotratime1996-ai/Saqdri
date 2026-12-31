import type {
  AchievementDef,
  GameLevel,
  LeaderboardEntry,
  WorldDefinition,
} from '../types/game';
import { INITIAL_JOURNEY_LEVELS, INITIAL_JOURNEY_STAGES } from './journeyStages';
import { INITIAL_LOCATIONS } from './locations';

export { INITIAL_JOURNEY_STAGES };

export const UNIFIED_WORLD_ID = 'socotra';

/**
 * Single unified progression container covering every unique Socotra region stage.
 */
export const INITIAL_WORLDS: WorldDefinition[] = [
  {
    id: UNIFIED_WORLD_ID,
    titleAr: 'رحلة استكشاف جزيرة سقطرى',
    titleEn: 'رحلة استكشاف جزيرة سقطرى',
    subtitleAr: `ابدأ من حديبو، ومرّ بقلنسية، حتى تصل إلى إرسل عبر ${INITIAL_JOURNEY_STAGES.length} منطقة مستقلة.`,
    imageKey: 'hero_day',
    defaultTheme: 'day',
    unlockStarsRequired: 0,
    completionBonusCoins: 600,
    completionBonusXp: 900,
    accentHex: '#144232',
    plannedLevelCount: INITIAL_JOURNEY_LEVELS.length,
  },
];

/**
 * Full region-by-region puzzle list (3 progressive puzzles per unique Socotra region):
 *   Stage 1: حديبو (start, unlocked)
 *   Middle: قلنسية (medium)
 *   Final Stage: إرسل (hardest expert finale)
 */
export const INITIAL_LEVELS: GameLevel[] = INITIAL_JOURNEY_LEVELS;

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
  mcq: 'اختيار من متعدد',
  clue_guess: 'خمّن من التلميحات',
  identify_place: 'حدّد المكان الصحيح',
  match_pairs: 'توصيل المعالم',
  fill_blank: 'أكمل الكلمة الناقصة',
  scene_id: 'تعرّف على المشهد',
};

export const DIFFICULTY_LABELS_AR: Record<string, string> = {
  easy: 'سهل',
  medium: 'متوسط',
  hard: 'صعب',
  expert: 'خبير',
};
