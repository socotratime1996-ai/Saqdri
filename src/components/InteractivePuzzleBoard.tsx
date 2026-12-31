import React, { useMemo, useState } from 'react';
import { Check, HelpCircle, Lightbulb, X } from 'lucide-react';
import type { PuzzleContent } from '../types/game';
import { soundEngine } from '../utils/audio';
import { shuffleArray } from '../utils/puzzleEngine';
import { SafeImage } from './SafeImage';

const OPTION_LETTERS = ['أ', 'ب', 'ج', 'د'] as const;

interface InteractivePuzzleBoardProps {
  content: PuzzleContent;
  disabled: boolean;
  onMistake: () => void;
  onHintUsed: () => void;
  onSuccess: (explanationAr: string, answerLabelAr: string) => void;
}

export const InteractivePuzzleBoard: React.FC<InteractivePuzzleBoardProps> = ({
  content,
  disabled,
  onMistake,
  onHintUsed,
  onSuccess,
}) => {
  const [wrongOptionIndices, setWrongOptionIndices] = useState<Set<number>>(() => new Set());
  const [selectedCorrectIdx, setSelectedCorrectIdx] = useState<number | null>(null);
  const [shakingIdx, setShakingIdx] = useState<number | null>(null);
  const [revealedClueCount, setRevealedClueCount] = useState<number>(() =>
    content.kind === 'clue_guess' || content.kind === 'identify_place' ? 2 : 0
  );
  const [feedbackMsg, setFeedbackMsg] = useState<string>('');
  const [solved, setSolved] = useState(false);

  // Match-pairs state
  const [selectedLeftIdx, setSelectedLeftIdx] = useState<number | null>(null);
  const [selectedRightOrderIdx, setSelectedRightOrderIdx] = useState<number | null>(null);
  const [matchedLeftIndices, setMatchedLeftIndices] = useState<Map<number, number>>(
    () => new Map()
  ); // leftIdx -> pairOrder (1..4)
  const [matchError, setMatchError] = useState(false);

  const shuffledRight = useMemo(() => {
    if (content.kind !== 'match_pairs') return [];
    const items = content.pairs.map((p, origIdx) => ({ text: p.right, origIdx }));
    const mixed = shuffleArray(items);
    // Avoid trivial straight-across alignment on first render
    if (mixed.every((m, idx) => m.origIdx === idx) && mixed.length >= 2) {
      [mixed[0], mixed[1]] = [mixed[1], mixed[0]];
    }
    return mixed;
  }, [content]);

  const handleChooseOption = (idx: number, correctIndex: number, explanationAr: string, answerLabelAr: string) => {
    if (disabled || solved || wrongOptionIndices.has(idx)) return;
    if (idx === correctIndex) {
      soundEngine.playCorrect();
      setSelectedCorrectIdx(idx);
      setSolved(true);
      setFeedbackMsg('إجابة صحيحة! أحسنت.');
      onSuccess(explanationAr, answerLabelAr);
    } else {
      soundEngine.playWrong();
      setShakingIdx(idx);
      setWrongOptionIndices((prev) => {
        const next = new Set(prev);
        next.add(idx);
        return next;
      });
      setFeedbackMsg('إجابة غير صحيحة — جرّب خياراً آخر.');
      onMistake();
      window.setTimeout(() => setShakingIdx(null), 400);
    }
  };

  // --- MATCH PAIRS MODE ---
  if (content.kind === 'match_pairs') {
    const attemptPair = (lIdx: number, rOrderIdx: number) => {
      if (disabled || solved) return;
      const rightItem = shuffledRight[rOrderIdx];
      if (!rightItem) return;

      if (lIdx === rightItem.origIdx) {
        soundEngine.playCorrect();
        const nextMap = new Map(matchedLeftIndices);
        const pairNum = nextMap.size + 1;
        nextMap.set(lIdx, pairNum);
        setMatchedLeftIndices(nextMap);
        setSelectedLeftIdx(null);
        setSelectedRightOrderIdx(null);
        setMatchError(false);

        if (nextMap.size === content.pairs.length) {
          setSolved(true);
          setFeedbackMsg('رائع! أكملت جميع المطابقات بنجاح.');
          onSuccess(content.explanationAr, content.answerLabelAr);
        } else {
          setFeedbackMsg(`مطابقة صحيحة (${nextMap.size}/${content.pairs.length})`);
        }
      } else {
        soundEngine.playWrong();
        setMatchError(true);
        setFeedbackMsg('هذان العنصران غير متطابقين — حاول مجدداً.');
        onMistake();
        window.setTimeout(() => {
          setSelectedLeftIdx(null);
          setSelectedRightOrderIdx(null);
          setMatchError(false);
        }, 420);
      }
    };

    const handleLeftTap = (lIdx: number) => {
      if (disabled || solved || matchedLeftIndices.has(lIdx)) return;
      soundEngine.playTap();
      if (selectedRightOrderIdx !== null) {
        attemptPair(lIdx, selectedRightOrderIdx);
      } else {
        setSelectedLeftIdx(selectedLeftIdx === lIdx ? null : lIdx);
      }
    };

    const handleRightTap = (rOrderIdx: number) => {
      if (disabled || solved) return;
      const origIdx = shuffledRight[rOrderIdx]?.origIdx;
      if (origIdx === undefined || matchedLeftIndices.has(origIdx)) return;
      soundEngine.playTap();
      if (selectedLeftIdx !== null) {
        attemptPair(selectedLeftIdx, rOrderIdx);
      } else {
        setSelectedRightOrderIdx(selectedRightOrderIdx === rOrderIdx ? null : rOrderIdx);
      }
    };

    return (
      <div className="space-y-5 py-1">
        <div className="text-center space-y-1.5">
          <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[var(--text-primary)] text-balance">
            {content.promptAr}
          </h2>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
            اضغط على عنصر من اليمين ثم ما يطابقه من اليسار ·{' '}
            <span className="font-mono-num font-bold text-[var(--text-primary)]">
              {matchedLeftIndices.size}/{content.pairs.length}
            </span>
          </p>
        </div>

        <div
          className={`grid grid-cols-2 gap-3 sm:gap-4 ${matchError ? 'animate-shake' : ''}`}
          dir="rtl"
        >
          {/* Right Column: Primary Terms */}
          <div className="space-y-2.5">
            {content.pairs.map((pair, lIdx) => {
              const pairNum = matchedLeftIndices.get(lIdx);
              const isMatched = pairNum !== undefined;
              const isSelected = selectedLeftIdx === lIdx;
              return (
                <button
                  key={`L-${lIdx}`}
                  type="button"
                  disabled={isMatched || disabled || solved}
                  onClick={() => handleLeftTap(lIdx)}
                  className={`w-full min-h-[60px] rounded-2xl border-2 px-3.5 py-2.5 text-right text-sm sm:text-base font-display font-bold flex items-center justify-between gap-2 transition duration-150 cursor-pointer ${
                    isMatched
                      ? 'border-[var(--accent-forest)] bg-[var(--accent-forest)]/14 text-[var(--accent-forest)] dark:text-[#7ed4ab] cursor-default'
                      : isSelected
                      ? 'border-[var(--accent-crimson)] bg-[var(--accent-crimson)]/12 text-[var(--text-primary)] shadow-md scale-[1.01]'
                      : 'border-[var(--tile-border)] bg-[var(--tile-bg)] text-[var(--text-primary)] hover:border-[var(--accent-forest)]'
                  }`}
                >
                  <span className="leading-snug">{pair.left}</span>
                  {isMatched && (
                    <span className="w-6 h-6 rounded-full bg-[var(--accent-forest)] text-white text-xs font-mono-num flex items-center justify-center shrink-0">
                      {pairNum}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Left Column: Shuffled Descriptions */}
          <div className="space-y-2.5">
            {shuffledRight.map((item, rOrderIdx) => {
              const pairNum = matchedLeftIndices.get(item.origIdx);
              const isMatched = pairNum !== undefined;
              const isSelected = selectedRightOrderIdx === rOrderIdx;
              return (
                <button
                  key={`R-${rOrderIdx}`}
                  type="button"
                  disabled={isMatched || disabled || solved}
                  onClick={() => handleRightTap(rOrderIdx)}
                  className={`w-full min-h-[60px] rounded-2xl border-2 px-3.5 py-2.5 text-right text-xs sm:text-sm font-semibold flex items-center justify-between gap-2 transition duration-150 cursor-pointer ${
                    isMatched
                      ? 'border-[var(--accent-forest)] bg-[var(--accent-forest)]/14 text-[var(--accent-forest)] dark:text-[#7ed4ab] cursor-default'
                      : isSelected
                      ? 'border-[var(--accent-crimson)] bg-[var(--accent-crimson)]/12 text-[var(--text-primary)] shadow-md scale-[1.01]'
                      : 'border-[var(--tile-border)] bg-[var(--bg-surface-muted)]/55 text-[var(--text-primary)] hover:border-[var(--accent-forest)]'
                  }`}
                >
                  <span className="leading-snug">{item.text}</span>
                  {isMatched && (
                    <span className="w-6 h-6 rounded-full bg-[var(--accent-forest)] text-white text-xs font-mono-num flex items-center justify-center shrink-0">
                      {pairNum}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {feedbackMsg && (
          <p
            role="status"
            className={`text-center text-sm font-bold animate-fade-up ${
              solved || (!matchError && matchedLeftIndices.size > 0 && feedbackMsg.startsWith('مطابقة'))
                ? 'text-[var(--accent-forest)] dark:text-[#7ed4ab]'
                : 'text-[var(--accent-crimson)]'
            }`}
          >
            {feedbackMsg}
          </p>
        )}

        {solved && (
          <div className="rounded-2xl border border-[var(--accent-forest)]/30 bg-[var(--accent-forest)]/10 p-4 text-sm font-medium text-[var(--text-primary)] animate-fade-up">
            {content.explanationAr}
          </div>
        )}
      </div>
    );
  }

  // --- FILL-IN-THE-BLANK MODE ---
  if (content.kind === 'fill_blank') {
    const shownWord = selectedCorrectIdx !== null ? content.answerWordAr : '________';
    return (
      <div className="space-y-6 py-2">
        <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/55 p-5 sm:p-7 text-center">
          <p className="font-display text-xl sm:text-2xl font-bold leading-relaxed text-[var(--text-primary)]">
            {content.sentenceBeforeAr}{' '}
            <span
              className={`inline-block px-3 py-0.5 mx-1 rounded-xl border-2 border-dashed font-extrabold ${
                solved
                  ? 'border-[var(--accent-forest)] bg-[var(--accent-forest)]/16 text-[var(--accent-forest)] dark:text-[#7ed4ab] border-solid'
                  : 'border-[var(--accent-crimson)] text-[var(--accent-crimson)]'
              }`}
            >
              {shownWord}
            </span>{' '}
            {content.sentenceAfterAr}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 max-w-lg mx-auto">
          {content.optionsAr.map((opt, idx) => {
            const isWrong = wrongOptionIndices.has(idx);
            const isCorrect = selectedCorrectIdx === idx;
            return (
              <button
                key={idx}
                type="button"
                disabled={disabled || solved || isWrong}
                onClick={() =>
                  handleChooseOption(idx, content.correctIndex, content.explanationAr, content.answerLabelAr)
                }
                className={`min-h-[56px] rounded-2xl border-2 px-4 py-3 font-display text-base sm:text-lg font-extrabold flex items-center justify-center gap-2 transition duration-150 cursor-pointer ${
                  shakingIdx === idx ? 'animate-shake' : ''
                } ${
                  isCorrect
                    ? 'border-[var(--accent-forest)] bg-[var(--accent-forest)] text-white shadow-md'
                    : isWrong
                    ? 'border-[var(--accent-crimson)]/40 bg-[var(--accent-crimson)]/10 text-[var(--text-muted)] line-through opacity-70 cursor-default'
                    : 'border-[var(--tile-border)] bg-[var(--tile-bg)] text-[var(--text-primary)] hover:border-[var(--accent-forest)] shadow-sm'
                }`}
              >
                <span>{opt}</span>
                {isCorrect && <Check className="w-4 h-4 shrink-0" />}
                {isWrong && <X className="w-4 h-4 text-[var(--accent-crimson)] shrink-0" />}
              </button>
            );
          })}
        </div>

        {feedbackMsg && (
          <p
            role="status"
            className={`text-center text-sm font-bold animate-fade-up ${
              solved ? 'text-[var(--accent-forest)] dark:text-[#7ed4ab]' : 'text-[var(--accent-crimson)]'
            }`}
          >
            {feedbackMsg}
          </p>
        )}

        {solved && (
          <div className="rounded-2xl border border-[var(--accent-forest)]/30 bg-[var(--accent-forest)]/10 p-4 text-sm font-medium text-[var(--text-primary)] animate-fade-up">
            {content.explanationAr}
          </div>
        )}
      </div>
    );
  }

  // --- SCENE IDENTIFICATION MODE (local verified Socotra artwork ONLY) ---
  if (content.kind === 'scene_id') {
    return (
      <div className="space-y-5 py-1">
        <div className="rounded-3xl overflow-hidden border border-[var(--border-subtle)] aspect-[16/10] max-w-xl mx-auto shadow-md bg-[var(--bg-surface-muted)]">
          <SafeImage
            photoKey={content.imageKey}
            alt="مشهد طبيعي من جزيرة سقطرى"
            className="w-full h-full object-cover"
          />
        </div>

        <h2 className="text-center font-display text-xl sm:text-2xl font-extrabold text-[var(--text-primary)] text-balance">
          {content.questionAr}
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-w-xl mx-auto">
          {content.optionsAr.map((opt, idx) => {
            const isWrong = wrongOptionIndices.has(idx);
            const isCorrect = selectedCorrectIdx === idx;
            return (
              <button
                key={idx}
                type="button"
                disabled={disabled || solved || isWrong}
                onClick={() =>
                  handleChooseOption(idx, content.correctIndex, content.explanationAr, content.answerLabelAr)
                }
                className={`min-h-[54px] rounded-2xl border-2 px-4 py-3 text-right font-semibold text-sm sm:text-base flex items-center justify-between gap-2 transition duration-150 cursor-pointer ${
                  shakingIdx === idx ? 'animate-shake' : ''
                } ${
                  isCorrect
                    ? 'border-[var(--accent-forest)] bg-[var(--accent-forest)] text-white shadow-md'
                    : isWrong
                    ? 'border-[var(--accent-crimson)]/40 bg-[var(--accent-crimson)]/10 text-[var(--text-muted)] opacity-70 cursor-default'
                    : 'border-[var(--tile-border)] bg-[var(--tile-bg)] text-[var(--text-primary)] hover:border-[var(--accent-forest)]'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`w-7 h-7 rounded-xl text-xs font-extrabold flex items-center justify-center shrink-0 ${
                      isCorrect
                        ? 'bg-white/25 text-white'
                        : 'bg-[var(--bg-surface-muted)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {OPTION_LETTERS[idx]}
                  </span>
                  <span className="leading-snug">{opt}</span>
                </span>
                {isCorrect && <Check className="w-4 h-4 shrink-0" />}
                {isWrong && <X className="w-4 h-4 text-[var(--accent-crimson)] shrink-0" />}
              </button>
            );
          })}
        </div>

        {feedbackMsg && (
          <p
            role="status"
            className={`text-center text-sm font-bold animate-fade-up ${
              solved ? 'text-[var(--accent-forest)] dark:text-[#7ed4ab]' : 'text-[var(--accent-crimson)]'
            }`}
          >
            {feedbackMsg}
          </p>
        )}

        {solved && (
          <div className="max-w-xl mx-auto rounded-2xl border border-[var(--accent-forest)]/30 bg-[var(--accent-forest)]/10 p-4 text-sm font-medium text-[var(--text-primary)] animate-fade-up">
            {content.explanationAr}
          </div>
        )}
      </div>
    );
  }

  // --- MCQ, CLUE GUESS & IDENTIFY PLACE ---
  const isClued = content.kind === 'clue_guess' || content.kind === 'identify_place';
  const headingText = isClued ? content.promptAr : content.questionAr;
  const hasHiddenClue = isClued && revealedClueCount < content.cluesAr.length;

  return (
    <div className="space-y-5 py-1">
      <div className="text-center space-y-2">
        <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[var(--text-primary)] leading-relaxed text-balance">
          {headingText}
        </h2>
      </div>

      {isClued && (
        <div className="max-w-xl mx-auto space-y-2.5">
          {content.cluesAr.slice(0, revealedClueCount).map((clue, idx) => (
            <div
              key={idx}
              className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/60 px-4 py-3 text-sm font-medium text-[var(--text-primary)] flex items-start gap-2.5 animate-fade-up"
            >
              <span className="w-6 h-6 rounded-lg bg-[var(--accent-forest)]/16 text-[var(--accent-forest)] dark:text-[#7ed4ab] font-mono-num font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                {idx + 1}
              </span>
              <span className="leading-relaxed">{clue}</span>
            </div>
          ))}
          {hasHiddenClue && !solved && (
            <div className="text-center">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playTap();
                  setRevealedClueCount((c) => Math.min(content.cluesAr.length, c + 1));
                  onHintUsed();
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-xl text-xs font-semibold text-[var(--accent-ocean)] hover:bg-[var(--bg-surface-muted)] transition cursor-pointer"
              >
                <Lightbulb className="w-4 h-4" />
                <span>إظهار تلميح إضافي ({revealedClueCount}/{content.cluesAr.length})</span>
              </button>
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-xl mx-auto">
        {content.optionsAr.map((opt, idx) => {
          const isWrong = wrongOptionIndices.has(idx);
          const isCorrect = selectedCorrectIdx === idx;
          return (
            <button
              key={idx}
              type="button"
              disabled={disabled || solved || isWrong}
              onClick={() =>
                handleChooseOption(idx, content.correctIndex, content.explanationAr, content.answerLabelAr)
              }
              className={`min-h-[56px] rounded-2xl border-2 px-4 py-3 text-right font-semibold text-sm sm:text-base flex items-center justify-between gap-2 transition duration-150 cursor-pointer ${
                shakingIdx === idx ? 'animate-shake' : ''
              } ${
                isCorrect
                  ? 'border-[var(--accent-forest)] bg-[var(--accent-forest)] text-white shadow-md'
                  : isWrong
                  ? 'border-[var(--accent-crimson)]/40 bg-[var(--accent-crimson)]/10 text-[var(--text-muted)] opacity-70 cursor-default'
                  : 'border-[var(--tile-border)] bg-[var(--tile-bg)] text-[var(--text-primary)] hover:border-[var(--accent-forest)]'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <span
                  className={`w-7 h-7 rounded-xl text-xs font-extrabold flex items-center justify-center shrink-0 ${
                    isCorrect
                      ? 'bg-white/25 text-white'
                      : 'bg-[var(--bg-surface-muted)] text-[var(--text-secondary)]'
                  }`}
                >
                  {OPTION_LETTERS[idx]}
                </span>
                <span className="leading-snug">{opt}</span>
              </span>
              {isCorrect && <Check className="w-4 h-4 shrink-0" />}
              {isWrong && <X className="w-4 h-4 text-[var(--accent-crimson)] shrink-0" />}
            </button>
          );
        })}
      </div>

      {!isClued && !solved && (
        <div className="flex justify-center">
          <span className="inline-flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
            <HelpCircle className="w-3.5 h-3.5" />
            <span>اختر الإجابة الأدق عن جزيرة سقطرى</span>
          </span>
        </div>
      )}

      {feedbackMsg && (
        <p
          role="status"
          className={`text-center text-sm font-bold animate-fade-up ${
            solved ? 'text-[var(--accent-forest)] dark:text-[#7ed4ab]' : 'text-[var(--accent-crimson)]'
          }`}
        >
          {feedbackMsg}
        </p>
      )}

      {solved && (
        <div className="max-w-xl mx-auto rounded-2xl border border-[var(--accent-forest)]/30 bg-[var(--accent-forest)]/10 p-4 text-sm font-medium text-[var(--text-primary)] animate-fade-up">
          {content.explanationAr}
        </div>
      )}
    </div>
  );
};
