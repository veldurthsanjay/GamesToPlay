import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, RotateCcw, Undo2 } from 'lucide-react';
import { usePlatform } from '../../context/PlatformContext';
import { loadSavedBoard, saveBoardState } from '../../lib/storage/db';
import { soundFX } from '../../lib/audio/sound';

type GridSize = 4 | 5;
type Direction = 'up' | 'down' | 'left' | 'right';

interface Saved2048 {
  size: GridSize;
  board: number[][];
  score: number;
}

function createEmptyBoard(size: GridSize): number[][] {
  return Array.from({ length: size }, () => Array(size).fill(0));
}

function spawnTile(board: number[][]): number[][] {
  const empty: [number, number][] = [];
  for (let r = 0; r < board.length; r++) {
    for (let c = 0; c < board.length; c++) {
      if (board[r][c] === 0) empty.push([r, c]);
    }
  }
  if (empty.length === 0) return board;
  const [r, c] = empty[Math.floor(Math.random() * empty.length)];
  const next = board.map((row) => [...row]);
  next[r][c] = Math.random() < 0.9 ? 2 : 4;
  return next;
}

function initBoard(size: GridSize): number[][] {
  return spawnTile(spawnTile(createEmptyBoard(size)));
}

function slideLineLeft(line: number[]): { result: number[]; gained: number; moved: boolean } {
  const nonZero = line.filter((v) => v !== 0);
  const merged: number[] = [];
  let gained = 0;
  let i = 0;
  while (i < nonZero.length) {
    if (i + 1 < nonZero.length && nonZero[i] === nonZero[i + 1]) {
      const val = nonZero[i] * 2;
      merged.push(val);
      gained += val;
      i += 2;
    } else {
      merged.push(nonZero[i]);
      i += 1;
    }
  }
  while (merged.length < line.length) merged.push(0);
  const moved = merged.some((v, idx) => v !== line[idx]);
  return { result: merged, gained, moved };
}

function moveBoard(
  board: number[][],
  dir: Direction
): { board: number[][]; gained: number; moved: boolean } {
  const size = board.length;
  let totalGained = 0;
  let anyMoved = false;
  const next = createEmptyBoard(size as GridSize);

  for (let i = 0; i < size; i++) {
    let line: number[] = [];
    if (dir === 'left') line = [...board[i]];
    if (dir === 'right') line = [...board[i]].reverse();
    if (dir === 'up') line = Array.from({ length: size }, (_, r) => board[r][i]);
    if (dir === 'down') line = Array.from({ length: size }, (_, r) => board[size - 1 - r][i]);

    const { result, gained, moved } = slideLineLeft(line);
    totalGained += gained;
    if (moved) anyMoved = true;

    if (dir === 'left') next[i] = result;
    if (dir === 'right') next[i] = [...result].reverse();
    if (dir === 'up') result.forEach((v, r) => (next[r][i] = v));
    if (dir === 'down') result.forEach((v, r) => (next[size - 1 - r][i] = v));
  }

  return { board: next, gained: totalGained, moved: anyMoved };
}

function hasValidMoves(board: number[][]): boolean {
  const size = board.length;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (board[r][c] === 0) return true;
      if (c + 1 < size && board[r][c] === board[r][c + 1]) return true;
      if (r + 1 < size && board[r][c] === board[r + 1][c]) return true;
    }
  }
  return false;
}

function tileClasses(val: number): string {
  switch (val) {
    case 0:
      return 'bg-[var(--bg-surface)] text-transparent';
    case 2:
      return 'bg-[#1E293B] text-[#F8FAFC]';
    case 4:
      return 'bg-[#334155] text-[#F8FAFC]';
    case 8:
      return 'bg-[#0F766E] text-white';
    case 16:
      return 'bg-[#0D9488] text-white';
    case 32:
      return 'bg-[#0284C7] text-white';
    case 64:
      return 'bg-[#2563EB] text-white';
    case 128:
      return 'bg-[#CA8A04] text-[#0D1321]';
    case 256:
      return 'bg-[#EAB308] text-[#0D1321]';
    case 512:
      return 'bg-[#F59E0B] text-[#0D1321]';
    case 1024:
      return 'bg-[#84CC16] text-[#0D1321]';
    default:
      return 'bg-[#A3E635] text-[#0D1321] ring-2 ring-white/40';
  }
}

export const Game2048: React.FC = () => {
  const { recordGameResult, getBestScore } = usePlatform();
  const [size, setSize] = useState<GridSize>(4);
  const [board, setBoard] = useState<number[][]>(() => initBoard(4));
  const [score, setScore] = useState(0);
  const [prevState, setPrevState] = useState<{ board: number[][]; score: number } | null>(null);
  const [gameOver, setGameOver] = useState(false);
  const [reached2048, setReached2048] = useState(false);

  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const best = getBestScore('2048', `${size}x${size}`);

  // Restore saved board on mount
  useEffect(() => {
    loadSavedBoard<Saved2048>('2048', 1).then((saved) => {
      if (saved && (saved.size === 4 || saved.size === 5) && Array.isArray(saved.board)) {
        setSize(saved.size);
        setBoard(saved.board);
        setScore(saved.score || 0);
        setGameOver(!hasValidMoves(saved.board));
      }
    });
  }, []);

  const persistBoard = useCallback((nextSize: GridSize, nextBoard: number[][], nextScore: number) => {
    saveBoardState('2048', 1, { size: nextSize, board: nextBoard, score: nextScore });
  }, []);

  const startNew = useCallback(
    (nextSize = size) => {
      const fresh = initBoard(nextSize);
      setSize(nextSize);
      setBoard(fresh);
      setScore(0);
      setPrevState(null);
      setGameOver(false);
      setReached2048(false);
      persistBoard(nextSize, fresh, 0);
    },
    [size, persistBoard]
  );

  const performMove = useCallback(
    (dir: Direction) => {
      if (gameOver) return;
      const { board: movedBoard, gained, moved } = moveBoard(board, dir);
      if (!moved) return;

      setPrevState({ board: board.map((r) => [...r]), score });
      const withSpawn = spawnTile(movedBoard);
      const nextScore = score + gained;
      setBoard(withSpawn);
      setScore(nextScore);
      persistBoard(size, withSpawn, nextScore);

      if (gained > 0) soundFX.pop();
      else soundFX.tick();

      if (!reached2048 && withSpawn.some((row) => row.some((v) => v >= 2048))) {
        setReached2048(true);
        soundFX.victory();
      }

      if (!hasValidMoves(withSpawn)) {
        setGameOver(true);
        soundFX.error();
        recordGameResult({
          gameId: '2048',
          mode: `${size}x${size}`,
          score: nextScore,
          unit: 'pts',
        });
      }
    },
    [board, score, gameOver, size, reached2048, persistBoard, recordGameResult]
  );

  const undo = useCallback(() => {
    if (!prevState) return;
    setBoard(prevState.board);
    setScore(prevState.score);
    setGameOver(false);
    setPrevState(null);
    persistBoard(size, prevState.board, prevState.score);
  }, [prevState, size, persistBoard]);

  // Keyboard support
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) {
        e.preventDefault();
      }
      if (key === 'arrowup' || key === 'w') performMove('up');
      else if (key === 'arrowdown' || key === 's') performMove('down');
      else if (key === 'arrowleft' || key === 'a') performMove('left');
      else if (key === 'arrowright' || key === 'd') performMove('right');
      else if (key === 'z') undo();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [performMove, undo]);

  const handleTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0];
    touchStartRef.current = { x: t.clientX, y: t.clientY };
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!touchStartRef.current) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - touchStartRef.current.x;
    const dy = t.clientY - touchStartRef.current.y;
    touchStartRef.current = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
    if (Math.abs(dx) > Math.abs(dy)) performMove(dx > 0 ? 'right' : 'left');
    else performMove(dy > 0 ? 'down' : 'up');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
        <div className="flex items-center gap-1 rounded-lg bg-[var(--bg-elevated)] p-1">
          {([4, 5] as GridSize[]).map((sz) => (
            <button
              key={sz}
              type="button"
              onClick={() => startNew(sz)}
              className={`rounded-md px-3 py-1.5 font-mono text-xs font-medium ${
                size === sz
                  ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {sz}×{sz}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="rounded-lg bg-[var(--bg-elevated)] px-3.5 py-1.5 text-center">
            <p className="text-[10px] text-[var(--text-muted)]">Score</p>
            <p className="font-mono text-base font-bold tabular-nums text-[var(--accent)]">{score}</p>
          </div>
          <div className="rounded-lg bg-[var(--bg-elevated)] px-3.5 py-1.5 text-center">
            <p className="text-[10px] text-[var(--text-muted)]">Best ({size}×{size})</p>
            <p className="font-mono text-base font-bold tabular-nums text-[var(--text-primary)]">
              {Math.max(score, best?.score ?? 0)}
            </p>
          </div>
          <button
            type="button"
            disabled={!prevState}
            onClick={undo}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-xs font-medium text-[var(--text-primary)] disabled:opacity-40"
          >
            <Undo2 className="h-3.5 w-3.5" />
            Undo
          </button>
        </div>
      </div>

      {reached2048 && !gameOver && (
        <div className="rounded-lg border border-[var(--accent)]/50 bg-[var(--accent)]/10 px-4 py-2 text-center text-sm font-medium text-[var(--accent)]">
          2048 Tile Achieved! Keep sliding to push your personal record even higher.
        </div>
      )}

      <div className="flex flex-col items-center">
        <div
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          className="relative w-full max-w-[420px] select-none rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-main)] p-3 touch-none"
        >
          <div
            style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
            className="grid gap-2.5"
          >
            {board.flat().map((val, idx) => (
              <div
                key={idx}
                className={`flex aspect-square items-center justify-center rounded-xl font-mono font-bold tabular-nums transition-colors duration-100 ${
                  val >= 1024 ? 'text-lg sm:text-xl' : val >= 128 ? 'text-xl sm:text-2xl' : 'text-2xl sm:text-3xl'
                } ${tileClasses(val)}`}
              >
                {val > 0 ? val : ''}
              </div>
            ))}
          </div>

          {gameOver && (
            <div className="absolute inset-0 flex flex-col items-center justify-center rounded-2xl bg-[var(--bg-main)]/90 p-6 text-center backdrop-blur-xs">
              <p className="text-xs font-medium text-[var(--accent)]">No Moves Remaining</p>
              <h2 className="mt-1 font-display text-3xl font-bold tabular-nums text-[var(--text-primary)]">
                Final Score: {score}
              </h2>
              <button
                type="button"
                onClick={() => startNew(size)}
                className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[var(--accent)] px-6 py-2.5 text-sm font-semibold text-[var(--accent-fg)]"
              >
                <RotateCcw className="h-4 w-4" />
                Play Again
              </button>
            </div>
          )}
        </div>

        {/* Accessible On-Screen Direction Controls for Mobile & Click Users */}
        <div className="mt-4 flex flex-col items-center gap-1.5 sm:hidden">
          <button
            type="button"
            onClick={() => performMove('up')}
            aria-label="Slide Up"
            className="flex h-11 w-14 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)]"
          >
            <ArrowUp className="h-5 w-5" />
          </button>
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => performMove('left')}
              aria-label="Slide Left"
              className="flex h-11 w-14 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)]"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => performMove('down')}
              aria-label="Slide Down"
              className="flex h-11 w-14 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)]"
            >
              <ArrowDown className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => performMove('right')}
              aria-label="Slide Right"
              className="flex h-11 w-14 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)]"
            >
              <ArrowRight className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Game2048;
