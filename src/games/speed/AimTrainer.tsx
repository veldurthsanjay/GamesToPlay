import React, { useCallback, useRef, useState } from 'react';
import { Crosshair, RotateCcw } from 'lucide-react';
import { usePlatform } from '../../context/PlatformContext';
import { soundFX } from '../../lib/audio/sound';

const TOTAL_TARGETS = 30;
type Difficulty = 'Easy' | 'Medium' | 'Hard';

const TARGET_SIZE: Record<Difficulty, number> = {
  Easy: 64,
  Medium: 48,
  Hard: 34,
};

interface Pos {
  xPct: number;
  yPct: number;
}

function randomPos(): Pos {
  return {
    xPct: 10 + Math.random() * 80,
    yPct: 14 + Math.random() * 72,
  };
}

export const AimTrainer: React.FC = () => {
  const { recordGameResult, getBestScore } = usePlatform();
  const [difficulty, setDifficulty] = useState<Difficulty>('Medium');
  const [status, setStatus] = useState<'idle' | 'running' | 'finished'>('idle');
  const [remaining, setRemaining] = useState(TOTAL_TARGETS);
  const [pos, setPos] = useState<Pos>({ xPct: 50, yPct: 50 });
  const [hits, setHits] = useState(0);
  const [misses, setMisses] = useState(0);
  const [avgMs, setAvgMs] = useState<number>(0);

  const startedAtRef = useRef<number>(0);
  const best = getBestScore('aim-trainer', difficulty);

  const reset = useCallback((nextDiff = difficulty) => {
    setDifficulty(nextDiff);
    setStatus('idle');
    setRemaining(TOTAL_TARGETS);
    setPos({ xPct: 50, yPct: 50 });
    setHits(0);
    setMisses(0);
    setAvgMs(0);
  }, [difficulty]);

  const handleTargetHit = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    soundFX.pop();

    if (status === 'idle') {
      startedAtRef.current = performance.now();
      setStatus('running');
      setHits(1);
      setRemaining(TOTAL_TARGETS - 1);
      setPos(randomPos());
      return;
    }

    const nextHits = hits + 1;
    const nextRemaining = remaining - 1;
    setHits(nextHits);
    setRemaining(nextRemaining);

    if (nextRemaining <= 0) {
      const totalMs = performance.now() - startedAtRef.current;
      const computedAvg = Math.round(totalMs / TOTAL_TARGETS);
      const totalClicks = nextHits + misses;
      const acc = totalClicks > 0 ? Math.round((nextHits / totalClicks) * 100) : 100;
      setAvgMs(computedAvg);
      setStatus('finished');
      soundFX.victory();
      recordGameResult({
        gameId: 'aim-trainer',
        mode: difficulty,
        score: computedAvg,
        unit: 'ms/target',
        accuracy: acc,
      });
    } else {
      setPos(randomPos());
    }
  };

  const handleArenaMiss = () => {
    if (status !== 'running') return;
    setMisses((m) => m + 1);
    soundFX.error();
  };

  const accuracy = hits + misses > 0 ? Math.round((hits / (hits + misses)) * 100) : 100;
  const sizePx = TARGET_SIZE[difficulty];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
        <div className="flex gap-1 rounded-lg bg-[var(--bg-elevated)] p-1">
          {(['Easy', 'Medium', 'Hard'] as Difficulty[]).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => reset(d)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium ${
                difficulty === d
                  ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {d}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-5 font-mono text-sm tabular-nums">
          <span>Left: <strong className="text-[var(--accent)]">{remaining}</strong></span>
          <span>Accuracy: <strong>{accuracy}%</strong></span>
          <span>Best: <strong className="text-[var(--text-secondary)]">{best ? `${best.score} ms` : ''}</strong></span>
        </div>
      </div>

      {status !== 'finished' ? (
        <div
          onPointerDown={handleArenaMiss}
          className="relative h-[380px] w-full cursor-crosshair select-none overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-main)] touch-manipulation"
        >
          {status === 'idle' && (
            <p className="pointer-events-none absolute top-5 left-0 right-0 text-center text-sm text-[var(--text-muted)]">
              Hit the center target to begin the 30-target sprint
            </p>
          )}
          <button
            type="button"
            onPointerDown={handleTargetHit}
            style={{
              width: `${sizePx}px`,
              height: `${sizePx}px`,
              left: `${pos.xPct}%`,
              top: `${pos.yPct}%`,
              transform: 'translate(-50%, -50%)',
            }}
            aria-label="Hit target"
            className="absolute flex items-center justify-center rounded-full border-4 border-white bg-[#EF4444] shadow-lg transition-transform active:scale-90"
          >
            <span className="h-3 w-3 rounded-full bg-[#A3E635]" />
          </button>
        </div>
      ) : (
        <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-main)] p-8 text-center">
          <Crosshair className="mx-auto h-9 w-9 text-[var(--accent)]" aria-hidden="true" />
          <p className="mt-2 text-xs font-medium text-[var(--accent)]">30 Targets Cleared · {difficulty}</p>
          <h2 className="mt-1 font-display text-4xl font-bold tabular-nums text-[var(--text-primary)]">
            {avgMs} ms / target
          </h2>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            Accuracy: {accuracy}% ({hits} hits · {misses} misses)
          </p>
          <button
            type="button"
            onClick={() => reset(difficulty)}
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[var(--accent)] px-6 py-2.5 text-sm font-semibold text-[var(--accent-fg)]"
          >
            <RotateCcw className="h-4 w-4" />
            Play Again
          </button>
        </div>
      )}
    </div>
  );
};

export default AimTrainer;
