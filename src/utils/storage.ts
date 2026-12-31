import { SOCOTRA_MEDIA } from '../data/socotraMedia';
import { INITIAL_LOCATIONS } from '../data/locations';
import { INITIAL_LEVELS, INITIAL_WORLDS } from '../data/worldsAndLevels';
import type {
  Difficulty,
  GameConfigOverrides,
  GameLevel,
  LeaderboardEntry,
  PlayerProgress,
  PlayerSettings,
  PuzzleMode,
  SocotraLocation,
  ThemeMode,
} from '../types/game';

const KEYS = {
  progress: 'saqdri_progress_v1',
  settings: 'saqdri_settings_v1',
  config: 'saqdri_config_v1',
  leaderboard: 'saqdri_leaderboard_v1',
  introSeen: 'saqdri_intro_seen_v1',
};

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const VALID_DIFFICULTIES = new Set<Difficulty>(['easy', 'medium', 'hard', 'expert']);
const VALID_THEMES = new Set<ThemeMode>(['day', 'night']);
const VALID_MODES = new Set<PuzzleMode>([
  'word_search',
  'missing',
  'unscramble',
  'complete_name',
  'word_challenge',
  'time_attack',
  'advanced_letters',
  'mcq',
  'clue_guess',
  'identify_place',
  'match_pairs',
  'fill_blank',
  'scene_id',
]);
const SAFE_ID_REGEX = /^[a-zA-Z0-9._\-]{1,80}$/;
const PIN_PBKDF2_ITERATIONS = 100000;
const MAX_IMPORT_LOCATIONS = 500;
const MAX_IMPORT_LEVELS = 5000;
const MAX_LEADERBOARD_ENTRIES = 50;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function stripForbiddenKeys(input: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const key of Object.keys(input)) {
    if (!FORBIDDEN_KEYS.has(key)) {
      out[key] = input[key];
    }
  }
  return out;
}

export function sanitizePlainText(value: unknown, maxLen: number, fallback = ''): string {
  if (typeof value !== 'string') return fallback;
  const cleaned = value.replace(/[\u0000-\u001F\u007F]/g, '').trim();
  return cleaned.length > maxLen ? cleaned.slice(0, maxLen) : cleaned;
}

function safeNonNegNumber(value: unknown, fallback = 0, max = Number.MAX_SAFE_INTEGER): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) return fallback;
  return Math.min(value, max);
}

function safeUnitNumber(value: unknown, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(1, Math.max(0, value));
}

function safeStringArray(value: unknown, maxItems = 2500, maxItemLen = 100): string[] {
  if (!Array.isArray(value)) return [];
  const out: string[] = [];
  for (const item of value) {
    if (out.length >= maxItems) break;
    if (typeof item === 'string') {
      const cleaned = sanitizePlainText(item, maxItemLen);
      if (cleaned.length > 0) out.push(cleaned);
    }
  }
  return out;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function hexToBytes(hex: string): Uint8Array | null {
  if (!hex || hex.length % 2 !== 0 || !/^[0-9a-f]+$/i.test(hex)) return null;
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length || a.length === 0) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export function isPinCryptoAvailable(): boolean {
  return typeof globalThis.crypto?.subtle?.deriveBits === 'function'
    && typeof globalThis.crypto?.getRandomValues === 'function';
}

export function createPinSalt(): string {
  const bytes = new Uint8Array(16);
  globalThis.crypto.getRandomValues(bytes);
  return bytesToHex(bytes);
}

export async function hashAdminPin(pin: string, saltHex: string): Promise<string> {
  if (!isPinCryptoAvailable()) {
    throw new Error('Web Crypto غير متوفر في هذا المتصفح أو الرابط غير آمن (يلزم HTTPS أو localhost).');
  }
  const saltBytes = hexToBytes(saltHex);
  if (!saltBytes || saltBytes.length < 8) {
    throw new Error('Invalid PIN salt');
  }
  const encoder = new TextEncoder();
  const baseKey = await globalThis.crypto.subtle.importKey(
    'raw',
    encoder.encode(pin),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const derived = await globalThis.crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltBytes.buffer as ArrayBuffer,
      iterations: PIN_PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    baseKey,
    256
  );
  return bytesToHex(new Uint8Array(derived));
}

export async function verifyAdminPin(pin: string, config: GameConfigOverrides): Promise<boolean> {
  if (!pin || !config.adminPinHash || !config.adminPinSalt) return false;
  if (!isPinCryptoAvailable()) return false;
  try {
    const candidateHash = await hashAdminPin(pin, config.adminPinSalt);
    return constantTimeEqual(candidateHash, config.adminPinHash);
  } catch {
    return false;
  }
}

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
    unlockedStageIds: ['stage-hadibo'],
    currentStageId: 'stage-hadibo',
    claimedStageBonuses: [],
    journeyCompleted: false,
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
  };
}

function safeReadObject(key: string): Record<string, unknown> | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw || raw.length > 4 * 1024 * 1024) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!isPlainObject(parsed)) return null;
    return stripForbiddenKeys(parsed);
  } catch {
    return null;
  }
}

const REMOVED_LOCATION_IDS = new Set(['hawalaf', 'taydaa']);
const REMOVED_LOCATION_NAMES = new Set(['حولاف', 'طيدع']);

function sanitizeLocation(raw: unknown): SocotraLocation | null {
  if (!isPlainObject(raw)) return null;
  const clean = stripForbiddenKeys(raw);
  const id = sanitizePlainText(clean.id, 80);
  const name = sanitizePlainText(clean.name, 80);
  if (!id || !SAFE_ID_REGEX.test(id) || !name) return null;
  if (REMOVED_LOCATION_IDS.has(id) || REMOVED_LOCATION_NAMES.has(name)) return null;
  const diffRaw = typeof clean.difficulty === 'string' && VALID_DIFFICULTIES.has(clean.difficulty as Difficulty)
    ? (clean.difficulty as Difficulty)
    : 'medium';
  const photoRaw = typeof clean.photoKey === 'string' && Object.prototype.hasOwnProperty.call(SOCOTRA_MEDIA, clean.photoKey)
    ? clean.photoKey
    : 'hero_day';
  const clue = name.includes(' ')
    ? 'اسم يتكون من كلمتين'
    : (typeof clean.clue === 'string' ? sanitizePlainText(clean.clue, 140) || undefined : undefined);

  return {
    id,
    name,
    worldId: 'socotra',
    difficulty: diffRaw,
    photoKey: photoRaw,
    ...(clue ? { clue } : {}),
  };
}

function sanitizeLevel(raw: unknown, validLocationIds: Set<string>): GameLevel | null {
  if (!isPlainObject(raw)) return null;
  const clean = stripForbiddenKeys(raw);
  const id = sanitizePlainText(clean.id, 100);
  const locationId = sanitizePlainText(clean.locationId, 80);
  if (!id || !SAFE_ID_REGEX.test(id) || !locationId || !validLocationIds.has(locationId)) return null;
  const modeRaw = typeof clean.mode === 'string' && VALID_MODES.has(clean.mode as PuzzleMode)
    ? (clean.mode as PuzzleMode)
    : null;
  if (!modeRaw) return null;
  const difficulty: Difficulty = typeof clean.difficulty === 'string' && VALID_DIFFICULTIES.has(clean.difficulty as Difficulty)
    ? (clean.difficulty as Difficulty)
    : 'medium';
  const environment: ThemeMode = typeof clean.environment === 'string' && VALID_THEMES.has(clean.environment as ThemeMode)
    ? (clean.environment as ThemeMode)
    : 'day';
  const order = Math.max(1, Math.floor(safeNonNegNumber(clean.order, 1, 100000)));
  const rewardCoins = Math.floor(safeNonNegNumber(clean.rewardCoins, 45, 10000));
  const rewardXp = Math.floor(safeNonNegNumber(clean.rewardXp, 55, 10000));
  const timeLimitSec = typeof clean.timeLimitSec === 'number' && Number.isFinite(clean.timeLimitSec) && clean.timeLimitSec > 0
    ? Math.min(600, Math.floor(clean.timeLimitSec))
    : undefined;
  const targetCount = typeof clean.targetCount === 'number' && Number.isFinite(clean.targetCount) && clean.targetCount > 0
    ? Math.min(50, Math.floor(clean.targetCount))
    : undefined;
  const stageId = typeof clean.stageId === 'string' && SAFE_ID_REGEX.test(clean.stageId) ? clean.stageId : undefined;
  const sectionId = typeof clean.sectionId === 'string' && SAFE_ID_REGEX.test(clean.sectionId) ? clean.sectionId : undefined;
  const titleAr = typeof clean.titleAr === 'string' ? sanitizePlainText(clean.titleAr, 120) || undefined : undefined;

  return {
    id,
    order,
    worldId: 'socotra',
    ...(stageId ? { stageId } : {}),
    ...(sectionId ? { sectionId } : {}),
    locationId,
    mode: modeRaw,
    ...(titleAr ? { titleAr } : {}),
    difficulty,
    environment,
    ...(timeLimitSec ? { timeLimitSec } : {}),
    ...(targetCount ? { targetCount } : {}),
    rewardCoins,
    rewardXp,
  };
}

export function stripCredentialsForExport(config: GameConfigOverrides): Omit<GameConfigOverrides, 'adminPin' | 'adminPinHash' | 'adminPinSalt'> {
  return {
    locations: config.locations,
    worlds: config.worlds,
    levels: config.levels,
    dailyOverrideLocationId: config.dailyOverrideLocationId,
    leaderboardEnabled: config.leaderboardEnabled,
  };
}

export function sanitizeImportedConfig(raw: unknown, currentConfig: GameConfigOverrides): GameConfigOverrides | null {
  if (!isPlainObject(raw)) return null;
  const clean = stripForbiddenKeys(raw);
  if (!Array.isArray(clean.locations) || !Array.isArray(clean.levels)) return null;
  if (clean.locations.length === 0 || clean.locations.length > MAX_IMPORT_LOCATIONS) return null;
  if (clean.levels.length === 0 || clean.levels.length > MAX_IMPORT_LEVELS) return null;

  const seenIds = new Set<string>();
  const seenNames = new Set<string>();
  const sanitizedLocations: SocotraLocation[] = [];
  for (const item of clean.locations) {
    const loc = sanitizeLocation(item);
    if (!loc || seenIds.has(loc.id) || seenNames.has(loc.name)) continue;
    seenIds.add(loc.id);
    seenNames.add(loc.name);
    sanitizedLocations.push(loc);
  }
  if (sanitizedLocations.length === 0) return null;

  const validLocIds = new Set(sanitizedLocations.map((l) => l.id));
  const existingLevelsById = new Map(currentConfig.levels.map((lv) => [lv.id, lv]));
  const seenLevelIds = new Set<string>();
  const sanitizedLevels: GameLevel[] = [];
  for (const item of clean.levels) {
    const lv = sanitizeLevel(item, validLocIds);
    if (!lv || seenLevelIds.has(lv.id)) continue;
    seenLevelIds.add(lv.id);
    const trustedExisting = existingLevelsById.get(lv.id);
    sanitizedLevels.push(trustedExisting?.content ? { ...lv, content: trustedExisting.content } : lv);
  }
  if (sanitizedLevels.length === 0) return null;

  const rawOverride = typeof clean.dailyOverrideLocationId === 'string'
    ? sanitizePlainText(clean.dailyOverrideLocationId, 80)
    : null;
  const safeDailyOverride =
    rawOverride && validLocIds.has(rawOverride) && !REMOVED_LOCATION_IDS.has(rawOverride)
      ? rawOverride
      : null;

  return {
    locations: sanitizedLocations,
    worlds: currentConfig.worlds,
    levels: sanitizedLevels,
    dailyOverrideLocationId: safeDailyOverride,
    leaderboardEnabled: typeof clean.leaderboardEnabled === 'boolean'
      ? clean.leaderboardEnabled
      : currentConfig.leaderboardEnabled,
    // Always preserve current owner credentials; never accept PIN or hashes from imported files
    ...(currentConfig.adminPinHash && currentConfig.adminPinSalt
      ? { adminPinHash: currentConfig.adminPinHash, adminPinSalt: currentConfig.adminPinSalt }
      : {}),
  };
}

export function loadProgress(): PlayerProgress {
  const defaults = getDefaultProgress();
  const raw = safeReadObject(KEYS.progress);
  if (!raw) return defaults;

  const completedLevels: PlayerProgress['completedLevels'] = {};
  if (isPlainObject(raw.completedLevels)) {
    const entries = Object.entries(stripForbiddenKeys(raw.completedLevels));
    for (let i = 0; i < Math.min(entries.length, 5000); i++) {
      const [key, val] = entries[i];
      if (!SAFE_ID_REGEX.test(key) || !isPlainObject(val)) continue;
      completedLevels[key] = {
        levelId: key,
        stars: Math.min(3, Math.floor(safeNonNegNumber(val.stars, 0, 3))),
        bestScore: Math.floor(safeNonNegNumber(val.bestScore, 0, 10_000_000)),
        attempts: Math.floor(safeNonNegNumber(val.attempts, 1, 100_000)),
        completedAt: sanitizePlainText(val.completedAt, 40),
      };
    }
  }

  const cleanedDiscovered = safeStringArray(raw.discoveredLocationIds, 500, 80)
    .filter((id) => !REMOVED_LOCATION_IDS.has(id));
  const unlockedStageIds = safeStringArray(raw.unlockedStageIds, 200, 80);

  return {
    playerName: sanitizePlainText(raw.playerName, 28, defaults.playerName) || defaults.playerName,
    coins: Math.floor(safeNonNegNumber(raw.coins, defaults.coins, 100_000_000)),
    xp: Math.floor(safeNonNegNumber(raw.xp, 0, 100_000_000)),
    totalScore: Math.floor(safeNonNegNumber(raw.totalScore, 0, 100_000_000)),
    bestTimeAttackScore: Math.floor(safeNonNegNumber(raw.bestTimeAttackScore, 0, 10_000_000)),
    streak: Math.floor(safeNonNegNumber(raw.streak, 0, 100_000)),
    lastPlayedDate: sanitizePlainText(raw.lastPlayedDate, 20),
    lastDailyLoginClaim: sanitizePlainText(raw.lastDailyLoginClaim, 20),
    dailyChallengeCompletedDate: sanitizePlainText(raw.dailyChallengeCompletedDate, 20),
    weekendChallengeCompletedKey: sanitizePlainText(raw.weekendChallengeCompletedKey, 20),
    completedLevels,
    discoveredLocationIds: cleanedDiscovered,
    claimedWorldBonuses: safeStringArray(raw.claimedWorldBonuses, 50, 80),
    unlockedAchievementIds: safeStringArray(raw.unlockedAchievementIds, 200, 80),
    hintsUsedTotal: Math.floor(safeNonNegNumber(raw.hintsUsedTotal, 0, 1_000_000)),
    perfectLevelsCount: Math.floor(safeNonNegNumber(raw.perfectLevelsCount, 0, 100_000)),
    timeAttackWins: Math.floor(safeNonNegNumber(raw.timeAttackWins, 0, 100_000)),
    pictureWins: Math.floor(safeNonNegNumber(raw.pictureWins, 0, 100_000)),
    unlockedStageIds: unlockedStageIds.length > 0 ? unlockedStageIds : ['stage-hadibo'],
    currentStageId: sanitizePlainText(raw.currentStageId, 80, 'stage-hadibo') || 'stage-hadibo',
    claimedStageBonuses: safeStringArray(raw.claimedStageBonuses, 200, 80),
    journeyCompleted: raw.journeyCompleted === true,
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
  const defaults = getDefaultSettings();
  const raw = safeReadObject(KEYS.settings);
  if (!raw) return defaults;
  return {
    theme: typeof raw.theme === 'string' && VALID_THEMES.has(raw.theme as ThemeMode) ? (raw.theme as ThemeMode) : defaults.theme,
    musicVolume: safeUnitNumber(raw.musicVolume, defaults.musicVolume),
    sfxVolume: safeUnitNumber(raw.sfxVolume, defaults.sfxVolume),
    musicEnabled: typeof raw.musicEnabled === 'boolean' ? raw.musicEnabled : defaults.musicEnabled,
    sfxEnabled: typeof raw.sfxEnabled === 'boolean' ? raw.sfxEnabled : defaults.sfxEnabled,
    showInfoCardAfterWin: typeof raw.showInfoCardAfterWin === 'boolean' ? raw.showInfoCardAfterWin : defaults.showInfoCardAfterWin,
  };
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
  const parsed = safeReadObject(KEYS.config);
  if (!parsed) return defaults;

  const rawLocations = Array.isArray(parsed.locations) && parsed.locations.length > 0
    ? parsed.locations
    : defaults.locations;
  const normalizedSaved: SocotraLocation[] = [];
  for (const rawLoc of rawLocations.slice(0, MAX_IMPORT_LOCATIONS)) {
    const clean = sanitizeLocation(rawLoc);
    if (clean) normalizedSaved.push(clean);
  }

  // Merge any newly added default locations without removing or renaming existing ones (and deduplicate by id/name)
  const existingIds = new Set(normalizedSaved.map((l) => l.id));
  const existingNames = new Set(normalizedSaved.map((l) => l.name));
  const mergedLocations: SocotraLocation[] = [...normalizedSaved];
  for (const defLoc of defaults.locations) {
    if (!existingIds.has(defLoc.id) && !existingNames.has(defLoc.name)) {
      mergedLocations.push(defLoc);
    }
  }

  const rawDailyOverride = typeof parsed.dailyOverrideLocationId === 'string'
    ? sanitizePlainText(parsed.dailyOverrideLocationId, 80)
    : null;
  const safeDailyOverride =
    rawDailyOverride && !REMOVED_LOCATION_IDS.has(rawDailyOverride) && mergedLocations.some((l) => l.id === rawDailyOverride)
      ? rawDailyOverride
      : null;

  const hasValidHash =
    typeof parsed.adminPinHash === 'string'
    && /^[0-9a-f]{64}$/i.test(parsed.adminPinHash)
    && typeof parsed.adminPinSalt === 'string'
    && /^[0-9a-f]{32}$/i.test(parsed.adminPinSalt);

  return {
    locations: mergedLocations,
    worlds: defaults.worlds,
    levels: defaults.levels,
    dailyOverrideLocationId: safeDailyOverride,
    leaderboardEnabled: typeof parsed.leaderboardEnabled === 'boolean' ? parsed.leaderboardEnabled : true,
    ...(hasValidHash
      ? {
          adminPinHash: (parsed.adminPinHash as string).toLowerCase(),
          adminPinSalt: (parsed.adminPinSalt as string).toLowerCase(),
        }
      : {}),
  };
}

export function saveConfig(config: GameConfigOverrides): void {
  try {
    // Explicitly omit legacy plaintext adminPin so credentials are never persisted unhashed
    const safeToPersist: GameConfigOverrides = {
      locations: config.locations,
      worlds: config.worlds,
      levels: config.levels,
      dailyOverrideLocationId: config.dailyOverrideLocationId,
      leaderboardEnabled: config.leaderboardEnabled,
      ...(config.adminPinHash && config.adminPinSalt
        ? { adminPinHash: config.adminPinHash, adminPinSalt: config.adminPinSalt }
        : {}),
    };
    window.localStorage.setItem(KEYS.config, JSON.stringify(safeToPersist));
  } catch {
    // Ignore
  }
}

export function loadLeaderboard(): LeaderboardEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(KEYS.leaderboard);
    if (!raw || raw.length > 512 * 1024) return [];
    const list: unknown = JSON.parse(raw);
    if (!Array.isArray(list)) return [];
    const out: LeaderboardEntry[] = [];
    for (const item of list.slice(0, MAX_LEADERBOARD_ENTRIES)) {
      if (!isPlainObject(item)) continue;
      const clean = stripForbiddenKeys(item);
      const id = sanitizePlainText(clean.id, 80);
      if (!id) continue;
      out.push({
        id,
        playerName: sanitizePlainText(clean.playerName, 28, 'مستكشف سقطرى') || 'مستكشف سقطرى',
        score: Math.floor(safeNonNegNumber(clean.score, 0, 100_000_000)),
        stars: Math.floor(safeNonNegNumber(clean.stars, 0, 100_000)),
        levelCount: Math.floor(safeNonNegNumber(clean.levelCount, 0, 10_000)),
        streak: Math.floor(safeNonNegNumber(clean.streak, 0, 100_000)),
        weekKey: sanitizePlainText(clean.weekKey, 20),
        updatedAt: sanitizePlainText(clean.updatedAt, 40),
        isCurrentPlayer: clean.isCurrentPlayer === true,
      });
    }
    return out;
  } catch {
    return [];
  }
}

export function saveLeaderboardEntry(progress: PlayerProgress): LeaderboardEntry[] {
  const existing = loadLeaderboard().filter((e) => e.id !== 'current-player');
  const totalStars = Object.values(progress.completedLevels).reduce((sum, l) => sum + l.stars, 0);
  const current: LeaderboardEntry = {
    id: 'current-player',
    playerName: sanitizePlainText(progress.playerName, 28, 'مستكشف سقطرى') || 'مستكشف سقطرى',
    score: Math.floor(safeNonNegNumber(progress.totalScore, 0, 100_000_000)),
    stars: Math.floor(safeNonNegNumber(totalStars, 0, 100_000)),
    levelCount: Object.keys(progress.completedLevels).length,
    streak: Math.floor(safeNonNegNumber(progress.streak, 0, 100_000)),
    weekKey: getWeekKey(),
    updatedAt: new Date().toISOString(),
    isCurrentPlayer: true,
  };
  const updated = [...existing, current].sort((a, b) => b.score - a.score).slice(0, MAX_LEADERBOARD_ENTRIES);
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
