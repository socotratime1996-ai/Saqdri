export type GameScreen =
  | 'splash'
  | 'menu'
  | 'worlds'
  | 'map'
  | 'play'
  | 'daily'
  | 'profile'
  | 'achievements'
  | 'settings'
  | 'admin';

export type PuzzleMode =
  | 'word_search'
  | 'missing'
  | 'unscramble'
  | 'complete_name'
  | 'word_challenge'
  | 'time_attack'
  | 'advanced_letters'
  | 'mcq'
  | 'clue_guess'
  | 'identify_place'
  | 'match_pairs'
  | 'fill_blank'
  | 'scene_id';

export type Difficulty = 'easy' | 'medium' | 'hard' | 'expert';

export type ThemeMode = 'day' | 'night';

export type SectionThemeId =
  | 'villages'
  | 'beaches'
  | 'mountains_caves'
  | 'flora'
  | 'wildlife'
  | 'marine'
  | 'reserves'
  | 'culture'
  | 'geography_history'
  | 'landmarks';

export type PuzzleContent =
  | {
      kind: 'mcq';
      questionAr: string;
      optionsAr: string[];
      correctIndex: number;
      explanationAr: string;
      answerLabelAr: string;
    }
  | {
      kind: 'clue_guess';
      promptAr: string;
      cluesAr: string[];
      optionsAr: string[];
      correctIndex: number;
      explanationAr: string;
      answerLabelAr: string;
    }
  | {
      kind: 'identify_place';
      promptAr: string;
      cluesAr: string[];
      optionsAr: string[];
      correctIndex: number;
      explanationAr: string;
      answerLabelAr: string;
    }
  | {
      kind: 'match_pairs';
      promptAr: string;
      pairs: Array<{ left: string; right: string }>;
      explanationAr: string;
      answerLabelAr: string;
    }
  | {
      kind: 'fill_blank';
      sentenceBeforeAr: string;
      sentenceAfterAr: string;
      answerWordAr: string;
      optionsAr: string[];
      correctIndex: number;
      explanationAr: string;
      answerLabelAr: string;
    }
  | {
      kind: 'scene_id';
      imageKey: string;
      questionAr: string;
      optionsAr: string[];
      correctIndex: number;
      explanationAr: string;
      answerLabelAr: string;
    };

// Unified single category for all Socotra locations — no geographical terrain subdivisions
export type WorldId = string;

export interface SocotraLocation {
  id: string;
  name: string; // Exact original Arabic spelling — never translated, renamed, or altered
  worldId: WorldId; // Unified category ('socotra')
  difficulty: Difficulty; // Computed strictly from word complexity
  photoKey: string; // Legacy compatibility field (never displayed as a location image)
  clue?: string; // Optional non-geographical word-structure hint only
}

export interface WorldDefinition {
  id: WorldId;
  titleAr: string;
  titleEn: string;
  subtitleAr: string;
  imageKey: string;
  defaultTheme: ThemeMode;
  unlockStarsRequired: number;
  completionBonusCoins: number;
  completionBonusXp: number;
  accentHex: string;
  plannedLevelCount: number;
}

export interface StageSectionDefinition {
  id: string;
  stageId: string;
  order: number; // 1..7 within stage
  titleAr: string; // Unique Arabic section title
  themeId: SectionThemeId;
  themeLabelAr: string;
  focusLocationId: string; // Distinct Socotra region (NEVER equal to stage anchor!)
  focusLocationName: string; // Exact verified Arabic name
  difficulty: Difficulty;
  difficultyLabelAr: string;
  levelIds: string[]; // Ordered puzzles inside this section (multiple per section)
}

export interface StageDefinition {
  id: string;
  order: number; // 1..76
  titleAr: string; // Real Socotra anchor location name (stage title ONLY)
  subtitleAr: string; // Journey order / difficulty label
  milestoneLabelAr?: string; // بداية الرحلة / منتصف الرحلة / المحطة الختامية
  anchorLocationId: string;
  difficultyBand: Difficulty;
  theme: ThemeMode;
  imageKey: string;
  accentHex: string;
  sections: StageSectionDefinition[];
  levelIds: string[]; // Flattened exact ordered level IDs across all 7 sections
  completionBonusCoins: number;
  completionBonusXp: number;
}

export interface GameLevel {
  id: string;
  order: number;
  worldId: WorldId;
  stageId?: string;
  sectionId?: string;
  locationId: string;
  mode: PuzzleMode;
  titleAr?: string;
  difficulty: Difficulty;
  environment: ThemeMode;
  timeLimitSec?: number;
  targetCount?: number;
  rewardCoins: number;
  rewardXp: number;
  content?: PuzzleContent;
}

export interface LevelProgress {
  levelId: string;
  stars: number; // 0..3
  bestScore: number;
  attempts: number;
  completedAt: string;
}

export interface LeaderboardEntry {
  id: string;
  playerName: string;
  score: number;
  stars: number;
  levelCount: number;
  streak: number;
  weekKey: string;
  updatedAt: string;
  isCurrentPlayer?: boolean;
}

export interface AchievementDef {
  id: string;
  titleAr: string;
  descriptionAr: string;
  target: number;
  rewardCoins: number;
  category: 'progress' | 'streak' | 'mastery' | 'world' | 'mode';
}

export interface PlayerSettings {
  theme: ThemeMode;
  musicVolume: number; // 0..1
  sfxVolume: number; // 0..1
  musicEnabled: boolean;
  sfxEnabled: boolean;
  showInfoCardAfterWin: boolean;
}

export interface PlayerProgress {
  playerName: string;
  coins: number;
  xp: number;
  totalScore: number;
  bestTimeAttackScore: number;
  streak: number;
  lastPlayedDate: string; // YYYY-MM-DD
  lastDailyLoginClaim: string; // YYYY-MM-DD
  dailyChallengeCompletedDate: string; // YYYY-MM-DD
  weekendChallengeCompletedKey: string;
  completedLevels: Record<string, LevelProgress>;
  discoveredLocationIds: string[];
  claimedWorldBonuses: WorldId[];
  unlockedAchievementIds: string[];
  hintsUsedTotal: number;
  perfectLevelsCount: number;
  timeAttackWins: number;
  pictureWins: number;
  // Stage-based island exploration journey state (saved locally in localStorage)
  unlockedStageIds?: string[];
  currentStageId?: string;
  claimedStageBonuses?: string[];
  journeyCompleted?: boolean;
}

export interface GameConfigOverrides {
  locations: SocotraLocation[];
  worlds: WorldDefinition[];
  levels: GameLevel[];
  dailyOverrideLocationId: string | null;
  leaderboardEnabled: boolean;
  adminPin?: string; // Legacy plaintext field kept optional only for one-time read/migration
  adminPinHash?: string;
  adminPinSalt?: string;
}

export interface VictorySummary {
  level: GameLevel;
  location: SocotraLocation;
  stars: number;
  score: number;
  coinsEarned: number;
  xpEarned: number;
  worldBonusEarned: number;
  newlyUnlockedAchievements: AchievementDef[];
  newlyUnlockedWorld?: WorldDefinition;
  isDaily?: boolean;
  isWeekend?: boolean;
  solvedCount?: number;
  explanationAr?: string;
  answerLabelAr?: string;
  // Section, Stage completion & final island victory flags
  completedSection?: StageSectionDefinition;
  completedStage?: StageDefinition;
  stageCompletedPuzzles?: number;
  nextUnlockedStage?: StageDefinition;
  stageBonusCoins?: number;
  isFinalJourneyVictory?: boolean;
  totalJourneyLevels?: number;
  totalJourneySections?: number;
  totalJourneyRegions?: number;
}
