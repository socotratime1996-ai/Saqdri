import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Clock,
  Coins,
  Eye,
  HelpCircle,
  Lightbulb,
  Moon,
  RotateCcw,
  Sparkles,
  Sun,
  Trash2,
  Trophy,
} from 'lucide-react';
import { SOCOTRA_MEDIA } from '../data/socotraMedia';
import { DIFFICULTY_LABELS_AR, MODE_LABELS_AR } from '../data/worldsAndLevels';
import type { GameLevel, SocotraLocation, ThemeMode, WorldDefinition } from '../types/game';
import { soundEngine } from '../utils/audio';
import {
  buildSlots,
  calculatePerformanceStars,
  calculateScore,
  createLetterBank,
  generateWordSearchGrid,
  getAllowedWordSearchPath,
  HINT_COSTS,
  normalizeWordChars,
  pickCompleteNameFixedIndices,
  pickMissingIndices,
  shuffleArray,
  type GridCoord,
  type LetterTile,
  type PuzzleSlot,
  type WordSearchPuzzle,
} from '../utils/puzzleEngine';
import { InteractivePuzzleBoard } from './InteractivePuzzleBoard';

interface GameplayScreenProps {
  level: GameLevel;
  location: SocotraLocation;
  world?: WorldDefinition;
  allLocations: SocotraLocation[];
  stageTitleAr?: string;
  sectionOrder?: number;
  sectionTitleAr?: string;
  coins: number;
  totalScore: number;
  globalTheme: ThemeMode;
  onSpendCoins: (amount: number) => boolean;
  onComplete: (result: {
    stars: number;
    score: number;
    mistakes: number;
    hintsUsed: number;
    solvedCount: number;
    explanationAr?: string;
    answerLabelAr?: string;
  }) => void;
  onExit: () => void;
  onToggleTheme: (mode: ThemeMode) => void;
}

const MAX_HINTS_PER_LEVEL = 3;
const WS_INSTRUCTION_AR =
  'ابحث عن اسم المنطقة المخفي داخل مربعات الحروف، أفقياً من اليمين إلى اليسار أو عمودياً من الأعلى إلى الأسفل.';
const WS_FORBIDDEN_DIR_AR =
  'يُسمح بالتحديد أفقياً من اليمين إلى اليسار أو عمودياً من الأعلى إلى الأسفل فقط.';

function coordKey(c: GridCoord): string {
  return `${c.row},${c.col}`;
}

export const GameplayScreen: React.FC<GameplayScreenProps> = ({
  level,
  location,
  allLocations,
  stageTitleAr,
  sectionOrder,
  sectionTitleAr,
  coins,
  totalScore,
  globalTheme,
  onSpendCoins,
  onComplete,
  onExit,
  onToggleTheme,
}) => {
  const isInteractiveContent = Boolean(level.content);
  // For Time Attack we cycle through a randomized queue of locations starting with the level's location
  const isTimeAttack = level.mode === 'time_attack' && !isInteractiveContent;
  const targetGoal = isTimeAttack ? level.targetCount ?? 4 : 1;

  const [roundQueue] = useState<SocotraLocation[]>(() => {
    if (!isTimeAttack) return [location];
    const pool = shuffleArray(allLocations.filter((l) => l.id !== location.id));
    return [location, ...pool].slice(0, targetGoal + 2);
  });

  const [roundIdx, setRoundIdx] = useState(0);
  const [solvedCount, setSolvedCount] = useState(0);
  const activeLocation = roundQueue[roundIdx] ?? location;

  // Letter assembly puzzle state
  const [slots, setSlots] = useState<PuzzleSlot[]>([]);
  const [placed, setPlaced] = useState<Array<LetterTile | null>>([]);
  const [bank, setBank] = useState<LetterTile[]>([]);

  // Arabic Word Search Grid state
  const [wsPuzzle, setWsPuzzle] = useState<WordSearchPuzzle | null>(null);
  const [wsSelectedPath, setWsSelectedPath] = useState<GridCoord[]>([]);
  const [wsRevealedKeys, setWsRevealedKeys] = useState<Set<string>>(() => new Set());
  const [wsDimmedKeys, setWsDimmedKeys] = useState<Set<string>>(() => new Set());
  const [wsSolvedKeys, setWsSolvedKeys] = useState<Set<string>>(() => new Set());
  const [wsPendingTapStart, setWsPendingTapStart] = useState<GridCoord | null>(null);
  const [wsInvalidDir, setWsInvalidDir] = useState(false);

  // Feedback & Metrics
  const [mistakes, setMistakes] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [shaking, setShaking] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string>('');
  const [clueRevealed, setClueRevealed] = useState(false);
  const [roundCleared, setRoundCleared] = useState(false);

  // Countdown timer for time_attack or expert timed levels
  const initialTimer = level.timeLimitSec ?? 0;
  const [timeLeft, setTimeLeft] = useState(initialTimer);
  const [timedOut, setTimedOut] = useState(false);

  // Refs to prevent duplicate completion calls, stale drag handlers, and infinite effect loops
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const hasCompletedRef = useRef(false);
  const pendingTimerRef = useRef<number | null>(null);

  const wsIsDraggingRef = useRef(false);
  const wsDragStartRef = useRef<GridCoord | null>(null);
  const wsDragMovedRef = useRef(false);
  const wsInvalidDirRef = useRef(false);
  const wsSelectedPathRef = useRef<GridCoord[]>([]);
  wsSelectedPathRef.current = wsSelectedPath;
  const wsPuzzleRef = useRef<WordSearchPuzzle | null>(null);
  wsPuzzleRef.current = wsPuzzle;
  const wsPendingTapStartRef = useRef<GridCoord | null>(null);
  wsPendingTapStartRef.current = wsPendingTapStart;

  useEffect(() => {
    return () => {
      if (pendingTimerRef.current !== null) {
        window.clearTimeout(pendingTimerRef.current);
        pendingTimerRef.current = null;
      }
    };
  }, []);

  const effectiveMode = useMemo(() => {
    if (level.mode === 'time_attack') {
      const cycle = ['word_search', 'missing', 'unscramble'] as const;
      return cycle[roundIdx % cycle.length];
    }
    return level.mode;
  }, [level.mode, roundIdx]);

  const initRound = useCallback(
    (loc: SocotraLocation, modeToBuild: string) => {
      const builtSlots = buildSlots(loc.name);
      const nextPlaced: Array<LetterTile | null> = builtSlots.map(() => null);
      let nextBank: LetterTile[] = [];
      let fixedIndices: number[] = [];

      if (modeToBuild === 'word_search') {
        const puzzle = generateWordSearchGrid(loc.name, level.difficulty);
        setWsPuzzle(puzzle);
      } else {
        setWsPuzzle(null);
        if (modeToBuild === 'missing') {
          const missingIndices = pickMissingIndices(loc.name, level.difficulty);
          fixedIndices = builtSlots
            .map((_, idx) => idx)
            .filter((idx) => !missingIndices.includes(idx));
          fixedIndices.forEach((idx) => {
            builtSlots[idx].fixed = true;
            nextPlaced[idx] = { id: `fixed-${idx}`, char: builtSlots[idx].char };
          });
          nextBank = createLetterBank(loc.name, level.difficulty === 'easy' ? 1 : 3, fixedIndices);
        } else if (modeToBuild === 'complete_name') {
          fixedIndices = pickCompleteNameFixedIndices(loc.name, level.difficulty);
          fixedIndices.forEach((idx) => {
            builtSlots[idx].fixed = true;
            nextPlaced[idx] = { id: `anchor-${idx}`, char: builtSlots[idx].char };
          });
          nextBank = createLetterBank(loc.name, level.difficulty === 'easy' ? 1 : 2, fixedIndices);
        } else if (modeToBuild === 'word_challenge') {
          const decoyCount =
            level.difficulty === 'easy' ? 2 : level.difficulty === 'medium' ? 3 : 4;
          nextBank = createLetterBank(loc.name, decoyCount);
        } else if (modeToBuild === 'advanced_letters') {
          const decoyCount = level.difficulty === 'expert' ? 5 : 4;
          nextBank = createLetterBank(loc.name, decoyCount);
        } else if (modeToBuild === 'unscramble') {
          nextBank = createLetterBank(loc.name, 0);
        }
      }

      setSlots(builtSlots);
      setPlaced(nextPlaced);
      setBank(nextBank);
      setWsSelectedPath([]);
      setWsRevealedKeys(new Set());
      setWsDimmedKeys(new Set());
      setWsSolvedKeys(new Set());
      setWsPendingTapStart(null);
      setWsInvalidDir(false);
      wsIsDraggingRef.current = false;
      wsDragStartRef.current = null;
      wsDragMovedRef.current = false;
      wsInvalidDirRef.current = false;
      setStatusMsg('');
      setRoundCleared(false);
    },
    [level.difficulty]
  );

  useEffect(() => {
    if (isInteractiveContent) return;
    initRound(activeLocation, effectiveMode);
    setClueRevealed(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeLocation.id, effectiveMode, initRound, isInteractiveContent]);

  // Countdown tick — strictly guarded against duplicate completion calls
  useEffect(() => {
    if (!initialTimer || timedOut || roundCleared || hasCompletedRef.current) return;
    if (timeLeft <= 0) {
      if (isTimeAttack && solvedCount >= 1) {
        hasCompletedRef.current = true;
        setRoundCleared(true);
        const stars = Math.min(3, Math.max(1, Math.round((solvedCount / targetGoal) * 3)));
        const score = solvedCount * 95 + stars * 30;
        soundEngine.playVictory();
        onCompleteRef.current({ stars, score, mistakes, hintsUsed, solvedCount });
      } else {
        setTimedOut(true);
        soundEngine.playWrong();
      }
      return;
    }
    const id = window.setTimeout(() => setTimeLeft((t) => Math.max(0, t - 1)), 1000);
    return () => window.clearTimeout(id);
  }, [initialTimer, timeLeft, timedOut, roundCleared, isTimeAttack, solvedCount, targetGoal, mistakes, hintsUsed]);

  const finishRoundSuccess = useCallback(
    (loc: SocotraLocation) => {
      if (hasCompletedRef.current) return;
      setRoundCleared(true);
      soundEngine.playCorrect();
      const newSolved = solvedCount + 1;
      setSolvedCount(newSolved);

      if (isTimeAttack && newSolved < targetGoal && roundIdx + 1 < roundQueue.length) {
        setStatusMsg(`ممتاز! اكتشفت «${loc.name}»`);
        pendingTimerRef.current = window.setTimeout(() => {
          setRoundIdx((i) => i + 1);
        }, 620);
        return;
      }

      hasCompletedRef.current = true;
      const stars = isTimeAttack
        ? Math.min(3, Math.max(1, newSolved >= targetGoal ? (timeLeft >= 15 ? 3 : 2) : 1))
        : calculatePerformanceStars(mistakes, hintsUsed);

      const score = isTimeAttack
        ? newSolved * 110 + timeLeft * 3 + stars * 25
        : calculateScore(level.difficulty, stars, timeLeft);

      pendingTimerRef.current = window.setTimeout(() => {
        soundEngine.playVictory();
        onCompleteRef.current({ stars, score, mistakes, hintsUsed, solvedCount: newSolved });
      }, 480);
    },
    [solvedCount, isTimeAttack, targetGoal, roundIdx, roundQueue.length, timeLeft, mistakes, hintsUsed, level.difficulty]
  );

  // --- Arabic Word Search Evaluation & Interactions ---
  const evaluateWordSearchPath = useCallback(
    (path: GridCoord[]) => {
      const puzzle = wsPuzzleRef.current;
      if (!puzzle || path.length < 2 || roundCleared || timedOut) return;

      // Exact character comparison with ZERO normalization or character folding
      const attempt = path.map((c) => puzzle.grid[c.row][c.col]).join('');
      if (attempt === puzzle.targetWord) {
        const solvedSet = new Set(path.map(coordKey));
        setWsSolvedKeys(solvedSet);
        setWsSelectedPath([]);
        setWsPendingTapStart(null);
        setWsInvalidDir(false);
        setStatusMsg(`رائع! وجدت «${activeLocation.name}»`);
        finishRoundSuccess(activeLocation);
      } else {
        setMistakes((m) => m + 1);
        setShaking(true);
        setWsSelectedPath([]);
        setWsPendingTapStart(null);
        setWsInvalidDir(false);
        setStatusMsg(`الاختيار «${attempt}» غير صحيح — ابحث عن اسم المنطقة بدقة`);
        soundEngine.playWrong();
        window.setTimeout(() => setShaking(false), 450);
      }
    },
    [activeLocation, finishRoundSuccess, roundCleared, timedOut]
  );

  const readCellFromPoint = (clientX: number, clientY: number): GridCoord | null => {
    const el = document.elementFromPoint(clientX, clientY);
    if (!el) return null;
    const cell = (el as HTMLElement).closest('[data-ws-cell]') as HTMLElement | null;
    if (!cell) return null;
    const row = Number(cell.dataset.row);
    const col = Number(cell.dataset.col);
    if (Number.isNaN(row) || Number.isNaN(col)) return null;
    return { row, col };
  };

  const handleWsPointerDown = (e: React.PointerEvent<HTMLButtonElement>, coord: GridCoord) => {
    if (roundCleared || timedOut || !wsPuzzleRef.current) return;
    e.preventDefault();

    const prevTap = wsPendingTapStartRef.current;
    if (prevTap) {
      // Tap-start -> tap-end fallback mode
      if (prevTap.row === coord.row && prevTap.col === coord.col) {
        setWsPendingTapStart(null);
        setWsSelectedPath([]);
        setWsInvalidDir(false);
        setStatusMsg('');
        return;
      }
      const tapPath = getAllowedWordSearchPath(prevTap, coord);
      if (tapPath && tapPath.length >= 2) {
        setWsSelectedPath(tapPath);
        setWsPendingTapStart(null);
        setWsInvalidDir(false);
        evaluateWordSearchPath(tapPath);
        return;
      }
      // Forbidden direction from pending tap start
      setWsPendingTapStart(null);
      setWsSelectedPath([]);
      setWsInvalidDir(true);
      setShaking(true);
      setStatusMsg(WS_FORBIDDEN_DIR_AR);
      soundEngine.playWrong();
      window.setTimeout(() => setShaking(false), 420);
      return;
    }

    // Begin new drag or single tap
    soundEngine.playTap();
    wsIsDraggingRef.current = true;
    wsDragStartRef.current = coord;
    wsDragMovedRef.current = false;
    wsInvalidDirRef.current = false;
    setWsInvalidDir(false);
    setWsSelectedPath([coord]);
    setStatusMsg('');
  };

  const handleWsGridPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!wsIsDraggingRef.current || !wsDragStartRef.current || roundCleared || timedOut) return;
    const hovered = readCellFromPoint(e.clientX, e.clientY);
    if (!hovered) return;

    const start = wsDragStartRef.current;
    if (hovered.row === start.row && hovered.col === start.col) {
      wsInvalidDirRef.current = false;
      setWsInvalidDir(false);
      setWsSelectedPath([start]);
      return;
    }

    wsDragMovedRef.current = true;
    const allowed = getAllowedWordSearchPath(start, hovered);
    if (allowed) {
      wsInvalidDirRef.current = false;
      setWsInvalidDir(false);
      setWsSelectedPath(allowed);
      setStatusMsg('');
    } else {
      // Strictly reject left-to-right, bottom-to-top, and diagonal drags
      wsInvalidDirRef.current = true;
      setWsInvalidDir(true);
      setWsSelectedPath([start]);
      setStatusMsg(WS_FORBIDDEN_DIR_AR);
    }
  };

  const finalizeWsDrag = useCallback(() => {
    if (!wsIsDraggingRef.current) return;
    wsIsDraggingRef.current = false;
    const start = wsDragStartRef.current;
    wsDragStartRef.current = null;

    if (wsDragMovedRef.current) {
      wsDragMovedRef.current = false;
      if (wsInvalidDirRef.current) {
        wsInvalidDirRef.current = false;
        setWsInvalidDir(true);
        setShaking(true);
        setWsSelectedPath([]);
        setStatusMsg(WS_FORBIDDEN_DIR_AR);
        soundEngine.playWrong();
        window.setTimeout(() => setShaking(false), 420);
        return;
      }
      const path = wsSelectedPathRef.current;
      if (path.length >= 2) {
        evaluateWordSearchPath(path);
      } else {
        setWsSelectedPath([]);
      }
    } else if (start) {
      // User tapped a single cell cleanly -> arm tap-end selection
      setWsPendingTapStart(start);
      setWsSelectedPath([start]);
      setStatusMsg('اضغط على آخر حرف في الكلمة (يساراً أو للأسفل) أو اسحب فوق الحروف');
    }
  }, [evaluateWordSearchPath]);

  useEffect(() => {
    if (effectiveMode !== 'word_search') return;
    const onWindowUp = () => finalizeWsDrag();
    window.addEventListener('pointerup', onWindowUp);
    window.addEventListener('pointercancel', onWindowUp);
    return () => {
      window.removeEventListener('pointerup', onWindowUp);
      window.removeEventListener('pointercancel', onWindowUp);
    };
  }, [effectiveMode, finalizeWsDrag]);

  const handleClearWsSelection = () => {
    if (roundCleared || timedOut) return;
    soundEngine.playTap();
    setWsSelectedPath([]);
    setWsPendingTapStart(null);
    setWsInvalidDir(false);
    setStatusMsg('');
  };

  // --- Letter Assembly Modes ---
  const handleSelectTile = (tile: LetterTile) => {
    if (roundCleared || timedOut || tile.removed) return;
    if (placed.some((p) => p?.id === tile.id)) return;
    const emptyIdx = placed.findIndex((p) => p === null);
    if (emptyIdx === -1) return;

    soundEngine.playTap();
    const nextPlaced = [...placed];
    nextPlaced[emptyIdx] = tile;
    setPlaced(nextPlaced);
    setStatusMsg('');

    if (nextPlaced.every((p) => p !== null)) {
      const attempt = nextPlaced.map((p) => p!.char).join('');
      const expected = normalizeWordChars(activeLocation.name);
      if (attempt === expected) {
        finishRoundSuccess(activeLocation);
      } else {
        setMistakes((m) => m + 1);
        setShaking(true);
        setStatusMsg('الترتيب غير صحيح — جرّب مرة أخرى');
        soundEngine.playWrong();
        window.setTimeout(() => {
          setShaking(false);
          setPlaced((prev) =>
            prev.map((p, idx) => (slots[idx]?.fixed || slots[idx]?.revealedByHint ? p : null))
          );
        }, 520);
      }
    }
  };

  const handleRemoveSlot = (idx: number) => {
    if (roundCleared || timedOut) return;
    if (slots[idx]?.fixed || slots[idx]?.revealedByHint) return;
    if (!placed[idx]) return;
    soundEngine.playTap();
    const next = [...placed];
    next[idx] = null;
    setPlaced(next);
  };

  const handleClearSlots = () => {
    if (roundCleared || timedOut) return;
    soundEngine.playTap();
    setPlaced((prev) =>
      prev.map((p, idx) => (slots[idx]?.fixed || slots[idx]?.revealedByHint ? p : null))
    );
    setStatusMsg('');
  };

  // --- Hint actions (text/letter hints only — no location photos) ---
  const canUseHint = hintsUsed < MAX_HINTS_PER_LEVEL && !roundCleared && !timedOut;
  const hasDecoys =
    effectiveMode === 'word_search'
      ? Boolean(
          wsPuzzle &&
            wsPuzzle.size * wsPuzzle.size - wsPuzzle.solutionCells.length - wsDimmedKeys.size > 0
        )
      : bank.some((t) => t.isDecoy && !t.removed);

  const triggerHint = (cost: number, action: () => boolean) => {
    if (!canUseHint) {
      setStatusMsg(`استنفدت الحد الأقصى للتلميحات (${MAX_HINTS_PER_LEVEL})`);
      return;
    }
    if (coins < cost) {
      setStatusMsg(`تحتاج إلى ${cost} عملة لاستخدام هذا التلميح`);
      soundEngine.playWrong();
      return;
    }
    const succeeded = action();
    if (succeeded) {
      onSpendCoins(cost);
      setHintsUsed((h) => h + 1);
      soundEngine.playTap();
    }
  };

  const handleRevealLetter = (firstOnly: boolean) => {
    const cost = firstOnly ? HINT_COSTS.revealFirst : HINT_COSTS.revealLetter;

    if (effectiveMode === 'word_search') {
      if (!wsPuzzle) return;
      triggerHint(cost, () => {
        const targetCoord = firstOnly
          ? wsPuzzle.solutionCells[0]
          : wsPuzzle.solutionCells.find((c) => !wsRevealedKeys.has(coordKey(c)));
        if (!targetCoord) return false;
        const key = coordKey(targetCoord);
        if (firstOnly && wsRevealedKeys.has(key)) {
          setStatusMsg('تم كشف أول حرف بالفعل داخل الشبكة');
          return false;
        }
        setWsRevealedKeys((prev) => {
          const next = new Set(prev);
          next.add(key);
          return next;
        });
        const ch = wsPuzzle.grid[targetCoord.row][targetCoord.col];
        setStatusMsg(`تم تمييز الحرف «${ch}» داخل مربعات الحروف`);
        return true;
      });
      return;
    }

    triggerHint(cost, () => {
      const targetIdx = firstOnly
        ? slots.findIndex((s, i) => !s.fixed && !s.revealedByHint && i === 0)
        : slots.findIndex((s, i) => !s.fixed && !s.revealedByHint && placed[i]?.char !== s.char);

      if (targetIdx === -1) return false;
      const expectedChar = slots[targetIdx].char;
      const matchingTile =
        bank.find((t) => !t.isDecoy && !t.removed && t.char === expectedChar && placed.every((p) => p?.id !== t.id)) ??
        { id: `hint-${targetIdx}-${Date.now()}`, char: expectedChar };

      const nextSlots = slots.map((s, i) => (i === targetIdx ? { ...s, revealedByHint: true } : s));
      const nextPlaced = [...placed];
      const oldIdx = nextPlaced.findIndex((p) => p?.id === matchingTile.id);
      if (oldIdx !== -1) nextPlaced[oldIdx] = null;
      nextPlaced[targetIdx] = matchingTile;

      setSlots(nextSlots);
      setPlaced(nextPlaced);
      setStatusMsg(`تم كشف الحرف: «${expectedChar}»`);

      if (nextPlaced.every((p) => p !== null)) {
        const attempt = nextPlaced.map((p) => p!.char).join('');
        if (attempt === normalizeWordChars(activeLocation.name)) {
          finishRoundSuccess(activeLocation);
        }
      }
      return true;
    });
  };

  const handleRemoveDecoys = () => {
    if (effectiveMode === 'word_search') {
      if (!wsPuzzle) return;
      triggerHint(HINT_COSTS.removeWrong, () => {
        const solutionSet = new Set(wsPuzzle.solutionCells.map(coordKey));
        const candidates: string[] = [];
        for (let r = 0; r < wsPuzzle.size; r++) {
          for (let c = 0; c < wsPuzzle.size; c++) {
            const k = coordKey({ row: r, col: c });
            if (!solutionSet.has(k) && !wsDimmedKeys.has(k)) {
              candidates.push(k);
            }
          }
        }
        if (candidates.length === 0) return false;
        const toDim = shuffleArray(candidates).slice(0, Math.min(candidates.length, Math.max(6, Math.round(candidates.length * 0.35))));
        setWsDimmedKeys((prev) => {
          const next = new Set(prev);
          toDim.forEach((k) => next.add(k));
          return next;
        });
        setStatusMsg('تم تخفيف بعض الحروف غير المطلوبة داخل الشبكة');
        return true;
      });
      return;
    }

    if (!hasDecoys) {
      setStatusMsg('لا توجد حروف دخيلة في هذا اللغز');
      return;
    }
    triggerHint(HINT_COSTS.removeWrong, () => {
      setBank((prev) => prev.map((t) => (t.isDecoy ? { ...t, removed: true } : t)));
      setStatusMsg('تمت إزالة الحروف الخاطئة');
      return true;
    });
  };

  const handleShowClue = () => {
    if (clueRevealed) {
      setStatusMsg('التلميح معروض بالفعل');
      return;
    }
    triggerHint(HINT_COSTS.showClue, () => {
      setClueRevealed(true);
      setStatusMsg('تم كشف تلميح المساعدة');
      return true;
    });
  };

  const wordLen = normalizeWordChars(activeLocation.name).length;
  const firstLetter = Array.from(activeLocation.name.trim())[0];
  const lastLetter = Array.from(normalizeWordChars(activeLocation.name)).slice(-1)[0];
  const wsDirHint =
    effectiveMode === 'word_search' && wsPuzzle
      ? wsPuzzle.direction === 'rtl_horizontal'
        ? ' · مخفي أفقياً (من اليمين لليسار)'
        : ' · مخفي عمودياً (من الأعلى للأسفل)'
      : '';
  const generatedClue =
    (activeLocation.clue ??
      `يتكون الاسم من ${wordLen} أحرف، يبدأ بحرف «${firstLetter}» وينتهي بحرف «${lastLetter}»`) +
    wsDirHint;

  const filledCount =
    effectiveMode === 'word_search' ? wsSelectedPath.length : placed.filter((p) => p !== null).length;
  const progressPct = isTimeAttack
    ? Math.min(100, Math.round((solvedCount / Math.max(1, targetGoal)) * 100))
    : roundCleared
    ? 100
    : effectiveMode === 'word_search'
    ? Math.min(100, Math.round((filledCount / Math.max(1, wordLen)) * 100))
    : slots.length > 0
    ? Math.min(100, Math.round((filledCount / slots.length) * 100))
    : 0;

  // Group slots into words for clean multi-word rendering (e.g., "حي السلام")
  const slotGroups = useMemo(() => {
    const groups: Array<Array<{ slot: PuzzleSlot; idx: number }>> = [];
    slots.forEach((slot, idx) => {
      if (slot.wordBreakBefore || groups.length === 0) {
        groups.push([{ slot, idx }]);
      } else {
        groups[groups.length - 1].push({ slot, idx });
      }
    });
    return groups;
  }, [slots]);

  const wsSelectedSet = useMemo(() => new Set(wsSelectedPath.map(coordKey)), [wsSelectedPath]);
  const wsSelectedWord = useMemo(() => {
    if (!wsPuzzle || wsSelectedPath.length === 0) return '';
    return wsSelectedPath.map((c) => wsPuzzle.grid[c.row][c.col]).join('');
  }, [wsPuzzle, wsSelectedPath]);

  // Decorative background only — uses general Dragon Blood Tree day/night artwork, never paired to a specific puzzle word
  const decorativeBackdrop =
    globalTheme === 'night' ? SOCOTRA_MEDIA.hero_night.src : SOCOTRA_MEDIA.hero_day.src;

  const handleRestart = () => {
    hasCompletedRef.current = false;
    if (pendingTimerRef.current !== null) {
      window.clearTimeout(pendingTimerRef.current);
      pendingTimerRef.current = null;
    }
    setMistakes(0);
    setHintsUsed(0);
    setSolvedCount(0);
    setRoundIdx(0);
    setTimeLeft(initialTimer);
    setTimedOut(false);
    initRound(roundQueue[0] ?? location, level.mode === 'time_attack' ? 'word_search' : level.mode);
  };

  const promptTitle =
    effectiveMode === 'word_search'
      ? 'شبكة البحث عن الكلمات'
      : effectiveMode === 'missing'
      ? 'أكمل الحروف الناقصة'
      : effectiveMode === 'complete_name'
      ? 'أكمل اسم الموقع'
      : effectiveMode === 'word_challenge'
      ? 'استخرج الاسم من الحروف المختلطة'
      : effectiveMode === 'advanced_letters'
      ? 'لغز الحروف المتقدم'
      : 'رتّب الحروف لاكتشاف الاسم';

  return (
    <div className="relative max-w-3xl mx-auto space-y-4 animate-fade-up">
      {/* Compact Gameplay HUD */}
      <div className="flex items-center justify-between gap-2.5">
        <button
          type="button"
          onClick={onExit}
          className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)] transition cursor-pointer"
        >
          <ArrowRight className="w-4 h-4" />
          <span>رجوع</span>
        </button>

        {/* Level, Score & Coin counters */}
        <div className="flex items-center gap-3 text-xs sm:text-sm font-medium text-[var(--text-primary)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl px-3.5 min-h-[44px]">
          <span className="inline-flex items-center gap-1 font-mono-num">
            <Trophy className="w-3.5 h-3.5 text-[var(--accent-forest)] dark:text-[#7ed4ab]" />
            <span>{totalScore}</span>
          </span>
          <span aria-hidden="true" className="text-[var(--border-subtle)]">|</span>
          <span className="inline-flex items-center gap-1 font-mono-num">
            <Coins className="w-3.5 h-3.5 text-[#c69f63]" />
            <span>{coins}</span>
          </span>
        </div>

        <div className="flex items-center gap-2">
          {initialTimer > 0 && (
            <div
              className={`inline-flex items-center gap-1 px-2.5 py-2 rounded-xl font-mono-num text-xs font-bold min-h-[44px] ${
                timeLeft <= 15
                  ? 'bg-[#9e2d25] text-white'
                  : 'bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-subtle)]'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>{timeLeft}ث</span>
            </div>
          )}
          <button
            type="button"
            onClick={() => onToggleTheme(globalTheme === 'day' ? 'night' : 'day')}
            aria-label="تبديل بيئة النهار والليل"
            className="min-h-[44px] min-w-[44px] rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)] transition cursor-pointer"
          >
            {globalTheme === 'day' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Main Puzzle Stage with pure decorative ambient Socotra backdrop */}
      <div className="relative rounded-3xl border border-[var(--border-subtle)] overflow-hidden shadow-lg">
        {/* Decorative background image — strictly atmospheric, not depicting the puzzle location */}
        <img
          src={decorativeBackdrop}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="pointer-events-none absolute inset-0 w-full h-full object-cover scale-105 opacity-25 dark:opacity-30"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[var(--bg-surface)]/82 via-[var(--bg-surface)]/92 to-[var(--bg-surface)]/96 backdrop-blur-[2px]"
        />

        <div key={`${activeLocation.id}-${roundIdx}`} className="relative z-10 p-4 sm:p-8 space-y-5 animate-fade-up">
          {/* Level header & Progress Bar */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
              <span className="font-semibold text-[var(--text-primary)]">
                {stageTitleAr && sectionOrder
                  ? `${stageTitleAr} · القسم ${sectionOrder} من 7`
                  : level.order > 0
                  ? `المستوى ${level.order}`
                  : 'تحدٍ خاص'}{' '}
                · صعوبة: {DIFFICULTY_LABELS_AR[level.difficulty]}
              </span>
              <span>
                {MODE_LABELS_AR[level.mode]}
                {isTimeAttack ? ` · ${solvedCount}/${targetGoal}` : ''}
              </span>
            </div>
            {sectionTitleAr && (
              <div className="text-[11px] font-medium text-[var(--text-muted)]">
                {sectionTitleAr}
              </div>
            )}
            <div className="h-2 rounded-full bg-[var(--bg-surface-muted)] overflow-hidden" aria-label="تقدم اللغز">
              <div
                className="h-full rounded-full bg-gradient-to-l from-[var(--accent-forest)] to-[var(--accent-crimson)] transition-all duration-300"
                style={{ width: `${isInteractiveContent ? (roundCleared ? 100 : 12) : progressPct}%` }}
              />
            </div>
          </div>

          {/* Prompt Heading (word puzzle modes only; interactive modes render their own crisp prompt) */}
          {!isInteractiveContent && (
            <div className="text-center space-y-2 py-1">
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--text-primary)] text-balance">
                {promptTitle}
              </h1>
              {effectiveMode === 'word_search' ? (
                <p className="max-w-lg mx-auto text-xs sm:text-sm leading-relaxed text-[var(--text-primary)]/90 font-medium">
                  {WS_INSTRUCTION_AR}
                </p>
              ) : null}
              <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
                عدد الأحرف: <strong className="font-mono-num text-[var(--text-primary)]">{wordLen}</strong>
                {activeLocation.name.includes(' ') ? ' · اسم يتكون من كلمتين' : ''}
              </p>
              {clueRevealed && (
                <div className="max-w-md mx-auto rounded-2xl bg-[var(--bg-surface-muted)]/85 border border-[var(--border-subtle)] px-4 py-2.5 text-sm font-medium text-[var(--text-primary)] animate-fade-up">
                  {generatedClue}
                </div>
              )}
            </div>
          )}

          {/* Timed Out State */}
          {timedOut ? (
            <div className="text-center py-8 space-y-4">
              <p className="font-display text-2xl font-bold text-[var(--accent-crimson)]">
                انتهى الوقت!
              </p>
              <p className="text-sm text-[var(--text-secondary)]">
                يمكنك إعادة المحاولة الآن لتحقيق نتيجة أفضل.
              </p>
              <button
                type="button"
                onClick={handleRestart}
                className="inline-flex items-center gap-2 px-6 py-3 min-h-[48px] rounded-2xl bg-[var(--accent-forest)] text-white font-bold hover:bg-[var(--accent-forest-hover)] transition cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>إعادة المحاولة</span>
              </button>
            </div>
          ) : isInteractiveContent && level.content ? (
            <InteractivePuzzleBoard
              content={level.content}
              disabled={timedOut || roundCleared}
              onMistake={() => setMistakes((m) => m + 1)}
              onHintUsed={() => setHintsUsed((h) => h + 1)}
              onSuccess={(explanationAr, answerLabelAr) => {
                if (hasCompletedRef.current) return;
                hasCompletedRef.current = true;
                setRoundCleared(true);
                const stars = calculatePerformanceStars(mistakes, hintsUsed);
                const score = calculateScore(level.difficulty, stars, timeLeft);
                pendingTimerRef.current = window.setTimeout(() => {
                  soundEngine.playVictory();
                  onCompleteRef.current({
                    stars,
                    score,
                    mistakes,
                    hintsUsed,
                    solvedCount: 1,
                    explanationAr,
                    answerLabelAr,
                  });
                }, 900);
              }}
            />
          ) : effectiveMode === 'word_search' && wsPuzzle ? (
            /* Mode A: Arabic Word Search Grid (RTL horizontal & TTB vertical ONLY) */
            <div className="space-y-4 py-1">
              {/* Allowed Directions Visual Guide */}
              <div className="flex flex-wrap items-center justify-center gap-4 text-[11px] sm:text-xs font-semibold text-[var(--text-secondary)]">
                <span className="inline-flex items-center gap-1.5">
                  <ArrowLeft className="w-3.5 h-3.5 text-[var(--accent-forest)] dark:text-[#7ed4ab]" />
                  <span>أفقياً: من اليمين إلى اليسار</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ArrowDown className="w-3.5 h-3.5 text-[var(--accent-crimson)]" />
                  <span>عمودياً: من الأعلى إلى الأسفل</span>
                </span>
              </div>

              {/* Selected Letters Preview Bar (always RTL reading order) */}
              <div
                dir="rtl"
                className={`max-w-md mx-auto min-h-[54px] rounded-2xl border-2 px-4 py-2 flex items-center justify-center gap-2 transition ${
                  wsInvalidDir
                    ? 'border-[var(--accent-crimson)] bg-[var(--accent-crimson)]/10 text-[var(--accent-crimson)]'
                    : roundCleared
                    ? 'border-[var(--accent-forest)] bg-[var(--accent-forest)]/15 text-[var(--accent-forest)] dark:text-[#7ed4ab]'
                    : wsSelectedWord
                    ? 'border-[var(--accent-forest)] bg-[var(--tile-bg)] text-[var(--text-primary)] shadow-sm'
                    : 'border-dashed border-[var(--tile-border)] bg-[var(--bg-surface-muted)]/60 text-[var(--text-muted)]'
                } ${shaking ? 'animate-shake' : ''}`}
                aria-live="polite"
              >
                {wsSelectedWord ? (
                  <span className="font-display text-2xl font-extrabold tracking-wide">
                    {wsSelectedWord}
                  </span>
                ) : roundCleared ? (
                  <span className="font-display text-2xl font-extrabold">
                    {activeLocation.name}
                  </span>
                ) : (
                  <span className="text-xs sm:text-sm font-medium">
                    اسحب على الحروف أو اضغط أول حرف ثم آخر حرف
                  </span>
                )}
              </div>

              {/* Interactive Word Search Grid — dir="ltr" ensures col 0 is LEFT and col size-1 is RIGHT */}
              <div
                dir="ltr"
                onPointerMove={handleWsGridPointerMove}
                className={`mx-auto w-full select-none touch-none rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/65 p-2 sm:p-3 shadow-inner ${
                  wsPuzzle.size >= 9
                    ? 'max-w-[440px]'
                    : wsPuzzle.size === 8
                    ? 'max-w-[420px]'
                    : wsPuzzle.size === 7
                    ? 'max-w-[390px]'
                    : 'max-w-[360px]'
                } ${shaking ? 'animate-shake' : ''}`}
                style={{
                  display: 'grid',
                  gridTemplateColumns: `repeat(${wsPuzzle.size}, minmax(0, 1fr))`,
                  gap: wsPuzzle.size >= 8 ? '0.25rem' : '0.375rem',
                }}
                role="grid"
                aria-label="شبكة البحث عن اسم المنطقة"
              >
                {wsPuzzle.grid.map((rowArr, r) =>
                  rowArr.map((char, c) => {
                    const key = coordKey({ row: r, col: c });
                    const isSolved = wsSolvedKeys.has(key);
                    const isSelected = wsSelectedSet.has(key);
                    const isRevealed = wsRevealedKeys.has(key);
                    const isDimmed = wsDimmedKeys.has(key) && !isSelected && !isSolved && !isRevealed;
                    const isFirstSelected =
                      wsSelectedPath.length > 0 &&
                      wsSelectedPath[0].row === r &&
                      wsSelectedPath[0].col === c;

                    return (
                      <button
                        key={key}
                        type="button"
                        data-ws-cell="true"
                        data-row={r}
                        data-col={c}
                        onPointerDown={(e) => handleWsPointerDown(e, { row: r, col: c })}
                        aria-label={`صف ${r + 1} عمود ${wsPuzzle.size - c} حرف ${char}`}
                        className={`aspect-square w-full rounded-xl border-2 font-display font-extrabold flex items-center justify-center transition duration-150 select-none cursor-pointer ${
                          wsPuzzle.size >= 9
                            ? 'text-base sm:text-xl'
                            : wsPuzzle.size === 8
                            ? 'text-lg sm:text-xl'
                            : 'text-xl sm:text-2xl'
                        } ${
                          isSolved
                            ? 'border-[var(--accent-forest)] bg-[var(--accent-forest)] text-white shadow-md scale-[1.03]'
                            : isSelected
                            ? isFirstSelected
                              ? 'border-[var(--accent-crimson)] bg-[var(--accent-crimson)] text-white shadow-md scale-[1.04]'
                              : 'border-[var(--accent-crimson)] bg-[var(--accent-crimson)]/22 text-[var(--text-primary)] shadow-sm scale-[1.02]'
                            : isRevealed
                            ? 'border-[var(--accent-forest)] bg-[var(--accent-forest)]/22 text-[var(--accent-forest)] dark:text-[#7ed4ab] shadow-sm ring-2 ring-[var(--accent-forest)]/30'
                            : isDimmed
                            ? 'border-[var(--border-subtle)]/40 bg-[var(--bg-surface)]/30 text-[var(--text-muted)]/35'
                            : 'border-[var(--tile-border)] bg-[var(--tile-bg)] text-[var(--text-primary)] shadow-sm hover:border-[var(--accent-forest)]'
                        }`}
                      >
                        {char}
                      </button>
                    );
                  })
                )}
              </div>

              {/* Quick Clear Control */}
              <div className="flex items-center justify-center">
                <button
                  type="button"
                  onClick={handleClearWsSelection}
                  className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[42px] rounded-xl text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] transition cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>مسح التحديد</span>
                </button>
              </div>
            </div>
          ) : (
            /* Letter Assembly Modes (Unscramble / Missing / Complete Name / Word Challenge / Advanced Letters) */
            <div className="space-y-7 py-2">
              {/* Target Letter Slots */}
              <div
                className={`flex flex-wrap items-center justify-center gap-5 sm:gap-7 ${
                  shaking ? 'animate-shake' : ''
                }`}
              >
                {slotGroups.map((group, gIdx) => (
                  <div key={gIdx} className="flex items-center justify-center gap-2 sm:gap-2.5 flex-wrap">
                    {group.map(({ slot, idx }) => {
                      const tile = placed[idx];
                      const isLocked = slot.fixed || slot.revealedByHint;
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => handleRemoveSlot(idx)}
                          disabled={!tile || isLocked}
                          aria-label={tile ? `حرف ${tile.char}` : 'خانة فارغة'}
                          className={`w-12 h-14 sm:w-15 sm:h-16 rounded-2xl border-2 font-display text-2xl sm:text-3xl font-extrabold flex items-center justify-center transition duration-150 select-none ${
                            isLocked
                              ? 'border-[var(--accent-forest)] bg-[var(--accent-forest)]/16 text-[var(--accent-forest)] dark:text-[#7ed4ab] shadow-inner'
                              : tile
                              ? 'border-[var(--accent-crimson)] bg-[var(--tile-bg)] text-[var(--text-primary)] shadow-md cursor-pointer active:scale-95 animate-scale-pop'
                              : 'border-dashed border-[var(--tile-border)] bg-[var(--bg-surface-muted)]/65 text-[var(--text-muted)]'
                          }`}
                        >
                          {tile ? tile.char : ''}
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>

              {/* Letter Tile Bank */}
              <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3 max-w-xl mx-auto pt-1">
                {bank.map((tile) => {
                  const used = placed.some((p) => p?.id === tile.id);
                  if (tile.removed) return null;
                  return (
                    <button
                      key={tile.id}
                      type="button"
                      disabled={used}
                      onClick={() => handleSelectTile(tile)}
                      className={`min-w-[52px] min-h-[56px] sm:min-w-[58px] sm:min-h-[60px] px-3.5 rounded-2xl border-2 font-display text-2xl font-extrabold transition duration-150 active:scale-95 cursor-pointer ${
                        used
                          ? 'opacity-20 border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] cursor-default scale-95'
                          : 'border-[var(--tile-border)] bg-[var(--tile-bg)] text-[var(--text-primary)] shadow-md hover:border-[var(--accent-forest)] hover:-translate-y-0.5'
                      }`}
                    >
                      {tile.char}
                    </button>
                  );
                })}
              </div>

              {/* Quick Clear Control */}
              <div className="flex items-center justify-center">
                <button
                  type="button"
                  onClick={handleClearSlots}
                  className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[42px] rounded-xl text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] transition cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>مسح الاختيار</span>
                </button>
              </div>
            </div>
          )}

          {/* Feedback Status (word puzzles only) */}
          {!isInteractiveContent && (
            <div className="min-h-[24px] text-center">
              {statusMsg && (
                <p
                  role="status"
                  className={`text-sm font-bold animate-fade-up ${
                    roundCleared ? 'text-[var(--accent-forest)] dark:text-[#7ed4ab]' : 'text-[var(--accent-crimson)]'
                  }`}
                >
                  {statusMsg}
                </p>
              )}
            </div>
          )}

          {/* 4-Action Coin-Powered Hint Toolbar (word puzzles only) */}
          {!isInteractiveContent && (
            <div className="pt-4 border-t border-[var(--border-subtle)] space-y-3">
              <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <Lightbulb className="w-3.5 h-3.5" />
                  <span>التلميحات المتبقية: {MAX_HINTS_PER_LEVEL - hintsUsed}</span>
                </span>
                <span className="font-mono-num">أخطاء: {mistakes}</span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <button
                  type="button"
                  onClick={() => handleRevealLetter(true)}
                  disabled={!canUseHint}
                  className="flex flex-col items-center justify-center gap-1 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/70 hover:bg-[var(--bg-surface-muted)] disabled:opacity-40 p-3 min-h-[62px] text-xs font-semibold text-[var(--text-primary)] transition cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 text-[var(--accent-forest)] dark:text-[#7ed4ab]" />
                  <span>أول حرف ({HINT_COSTS.revealFirst})</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleRevealLetter(false)}
                  disabled={!canUseHint}
                  className="flex flex-col items-center justify-center gap-1 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/70 hover:bg-[var(--bg-surface-muted)] disabled:opacity-40 p-3 min-h-[62px] text-xs font-semibold text-[var(--text-primary)] transition cursor-pointer"
                >
                  <Eye className="w-4 h-4 text-[var(--accent-ocean)]" />
                  <span>كشف حرف ({HINT_COSTS.revealLetter})</span>
                </button>

                <button
                  type="button"
                  onClick={handleRemoveDecoys}
                  disabled={!canUseHint || !hasDecoys}
                  className="flex flex-col items-center justify-center gap-1 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/70 hover:bg-[var(--bg-surface-muted)] disabled:opacity-40 p-3 min-h-[62px] text-xs font-semibold text-[var(--text-primary)] transition cursor-pointer"
                >
                  <Trash2 className="w-4 h-4 text-[var(--accent-crimson)]" />
                  <span>
                    {effectiveMode === 'word_search'
                      ? `تخفيف خاطئة (${HINT_COSTS.removeWrong})`
                      : `حذف الخاطئ (${HINT_COSTS.removeWrong})`}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleShowClue}
                  disabled={!canUseHint || clueRevealed}
                  className="flex flex-col items-center justify-center gap-1 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/70 hover:bg-[var(--bg-surface-muted)] disabled:opacity-40 p-3 min-h-[62px] text-xs font-semibold text-[var(--text-primary)] transition cursor-pointer"
                >
                  <HelpCircle className="w-4 h-4 text-[var(--accent-sand)]" />
                  <span>تلميح نصي ({HINT_COSTS.showClue})</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
