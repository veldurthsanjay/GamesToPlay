import React, { useCallback, useEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { usePlatform } from '../../context/PlatformContext';
import { soundFX } from '../../lib/audio/sound';

type Phase = 'idle' | 'watching' | 'playing' | 'gameover';

export const SequenceMemory: React.FC = () => {
  const { recordGameResult, getBestScore } = usePlatform();
  const [phase, setPhase] = useState<Phase>('idle');
  const [sequence, setSequence] = useState<number[]>([]);
  const [userStep, setUserStep] = useState(0);
  const [litPad, setLitPad] = useState<number | null>(null);
  const timersRef = useRef<number[]>([]);

  const best = getBestScore('sequence-memory', '3x3');

  const clearTimers = () => {
    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];
  };

  useEffect(() => () => clearTimers(), []);

  const playSequence = useCallback((seq: number[]) => {
    clearTimers();
    setPhase('watching');
    setUserStep(0);
    setLitPad(null);

    seq.forEach((padIdx, i) => {
      const startDelay = 450 + i * 560;
      const t1 = window.setTimeout(() => {
        setLitPad(padIdx);
        soundFX.padNote(padIdx);
      }, startDelay);
      const t2 = window.setTimeout(() => {
        setLitPad(null);
      }, startDelay + 360);
      timersRef.current.push(t1, t2);
    });

    const doneTimer = window.setTimeout(() => {
      setPhase('playing');
    }, 450 + seq.length * 560 + 80);
    timersRef.current.push(doneTimer);
  }, []);

  const startNewGame = useCallback(() => {
    const first = [Math.floor(Math.random() * 9)];
    setSequence(first);
    playSequence(first);
  }, [playSequence]);

  const handlePadPress = useCallback(
    (padIdx: number) => {
      if (phase !== 'playing') return;

      setLitPad(padIdx);
      setTimeout(() => setLitPad((cur) => (cur === padIdx ? null : cur)), 180);

      if (sequence[userStep] === padIdx) {
        soundFX.padNote(padIdx);
        const nextStep = userStep + 1;
        if (nextStep === sequence.length) {
          const nextSeq = [...sequence, Math.floor(Math.random() * 9)];
          setSequence(nextSeq);
          setPhase('watching');
          const t = window.setTimeout(() => playSequence(nextSeq), 450);
          timersRef.current.push(t);
        } else {
          setUserStep(nextStep);
        }
      } else {
        soundFX.error();
        setPhase('gameover');
        const completed = Math.max(0, sequence.length - 1);
        if (completed > 0) {
          recordGameResult({
            gameId: 'sequence-memory',
            mode: '3x3',
            score: completed,
            unit: 'Steps',
          });
        }
      }
    },
    [phase, sequence, userStep, playSequence, recordGameResult]
  );

  // Number keys 1-9 support
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (phase !== 'playing') return;
      const num = parseInt(e.key, 10);
      if (num >= 1 && num <= 9) {
        handlePadPress(num - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, handlePadPress]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
        <div className="flex items-center gap-6 font-mono text-sm tabular-nums">
          <span>Level: <strong className="text-lg text-[var(--accent)]">{sequence.length || 1}</strong></span>
          <span>Best: <strong className="text-[var(--text-secondary)]">{best ? `${best.score} steps` : ''}</strong></span>
        </div>
        <p className="text-xs font-medium text-[var(--text-secondary)]">
          {phase === 'watching'
            ? 'Watch the sequence...'
            : phase === 'playing'
            ? `Your turn (${userStep}/${sequence.length})`
            : phase === 'gameover'
            ? 'Sequence missed'
            : 'Press Start to watch the first step'}
        </p>
      </div>

      {phase === 'idle' ? (
        <div className="flex min-h-[320px] flex-col items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-main)] p-8 text-center">
          <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">Sequence Memory</h2>
          <p className="mt-2 max-w-md text-sm text-[var(--text-secondary)]">
            Watch the 3×3 pads illuminate and listen to each musical note, then repeat the exact pattern.
          </p>
          <button
            type="button"
            onClick={startNewGame}
            className="mt-6 rounded-lg bg-[var(--accent)] px-6 py-2.5 text-sm font-semibold text-[var(--accent-fg)]"
          >
            Start Sequence
          </button>
        </div>
      ) : phase === 'gameover' ? (
        <div className="flex min-h-[320px] flex-col items-center justify-center rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-main)] p-8 text-center">
          <p className="text-xs font-medium text-[var(--status-error)]">Run Ended</p>
          <h2 className="mt-1 font-display text-4xl font-bold tabular-nums text-[var(--text-primary)]">
            {Math.max(0, sequence.length - 1)} Steps Completed
          </h2>
          <button
            type="button"
            onClick={startNewGame}
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[var(--accent)] px-6 py-2.5 text-sm font-semibold text-[var(--accent-fg)]"
          >
            <RotateCcw className="h-4 w-4" />
            Play Again
          </button>
        </div>
      ) : (
        <div className="flex justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-main)] p-6 sm:p-8">
          <div className="grid w-full max-w-[320px] grid-cols-3 gap-3">
            {Array.from({ length: 9 }).map((_, idx) => {
              const active = litPad === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  disabled={phase !== 'playing'}
                  onClick={() => handlePadPress(idx)}
                  aria-label={`Sequence pad ${idx + 1}`}
                  className={`flex aspect-square items-center justify-center rounded-2xl border-2 font-mono text-sm font-semibold transition-all duration-100 touch-manipulation ${
                    active
                      ? 'scale-95 border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)] shadow-lg'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default SequenceMemory;
