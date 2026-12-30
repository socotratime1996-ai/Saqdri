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
  | 'advanced_letters';

export type Difficulty = 'easy' | 'medium' | 'hard' | 'expert';

export type ThemeMode = 'day' | 'night';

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

export interface GameLevel {
  id: string;
  order: number;
  worldId: WorldId;
  locationId: string;
  mode: PuzzleMode;
  difficulty: Difficulty;
  environment: ThemeMode;
  timeLimitSec?: number;
  targetCount?: number;
  rewardCoins: number;
  rewardXp: number;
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
}

export interface GameConfigOverrides {
  locations: SocotraLocation[];
  worlds: WorldDefinition[];
  levels: GameLevel[];
  dailyOverrideLocationId: string | null;
  leaderboardEnabled: boolean;
  adminPin: string;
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
}
