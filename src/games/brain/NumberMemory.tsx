import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { RotateCcw } from 'lucide-react';
import { usePlatform } from '../../context/PlatformContext';
import { soundFX } from '../../lib/audio/sound';
import { createDailyRng, getUtcDateKey, parseChallengeParams } from '../../lib/daily/seed';

type Phase = 'idle' | 'show' | 'input' | 'correct' | 'gameover';

function generateNumber(length: number, rng: () => number): string {
  let out = '';
  for (let i = 0; i < length; i++) {
    const digit = i === 0 && length > 1 ? Math.floor(rng() * 9) + 1 : Math.floor(rng() * 10);
    out += String(digit);
  }
  return out;
}

export const NumberMemory: React.FC = () => {
  const location = useLocation();
  const { daily: initialDaily } = useMemo(() => parseChallengeParams(location.search), [location.search]);
  const { recordGameResult, getBestScore } = usePlatform();

  const [isDaily, setIsDaily] = useState(Boolean(initialDaily));
  const [phase, setPhase] = useState<Phase>('idle');
  const [level, setLevel] = useState(1);
  const [target, setTarget] = useState('');
  const [guess, setGuess] = useState('');
  const [progressPct, setProgressPct] = useState(100);

  const rafRef = useRef<number | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const modeLabel = isDaily ? `Daily ${getUtcDateKey()}` : 'Standard';
  const best = getBestScore('number-memory', modeLabel);

  const stopAnim = () => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  };

  useEffect(() => () => stopAnim(), []);

  const startRound = useCallback(
    (lvl: number, dailyFlag: boolean) => {
      stopAnim();
      const rng = dailyFlag ? createDailyRng(`number-memory-lv-${lvl}`) : Math.random;
      const num = generateNumber(lvl, rng);
      setLevel(lvl);
      setTarget(num);
      setGuess('');
      setPhase('show');
      setProgressPct(100);

      const showMs = Math.min(5500, 1400 + lvl * 520);
      const start = performance.now();

      const step = () => {
        const elapsed = performance.now() - start;
        const left = Math.max(0, 1 - elapsed / showMs);
        setProgressPct(left * 100);
        if (left <= 0) {
          setPhase('input');
          setTimeout(() => inputRef.current?.focus(), 20);
          return;
        }
        rafRef.current = requestAnimationFrame(step);
      };
      rafRef.current = requestAnimationFrame(step);
    },
    []
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (phase !== 'input') return;
    const cleaned = guess.trim();
    if (!cleaned) return;

    if (cleaned === target) {
      soundFX.success();
      setPhase('correct');
    } else {
      soundFX.error();
      setPhase('gameover');
      const clearedDigits = Math.max(0, level - 1);
      if (clearedDigits > 0) {
        recordGameResult({
          gameId: 'number-memory',
          mode: isDaily ? `Daily ${getUtcDateKey()}` : 'Standard',
          score: clearedDigits,
          unit: 'Digits',
          isDaily,
        });
      }
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
        <div className="flex gap-1 rounded-lg bg-[var(--bg-elevated)] p-1">
          <button
            type="button"
            onClick={() => {
              setIsDaily(false);
              setPhase('idle');
            }}
            className={`rounded-md px-3 py-1.5 text-xs font-medium ${
              !isDaily ? 'bg-[var(--accent)] text-[var(--accent-fg)]' : 'text-[var(--text-secondary)]'
            }`}
          >
            Standard
          </button>
          <button
            type="button"
            onClick={() => {
              setIsDaily(true);
              setPhase('idle');
            }}
            className={`rounded-md px-3 py-1.5 text-xs font-medium ${
              isDaily ? 'bg-[var(--accent)] text-[var(--accent-fg)]' : 'text-[var(--text-secondary)]'
            }`}
          >
            Daily Challenge
          </button>
        </div>

        <div className="flex items-center gap-5 font-mono text-sm tabular-nums">
          <span>Level: <strong className="text-[var(--accent)]">{level}</strong></span>
          <span>Best: <strong className="text-[var(--text-secondary)]">{best ? `${best.score} digits` : ''}</strong></span>
        </div>
      </div>

      <div className="flex min-h-[300px] flex-col items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-main)] p-6 text-center sm:p-10">
        {phase === 'idle' && (
          <>
            <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">
              {isDaily ? `Daily Number Memory (${getUtcDateKey()})` : 'Number Memory Test'}
            </h2>
            <p className="mt-2 max-w-md text-sm text-[var(--text-secondary)]">
              Memorize the displayed number before the bar empties, then type it back accurately. Each level adds one digit.
            </p>
            <button
              type="button"
              onClick={() => startRound(1, isDaily)}
              className="mt-6 rounded-lg bg-[var(--accent)] px-6 py-2.5 text-sm font-semibold text-[var(--accent-fg)]"
            >
              Start Level 1
            </button>
          </>
        )}

        {phase === 'show' && (
          <div className="w-full max-w-md">
            <p className="text-xs text-[var(--text-muted)]">Memorize this {level}-digit number</p>
            <p className="mt-4 break-all font-mono text-4xl font-bold tracking-widest text-[var(--text-primary)] sm:text-5xl">
              {target}
            </p>
            <div className="mt-8 h-2.5 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
              <div
                style={{ width: `${progressPct}%` }}
                className="h-full bg-[var(--accent)] transition-none"
              />
            </div>
          </div>
        )}

        {phase === 'input' && (
          <form onSubmit={handleSubmit} className="w-full max-w-md space-y-4">
            <label htmlFor="num-mem-input" className="block text-sm font-medium text-[var(--text-secondary)]">
              What was the {level}-digit number?
            </label>
            <input
              id="num-mem-input"
              ref={inputRef}
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              value={guess}
              onChange={(e) => setGuess(e.target.value.replace(/[^0-9]/g, ''))}
              autoComplete="off"
              className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-3 text-center font-mono text-2xl font-bold tracking-widest text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
              placeholder="Enter digits..."
            />
            <button
              type="submit"
              className="w-full rounded-lg bg-[var(--accent)] py-2.5 text-sm font-semibold text-[var(--accent-fg)]"
            >
              Submit Answer
            </button>
          </form>
        )}

        {phase === 'correct' && (
          <div className="space-y-4">
            <p className="text-xs font-medium text-[var(--status-success)]">Exact Match!</p>
            <p className="font-mono text-3xl font-bold tracking-widest text-[var(--accent)]">{target}</p>
            <p className="text-sm text-[var(--text-secondary)]">Level {level} cleared</p>
            <button
              type="button"
              onClick={() => startRound(level + 1, isDaily)}
              className="mt-2 rounded-lg bg-[var(--accent)] px-6 py-2.5 text-sm font-semibold text-[var(--accent-fg)]"
            >
              Next: {level + 1} Digits
            </button>
          </div>
        )}

        {phase === 'gameover' && (
          <div className="w-full max-w-md space-y-4">
            <p className="text-xs font-medium text-[var(--status-error)]">Incorrect Recall</p>
            <h2 className="font-display text-3xl font-bold text-[var(--text-primary)]">
              {Math.max(0, level - 1)} Digits Cleared
            </h2>

            <div className="space-y-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 font-mono text-sm">
              <div>
                <p className="text-[11px] text-[var(--text-muted)]">Expected</p>
                <p className="mt-0.5 text-lg font-bold tracking-widest text-[var(--text-primary)]">{target}</p>
              </div>
              <div className="border-t border-[var(--border-subtle)] pt-2">
                <p className="text-[11px] text-[var(--text-muted)]">Your Answer</p>
                <p className="mt-0.5 text-lg font-bold tracking-widest">
                  {guess.split('').map((ch, idx) => (
                    <span
                      key={idx}
                      className={ch === target[idx] ? 'text-[var(--status-success)]' : 'text-[var(--status-error)] underline'}
                    >
                      {ch}
                    </span>
                  ))}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => startRound(1, isDaily)}
              className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent)] px-6 py-2.5 text-sm font-semibold text-[var(--accent-fg)]"
            >
              <RotateCcw className="h-4 w-4" />
              Play Again
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default NumberMemory;
