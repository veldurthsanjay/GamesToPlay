import React, { useCallback, useEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { usePlatform } from '../../context/PlatformContext';
import { soundFX } from '../../lib/audio/sound';

const MODES = [5, 10, 15, 30, 60] as const;

export const SpacebarCounter: React.FC = () => {
  const { recordGameResult, getBestScore } = usePlatform();
  const [duration, setDuration] = useState<number>(10);
  const [status, setStatus] = useState<'idle' | 'running' | 'finished'>('idle');
  const [hits, setHits] = useState(0);
  const [timeLeft, setTimeLeft] = useState<number>(10);
  const [pressedVisual, setPressedVisual] = useState(false);

  const hitsRef = useRef(0);
  const startRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const doneRef = useRef(false);

  const best = getBestScore('spacebar-counter', `${duration}s`);

  const reset = useCallback(
    (nextDur = duration) => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      setStatus('idle');
      setHits(0);
      hitsRef.current = 0;
      setTimeLeft(nextDur);
      startRef.current = null;
      doneRef.current = false;
    },
    [duration]
  );

  useEffect(() => () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
  }, []);

  const tick = useCallback(() => {
    if (!startRef.current) return;
    const elapsed = (performance.now() - startRef.current) / 1000;
    const rem = Math.max(0, duration - elapsed);
    setTimeLeft(rem);
    if (rem <= 0 && !doneRef.current) {
      doneRef.current = true;
      setStatus('finished');
      soundFX.victory();
      const rate = Number((hitsRef.current / duration).toFixed(2));
      recordGameResult({
        gameId: 'spacebar-counter',
        mode: `${duration}s`,
        score: rate,
        unit: 'hits/s',
        durationSec: duration,
      });
      return;
    }
    rafRef.current = requestAnimationFrame(tick);
  }, [duration, recordGameResult]);

  const registerHit = useCallback(() => {
    if (status === 'finished') return;
    if (status === 'idle') {
      startRef.current = performance.now();
      setStatus('running');
      rafRef.current = requestAnimationFrame(tick);
    }
    hitsRef.current += 1;
    setHits(hitsRef.current);
    setPressedVisual(true);
    soundFX.click();
    setTimeout(() => setPressedVisual(false), 70);
  }, [status, tick]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        if (e.repeat) return; // Block auto-repeat holding
        registerHit();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [registerHit]);

  const elapsed = status === 'idle' ? 0 : status === 'finished' ? duration : Math.max(0.05, duration - timeLeft);
  const rate = elapsed > 0 ? (hits / elapsed).toFixed(2) : '0.00';

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
        <div className="flex flex-wrap gap-1 rounded-lg bg-[var(--bg-elevated)] p-1">
          {MODES.map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => {
                setDuration(d);
                reset(d);
              }}
              className={`rounded-md px-3 py-1.5 font-mono text-xs font-medium ${
                duration === d
                  ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {d}s
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => reset()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset
        </button>
      </div>

      <div className="grid grid-cols-3 gap-3 text-center">
        <div className="rounded-xl bg-[var(--bg-elevated)] p-3.5">
          <p className="text-xs text-[var(--text-muted)]">Time Left</p>
          <p className="font-mono text-2xl font-bold tabular-nums text-[var(--accent)]">{timeLeft.toFixed(1)}s</p>
        </div>
        <div className="rounded-xl bg-[var(--bg-elevated)] p-3.5">
          <p className="text-xs text-[var(--text-muted)]">Presses / Sec</p>
          <p className="font-mono text-2xl font-bold tabular-nums">{rate}</p>
        </div>
        <div className="rounded-xl bg-[var(--bg-elevated)] p-3.5">
          <p className="text-xs text-[var(--text-muted)]">Best ({duration}s)</p>
          <p className="font-mono text-2xl font-bold tabular-nums text-[var(--text-secondary)]">
            {best ? best.score : ''}
          </p>
        </div>
      </div>

      <div className="flex flex-col items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-main)] px-6 py-12 text-center">
        <p className="font-mono text-5xl font-bold tabular-nums text-[var(--text-primary)]">{hits}</p>
        <p className="mt-1 text-sm text-[var(--text-muted)]">
          {status === 'finished'
            ? `Final pace: ${(hits / duration).toFixed(2)} presses per second`
            : 'Press your physical Spacebar or tap the key below'}
        </p>

        {status !== 'finished' ? (
          <button
            type="button"
            onPointerDown={registerHit}
            className={`mt-8 h-16 w-full max-w-md rounded-xl border-2 font-mono text-sm font-bold tracking-widest transition-transform touch-manipulation ${
              pressedVisual
                ? 'scale-[0.97] border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]'
                : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent)]'
            }`}
          >
            SPACEBAR
          </button>
        ) : (
          <button
            type="button"
            onClick={() => reset()}
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[var(--accent)] px-6 py-2.5 text-sm font-semibold text-[var(--accent-fg)]"
          >
            <RotateCcw className="h-4 w-4" />
            Play Again
          </button>
        )}
      </div>
    </div>
  );
};

export default SpacebarCounter;
