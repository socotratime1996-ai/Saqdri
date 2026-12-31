import type {
  Difficulty,
  GameLevel,
  LevelProgress,
  PlayerProgress,
  PuzzleContent,
  PuzzleMode,
  SocotraLocation,
  StageDefinition,
  StageSectionDefinition,
} from '../types/game';
import { INITIAL_LOCATIONS } from './locations';
import {
  buildVerifiedIdentifyPlacePuzzle,
  SECTION_THEMES,
  VERIFIED_CLUE_BANK,
  VERIFIED_FILL_BLANK_BANK,
  VERIFIED_MATCH_BANK,
  VERIFIED_MCQ_BANK,
  VERIFIED_SCENE_BANK,
  type SectionThemeMeta,
} from './socotraKnowledgeBank';

const DIFF_RANK: Record<Difficulty, number> = {
  easy: 0,
  medium: 1,
  hard: 2,
  expert: 3,
};

const DECORATIVE_BACKDROPS = [
  'hadibo',
  'coast',
  'mountains',
  'hero_day',
  'beach',
  'hero_night',
] as const;

const ACCENT_PALETTE = [
  '#144232',
  '#1b6585',
  '#2d7a5b',
  '#c69f63',
  '#8b3a2e',
  '#9e2d25',
] as const;

const CLASSIC_WORD_MODES: PuzzleMode[] = [
  'word_search',
  'missing',
  'unscramble',
  'complete_name',
  'word_challenge',
  'advanced_letters',
  'time_attack',
];

const SECTION_DIFFICULTY_PLAN: Array<{ difficulty: Difficulty; labelAr: string }> = [
  { difficulty: 'easy', labelAr: 'سهل' },
  { difficulty: 'easy', labelAr: 'سهل' },
  { difficulty: 'medium', labelAr: 'متوسط' },
  { difficulty: 'medium', labelAr: 'متوسط' },
  { difficulty: 'hard', labelAr: 'تحدٍ متصاعد' },
  { difficulty: 'hard', labelAr: 'صعب' },
  { difficulty: 'expert', labelAr: 'الأصعب في المرحلة' },
];

export const SECTIONS_PER_STAGE = 7;

function charLen(name: string): number {
  return Array.from(name.trim()).filter((c) => c !== ' ').length;
}

/**
 * Progressive journey-wide difficulty band:
 *   Early stages -> easy
 *   Middle stages (around قلنسية) -> medium
 *   Late stages -> hard
 *   Final stage إرسل -> expert
 */
function stageDifficultyForIndex(stageOrder: number, totalStages: number): Difficulty {
  if (stageOrder === totalStages) return 'expert';
  const ratio = stageOrder / totalStages;
  if (ratio <= 0.34) return 'easy';
  if (ratio <= 0.68) return 'medium';
  if (ratio <= 0.92) return 'hard';
  return 'expert';
}

function stageSubtitleForBand(
  stageOrder: number,
  totalStages: number,
  band: Difficulty
): string {
  if (stageOrder === 1) {
    return 'بداية الرحلة · 7 أقسام تستكشف مناطق متنوعة من سقطرى';
  }
  if (stageOrder === totalStages) {
    return 'المحطة الختامية · أصعب تحديات سقطرى عبر 7 أقسام متنوعة';
  }
  if (stageOrder === Math.round(totalStages / 2)) {
    return 'منتصف الرحلة · 7 أقسام متوسطة ومزيج من مناطق الجزيرة';
  }
  switch (band) {
    case 'easy':
      return 'مرحلة سهلة · 7 أقسام منوعة في أرجاء سقطرى';
    case 'medium':
      return 'مرحلة متوسطة · 7 أقسام بمعرفة أعمق ومناطق متعددة';
    case 'hard':
      return 'مرحلة متقدمة · 7 أقسام وتحديات مركّزة عبر الجزيرة';
    case 'expert':
      return 'مرحلة خبير · 7 أقسام دقيقة وموقوتة';
  }
}

function maxDifficulty(a: Difficulty, b: Difficulty): Difficulty {
  return DIFF_RANK[a] >= DIFF_RANK[b] ? a : b;
}

/**
 * Deterministically picks the best matching item from a verified bank,
 * favoring matching theme & difficulty while guaranteeing zero repeats within a stage.
 */
function pickFromBank<T extends { id: string; theme: string; difficulty: Difficulty }>(
  bank: T[],
  themeId: string,
  targetDiff: Difficulty,
  usedInStage: Set<string>,
  globalCursor: number
): T {
  const notUsed = bank.filter((item) => !usedInStage.has(item.id));
  const pool = notUsed.length > 0 ? notUsed : bank;

  const sameThemeAndDiff = pool.filter(
    (item) => item.theme === themeId && item.difficulty === targetDiff
  );
  if (sameThemeAndDiff.length > 0) {
    const picked = sameThemeAndDiff[globalCursor % sameThemeAndDiff.length];
    usedInStage.add(picked.id);
    return picked;
  }

  const sameTheme = pool.filter((item) => item.theme === themeId);
  if (sameTheme.length > 0) {
    const picked = sameTheme[globalCursor % sameTheme.length];
    usedInStage.add(picked.id);
    return picked;
  }

  const sameDiff = pool.filter((item) => item.difficulty === targetDiff);
  if (sameDiff.length > 0) {
    const picked = sameDiff[globalCursor % sameDiff.length];
    usedInStage.add(picked.id);
    return picked;
  }

  const picked = pool[globalCursor % pool.length];
  usedInStage.add(picked.id);
  return picked;
}

function buildShuffledFillBlankOptions(
  answer: string,
  distractors: [string, string, string],
  seed: number
): { optionsAr: string[]; correctIndex: number } {
  const arr = [...distractors, answer];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = (seed * 17 + i * 11) % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return { optionsAr: arr, correctIndex: arr.indexOf(answer) };
}

function buildUniqueSectionTitle(
  theme: SectionThemeMeta,
  focusName: string,
  stageIdx: number,
  secIdx: number
): string {
  const tpl = theme.titleTemplates[(stageIdx + secIdx) % theme.titleTemplates.length];
  return tpl.replace('{loc}', focusName);
}

/**
 * Builds the COMPLETE redesigned SAQDRI journey:
 *   - 76 independent stages (1 per unique verified Socotra region)
 *     * Stage 1: حديبو (Hadibo) — ONLY unlocked starting stage
 *     * Stage 38: قلنسية (Qalansiyah) — exact middle
 *     * Stage 76: إرسل (Ersel) — hardest final stage
 *   - 7 distinct thematic sections inside EVERY stage (76 × 7 = 532 sections)
 *     * Stage title NEVER restricts questions: all 7 sections inside every stage
 *       explore 7 strictly different Socotra regions (NONE equals the stage title!)
 *     * Themes & titles rotate across consecutive stages (10 thematic families)
 *     * Difficulty escalates both within every stage (S1..S7) and across all 76 stages
 *   - 3 distinct puzzles inside EVERY section (532 × 3 = 1,596 puzzles):
 *     * Puzzle 1: Classic Arabic word/letter puzzle (each region appears in 7 different
 *       stages with all 7 distinct word mechanics — zero duplicate (region, mode) pairs!)
 *       AND all 76 original legacy IDs (`lvl-01`..`lvl-76`) are preserved verbatim!
 *     * Puzzle 2: Verified educational knowledge / clue / fill-blank / scene / identify-place
 *     * Puzzle 3: Complementary match_pairs board, second distinct word mode, or timed finale
 */
export function buildRegionByRegionJourney(locations: SocotraLocation[]): {
  stages: StageDefinition[];
  levels: GameLevel[];
} {
  // Deduplicate defensively by exact id while keeping every unique entry
  const uniqueLocations: SocotraLocation[] = [];
  const seenIds = new Set<string>();
  for (const loc of locations) {
    if (!seenIds.has(loc.id)) {
      seenIds.add(loc.id);
      uniqueLocations.push(loc);
    }
  }

  const byId = new Map<string, SocotraLocation>();
  uniqueLocations.forEach((l) => byId.set(l.id, l));

  const hadibo = byId.get('hadibo');
  const qalansiya = byId.get('qalansiya');
  const ersel = byId.get('ersel');

  const reserved = new Set<string>();
  if (hadibo) reserved.add(hadibo.id);
  if (qalansiya) reserved.add(qalansiya.id);
  if (ersel) reserved.add(ersel.id);

  // Order remaining unique regions progressively by word complexity
  const sortedRest = uniqueLocations
    .filter((l) => !reserved.has(l.id))
    .sort((a, b) => {
      const dd = DIFF_RANK[a.difficulty] - DIFF_RANK[b.difficulty];
      if (dd !== 0) return dd;
      const ld = charLen(a.name) - charLen(b.name);
      if (ld !== 0) return ld;
      return a.id.localeCompare(b.id);
    });

  // Assemble exact order: Hadibo FIRST, Qalansiyah in EXACT MIDDLE, Ersel LAST
  const middleIdx = Math.floor(sortedRest.length / 2);
  const orderedRegions: SocotraLocation[] = [];
  if (hadibo) orderedRegions.push(hadibo);
  orderedRegions.push(...sortedRest.slice(0, middleIdx));
  if (qalansiya) orderedRegions.push(qalansiya);
  orderedRegions.push(...sortedRest.slice(middleIdx));
  if (ersel) orderedRegions.push(ersel);

  const totalStages = orderedRegions.length;
  const otherPoolLength = Math.max(1, totalStages - 1); // 75
  const regionIdxById = new Map<string, number>();
  orderedRegions.forEach((loc, idx) => regionIdxById.set(loc.id, idx));

  // Track how many times each region has appeared as a section focus (0..6)
  // so every region receives ALL 7 distinct classic word-puzzle modes with ZERO repeats!
  const regionAppearances = new Map<string, number>();
  const legacyClaimedLocIds = new Set<string>();

  const stages: StageDefinition[] = [];
  const levels: GameLevel[] = [];

  let globalMcqCursor = 0;
  let globalFillCursor = 0;
  let globalClueCursor = 0;
  let globalMatchCursor = 0;
  let globalSceneCursor = 0;
  let globalIdentifyCursor = 0;

  orderedRegions.forEach((stageLoc, stageIdx) => {
    const stageOrder = stageIdx + 1;
    const isFirst = stageOrder === 1;
    const isFinal = stageOrder === totalStages;
    const isMiddle = stageLoc.id === 'qalansiya';
    const stageBand = stageDifficultyForIndex(stageOrder, totalStages);
    const stageId = `stage-${stageLoc.id}`;
    const env: 'day' | 'night' =
      isFinal || stageBand === 'hard' || stageBand === 'expert' ? 'night' : 'day';

    // Strictly exclude the stage's own title region so every section explores OTHER regions!
    const otherRegions = orderedRegions.filter((_, idx) => idx !== stageIdx);

    const usedContentInStage = new Set<string>();
    const sections: StageSectionDefinition[] = [];
    const stageLevelIds: string[] = [];

    const stagePad = String(stageOrder).padStart(2, '0');

    for (let secIdx = 0; secIdx < SECTIONS_PER_STAGE; secIdx++) {
      const secOrder = secIdx + 1;
      const sectionId = `${stageId}-sec-${secOrder}`;

      // Exact non-zero cyclic offsets (1, 12, 23, 34, 45, 56, 67) guarantee:
      //  1) All 7 sections inside EVERY stage target 7 strictly distinct regions
      //  2) NO section ever targets its own stage's title region
      //  3) Across ALL 76 stages, EVERY region appears EXACTLY 7 times (532 unique (region, mode) pairs!)
      const cyclicOffset = 1 + ((secIdx * 11) % otherPoolLength);
      const focusLoc = orderedRegions[(stageIdx + cyclicOffset) % totalStages];
      const focusRegionIdx = regionIdxById.get(focusLoc.id) ?? 0;

      // Coprime stride (gcd(7, 10) === 1) guarantees 7 strictly distinct themes per stage
      // and different combinations/orders across consecutive stages!
      const themeMeta = SECTION_THEMES[(stageIdx * 3 + secIdx * 7) % SECTION_THEMES.length];

      // Section difficulty increases smoothly within every stage (S1..S7)
      const secPlan = SECTION_DIFFICULTY_PLAN[secIdx];
      const effectiveDifficulty: Difficulty = isFinal
        ? secIdx >= 4
          ? 'expert'
          : 'hard'
        : secIdx <= 1 && stageBand === 'easy'
        ? 'easy'
        : maxDifficulty(
            secPlan.difficulty,
            stageBand === 'expert' ? 'hard' : stageBand
          );

      const sectionTitleAr = buildUniqueSectionTitle(themeMeta, focusLoc.name, stageIdx, secIdx);

      const baseCoins =
        effectiveDifficulty === 'easy'
          ? 35
          : effectiveDifficulty === 'medium'
          ? 50
          : effectiveDifficulty === 'hard'
          ? 65
          : 85;
      const baseXp =
        effectiveDifficulty === 'easy'
          ? 45
          : effectiveDifficulty === 'medium'
          ? 65
          : effectiveDifficulty === 'hard'
          ? 85
          : 110;

      const appearanceCount = regionAppearances.get(focusLoc.id) ?? 0;
      regionAppearances.set(focusLoc.id, appearanceCount + 1);

      // --- PUZZLE 1: Classic Arabic Word/Letter Puzzle on focusLoc ---
      // Preserves legacy ID `lvl-XX` on each region's first appearance so returning players keep saved progress!
      const primaryWordMode =
        CLASSIC_WORD_MODES[(appearanceCount + focusRegionIdx) % CLASSIC_WORD_MODES.length];

      let p1Id = `s${stagePad}-sec${secOrder}-p1`;
      if (!legacyClaimedLocIds.has(focusLoc.id)) {
        legacyClaimedLocIds.add(focusLoc.id);
        const legacyNum = String(focusRegionIdx + 1).padStart(2, '0');
        p1Id = `lvl-${legacyNum}`;
      }

      const p1IsTimed = primaryWordMode === 'time_attack' || (isFinal && secIdx === 6);
      const p1Order = stageOrder * 100 + secOrder * 10 + 1;

      const p1Level: GameLevel = {
        id: p1Id,
        order: p1Order,
        worldId: 'socotra',
        stageId,
        sectionId,
        locationId: focusLoc.id,
        mode: primaryWordMode,
        titleAr: `لغز اسم «${focusLoc.name}»`,
        difficulty: effectiveDifficulty,
        environment: env,
        timeLimitSec: p1IsTimed
          ? isFinal
            ? 60
            : primaryWordMode === 'time_attack'
            ? 75
            : 85
          : undefined,
        targetCount: primaryWordMode === 'time_attack' ? (isFinal ? 4 : 3) : undefined,
        rewardCoins: baseCoins + (isFinal ? 20 : 0),
        rewardXp: baseXp + (isFinal ? 25 : 0),
      };

      // --- PUZZLE 2: Verified Interactive Knowledge / Clue / Fill-Blank / Scene / Identify Puzzle ---
      const slot2Formats: Array<'mcq' | 'fill_blank' | 'clue_guess' | 'identify_place' | 'scene_id'> = [
        'mcq',
        'fill_blank',
        'clue_guess',
        'identify_place',
        'scene_id',
        'mcq',
        'identify_place',
      ];
      const chosenFormat = slot2Formats[(stageIdx + secIdx) % slot2Formats.length];
      let p2Content: PuzzleContent;
      let p2Title = '';
      let p2LocationId = focusLoc.id;

      if (chosenFormat === 'mcq') {
        const q = pickFromBank(
          VERIFIED_MCQ_BANK,
          themeMeta.id,
          effectiveDifficulty,
          usedContentInStage,
          globalMcqCursor++
        );
        p2Content = {
          kind: 'mcq',
          questionAr: q.questionAr,
          optionsAr: [...q.optionsAr],
          correctIndex: q.correctIndex,
          explanationAr: q.explanationAr,
          answerLabelAr: q.answerLabelAr,
        };
        p2Title = `سؤال معرفي · ${themeMeta.labelAr}`;
      } else if (chosenFormat === 'fill_blank') {
        const fb = pickFromBank(
          VERIFIED_FILL_BLANK_BANK,
          themeMeta.id,
          effectiveDifficulty,
          usedContentInStage,
          globalFillCursor++
        );
        const built = buildShuffledFillBlankOptions(
          fb.answerWordAr,
          fb.distractorsAr,
          stageIdx * 31 + secIdx * 7 + globalFillCursor
        );
        p2Content = {
          kind: 'fill_blank',
          sentenceBeforeAr: fb.sentenceBeforeAr,
          sentenceAfterAr: fb.sentenceAfterAr,
          answerWordAr: fb.answerWordAr,
          optionsAr: built.optionsAr,
          correctIndex: built.correctIndex,
          explanationAr: fb.explanationAr,
          answerLabelAr: fb.answerWordAr,
        };
        p2Title = 'أكمل الكلمة الناقصة';
      } else if (chosenFormat === 'clue_guess') {
        const cl = pickFromBank(
          VERIFIED_CLUE_BANK,
          themeMeta.id,
          effectiveDifficulty,
          usedContentInStage,
          globalClueCursor++
        );
        p2Content = {
          kind: 'clue_guess',
          promptAr: cl.promptAr,
          cluesAr: [...cl.cluesAr],
          optionsAr: [...cl.optionsAr],
          correctIndex: cl.correctIndex,
          explanationAr: cl.explanationAr,
          answerLabelAr: cl.answerLabelAr,
        };
        p2Title = 'خمّن من التلميحات';
      } else if (chosenFormat === 'scene_id') {
        const sc = pickFromBank(
          VERIFIED_SCENE_BANK,
          themeMeta.id,
          effectiveDifficulty,
          usedContentInStage,
          globalSceneCursor++
        );
        p2Content = {
          kind: 'scene_id',
          imageKey: sc.imageKey,
          questionAr: sc.questionAr,
          optionsAr: [...sc.optionsAr],
          correctIndex: sc.correctIndex,
          explanationAr: sc.explanationAr,
          answerLabelAr: sc.answerLabelAr,
        };
        p2Title = 'تعرّف على المشهد';
      } else {
        // Use a distinct verified Socotra location for identify_place
        const idLoc = otherRegions[(stageIdx * 7 + secIdx * 11 + 19) % otherPoolLength];
        p2LocationId = idLoc.id;
        const ip = buildVerifiedIdentifyPlacePuzzle(
          idLoc,
          uniqueLocations,
          stageIdx * 19 + secIdx * 13 + globalIdentifyCursor++
        );
        p2Content = {
          kind: 'identify_place',
          promptAr: ip.promptAr,
          cluesAr: ip.cluesAr,
          optionsAr: ip.optionsAr,
          correctIndex: ip.correctIndex,
          explanationAr: ip.explanationAr,
          answerLabelAr: ip.answerLabelAr,
        };
        p2Title = `حدّد المنطقة الصحيحة`;
      }

      const p2Id = `s${stagePad}-sec${secOrder}-p2`;
      const p2Level: GameLevel = {
        id: p2Id,
        order: stageOrder * 100 + secOrder * 10 + 2,
        worldId: 'socotra',
        stageId,
        sectionId,
        locationId: p2LocationId,
        mode: chosenFormat,
        titleAr: p2Title,
        difficulty: effectiveDifficulty,
        environment: env,
        timeLimitSec: isFinal && secIdx >= 5 ? 70 : undefined,
        rewardCoins: baseCoins + 10 + (isFinal ? 20 : 0),
        rewardXp: baseXp + 15 + (isFinal ? 25 : 0),
        content: p2Content,
      };

      // --- PUZZLE 3: Complementary Match Board OR Second Distinct Word/Timed Challenge ---
      const p3Id = `s${stagePad}-sec${secOrder}-p3`;
      const useMatchPairs = secIdx % 2 === 1 || (secIdx === 6 && !isFinal);
      let p3Level: GameLevel;

      if (useMatchPairs) {
        const mt = pickFromBank(
          VERIFIED_MATCH_BANK,
          themeMeta.id,
          effectiveDifficulty,
          usedContentInStage,
          globalMatchCursor++
        );
        p3Level = {
          id: p3Id,
          order: stageOrder * 100 + secOrder * 10 + 3,
          worldId: 'socotra',
          stageId,
          sectionId,
          locationId: focusLoc.id,
          mode: 'match_pairs',
          titleAr: 'مطابقة المعالم والخصائص',
          difficulty: effectiveDifficulty,
          environment: env,
          timeLimitSec: isFinal ? 80 : undefined,
          rewardCoins: baseCoins + 15 + (isFinal ? 25 : 0),
          rewardXp: baseXp + 20 + (isFinal ? 30 : 0),
          content: {
            kind: 'match_pairs',
            promptAr: mt.promptAr,
            pairs: mt.pairs.map((p) => ({ ...p })),
            explanationAr: mt.explanationAr,
            answerLabelAr: 'مطابقة مكتملة',
          },
        };
      } else {
        // Distinct second classic word mode (never equal to p1 mode!) on another verified region
        const secondaryLoc = otherRegions[(stageIdx * 7 + secIdx * 11 + 3) % otherPoolLength];
        let secondaryMode = CLASSIC_WORD_MODES[(appearanceCount + secIdx + 2) % CLASSIC_WORD_MODES.length];
        if (secondaryMode === primaryWordMode) {
          secondaryMode = CLASSIC_WORD_MODES[(appearanceCount + secIdx + 3) % CLASSIC_WORD_MODES.length];
        }
        if (isFinal && secIdx === 6) {
          secondaryMode = 'time_attack';
        }
        const isTimed = secondaryMode === 'time_attack';
        p3Level = {
          id: p3Id,
          order: stageOrder * 100 + secOrder * 10 + 3,
          worldId: 'socotra',
          stageId,
          sectionId,
          locationId: secondaryLoc.id,
          mode: secondaryMode,
          titleAr: isTimed
            ? `تحدي سرعة · ${secondaryLoc.name}`
            : `تحدٍ إضافي · ${secondaryLoc.name}`,
          difficulty: isFinal ? 'expert' : maxDifficulty(effectiveDifficulty, secIdx >= 4 ? 'hard' : effectiveDifficulty),
          environment: env,
          timeLimitSec: isTimed ? (isFinal ? 55 : 70) : isFinal ? 80 : undefined,
          targetCount: isTimed ? (isFinal ? 5 : 3) : undefined,
          rewardCoins: baseCoins + 15 + (isFinal ? 30 : 0),
          rewardXp: baseXp + 20 + (isFinal ? 35 : 0),
        };
      }

      const secLevelIds = [p1Level.id, p2Level.id, p3Level.id];
      levels.push(p1Level, p2Level, p3Level);
      stageLevelIds.push(...secLevelIds);

      sections.push({
        id: sectionId,
        stageId,
        order: secOrder,
        titleAr: sectionTitleAr,
        themeId: themeMeta.id,
        themeLabelAr: themeMeta.labelAr,
        focusLocationId: focusLoc.id,
        focusLocationName: focusLoc.name,
        difficulty: effectiveDifficulty,
        difficultyLabelAr: secPlan.labelAr,
        levelIds: secLevelIds,
      });
    }

    const milestoneLabelAr = isFirst
      ? 'بداية الرحلة'
      : isMiddle
      ? 'منتصف الرحلة'
      : isFinal
      ? 'المحطة الختامية'
      : undefined;

    stages.push({
      id: stageId,
      order: stageOrder,
      titleAr: stageLoc.name, // Stage title ONLY — questions cover diverse Socotra regions
      subtitleAr: stageSubtitleForBand(stageOrder, totalStages, stageBand),
      milestoneLabelAr,
      anchorLocationId: stageLoc.id,
      difficultyBand: stageBand,
      theme: env,
      imageKey:
        stageLoc.id === 'hadibo'
          ? 'hadibo'
          : stageLoc.id === 'qalansiya'
          ? 'coast'
          : stageLoc.id === 'ersel'
          ? 'hero_night'
          : DECORATIVE_BACKDROPS[stageIdx % DECORATIVE_BACKDROPS.length],
      accentHex: isFinal ? '#b4382f' : ACCENT_PALETTE[stageIdx % ACCENT_PALETTE.length],
      sections,
      levelIds: stageLevelIds,
      completionBonusCoins: isFinal
        ? 500
        : stageBand === 'expert'
        ? 140
        : stageBand === 'hard'
        ? 110
        : stageBand === 'medium'
        ? 90
        : 70,
      completionBonusXp: isFinal
        ? 700
        : stageBand === 'expert'
        ? 180
        : stageBand === 'hard'
        ? 150
        : stageBand === 'medium'
        ? 120
        : 90,
    });
  });

  // Defensive safety check: guarantee all 76 regions had their legacy ID preserved
  if (legacyClaimedLocIds.size < uniqueLocations.length) {
    // Only reachable if a dataset had fewer than 2 entries
    for (const loc of uniqueLocations) {
      if (!legacyClaimedLocIds.has(loc.id)) {
        const idx = regionIdxById.get(loc.id) ?? 0;
        const lv = levels.find((l) => l.locationId === loc.id);
        if (lv) lv.id = `lvl-${String(idx + 1).padStart(2, '0')}`;
      }
    }
  }

  return { stages, levels };
}

const INITIAL_PLAN = buildRegionByRegionJourney(INITIAL_LOCATIONS);
export const INITIAL_JOURNEY_STAGES: StageDefinition[] = INITIAL_PLAN.stages;
export const INITIAL_JOURNEY_LEVELS: GameLevel[] = INITIAL_PLAN.levels;

export interface SectionStatusSummary {
  section: StageSectionDefinition;
  completedCount: number;
  totalCount: number;
  isCompleted: boolean;
  percent: number;
}

export interface StageStatusSummary {
  stage: StageDefinition;
  sectionSummaries: SectionStatusSummary[];
  completedSections: number;
  totalSections: number;
  completedCount: number;
  totalCount: number;
  isUnlocked: boolean;
  isCompleted: boolean;
  isCurrent: boolean;
  percent: number;
}

export interface JourneyProgressSummary {
  perStage: StageStatusSummary[];
  unlockedStageIds: string[];
  completedStageIds: string[];
  completedSectionsTotal: number;
  totalSectionsCount: number;
  currentStageId: string;
  overallCompleted: number;
  overallTotal: number;
  overallPercent: number;
  journeyCompleted: boolean;
}

/**
 * Authoritative stage & section unlock calculation across ALL 76 stages × 7 sections:
 *  - Stage 1 (حديبو) is ALWAYS unlocked.
 *  - Stage i (i > 0) unlocks ONLY after ALL 7 sections (EVERY puzzle) in Stage i - 1 are completed.
 *  - Final victory triggers ONLY when ALL 76 stages / 532 sections / all puzzles are completed.
 */
export function computeJourneyProgress(
  stages: StageDefinition[],
  levels: GameLevel[],
  completedLevels: Record<string, LevelProgress>
): JourneyProgressSummary {
  const validLevelIds = new Set(levels.map((lv) => lv.id));

  const perStage: StageStatusSummary[] = [];
  const unlockedStageIds: string[] = [];
  const completedStageIds: string[] = [];
  let completedSectionsTotal = 0;
  let totalSectionsCount = 0;

  for (let i = 0; i < stages.length; i++) {
    const stage = stages[i];
    const sectionSummaries: SectionStatusSummary[] = stage.sections.map((section) => {
      const ids = section.levelIds.filter((id) => validLevelIds.has(id));
      const totalCount = ids.length;
      const completedCount = ids.filter((id) => Boolean(completedLevels[id])).length;
      const isCompleted = totalCount > 0 && completedCount === totalCount;
      return {
        section,
        completedCount,
        totalCount,
        isCompleted,
        percent: totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0,
      };
    });

    const totalSections = sectionSummaries.length;
    const completedSections = sectionSummaries.filter((s) => s.isCompleted).length;
    completedSectionsTotal += completedSections;
    totalSectionsCount += totalSections;

    const stageLevelIds = stage.levelIds.filter((id) => validLevelIds.has(id));
    const totalCount = stageLevelIds.length;
    const completedCount = stageLevelIds.filter((id) => Boolean(completedLevels[id])).length;
    const isCompleted =
      totalCount > 0 && completedCount === totalCount && completedSections === totalSections;

    const prevCompleted = i === 0 ? true : perStage[i - 1].isCompleted;
    const isUnlocked = i === 0 || prevCompleted;

    if (isUnlocked) unlockedStageIds.push(stage.id);
    if (isCompleted) completedStageIds.push(stage.id);

    perStage.push({
      stage,
      sectionSummaries,
      completedSections,
      totalSections,
      completedCount,
      totalCount,
      isUnlocked,
      isCompleted,
      isCurrent: false,
      percent: totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0,
    });
  }

  const firstUnfinishedUnlocked = perStage.find((s) => s.isUnlocked && !s.isCompleted);
  const currentStageId =
    firstUnfinishedUnlocked?.stage.id ?? perStage[perStage.length - 1]?.stage.id ?? '';

  for (const entry of perStage) {
    entry.isCurrent = entry.stage.id === currentStageId;
  }

  const overallTotal = levels.length;
  const overallCompleted = levels.filter((lv) => Boolean(completedLevels[lv.id])).length;
  const overallPercent = overallTotal > 0 ? Math.round((overallCompleted / overallTotal) * 100) : 0;
  const journeyCompleted =
    overallTotal > 0 &&
    overallCompleted === overallTotal &&
    completedStageIds.length === stages.length &&
    completedSectionsTotal === totalSectionsCount;

  return {
    perStage,
    unlockedStageIds,
    completedStageIds,
    completedSectionsTotal,
    totalSectionsCount,
    currentStageId,
    overallCompleted,
    overallTotal,
    overallPercent,
    journeyCompleted,
  };
}

export function syncJourneyProgressFields(
  progress: PlayerProgress,
  stages: StageDefinition[],
  levels: GameLevel[]
): PlayerProgress {
  const summary = computeJourneyProgress(stages, levels, progress.completedLevels);
  return {
    ...progress,
    unlockedStageIds: summary.unlockedStageIds,
    currentStageId: summary.currentStageId,
    journeyCompleted: summary.journeyCompleted,
  };
}
