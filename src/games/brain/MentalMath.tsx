import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Delete, RotateCcw, SkipForward } from 'lucide-react';
import { usePlatform } from '../../context/PlatformContext';
import { soundFX } from '../../lib/audio/sound';
import { createDailyRng, getUtcDateKey, parseChallengeParams } from '../../lib/daily/seed';

type OpMode = 'mixed' | 'add' | 'sub' | 'mul' | 'div';
type Difficulty = 'easy' | 'medium' | 'hard';

interface Problem {
  prompt: string;
  answer: number;
}

function makeProblem(opMode: OpMode, diff: Difficulty, streak: number, rng: () => number): Problem {
  const ops: ('add' | 'sub' | 'mul' | 'div')[] =
    opMode === 'mixed' ? ['add', 'sub', 'mul', 'div'] : [opMode];
  const op = ops[Math.floor(rng() * ops.length)];

  // Adaptive scaling based on difficulty + current streak
  const scale = diff === 'easy' ? 1 : diff === 'medium' ? 2 : 3;
  const boost = Math.min(2, Math.floor(streak / 6));
  const maxAdd = (scale + boost) * 18;

  if (op === 'add') {
    const a = Math.floor(rng() * maxAdd) + 3;
    const b = Math.floor(rng() * maxAdd) + 2;
    return { prompt: `${a} + ${b}`, answer: a + b };
  }
  if (op === 'sub') {
    const a = Math.floor(rng() * maxAdd) + 10;
    const b = Math.floor(rng() * a) + 1;
    return { prompt: `${a} − ${b}`, answer: a - b };
  }
  if (op === 'mul') {
    const maxA = diff === 'easy' ? 10 : diff === 'medium' ? 15 : 22;
    const maxB = diff === 'easy' ? 10 : diff === 'medium' ? 12 : 15;
    const a = Math.floor(rng() * (maxA - 2)) + 2;
    const b = Math.floor(rng() * (maxB - 2)) + 2;
    return { prompt: `${a} × ${b}`, answer: a * b };
  }
  // Clean whole-number division
  const divisor = Math.floor(rng() * (diff === 'easy' ? 8 : 12)) + 2;
  const quotient = Math.floor(rng() * (diff === 'easy' ? 10 : 16)) + 2;
  return { prompt: `${divisor * quotient} ÷ ${divisor}`, answer: quotient };
}

export const MentalMath: React.FC = () => {
  const location = useLocation();
  const { daily: initialDaily } = useMemo(() => parseChallengeParams(location.search), [location.search]);
  const { recordGameResult, getBestScore } = usePlatform();

  const [isDaily, setIsDaily] = useState(Boolean(initialDaily));
  const [opMode, setOpMode] = useState<OpMode>('mixed');
  const [difficulty, setDifficulty] = useState<Difficulty>('medium');
  const [status, setStatus] = useState<'idle' | 'running' | 'finished'>('idle');
  const [timeLeft, setTimeLeft] = useState(60);
  const [score, setScore] = useState(0);
  const [solved, setSolved] = useState(0);
  const [streak, setStreak] = useState(0);
  const [input, setInput] = useState('');
  const [problem, setProblem] = useState<Problem>(() => makeProblem('mixed', 'medium', 0, Math.random));

  const rngRef = useRef<() => number>(Math.random);
  const inputRef = useRef<HTMLInputElement>(null);
  const scoreRef = useRef(0);
  scoreRef.current = score;

  const modeLabel = isDaily ? `Daily ${getUtcDateKey()}` : `${opMode} (${difficulty})`;
  const best = getBestScore('mental-math', modeLabel);

  const startSprint = useCallback(
    (nextOp = opMode, nextDiff = difficulty, dailyFlag = isDaily) => {
      const rng = dailyFlag ? createDailyRng('mental-math') : Math.random;
      rngRef.current = rng;
      setOpMode(nextOp);
      setDifficulty(nextDiff);
      setIsDaily(dailyFlag);
      setScore(0);
      setSolved(0);
      setStreak(0);
      setTimeLeft(60);
      setInput('');
      setProblem(makeProblem(dailyFlag ? 'mixed' : nextOp, dailyFlag ? 'medium' : nextDiff, 0, rng));
      setStatus('running');
      setTimeout(() => inputRef.current?.focus(), 20);
    },
    [opMode, difficulty, isDaily]
  );

  useEffect(() => {
    if (status !== 'running') return;
    const timer = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          setStatus('finished');
          soundFX.victory();
          recordGameResult({
            gameId: 'mental-math',
            mode: isDaily ? `Daily ${getUtcDateKey()}` : `${opMode} (${difficulty})`,
            score: scoreRef.current,
            unit: 'pts',
            durationSec: 60,
            isDaily,
          });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [status, isDaily, opMode, difficulty, recordGameResult]);

  const handleAnswerChange = (raw: string) => {
    if (status !== 'running') return;
    const cleaned = raw.replace(/[^0-9-]/g, '');
    setInput(cleaned);

    if (cleaned === String(problem.answer)) {
      soundFX.success();
      const nextStreak = streak + 1;
      const points = 10 + Math.min(20, nextStreak * 2);
      setScore((s) => s + points);
      setSolved((c) => c + 1);
      setStreak(nextStreak);
      setInput('');
      setProblem(makeProblem(isDaily ? 'mixed' : opMode, isDaily ? 'medium' : difficulty, nextStreak, rngRef.current));
    }
  };

  const skipProblem = () => {
    if (status !== 'running') return;
    soundFX.error();
    setStreak(0);
    setInput('');
    setProblem(makeProblem(isDaily ? 'mixed' : opMode, isDaily ? 'medium' : difficulty, 0, rngRef.current));
    inputRef.current?.focus();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
        <div className="flex flex-wrap gap-1 rounded-lg bg-[var(--bg-elevated)] p-1">
          {(['mixed', 'add', 'sub', 'mul', 'div'] as OpMode[]).map((op) => (
            <button
              key={op}
              type="button"
              onClick={() => {
                setIsDaily(false);
                setOpMode(op);
                if (status !== 'idle') startSprint(op, difficulty, false);
              }}
              className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize ${
                !isDaily && opMode === op
                  ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {op === 'add' ? 'Add' : op === 'sub' ? 'Sub' : op === 'mul' ? 'Mul' : op === 'div' ? 'Div' : 'Mixed'}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setIsDaily(true);
              startSprint('mixed', 'medium', true);
            }}
            className={`rounded-md px-3 py-1.5 text-xs font-medium ${
              isDaily ? 'bg-[var(--accent)] text-[var(--accent-fg)]' : 'text-[var(--text-secondary)]'
            }`}
          >
            Daily 60s
          </button>
        </div>

        {!isDaily && (
          <div className="flex gap-1 rounded-lg bg-[var(--bg-elevated)] p-1">
            {(['easy', 'medium', 'hard'] as Difficulty[]).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => {
                  setDifficulty(d);
                  if (status !== 'idle') startSprint(opMode, d, false);
                }}
                className={`rounded-md px-2.5 py-1 text-xs font-medium capitalize ${
                  difficulty === d
                    ? 'bg-[var(--bg-surface)] text-[var(--accent)]'
                    : 'text-[var(--text-muted)]'
                }`}
              >
                {d}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl bg-[var(--bg-elevated)] p-3 text-center">
          <p className="text-xs text-[var(--text-muted)]">Time</p>
          <p className="font-mono text-2xl font-bold tabular-nums text-[var(--accent)]">{timeLeft}s</p>
        </div>
        <div className="rounded-xl bg-[var(--bg-elevated)] p-3 text-center">
          <p className="text-xs text-[var(--text-muted)]">Score</p>
          <p className="font-mono text-2xl font-bold tabular-nums">{score}</p>
        </div>
        <div className="rounded-xl bg-[var(--bg-elevated)] p-3 text-center">
          <p className="text-xs text-[var(--text-muted)]">Streak</p>
          <p className="font-mono text-2xl font-bold tabular-nums">{streak}×</p>
        </div>
        <div className="rounded-xl bg-[var(--bg-elevated)] p-3 text-center">
          <p className="text-xs text-[var(--text-muted)]">Best</p>
          <p className="font-mono text-xl font-bold tabular-nums text-[var(--text-secondary)]">
            {best ? `${best.score} pts` : ''}
          </p>
        </div>
      </div>

      {status === 'idle' ? (
        <div className="flex min-h-[280px] flex-col items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-main)] p-8 text-center">
          <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">60-Second Mental Math</h2>
          <p className="mt-2 max-w-md text-sm text-[var(--text-secondary)]">
            Answers submit automatically the moment your digits match. Build streaks for bonus points.
          </p>
          <button
            type="button"
            onClick={() => startSprint()}
            className="mt-6 rounded-lg bg-[var(--accent)] px-6 py-2.5 text-sm font-semibold text-[var(--accent-fg)]"
          >
            Start 60s Sprint
          </button>
        </div>
      ) : status === 'finished' ? (
        <div className="flex min-h-[280px] flex-col items-center justify-center rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-main)] p-8 text-center">
          <p className="text-xs font-medium text-[var(--accent)]">Time&apos;s Up · {modeLabel}</p>
          <h2 className="mt-1 font-display text-4xl font-bold tabular-nums text-[var(--text-primary)]">
            {score} points
          </h2>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">{solved} equations solved in 60 seconds</p>
          <button
            type="button"
            onClick={() => startSprint()}
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[var(--accent)] px-6 py-2.5 text-sm font-semibold text-[var(--accent-fg)]"
          >
            <RotateCcw className="h-4 w-4" />
            Play Again
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
          <div className="flex flex-col items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-main)] p-6 text-center lg:col-span-3">
            <p className="text-xs text-[var(--text-muted)]">{solved} solved</p>
            <p className="mt-3 font-mono text-5xl font-bold text-[var(--text-primary)]">
              {problem.prompt} = ?
            </p>
            <div className="mt-6 flex w-full max-w-xs gap-2">
              <input
                ref={inputRef}
                type="text"
                inputMode="numeric"
                value={input}
                onChange={(e) => handleAnswerChange(e.target.value)}
                placeholder="Answer"
                aria-label="Enter numeric answer"
                className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-3 text-center font-mono text-2xl font-bold text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
              />
              <button
                type="button"
                onClick={skipProblem}
                title="Skip equation (resets streak)"
                aria-label="Skip equation"
                className="flex h-13 w-13 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                <SkipForward className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Mobile/Tap Keypad */}
          <div className="grid grid-cols-3 gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-main)] p-4 lg:col-span-2">
            {['7', '8', '9', '4', '5', '6', '1', '2', '3'].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => handleAnswerChange(input + d)}
                className="h-12 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] font-mono text-lg font-semibold text-[var(--text-primary)] active:scale-95"
              >
                {d}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setInput('')}
              className="h-12 rounded-lg bg-[var(--bg-elevated)] text-xs font-semibold text-[var(--text-secondary)]"
            >
              CLR
            </button>
            <button
              type="button"
              onClick={() => handleAnswerChange(input + '0')}
              className="h-12 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] font-mono text-lg font-semibold text-[var(--text-primary)]"
            >
              0
            </button>
            <button
              type="button"
              onClick={() => setInput((p) => p.slice(0, -1))}
              className="flex h-12 items-center justify-center rounded-lg bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
              aria-label="Backspace"
            >
              <Delete className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default MentalMath;
