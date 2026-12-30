import { INITIAL_LOCATIONS } from '../data/locations';
import { INITIAL_LEVELS, INITIAL_WORLDS } from '../data/worldsAndLevels';
import type {
  GameConfigOverrides,
  LeaderboardEntry,
  PlayerProgress,
  PlayerSettings,
  SocotraLocation,
} from '../types/game';

const KEYS = {
  progress: 'saqdri_progress_v1',
  settings: 'saqdri_settings_v1',
  config: 'saqdri_config_v1',
  leaderboard: 'saqdri_leaderboard_v1',
  introSeen: 'saqdri_intro_seen_v1',
};

export function getTodayKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getWeekKey(): string {
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 1);
  const days = Math.floor((now.getTime() - start.getTime()) / 86400000);
  const week = Math.ceil((days + start.getDay() + 1) / 7);
  return `${now.getFullYear()}-W${String(week).padStart(2, '0')}`;
}

export function isWeekendDay(): boolean {
  const day = new Date().getDay();
  return day === 5 || day === 6; // Friday / Saturday weekend
}

export function getDefaultProgress(): PlayerProgress {
  return {
    playerName: 'مستكشف سقطرى',
    coins: 200,
    xp: 0,
    totalScore: 0,
    bestTimeAttackScore: 0,
    streak: 0,
    lastPlayedDate: '',
    lastDailyLoginClaim: '',
    dailyChallengeCompletedDate: '',
    weekendChallengeCompletedKey: '',
    completedLevels: {},
    discoveredLocationIds: [],
    claimedWorldBonuses: [],
    unlockedAchievementIds: [],
    hintsUsedTotal: 0,
    perfectLevelsCount: 0,
    timeAttackWins: 0,
    pictureWins: 0,
  };
}

export function getDefaultSettings(): PlayerSettings {
  return {
    theme: 'day',
    musicVolume: 0.4,
    sfxVolume: 0.75,
    musicEnabled: true,
    sfxEnabled: true,
    showInfoCardAfterWin: true,
  };
}

export function getDefaultConfig(): GameConfigOverrides {
  return {
    locations: INITIAL_LOCATIONS,
    worlds: INITIAL_WORLDS,
    levels: INITIAL_LEVELS,
    dailyOverrideLocationId: null,
    leaderboardEnabled: true,
    adminPin: '1996',
  };
}

function safeRead<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return { ...fallback, ...JSON.parse(raw) };
  } catch {
    return fallback;
  }
}

const REMOVED_LOCATION_IDS = new Set(['hawalaf', 'taydaa']);
const REMOVED_LOCATION_NAMES = new Set(['حولاف', 'طيدع']);

export function loadProgress(): PlayerProgress {
  const loaded = safeRead<PlayerProgress>(KEYS.progress, getDefaultProgress());
  const cleanedDiscovered = Array.isArray(loaded.discoveredLocationIds)
    ? loaded.discoveredLocationIds.filter((id) => !REMOVED_LOCATION_IDS.has(id))
    : [];
  return {
    ...loaded,
    discoveredLocationIds: cleanedDiscovered,
  };
}

export function saveProgress(progress: PlayerProgress): void {
  try {
    window.localStorage.setItem(KEYS.progress, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function loadSettings(): PlayerSettings {
  return safeRead<PlayerSettings>(KEYS.settings, getDefaultSettings());
}

export function saveSettings(settings: PlayerSettings): void {
  try {
    window.localStorage.setItem(KEYS.settings, JSON.stringify(settings));
  } catch {
    // Ignore
  }
}

export function loadConfig(): GameConfigOverrides {
  const defaults = getDefaultConfig();
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = window.localStorage.getItem(KEYS.config);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<GameConfigOverrides>;
    const rawLocations = Array.isArray(parsed.locations) && parsed.locations.length > 0 ? parsed.locations : defaults.locations;
    const normalizedSaved: SocotraLocation[] = rawLocations
      .filter((loc) => !REMOVED_LOCATION_IDS.has(loc.id) && !REMOVED_LOCATION_NAMES.has(loc.name.trim()))
      .map((loc) => ({
        id: loc.id,
        name: loc.name,
        worldId: 'socotra',
        difficulty: loc.difficulty ?? 'medium',
        photoKey: loc.photoKey || 'hero_day',
        clue: loc.name.includes(' ') ? 'اسم يتكون من كلمتين' : loc.clue,
      }));

    // Merge any newly added default locations without removing or renaming existing ones (and deduplicate by id/name)
    const existingIds = new Set(normalizedSaved.map((l) => l.id));
    const existingNames = new Set(normalizedSaved.map((l) => l.name));
    const mergedLocations: SocotraLocation[] = [...normalizedSaved];
    for (const defLoc of defaults.locations) {
      if (!existingIds.has(defLoc.id) && !existingNames.has(defLoc.name)) {
        mergedLocations.push(defLoc);
      }
    }

    const rawLevels = Array.isArray(parsed.levels) && parsed.levels.length > 0 ? parsed.levels : defaults.levels;
    let migratedLevels =
      rawLevels.length < 67
        ? defaults.levels
        : rawLevels
            .filter((lv) => !REMOVED_LOCATION_IDS.has(lv.locationId))
            .map((lv) => {
              const rawMode = lv.mode as string;
              const safeMode =
                rawMode === 'picture'
                  ? ('complete_name' as const)
                  : rawMode === 'mcq'
                  ? ('word_search' as const)
                  : lv.mode;
              return {
                ...lv,
                worldId: 'socotra',
                mode: safeMode,
              };
            });

    // Ensure every location (including newly added ones) has a playable level in the unified progression
    const coveredLocationIds = new Set(migratedLevels.map((lv) => lv.locationId));
    let maxOrder = migratedLevels.reduce((m, lv) => Math.max(m, lv.order), 0);
    for (const defLoc of defaults.locations) {
      if (!coveredLocationIds.has(defLoc.id)) {
        const defLevel = defaults.levels.find((dl) => dl.locationId === defLoc.id);
        maxOrder += 1;
        migratedLevels = [
          ...migratedLevels,
          defLevel
            ? { ...defLevel, id: `lvl-${String(maxOrder).padStart(2, '0')}`, order: maxOrder }
            : {
                id: `lvl-${String(maxOrder).padStart(2, '0')}`,
                order: maxOrder,
                worldId: 'socotra',
                locationId: defLoc.id,
                mode: 'word_search' as const,
                difficulty: defLoc.difficulty,
                environment: defLoc.difficulty === 'expert' ? ('night' as const) : ('day' as const),
                rewardCoins: 65,
                rewardXp: 80,
              },
        ];
      }
    }

    const safeDailyOverride =
      parsed.dailyOverrideLocationId && REMOVED_LOCATION_IDS.has(parsed.dailyOverrideLocationId)
        ? null
        : (parsed.dailyOverrideLocationId ?? null);

    return {
      locations: mergedLocations,
      worlds: defaults.worlds,
      levels: migratedLevels,
      dailyOverrideLocationId: safeDailyOverride,
      leaderboardEnabled: typeof parsed.leaderboardEnabled === 'boolean' ? parsed.leaderboardEnabled : true,
      adminPin: typeof parsed.adminPin === 'string' && parsed.adminPin.trim().length > 0 ? parsed.adminPin : defaults.adminPin,
    };
  } catch {
    return defaults;
  }
}

export function saveConfig(config: GameConfigOverrides): void {
  try {
    window.localStorage.setItem(KEYS.config, JSON.stringify(config));
  } catch {
    // Ignore
  }
}

export function loadLeaderboard(): LeaderboardEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(KEYS.leaderboard);
    if (!raw) return [];
    const list = JSON.parse(raw);
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export function saveLeaderboardEntry(progress: PlayerProgress): LeaderboardEntry[] {
  const existing = loadLeaderboard().filter((e) => e.id !== 'current-player');
  const totalStars = Object.values(progress.completedLevels).reduce((sum, l) => sum + l.stars, 0);
  const current: LeaderboardEntry = {
    id: 'current-player',
    playerName: progress.playerName.trim() || 'مستكشف سقطرى',
    score: progress.totalScore,
    stars: totalStars,
    levelCount: Object.keys(progress.completedLevels).length,
    streak: progress.streak,
    weekKey: getWeekKey(),
    updatedAt: new Date().toISOString(),
    isCurrentPlayer: true,
  };
  const updated = [...existing, current].sort((a, b) => b.score - a.score).slice(0, 50);
  try {
    window.localStorage.setItem(KEYS.leaderboard, JSON.stringify(updated));
  } catch {
    // Ignore
  }
  return updated;
}

export function hasSeenIntro(): boolean {
  if (typeof window === 'undefined') return false;
  return window.localStorage.getItem(KEYS.introSeen) === '1';
}

export function markIntroSeen(): void {
  try {
    window.localStorage.setItem(KEYS.introSeen, '1');
  } catch {
    // Ignore
  }
}

export function getTotalStars(progress: PlayerProgress): number {
  return Object.values(progress.completedLevels).reduce((acc, lvl) => acc + lvl.stars, 0);
}

export function getPlayerRank(xp: number): { level: number; titleAr: string; nextLevelXp: number; currentProgress: number } {
  const level = Math.floor(xp / 250) + 1;
  const currentProgress = xp % 250;
  const nextLevelXp = 250;
  let titleAr = 'مبتدئ الكلمات';
  if (level >= 10) titleAr = 'أسطورة سقطرى';
  else if (level >= 7) titleAr = 'حافظ الأسماء';
  else if (level >= 5) titleAr = 'خبير الألغاز';
  else if (level >= 3) titleAr = 'مستكشف الأسماء';
  else if (level >= 2) titleAr = 'جامع الكلمات';
  return { level, titleAr, nextLevelXp, currentProgress };
}
