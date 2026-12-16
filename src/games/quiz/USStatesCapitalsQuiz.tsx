import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Flame, RotateCcw, Trophy, XCircle } from 'lucide-react';
import { usePlatform } from '../../context/PlatformContext';
import { soundFX } from '../../lib/audio/sound';

interface StateCapitalEntry {
  state: string;
  capital: string;
}

export const US_STATES_AND_CAPITALS: StateCapitalEntry[] = [
  { state: 'Alabama', capital: 'Montgomery' },
  { state: 'Alaska', capital: 'Juneau' },
  { state: 'Arizona', capital: 'Phoenix' },
  { state: 'Arkansas', capital: 'Little Rock' },
  { state: 'California', capital: 'Sacramento' },
  { state: 'Colorado', capital: 'Denver' },
  { state: 'Connecticut', capital: 'Hartford' },
  { state: 'Delaware', capital: 'Dover' },
  { state: 'Florida', capital: 'Tallahassee' },
  { state: 'Georgia', capital: 'Atlanta' },
  { state: 'Hawaii', capital: 'Honolulu' },
  { state: 'Idaho', capital: 'Boise' },
  { state: 'Illinois', capital: 'Springfield' },
  { state: 'Indiana', capital: 'Indianapolis' },
  { state: 'Iowa', capital: 'Des Moines' },
  { state: 'Kansas', capital: 'Topeka' },
  { state: 'Kentucky', capital: 'Frankfort' },
  { state: 'Louisiana', capital: 'Baton Rouge' },
  { state: 'Maine', capital: 'Augusta' },
  { state: 'Maryland', capital: 'Annapolis' },
  { state: 'Massachusetts', capital: 'Boston' },
  { state: 'Michigan', capital: 'Lansing' },
  { state: 'Minnesota', capital: 'Saint Paul' },
  { state: 'Mississippi', capital: 'Jackson' },
  { state: 'Missouri', capital: 'Jefferson City' },
  { state: 'Montana', capital: 'Helena' },
  { state: 'Nebraska', capital: 'Lincoln' },
  { state: 'Nevada', capital: 'Carson City' },
  { state: 'New Hampshire', capital: 'Concord' },
  { state: 'New Jersey', capital: 'Trenton' },
  { state: 'New Mexico', capital: 'Santa Fe' },
  { state: 'New York', capital: 'Albany' },
  { state: 'North Carolina', capital: 'Raleigh' },
  { state: 'North Dakota', capital: 'Bismarck' },
  { state: 'Ohio', capital: 'Columbus' },
  { state: 'Oklahoma', capital: 'Oklahoma City' },
  { state: 'Oregon', capital: 'Salem' },
  { state: 'Pennsylvania', capital: 'Harrisburg' },
  { state: 'Rhode Island', capital: 'Providence' },
  { state: 'South Carolina', capital: 'Columbia' },
  { state: 'South Dakota', capital: 'Pierre' },
  { state: 'Tennessee', capital: 'Nashville' },
  { state: 'Texas', capital: 'Austin' },
  { state: 'Utah', capital: 'Salt Lake City' },
  { state: 'Vermont', capital: 'Montpelier' },
  { state: 'Virginia', capital: 'Richmond' },
  { state: 'Washington', capital: 'Olympia' },
  { state: 'West Virginia', capital: 'Charleston' },
  { state: 'Wisconsin', capital: 'Madison' },
  { state: 'Wyoming', capital: 'Cheyenne' },
];

type QuizDirection = 'state-to-capital' | 'capital-to-state' | 'mixed';
type RoundSize = 15 | 50;

interface QuizQuestion {
  entry: StateCapitalEntry;
  askCapital: boolean;
  options: string[];
  correctAnswer: string;
}

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function buildDeck(direction: QuizDirection, size: RoundSize): QuizQuestion[] {
  const selected = shuffleArray(US_STATES_AND_CAPITALS).slice(0, size);
  return selected.map((entry, idx) => {
    const askCapital =
      direction === 'state-to-capital'
        ? true
        : direction === 'capital-to-state'
          ? false
          : idx % 2 === 0
            ? Math.random() < 0.75
            : Math.random() < 0.25;

    const correctAnswer = askCapital ? entry.capital : entry.state;
    const distractors = shuffleArray(
      US_STATES_AND_CAPITALS.filter((item) => item.state !== entry.state)
    )
      .slice(0, 3)
      .map((item) => (askCapital ? item.capital : item.state));

    return {
      entry,
      askCapital,
      options: shuffleArray([correctAnswer, ...distractors]),
      correctAnswer,
    };
  });
}

function getDirectionLabel(direction: QuizDirection): string {
  if (direction === 'state-to-capital') return 'State to Capital';
  if (direction === 'capital-to-state') return 'Capital to State';
  return 'Mixed';
}

export const USStatesCapitalsQuiz: React.FC = () => {
  const { recordGameResult, getBestScore } = usePlatform();

  const [direction, setDirection] = useState<QuizDirection>('state-to-capital');
  const [roundSize, setRoundSize] = useState<RoundSize>(15);
  const [deck, setDeck] = useState<QuizQuestion[]>(() => buildDeck('state-to-capital', 15));
  const [idx, setIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const startedAtRef = useRef<number>(Date.now());
  const timerRef = useRef<number | null>(null);

  const modeKey = `${getDirectionLabel(direction)} (${roundSize} Qs)`;
  const best = getBestScore('us-states-and-capitals-quiz', modeKey);
  const current = deck[idx];

  const clearPendingTimer = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => () => clearPendingTimer(), []);

  const startNewRound = useCallback(
    (nextDir: QuizDirection = direction, nextSize: RoundSize = roundSize) => {
      clearPendingTimer();
      setDirection(nextDir);
      setRoundSize(nextSize);
      setDeck(buildDeck(nextDir, nextSize));
      setIdx(0);
      setScore(0);
      setStreak(0);
      setBestStreak(0);
      setCorrectCount(0);
      setPicked(null);
      setDone(false);
      startedAtRef.current = Date.now();
      soundFX.click();
    },
    [direction, roundSize]
  );

  const chooseOption = useCallback(
    (option: string) => {
      if (picked !== null || done || !current) return;
      setPicked(option);

      const isCorrect = option === current.correctAnswer;
      const nextStreak = isCorrect ? streak + 1 : 0;
      const nextBestStreak = Math.max(bestStreak, nextStreak);
      const earned = isCorrect ? 100 + streak * 25 : 0;
      const nextScore = score + earned;
      const nextCorrectCount = correctCount + (isCorrect ? 1 : 0);

      setStreak(nextStreak);
      setBestStreak(nextBestStreak);
      setScore(nextScore);
      setCorrectCount(nextCorrectCount);

      if (isCorrect) {
        soundFX.success();
      } else {
        soundFX.error();
      }

      clearPendingTimer();
      timerRef.current = window.setTimeout(() => {
        if (idx + 1 >= deck.length) {
          setDone(true);
          soundFX.victory();
          const durationSec = Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000));
          const accuracy = Math.round((nextCorrectCount / deck.length) * 100);
          recordGameResult({
            gameId: 'us-states-and-capitals-quiz',
            mode: `${getDirectionLabel(direction)} (${roundSize} Qs)`,
            score: nextScore,
            unit: 'pts',
            accuracy,
            durationSec,
          });
        } else {
          setIdx((prev) => prev + 1);
          setPicked(null);
        }
      }, 950);
    },
    [
      picked,
      done,
      current,
      streak,
      bestStreak,
      score,
      correctCount,
      idx,
      deck.length,
      direction,
      roundSize,
      recordGameResult,
    ]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (done || picked !== null || !current) return;
      const num = Number(e.key);
      if (num >= 1 && num <= 4) {
        const option = current.options[num - 1];
        if (option) {
          e.preventDefault();
          chooseOption(option);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [done, picked, current, chooseOption]);

  const accuracyPct = useMemo(() => {
    if (deck.length === 0) return 0;
    return Math.round((correctCount / deck.length) * 100);
  }, [correctCount, deck.length]);

  const feedbackMessage = useMemo(() => {
    if (!picked || !current) return '';
    if (picked === current.correctAnswer) {
      const bonus = (streak - 1) * 25;
      return bonus > 0
        ? `Correct! +${100 + bonus} pts (${streak}-in-a-row streak)`
        : `Correct! +100 pts`;
    }
    return current.askCapital
      ? `Incorrect — the capital of ${current.entry.state} is ${current.entry.capital}.`
      : `Incorrect — ${current.entry.capital} is the capital of ${current.entry.state}.`;
  }, [picked, current, streak]);

  return (
    <div className="space-y-5 select-none">
      {/* Mode & Round Length Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
        <div className="flex flex-wrap gap-1 rounded-lg bg-[var(--bg-elevated)] p-1" role="group" aria-label="Quiz direction">
          {(
            [
              { id: 'state-to-capital', label: 'State → Capital' },
              { id: 'capital-to-state', label: 'Capital → State' },
              { id: 'mixed', label: 'Mixed' },
            ] as { id: QuizDirection; label: string }[]
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => startNewRound(item.id, roundSize)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                direction === item.id
                  ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex gap-1 rounded-lg bg-[var(--bg-elevated)] p-1" role="group" aria-label="Question count">
          {([15, 50] as RoundSize[]).map((size) => (
            <button
              key={size}
              type="button"
              onClick={() => startNewRound(direction, size)}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                roundSize === size
                  ? 'bg-[var(--bg-surface)] text-[var(--accent)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {size === 50 ? 'All 50 States' : '15 Questions'}
            </button>
          ))}
        </div>
      </div>

      {/* Live Stats Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 font-mono text-sm tabular-nums">
        <div className="flex flex-wrap items-center gap-4 sm:gap-5">
          <span>
            Question:{' '}
            <strong className="text-[var(--accent)]">
              {Math.min(idx + 1, deck.length)} / {deck.length}
            </strong>
          </span>
          <span>
            Score: <strong>{score}</strong>
          </span>
          <span className="inline-flex items-center gap-1">
            <Flame className="h-3.5 w-3.5 text-[var(--accent)]" />
            Streak: <strong>{streak}</strong>
          </span>
        </div>
        <span>
          Best:{' '}
          <strong className="text-[var(--text-secondary)]">
            {best ? `${best.score} pts` : '—'}
          </strong>
        </span>
      </div>

      {!done && current ? (
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-main)] p-5 text-center sm:p-8">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            {current.askCapital ? 'What is the capital of' : 'Which US state has the capital'}
          </p>
          <h2 className="mt-2 font-display text-3xl font-bold text-[var(--text-primary)] sm:text-4xl">
            {current.askCapital ? current.entry.state : current.entry.capital}?
          </h2>

          <div className="mx-auto mt-6 grid max-w-xl grid-cols-1 gap-2.5 sm:grid-cols-2">
            {current.options.map((option, optionIdx) => {
              const isCorrectOption = picked !== null && option === current.correctAnswer;
              const isWrongPicked = picked === option && option !== current.correctAnswer;

              let btnClass =
                'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent)]';
              if (isCorrectOption) {
                btnClass =
                  'border-emerald-500 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300';
              } else if (isWrongPicked) {
                btnClass = 'border-rose-500 bg-rose-500/15 text-rose-600 dark:text-rose-300';
              } else if (picked !== null) {
                btnClass =
                  'border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 text-[var(--text-muted)] opacity-60';
              }

              return (
                <button
                  key={option}
                  type="button"
                  disabled={picked !== null}
                  onClick={() => chooseOption(option)}
                  className={`flex items-center justify-between gap-2 rounded-xl border-2 px-4 py-3.5 text-left text-sm font-semibold transition-all touch-manipulation active:scale-[0.99] ${btnClass}`}
                >
                  <span className="flex items-center gap-2.5">
                    <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[var(--bg-elevated)] font-mono text-xs text-[var(--text-muted)]">
                      {optionIdx + 1}
                    </span>
                    <span>{option}</span>
                  </span>
                  {isCorrectOption && <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />}
                  {isWrongPicked && <XCircle className="h-4 w-4 shrink-0 text-rose-500" />}
                </button>
              );
            })}
          </div>

          <div
            className="mt-4 flex min-h-[24px] items-center justify-center text-xs font-medium"
            aria-live="polite"
          >
            {picked && (
              <span
                className={
                  picked === current.correctAnswer
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-rose-600 dark:text-rose-400'
                }
              >
                {feedbackMessage}
              </span>
            )}
          </div>

          <p className="mt-2 text-[11px] text-[var(--text-muted)]">
            Tip: Click an answer or press keys 1–4 on your keyboard
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-main)] p-6 text-center sm:p-8">
          <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-[var(--accent)]/15 text-[var(--accent)]">
            <Trophy className="h-6 w-6" />
          </div>
          <p className="mt-3 text-xs font-medium uppercase tracking-wider text-[var(--accent)]">
            {modeKey} Complete
          </p>
          <h2 className="mt-1 font-display text-4xl font-bold tabular-nums text-[var(--text-primary)]">
            {score} points
          </h2>
          <div className="mx-auto mt-4 flex max-w-md flex-wrap justify-center gap-4 text-sm text-[var(--text-secondary)]">
            <span>
              Correct: <strong className="text-[var(--text-primary)]">{correctCount}/{deck.length}</strong> ({accuracyPct}%)
            </span>
            <span>
              Best Streak: <strong className="text-[var(--text-primary)]">{bestStreak}</strong>
            </span>
          </div>
          <button
            type="button"
            onClick={() => startNewRound(direction, roundSize)}
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[var(--accent)] px-6 py-2.5 text-sm font-semibold text-[var(--accent-fg)] transition-opacity hover:opacity-90"
          >
            <RotateCcw className="h-4 w-4" />
            Play Again
          </button>
        </div>
      )}
    </div>
  );
};

export default USStatesCapitalsQuiz;
