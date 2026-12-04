import React, { useCallback, useEffect, useRef, useState } from 'react';
import { MousePointerClick, RotateCcw } from 'lucide-react';
import { usePlatform } from '../../context/PlatformContext';
import { soundFX } from '../../lib/audio/sound';

const DURATIONS = [1, 5, 10, 15, 30, 60] as const;

interface Ripple {
  id: number;
  x: number;
  y: number;
}

export const ClickSpeedTest: React.FC = () => {
  const { recordGameResult, getBestScore } = usePlatform();
  const [duration, setDuration] = useState<number>(5);
  const [status, setStatus] = useState<'idle' | 'running' | 'finished'>('idle');
  const [clicks, setClicks] = useState(0);
  const [timeLeft, setTimeLeft] = useState<number>(5);
  const [ripples, setRipples] = useState<Ripple[]>([]);

  const startRef = useRef<number | null>(null);
  const clicksRef = useRef(0);
  const rafRef = useRef<number | null>(null);
  const finishedRef = useRef(false);

  const best = getBestScore('click-speed-test', `${duration}s`);

  const reset = useCallback(
    (nextDuration = duration) => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      setStatus('idle');
      setClicks(0);
      clicksRef.current = 0;
      setTimeLeft(nextDuration);
      setRipples([]);
      startRef.current = null;
      finishedRef.current = false;
    },
    [duration]
  );

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const tick = useCallback(() => {
    if (!startRef.current) return;
    const elapsed = (performance.now() - startRef.current) / 1000;
    const remaining = Math.max(0, duration - elapsed);
    setTimeLeft(remaining);

    if (remaining <= 0 && !finishedRef.current) {
      finishedRef.current = true;
      setStatus('finished');
      soundFX.victory();
      const finalCps = Number((clicksRef.current / duration).toFixed(2));
      recordGameResult({
        gameId: 'click-speed-test',
        mode: `${duration}s`,
        score: finalCps,
        unit: 'CPS',
        durationSec: duration,
      });
      return;
    }
    rafRef.current = requestAnimationFrame(tick);
  }, [duration, recordGameResult]);

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (status === 'finished') return;
    if (status === 'idle') {
      startRef.current = performance.now();
      setStatus('running');
      rafRef.current = requestAnimationFrame(tick);
    }
    clicksRef.current += 1;
    setClicks(clicksRef.current);
    soundFX.click();

    const rect = e.currentTarget.getBoundingClientRect();
    const id = Date.now() + Math.random();
    setRipples((prev) => [...prev.slice(-6), { id, x: e.clientX - rect.left, y: e.clientY - rect.top }]);
  };

  const elapsed = status === 'idle' ? 0 : status === 'finished' ? duration : Math.max(0.05, duration - timeLeft);
  const currentCps = elapsed > 0 ? (clicks / elapsed).toFixed(2) : '0.00';

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
        <div className="flex flex-wrap gap-1 rounded-lg bg-[var(--bg-elevated)] p-1">
          {DURATIONS.map((d) => (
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

      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-xl bg-[var(--bg-elevated)] p-3.5 text-center">
          <p className="text-xs text-[var(--text-muted)]">Time Left</p>
          <p className="mt-0.5 font-mono text-2xl font-bold tabular-nums text-[var(--accent)]">
            {timeLeft.toFixed(1)}s
          </p>
        </div>
        <div className="rounded-xl bg-[var(--bg-elevated)] p-3.5 text-center">
          <p className="text-xs text-[var(--text-muted)]">Clicks / Sec</p>
          <p className="mt-0.5 font-mono text-2xl font-bold tabular-nums text-[var(--text-primary)]">
            {currentCps}
          </p>
        </div>
        <div className="rounded-xl bg-[var(--bg-elevated)] p-3.5 text-center">
          <p className="text-xs text-[var(--text-muted)]">Best ({duration}s)</p>
          <p className="mt-0.5 font-mono text-2xl font-bold tabular-nums text-[var(--text-secondary)]">
            {best ? `${best.score}` : ''}
          </p>
        </div>
      </div>

      {status !== 'finished' ? (
        <button
          type="button"
          onPointerDown={handlePointerDown}
          className="relative flex h-64 w-full select-none flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-[var(--border-strong)] bg-[var(--bg-main)] transition-colors active:border-[var(--accent)] touch-manipulation"
        >
          {ripples.map((r) => (
            <span
              key={r.id}
              style={{ left: r.x - 16, top: r.y - 16 }}
              className="pointer-events-none absolute h-8 w-8 rounded-full bg-[var(--accent)]/30 animate-gtp-pop"
            />
          ))}
          <MousePointerClick className="h-10 w-10 text-[var(--accent)]" aria-hidden="true" />
          <span className="mt-3 font-display text-2xl font-bold text-[var(--text-primary)]">
            {status === 'idle' ? 'Click or Tap Anywhere to Start' : `${clicks} Clicks`}
          </span>
          <span className="mt-1 text-sm text-[var(--text-muted)]">
            {status === 'idle' ? `Timer begins on your first press (${duration}s mode)` : 'Keep clicking as fast as you can!'}
          </span>
        </button>
      ) : (
        <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-main)] p-8 text-center">
          <p className="text-xs font-medium text-[var(--accent)]">{duration}-Second Click Speed Result</p>
          <h2 className="mt-1 font-display text-4xl font-bold tabular-nums text-[var(--text-primary)]">
            {(clicks / duration).toFixed(2)} CPS
          </h2>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            {clicks} total clicks in {duration} seconds
          </p>
          <button
            type="button"
            onClick={() => reset()}
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[var(--accent)] px-6 py-2.5 text-sm font-semibold text-[var(--accent-fg)]"
          >
            <RotateCcw className="h-4 w-4" />
            Try Again
          </button>
        </div>
      )}
    </div>
  );
};

export default ClickSpeedTest;
