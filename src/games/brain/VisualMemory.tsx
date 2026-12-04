import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Heart, RotateCcw } from 'lucide-react';
import { usePlatform } from '../../context/PlatformContext';
import { soundFX } from '../../lib/audio/sound';

type Phase = 'idle' | 'memorize' | 'recall' | 'level-clear' | 'gameover';

function getGridSize(level: number): number {
  if (level <= 2) return 3;
  if (level <= 5) return 4;
  if (level <= 9) return 5;
  if (level <= 14) return 6;
  return 7;
}

function getTargetCount(level: number): number {
  return level + 2;
}

function generateTargets(gridSize: number, count: number): number[] {
  const total = gridSize * gridSize;
  const indices = Array.from({ length: total }, (_, i) => i);
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  return indices.slice(0, Math.min(count, total - 1));
}

export const VisualMemory: React.FC = () => {
  const { recordGameResult, getBestScore } = usePlatform();
  const [phase, setPhase] = useState<Phase>('idle');
  const [level, setLevel] = useState(1);
  const [lives, setLives] = useState(3);
  const [targets, setTargets] = useState<Set<number>>(() => new Set());
  const [found, setFound] = useState<Set<number>>(() => new Set());
  const [wrong, setWrong] = useState<Set<number>>(() => new Set());
  const timerRef = useRef<number | null>(null);

  const best = getBestScore('visual-memory', 'Standard');
  const gridSize = getGridSize(level);

  const clearTimer = () => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => () => clearTimer(), []);

  const launchLevel = useCallback((lvl: number) => {
    clearTimer();
    const gSize = getGridSize(lvl);
    const tCount = getTargetCount(lvl);
    const picked = new Set(generateTargets(gSize, tCount));
    setLevel(lvl);
    setTargets(picked);
    setFound(new Set());
    setWrong(new Set());
    setPhase('memorize');

    const revealMs = Math.min(2200, 1000 + lvl * 120);
    timerRef.current = window.setTimeout(() => {
      setPhase('recall');
    }, revealMs);
  }, []);

  const startNewGame = () => {
    setLives(3);
    launchLevel(1);
  };

  const handleTileClick = (idx: number) => {
    if (phase !== 'recall') return;
    if (found.has(idx) || wrong.has(idx)) return;

    if (targets.has(idx)) {
      soundFX.pop();
      const nextFound = new Set(found);
      nextFound.add(idx);
      setFound(nextFound);

      if (nextFound.size === targets.size) {
        soundFX.success();
        setPhase('level-clear');
        timerRef.current = window.setTimeout(() => {
          launchLevel(level + 1);
        }, 700);
      }
    } else {
      soundFX.error();
      const nextWrong = new Set(wrong);
      nextWrong.add(idx);
      setWrong(nextWrong);

      if (nextWrong.size >= 3) {
        const nextLives = lives - 1;
        setLives(nextLives);
        if (nextLives <= 0) {
          setPhase('gameover');
          recordGameResult({
            gameId: 'visual-memory',
            mode: 'Standard',
            score: level,
            unit: 'Level',
          });
        } else {
          // Replay current level after short pause
          setPhase('level-clear');
          timerRef.current = window.setTimeout(() => {
            launchLevel(level);
          }, 800);
        }
      }
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
        <div className="flex items-center gap-6">
          <div>
            <p className="text-xs text-[var(--text-muted)]">Level</p>
            <p className="font-mono text-2xl font-bold tabular-nums text-[var(--accent)]">{level}</p>
          </div>
          <div>
            <p className="text-xs text-[var(--text-muted)]">Lives</p>
            <div className="mt-1 flex items-center gap-1.5" aria-label={`${lives} lives remaining`}>
              {[0, 1, 2].map((i) => (
                <Heart
                  key={i}
                  className={`h-5 w-5 ${i < lives ? 'text-[var(--status-error)]' : 'text-[var(--border-strong)]'}`}
                  fill={i < lives ? 'currentColor' : 'none'}
                />
              ))}
            </div>
          </div>
          <div>
            <p className="text-xs text-[var(--text-muted)]">Best</p>
            <p className="font-mono text-xl font-bold tabular-nums text-[var(--text-secondary)]">
              {best ? `Lv ${best.score}` : ''}
            </p>
          </div>
        </div>

        <p className="text-xs font-medium text-[var(--text-secondary)]">
          {phase === 'memorize'
            ? 'Memorize the highlighted squares...'
            : phase === 'recall'
            ? `Select ${targets.size - found.size} remaining tiles (${3 - wrong.size} mistakes left this round)`
            : phase === 'level-clear'
            ? 'Preparing next pattern...'
            : 'Ready to play'}
        </p>
      </div>

      {phase === 'idle' ? (
        <div className="flex min-h-[320px] flex-col items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-main)] p-8 text-center">
          <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">Visual Memory</h2>
          <p className="mt-2 max-w-md text-sm text-[var(--text-secondary)]">
            Squares flash briefly on the grid. Recall every illuminated tile to advance through expanding boards.
          </p>
          <button
            type="button"
            onClick={startNewGame}
            className="mt-6 rounded-lg bg-[var(--accent)] px-6 py-2.5 text-sm font-semibold text-[var(--accent-fg)]"
          >
            Start Game
          </button>
        </div>
      ) : phase === 'gameover' ? (
        <div className="flex min-h-[320px] flex-col items-center justify-center rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-main)] p-8 text-center">
          <p className="text-xs font-medium text-[var(--accent)]">Game Over</p>
          <h2 className="mt-1 font-display text-4xl font-bold tabular-nums text-[var(--text-primary)]">
            Reached Level {level}
          </h2>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            {gridSize}×{gridSize} grid · {targets.size} tiles per pattern
          </p>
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
        <div className="flex justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-main)] p-5 sm:p-8">
          <div
            style={{ gridTemplateColumns: `repeat(${gridSize}, minmax(0, 1fr))` }}
            className="grid w-full max-w-[380px] gap-2 sm:gap-2.5"
          >
            {Array.from({ length: gridSize * gridSize }).map((_, idx) => {
              const isHighlighted =
                (phase === 'memorize' && targets.has(idx)) || found.has(idx);
              const isWrong = wrong.has(idx);

              return (
                <button
                  key={idx}
                  type="button"
                  disabled={phase !== 'recall'}
                  onClick={() => handleTileClick(idx)}
                  aria-label={`Grid tile ${idx + 1}`}
                  className={`aspect-square rounded-xl border-2 transition-all duration-150 touch-manipulation ${
                    isHighlighted
                      ? 'border-[var(--accent)] bg-[var(--accent)] scale-[0.98]'
                      : isWrong
                      ? 'border-[var(--status-error)] bg-[var(--status-error)]/30'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]'
                  }`}
                />
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default VisualMemory;
