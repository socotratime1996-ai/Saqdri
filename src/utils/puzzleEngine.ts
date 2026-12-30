import type { Difficulty, SocotraLocation } from '../types/game';

const ARABIC_DECOY_POOL = [
  'أ', 'إ', 'آ', 'ا', 'ب', 'ت', 'ث', 'ج', 'ح', 'خ', 'د', 'ذ', 'ر', 'ز',
  'س', 'ش', 'ص', 'ض', 'ط', 'ظ', 'ع', 'غ', 'ف', 'ق', 'ك', 'ل', 'م', 'ن',
  'ه', 'ة', 'و', 'ؤ', 'ي', 'ى', 'ئ',
];

const ARABIC_FILLER_POOL = [
  'ب', 'ت', 'ج', 'ح', 'خ', 'د', 'ر', 'س', 'ش', 'ص',
  'ض', 'ط', 'ع', 'ف', 'ق', 'ك', 'ل', 'م', 'ن', 'ه', 'و', 'ي',
];

export interface LetterTile {
  id: string;
  char: string;
  isDecoy?: boolean;
  removed?: boolean;
}

export interface PuzzleSlot {
  index: number; // Position in raw characters (excluding spaces)
  char: string; // Exact original Arabic char
  wordBreakBefore?: boolean;
  fixed?: boolean; // Pre-filled letter in missing/complete_name mode
  revealedByHint?: boolean;
}

/**
 * Splits a location name into individual letter slots while preserving
 * word boundaries for multi-word locations like "حي السلام" or "تار داترر".
 * Does NOT merge, fold, or replace any Arabic characters.
 */
export function buildSlots(name: string): PuzzleSlot[] {
  const chars = Array.from(name.trim());
  const slots: PuzzleSlot[] = [];
  let nextWordBreak = false;
  let logicalIdx = 0;

  for (const ch of chars) {
    if (ch === ' ') {
      nextWordBreak = true;
      continue;
    }
    slots.push({
      index: logicalIdx++,
      char: ch,
      wordBreakBefore: nextWordBreak,
      fixed: false,
    });
    nextWordBreak = false;
  }
  return slots;
}

/**
 * Returns the exact Arabic characters of the location name without spaces.
 * Strictly preserves أ، إ، آ، ا، ة، ه، ي، ى، ؤ، ئ without any normalization.
 */
export function normalizeWordChars(name: string): string {
  return Array.from(name.trim()).filter((c) => c !== ' ').join('');
}

/**
 * Computes puzzle difficulty strictly from word complexity
 * (character count and multi-word structure) — never geography.
 */
export function computeWordDifficulty(name: string): Difficulty {
  const trimmed = name.trim();
  const len = normalizeWordChars(trimmed).length;
  const hasSpace = trimmed.includes(' ');
  if (len <= 4 && !hasSpace) return 'easy';
  if (len === 5 && !hasSpace) return 'medium';
  if (len === 6 || (hasSpace && len <= 7)) return 'hard';
  return 'expert';
}

export function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function createLetterBank(
  name: string,
  extraDecoysCount: number,
  excludeIndices: number[] = []
): LetterTile[] {
  const slots = buildSlots(name);
  const neededChars = slots
    .filter((_, idx) => !excludeIndices.includes(idx))
    .map((s) => s.char);

  const tiles: LetterTile[] = neededChars.map((ch, idx) => ({
    id: `t-${idx}-${ch}-${Math.random().toString(36).slice(2, 6)}`,
    char: ch,
    isDecoy: false,
  }));

  const uniqueExisting = new Set(Array.from(normalizeWordChars(name)));
  const availableDecoys = shuffleArray(ARABIC_DECOY_POOL.filter((c) => !uniqueExisting.has(c)));

  for (let i = 0; i < extraDecoysCount; i++) {
    const decoyChar = availableDecoys[i % availableDecoys.length] ?? 'ن';
    tiles.push({
      id: `d-${i}-${decoyChar}-${Math.random().toString(36).slice(2, 6)}`,
      char: decoyChar,
      isDecoy: true,
    });
  }

  let shuffled = shuffleArray(tiles);
  const expected = neededChars.join('');
  if (neededChars.length > 2 && shuffled.filter((t) => !t.isDecoy).map((t) => t.char).join('') === expected) {
    shuffled = shuffled.reverse();
  }
  return shuffled;
}

export function pickMissingIndices(name: string, difficulty: Difficulty): number[] {
  const slots = buildSlots(name);
  const len = slots.length;
  if (len <= 2) return [len - 1];

  const ratio =
    difficulty === 'easy'
      ? 0.4
      : difficulty === 'medium'
      ? 0.55
      : difficulty === 'hard'
      ? 0.65
      : 0.75;

  const missingCount = Math.max(1, Math.min(len - 1, Math.round(len * ratio)));
  const indices = shuffleArray(slots.map((_, i) => i));
  return indices.slice(0, missingCount).sort((a, b) => a - b);
}

export function pickCompleteNameFixedIndices(name: string, difficulty: Difficulty): number[] {
  const slots = buildSlots(name);
  const len = slots.length;
  if (len <= 2) return [0];
  if (difficulty === 'easy') {
    return len >= 4 ? [0, len - 1] : [0];
  }
  if (difficulty === 'medium') {
    return len >= 5 ? [0, 1] : [0];
  }
  return [0];
}

/* ============================================================================
 * ARABIC WORD SEARCH GRID ENGINE
 * Coordinate system is rendered with dir="ltr" so:
 *   col = 0          -> visually LEFTMOST cell
 *   col = size - 1   -> visually RIGHTMOST cell
 *   row = 0          -> visually TOPMOST cell
 *   row = size - 1   -> visually BOTTOMMOST cell
 *
 * ONLY TWO PERMITTED PLACEMENT & SELECTION DIRECTIONS:
 *   1. 'rtl_horizontal': dr = 0, dc = -1 (first letter RIGHTMOST, flows LEFT)
 *   2. 'ttb_vertical'  : dr = +1, dc = 0 (first letter TOPMOST, flows DOWN)
 *
 * Reverse directions (left-to-right, bottom-to-top) and diagonals are FORBIDDEN.
 * ============================================================================ */

export type WordSearchDirection = 'rtl_horizontal' | 'ttb_vertical';

export interface GridCoord {
  row: number;
  col: number;
}

export interface WordSearchPuzzle {
  size: number;
  grid: string[][];
  targetWord: string; // Exact original characters without spaces
  direction: WordSearchDirection;
  solutionCells: GridCoord[]; // index 0 = first Arabic letter
}

export function generateWordSearchGrid(
  name: string,
  difficulty: Difficulty,
  preferredDirection?: WordSearchDirection
): WordSearchPuzzle {
  const targetChars = Array.from(normalizeWordChars(name));
  const len = targetChars.length;

  const baseSize =
    difficulty === 'easy' ? 6 : difficulty === 'medium' ? 7 : 8;
  const size = Math.max(baseSize, len + (len >= 8 ? 0 : 1));

  // Choose allowed direction: strictly RIGHT-TO-LEFT horizontal or TOP-TO-BOTTOM vertical
  const direction: WordSearchDirection =
    preferredDirection ?? (Math.random() < 0.5 ? 'rtl_horizontal' : 'ttb_vertical');

  // Create empty grid
  const grid: string[][] = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => '')
  );

  let startRow = 0;
  let startCol = 0;
  const solutionCells: GridCoord[] = [];

  if (direction === 'rtl_horizontal') {
    // First letter placed in rightmost start column >= len - 1, flowing strictly LEFT (dc = -1)
    startRow = Math.floor(Math.random() * size);
    const minStartCol = len - 1;
    const maxStartCol = size - 1;
    startCol = minStartCol + Math.floor(Math.random() * (maxStartCol - minStartCol + 1));

    for (let i = 0; i < len; i++) {
      const r = startRow;
      const c = startCol - i;
      grid[r][c] = targetChars[i];
      solutionCells.push({ row: r, col: c });
    }
  } else {
    // First letter placed in topmost start row <= size - len, flowing strictly DOWN (dr = +1)
    const maxStartRow = size - len;
    startRow = Math.floor(Math.random() * (maxStartRow + 1));
    startCol = Math.floor(Math.random() * size);

    for (let i = 0; i < len; i++) {
      const r = startRow + i;
      const c = startCol;
      grid[r][c] = targetChars[i];
      solutionCells.push({ row: r, col: c });
    }
  }

  // Fill remaining cells with Arabic filler letters (avoiding accidental reverse or extra exact match)
  const wordSet = new Set(targetChars);
  const fillers = ARABIC_FILLER_POOL.filter((c) => !wordSet.has(c));
  const pool = fillers.length >= 6 ? fillers : ARABIC_FILLER_POOL;

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (!grid[r][c]) {
        grid[r][c] = pool[Math.floor(Math.random() * pool.length)];
      }
    }
  }

  return {
    size,
    grid,
    targetWord: targetChars.join(''),
    direction,
    solutionCells,
  };
}

/**
 * Given a drag start and current end cell on the dir="ltr" coordinate grid,
 * returns the consecutive cell path ONLY if it follows one of the two allowed directions:
 *   - Horizontal RIGHT -> LEFT: same row, end.col < start.col
 *   - Vertical   TOP   -> DOWN: same col, end.row > start.row
 * Single-cell click returns [start]. Any reverse or diagonal move returns null.
 */
export function getAllowedWordSearchPath(start: GridCoord, end: GridCoord): GridCoord[] | null {
  if (start.row === end.row && start.col === end.col) {
    return [start];
  }

  // Horizontal RIGHT -> LEFT only (col decreases)
  if (start.row === end.row && end.col < start.col) {
    const path: GridCoord[] = [];
    for (let c = start.col; c >= end.col; c--) {
      path.push({ row: start.row, col: c });
    }
    return path;
  }

  // Vertical TOP -> BOTTOM only (row increases)
  if (start.col === end.col && end.row > start.row) {
    const path: GridCoord[] = [];
    for (let r = start.row; r <= end.row; r++) {
      path.push({ row: r, col: start.col });
    }
    return path;
  }

  // Reject left-to-right, bottom-to-top, and diagonals
  return null;
}

export function pickDailyLocation(
  locations: SocotraLocation[],
  dateKey: string,
  overrideId?: string | null
): SocotraLocation {
  if (overrideId) {
    const found = locations.find((l) => l.id === overrideId);
    if (found) return found;
  }
  let hash = 0;
  for (let i = 0; i < dateKey.length; i++) {
    hash = (hash * 31 + dateKey.charCodeAt(i)) >>> 0;
  }
  return locations[hash % locations.length];
}

export function calculatePerformanceStars(mistakes: number, hintsUsed: number): number {
  if (mistakes === 0 && hintsUsed <= 1) return 3;
  if (mistakes <= 2 && hintsUsed <= 2) return 2;
  return 1;
}

export function calculateScore(difficulty: Difficulty, stars: number, bonusTimeSec = 0): number {
  const base =
    difficulty === 'easy'
      ? 100
      : difficulty === 'medium'
      ? 160
      : difficulty === 'hard'
      ? 230
      : 320;
  return base + stars * 40 + Math.min(120, bonusTimeSec * 2);
}

export const HINT_COSTS = {
  revealLetter: 30,
  removeWrong: 35,
  revealFirst: 25,
  showClue: 15,
} as const;
