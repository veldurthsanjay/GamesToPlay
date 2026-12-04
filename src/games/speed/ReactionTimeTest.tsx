import React, { useCallback, useEffect, useRef, useState } from 'react';
import { RotateCcw, Zap } from 'lucide-react';
import { usePlatform } from '../../context/PlatformContext';
import { soundFX } from '../../lib/audio/sound';

const TOTAL_ROUNDS = 5;

type Phase = 'idle' | 'waiting' | 'ready' | 'early' | 'round-result' | 'finished';

export const ReactionTimeTest: React.FC = () => {
  const { recordGameResult, getBestScore } = usePlatform();
  const [phase, setPhase] = useState<Phase>('idle');
  const [rounds, setRounds] = useState<number[]>([]);
  const [lastMs, setLastMs] = useState<number | null>(null);

  const timeoutRef = useRef<number | null>(null);
  const readyAtRef = useRef<number>(0);

  const best = getBestScore('reaction-time-test', '5 Rounds');

  const clearWait = () => {
    if (timeoutRef.current) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  };

  useEffect(() => () => clearWait(), []);

  const armNextRound = useCallback(() => {
    clearWait();
    setPhase('waiting');
    const delayMs = 1500 + Math.random() * 2800;
    timeoutRef.current = window.setTimeout(() => {
      readyAtRef.current = performance.now();
      setPhase('ready');
      soundFX.pop();
    }, delayMs);
  }, []);

  const resetAll = useCallback(() => {
    clearWait();
    setRounds([]);
    setLastMs(null);
    setPhase('idle');
  }, []);

  const handleAction = useCallback(() => {
    if (phase === 'idle' || phase === 'early' || phase === 'round-result') {
      armNextRound();
      return;
    }

    if (phase === 'waiting') {
      clearWait();
      soundFX.error();
      setPhase('early');
      return;
    }

    if (phase === 'ready') {
      const reactionMs = Math.max(1, Math.round(performance.now() - readyAtRef.current));
      soundFX.success();
      setLastMs(reactionMs);
      const nextRounds = [...rounds, reactionMs];
      setRounds(nextRounds);

      if (nextRounds.length >= TOTAL_ROUNDS) {
        setPhase('finished');
        const avg = Math.round(nextRounds.reduce((a, b) => a + b, 0) / nextRounds.length);
        recordGameResult({
          gameId: 'reaction-time-test',
          mode: '5 Rounds',
          score: avg,
          unit: 'ms',
        });
      } else {
        setPhase('round-result');
      }
    }
  }, [phase, rounds, armNextRound, recordGameResult]);

  // Support Spacebar triggering
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        if (phase === 'finished') {
          resetAll();
        } else {
          handleAction();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleAction, phase, resetAll]);

  const averageMs =
    rounds.length > 0 ? Math.round(rounds.reduce((a, b) => a + b, 0) / rounds.length) : null;
  const bestRound = rounds.length > 0 ? Math.min(...rounds) : null;

  const panelStyles: Record<Phase, string> = {
    idle: 'bg-[var(--bg-main)] border-[var(--border-strong)] text-[var(--text-primary)]',
    waiting: 'bg-[#991B1B] border-[#EF4444] text-white',
    ready: 'bg-[#15803D] border-[#22C55E] text-white',
    early: 'bg-[#92400E] border-[#F59E0B] text-white',
    'round-result': 'bg-[var(--bg-main)] border-[var(--accent)] text-[var(--text-primary)]',
    finished: 'bg-[var(--bg-main)] border-[var(--border-strong)] text-[var(--text-primary)]',
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-xl bg-[var(--bg-elevated)] p-3 text-center">
          <p className="text-xs text-[var(--text-muted)]">Round</p>
          <p className="font-mono text-xl font-bold tabular-nums">
            {Math.min(rounds.length + (phase === 'finished' ? 0 : 1), TOTAL_ROUNDS)} / {TOTAL_ROUNDS}
          </p>
        </div>
        <div className="rounded-xl bg-[var(--bg-elevated)] p-3 text-center">
          <p className="text-xs text-[var(--text-muted)]">Current Avg</p>
          <p className="font-mono text-xl font-bold tabular-nums text-[var(--accent)]">
            {averageMs !== null ? `${averageMs} ms` : ''}
          </p>
        </div>
        <div className="rounded-xl bg-[var(--bg-elevated)] p-3 text-center">
          <p className="text-xs text-[var(--text-muted)]">Personal Best Avg</p>
          <p className="font-mono text-xl font-bold tabular-nums text-[var(--text-secondary)]">
            {best ? `${best.score} ms` : ''}
          </p>
        </div>
      </div>

      {phase !== 'finished' ? (
        <button
          type="button"
          onPointerDown={handleAction}
          className={`flex h-72 w-full select-none flex-col items-center justify-center rounded-2xl border-2 p-6 text-center transition-colors touch-manipulation ${panelStyles[phase]}`}
        >
          {phase === 'idle' && (
            <>
              <Zap className="h-10 w-10 text-[var(--accent)]" aria-hidden="true" />
              <span className="mt-3 font-display text-2xl font-bold">Click or Press Space to Start</span>
              <span className="mt-1 text-sm text-[var(--text-secondary)]">
                Wait for the red panel to turn green, then react as quickly as possible.
              </span>
            </>
          )}
          {phase === 'waiting' && (
            <>
              <span className="font-display text-3xl font-bold">WAIT FOR GREEN...</span>
              <span className="mt-2 text-sm text-white/85">Do not click yet</span>
            </>
          )}
          {phase === 'ready' && (
            <>
              <span className="font-display text-4xl font-bold tracking-tight">CLICK NOW!</span>
              <span className="mt-2 text-sm text-white/90">Tap or hit Spacebar immediately</span>
            </>
          )}
          {phase === 'early' && (
            <>
              <span className="font-display text-2xl font-bold">Too Early!</span>
              <span className="mt-2 text-sm text-white/90">
                Click or press Space to retry this round.
              </span>
            </>
          )}
          {phase === 'round-result' && (
            <>
              <span className="font-mono text-4xl font-bold tabular-nums text-[var(--accent)]">
                {lastMs} ms
              </span>
              <span className="mt-2 text-sm text-[var(--text-secondary)]">
                Click or press Space for Round {rounds.length + 1} of {TOTAL_ROUNDS}
              </span>
            </>
          )}
        </button>
      ) : (
        <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-main)] p-6 text-center">
          <p className="text-xs font-medium text-[var(--accent)]">5-Round Reflex Benchmark Complete</p>
          <h2 className="mt-1 font-display text-4xl font-bold tabular-nums text-[var(--text-primary)]">
            {averageMs} ms average
          </h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Fastest single round: <span className="font-mono font-semibold">{bestRound} ms</span>
          </p>

          <div className="mx-auto mt-5 flex max-w-md flex-wrap justify-center gap-2 font-mono text-xs">
            {rounds.map((ms, idx) => (
              <span
                key={idx}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 tabular-nums"
              >
                R{idx + 1}: {ms} ms
              </span>
            ))}
          </div>

          <button
            type="button"
            onClick={resetAll}
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[var(--accent)] px-6 py-2.5 text-sm font-semibold text-[var(--accent-fg)]"
          >
            <RotateCcw className="h-4 w-4" />
            Test Again
          </button>
        </div>
      )}

      <p className="text-xs text-[var(--text-muted)]">
        Hardware note: Measured via browser high-resolution timers (`performance.now()`). Monitor refresh rate, wireless mice, and mobile touchscreens naturally add hardware latency.
      </p>
    </div>
  );
};

export default ReactionTimeTest;
