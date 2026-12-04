import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { RotateCcw, Undo2, ArrowUp, ArrowDown, ArrowLeft, ArrowRight, Eye, EyeOff } from 'lucide-react';
import { usePlatform } from '../../context/PlatformContext';
import { soundFX } from '../../lib/audio/sound';

// ============================================================================
// 1. BLOCK PUZZLE (10x10 / 8x8 Polyomino Line Clear)
// ============================================================================
const BLOCK_SHAPES: { cells: [number, number][]; color: string }[] = [
  { cells: [[0, 0]], color: 'bg-lime-400' },
  { cells: [[0, 0], [0, 1]], color: 'bg-sky-400' },
  { cells: [[0, 0], [1, 0]], color: 'bg-sky-400' },
  { cells: [[0, 0], [0, 1], [0, 2]], color: 'bg-amber-400' },
  { cells: [[0, 0], [1, 0], [2, 0]], color: 'bg-amber-400' },
  { cells: [[0, 0], [0, 1], [1, 0], [1, 1]], color: 'bg-emerald-400' },
  { cells: [[0, 0], [1, 0], [2, 0], [2, 1]], color: 'bg-violet-400' },
  { cells: [[0, 1], [1, 1], [2, 1], [2, 0]], color: 'bg-pink-400' },
  { cells: [[0, 0], [0, 1], [0, 2], [0, 3]], color: 'bg-cyan-400' },
  { cells: [[0, 0], [1, 0], [2, 0], [3, 0]], color: 'bg-cyan-400' },
  { cells: [[0, 0], [0, 1], [0, 2], [1, 0], [1, 1], [1, 2], [2, 0], [2, 1], [2, 2]], color: 'bg-orange-400' },
  { cells: [[0, 0], [0, 1], [1, 1]], color: 'bg-rose-400' },
  { cells: [[0, 1], [1, 0], [1, 1], [1, 2]], color: 'bg-indigo-400' },
];

function randomTray(): ({ cells: [number, number][]; color: string } | null)[] {
  return [0, 1, 2].map(() => BLOCK_SHAPES[Math.floor(Math.random() * BLOCK_SHAPES.length)]);
}

function canPlaceBlock(grid: (string | null)[][], cells: [number, number][], r: number, c: number): boolean {
  const n = grid.length;
  return cells.every(([dr, dc]) => {
    const nr = r + dr;
    const nc = c + dc;
    return nr >= 0 && nr < n && nc >= 0 && nc < n && grid[nr][nc] === null;
  });
}

function anyPieceFits(grid: (string | null)[][], tray: ({ cells: [number, number][]; color: string } | null)[]): boolean {
  const n = grid.length;
  for (const piece of tray) {
    if (!piece) continue;
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (canPlaceBlock(grid, piece.cells, r, c)) return true;
      }
    }
  }
  return false;
}

export const BlockPuzzle: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const [size, setSize] = useState<8 | 10>(10);
  const [grid, setGrid] = useState<(string | null)[][]>(() => Array.from({ length: 10 }, () => Array(10).fill(null)));
  const [tray, setTray] = useState<({ cells: [number, number][]; color: string } | null)[]>(() => randomTray());
  const [selectedIdx, setSelectedIdx] = useState<number>(0);
  const [hoverCell, setHoverCell] = useState<[number, number] | null>(null);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [gameOver, setGameOver] = useState(false);

  const reset = useCallback((newSize: 8 | 10 = size) => {
    setSize(newSize);
    setGrid(Array.from({ length: newSize }, () => Array(newSize).fill(null)));
    setTray(randomTray());
    setSelectedIdx(0);
    setHoverCell(null);
    setScore(0);
    setCombo(0);
    setGameOver(false);
    soundFX.click();
  }, [size]);

  const activePiece = tray[selectedIdx] ?? null;

  const previewSet = useMemo(() => {
    const s = new Set<string>();
    if (!activePiece || !hoverCell) return { cells: s, valid: false };
    const valid = canPlaceBlock(grid, activePiece.cells, hoverCell[0], hoverCell[1]);
    activePiece.cells.forEach(([dr, dc]) => {
      const nr = hoverCell[0] + dr;
      const nc = hoverCell[1] + dc;
      if (nr >= 0 && nr < size && nc >= 0 && nc < size) s.add(`${nr}-${nc}`);
    });
    return { cells: s, valid };
  }, [activePiece, hoverCell, grid, size]);

  const placeAt = (r: number, c: number) => {
    if (gameOver || !activePiece) return;
    if (!canPlaceBlock(grid, activePiece.cells, r, c)) {
      soundFX.error();
      return;
    }
    const next = grid.map((row) => [...row]);
    activePiece.cells.forEach(([dr, dc]) => {
      next[r + dr][c + dc] = activePiece.color;
    });

    const fullRows: number[] = [];
    const fullCols: number[] = [];
    for (let i = 0; i < size; i++) {
      if (next[i].every((cell) => cell !== null)) fullRows.push(i);
      if (next.every((row) => row[i] !== null)) fullCols.push(i);
    }
    fullRows.forEach((ri) => {
      for (let ci = 0; ci < size; ci++) next[ri][ci] = null;
    });
    fullCols.forEach((ci) => {
      for (let ri = 0; ri < size; ri++) next[ri][ci] = null;
    });

    const lines = fullRows.length + fullCols.length;
    const nextCombo = lines > 0 ? combo + 1 : 0;
    const gained = activePiece.cells.length * 10 + (lines > 0 ? lines * size * 10 * (1 + (lines - 1) * 0.5) * Math.max(1, nextCombo) : 0);
    const nextScore = Math.round(score + gained);

    const nextTray = tray.map((p, i) => (i === selectedIdx ? null : p));
    const finalTray = nextTray.every((p) => p === null) ? randomTray() : nextTray;
    const nextSel = finalTray.findIndex((p) => p !== null);

    setGrid(next);
    setTray(finalTray);
    setSelectedIdx(nextSel >= 0 ? nextSel : 0);
    setScore(nextScore);
    setCombo(nextCombo);

    if (lines > 0) soundFX.success();
    else soundFX.pop();

    if (!anyPieceFits(next, finalTray)) {
      setGameOver(true);
      soundFX.error();
      recordGameResult({
        gameId: 'block-puzzle',
        mode: size === 10 ? 'Classic 10×10' : 'Compact 8×8',
        score: nextScore,
        unit: 'pts',
      });
    }
  };

  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-xl mx-auto select-none">
      <div className="flex flex-wrap items-center justify-between w-full gap-2">
        <div className="flex items-center gap-2">
          {([10, 8] as const).map((s) => (
            <button
              key={s}
              onClick={() => reset(s)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                size === s
                  ? 'bg-lime-400 text-slate-950 border-lime-400'
                  : 'bg-slate-800 text-slate-300 border-slate-700 hover:border-slate-500'
              }`}
            >
              {s === 10 ? 'Classic 10×10' : 'Compact 8×8'}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-4 text-sm font-bold">
          <span className="text-slate-400">Score: <strong className="text-lime-400 text-base">{score}</strong></span>
          {combo > 1 && <span className="text-amber-400">Combo ×{combo}</span>}
          <button onClick={() => reset()} className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200" aria-label="Restart">
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div
        className="grid gap-1 p-2 rounded-xl bg-slate-900 border border-slate-800 w-full max-w-[360px] aspect-square"
        style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
        onMouseLeave={() => setHoverCell(null)}
      >
        {grid.map((row, r) =>
          row.map((cell, c) => {
            const key = `${r}-${c}`;
            const inPreview = previewSet.cells.has(key);
            return (
              <button
                key={key}
                type="button"
                onMouseEnter={() => setHoverCell([r, c])}
                onClick={() => placeAt(r, c)}
                className={`rounded-sm transition-colors ${
                  cell
                    ? cell
                    : inPreview
                      ? previewSet.valid
                        ? 'bg-lime-400/50 ring-1 ring-lime-300'
                        : 'bg-rose-500/40 ring-1 ring-rose-400'
                      : 'bg-slate-800/80 hover:bg-slate-700/80'
                }`}
              />
            );
          })
        )}
      </div>

      <div className="w-full">
        <p className="text-xs text-slate-400 text-center mb-2">
          Select a shape below, then tap or click a board cell to place it.
        </p>
        <div className="grid grid-cols-3 gap-3">
          {tray.map((piece, idx) => {
            if (!piece) {
              return <div key={idx} className="h-24 rounded-xl bg-slate-900/40 border border-dashed border-slate-800" />;
            }
            const maxR = Math.max(...piece.cells.map(([r]) => r)) + 1;
            const maxC = Math.max(...piece.cells.map(([, c]) => c)) + 1;
            const isSel = selectedIdx === idx;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setSelectedIdx(idx);
                  soundFX.tick();
                }}
                className={`h-24 rounded-xl flex items-center justify-center border-2 transition-all ${
                  isSel
                    ? 'bg-slate-800 border-lime-400 shadow-lg shadow-lime-400/10 scale-[1.02]'
                    : 'bg-slate-900 border-slate-800 hover:border-slate-600'
                }`}
              >
                <div className="grid gap-0.5" style={{ gridTemplateColumns: `repeat(${maxC}, 16px)` }}>
                  {Array.from({ length: maxR * maxC }).map((_, i) => {
                    const rr = Math.floor(i / maxC);
                    const cc = i % maxC;
                    const filled = piece.cells.some(([pr, pc]) => pr === rr && pc === cc);
                    return <div key={i} className={`w-4 h-4 rounded-[3px] ${filled ? piece.color : 'bg-transparent'}`} />;
                  })}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {gameOver && (
        <div className="w-full p-4 rounded-xl bg-slate-900 border border-lime-400/40 text-center">
          <div className="text-lg font-extrabold text-white mb-1">No More Moves Final Score: {score}</div>
          <button onClick={() => reset()} className="mt-2 px-5 py-2 rounded-lg bg-lime-400 text-slate-950 font-bold text-sm hover:bg-lime-300">
            Play Again
          </button>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 2. MAZE GAME (Procedural Recursive Backtracker + Optional Fog of War)
// ============================================================================
function generateMaze(dim: number): number[][] {
  // 1 = wall, 0 = path
  const g = Array.from({ length: dim }, () => Array(dim).fill(1));
  const dirs = [
    [-2, 0],
    [2, 0],
    [0, -2],
    [0, 2],
  ];
  const carve = (r: number, c: number) => {
    g[r][c] = 0;
    const shuffled = [...dirs].sort(() => Math.random() - 0.5);
    for (const [dr, dc] of shuffled) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr > 0 && nr < dim - 1 && nc > 0 && nc < dim - 1 && g[nr][nc] === 1) {
        g[r + dr / 2][c + dc / 2] = 0;
        carve(nr, nc);
      }
    }
  };
  carve(1, 1);
  g[dim - 2][dim - 2] = 0;
  return g;
}

const MAZE_MODES = [
  { label: 'Small (11×11)', dim: 11, fog: false },
  { label: 'Medium (17×17)', dim: 17, fog: false },
  { label: 'Large (23×23)', dim: 23, fog: false },
  { label: 'Fog Explorer', dim: 17, fog: true },
];

export const MazeGame: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const [modeIdx, setModeIdx] = useState(1);
  const mode = MAZE_MODES[modeIdx];
  const [maze, setMaze] = useState<number[][]>(() => generateMaze(MAZE_MODES[1].dim));
  const [pos, setPos] = useState<[number, number]>([1, 1]);
  const [moves, setMoves] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [won, setWon] = useState(false);

  const startMode = useCallback((idx: number) => {
    setModeIdx(idx);
    setMaze(generateMaze(MAZE_MODES[idx].dim));
    setPos([1, 1]);
    setMoves(0);
    setSeconds(0);
    setWon(false);
    soundFX.click();
  }, []);

  useEffect(() => {
    if (won) return;
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [won]);

  const move = useCallback((dr: number, dc: number) => {
    if (won) return;
    setPos(([r, c]) => {
      const nr = r + dr;
      const nc = c + dc;
      if (nr < 0 || nc < 0 || nr >= maze.length || nc >= maze.length || maze[nr][nc] === 1) {
        return [r, c];
      }
      setMoves((m) => m + 1);
      if (nr === maze.length - 2 && nc === maze.length - 2) {
        setWon(true);
        soundFX.victory();
        const score = Math.max(100, Math.round(mode.dim * 120 - seconds * 5 - moves * 2 + (mode.fog ? 400 : 0)));
        recordGameResult({ gameId: 'maze-game', mode: mode.label, score, unit: 'pts', durationSec: seconds });
      } else {
        soundFX.tick();
      }
      return [nr, nc];
    });
  }, [maze, won, mode, seconds, moves, recordGameResult]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (['ArrowUp', 'w', 'W'].includes(e.key)) { e.preventDefault(); move(-1, 0); }
      else if (['ArrowDown', 's', 'S'].includes(e.key)) { e.preventDefault(); move(1, 0); }
      else if (['ArrowLeft', 'a', 'A'].includes(e.key)) { e.preventDefault(); move(0, -1); }
      else if (['ArrowRight', 'd', 'D'].includes(e.key)) { e.preventDefault(); move(0, 1); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [move]);

  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-xl mx-auto select-none">
      <div className="flex flex-wrap items-center justify-center gap-2">
        {MAZE_MODES.map((m, idx) => (
          <button
            key={m.label}
            onClick={() => startMode(idx)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
              modeIdx === idx
                ? 'bg-lime-400 text-slate-950 border-lime-400'
                : 'bg-slate-800 text-slate-300 border-slate-700 hover:border-slate-500'
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-5 text-sm font-semibold text-slate-300">
        <span>Moves: <strong className="text-white">{moves}</strong></span>
        <span>Time: <strong className="text-white">{seconds}s</strong></span>
        {mode.fog && <span className="inline-flex items-center gap-1 text-amber-400 text-xs"><EyeOff className="w-3.5 h-3.5" /> Fog Active</span>}
        <button onClick={() => startMode(modeIdx)} className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1">
          <RotateCcw className="w-3.5 h-3.5" /> New Maze
        </button>
      </div>

      <div
        className="grid p-1.5 bg-slate-950 rounded-xl border border-slate-800 w-full max-w-[380px] aspect-square"
        style={{ gridTemplateColumns: `repeat(${maze.length}, minmax(0, 1fr))` }}
      >
        {maze.map((row, r) =>
          row.map((cell, c) => {
            const isPlayer = pos[0] === r && pos[1] === c;
            const isGoal = r === maze.length - 2 && c === maze.length - 2;
            const dist = Math.abs(pos[0] - r) + Math.abs(pos[1] - c);
            const hidden = mode.fog && !won && dist > 3 && !isGoal;
            return (
              <div
                key={`${r}-${c}`}
                className={`flex items-center justify-center ${
                  hidden
                    ? 'bg-slate-950'
                    : cell === 1
                      ? 'bg-slate-800'
                      : isGoal
                        ? 'bg-lime-400/30'
                        : 'bg-slate-900'
                }`}
              >
                {isPlayer && <div className="w-[75%] h-[75%] rounded-full bg-sky-400 shadow shadow-sky-400/60" />}
                {!isPlayer && isGoal && <div className="w-[70%] h-[70%] rounded-sm bg-lime-400 animate-pulse" />}
              </div>
            );
          })
        )}
      </div>

      <div className="grid grid-cols-3 gap-2 w-40">
        <div />
        <button onClick={() => move(-1, 0)} className="h-11 rounded-lg bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-white" aria-label="Up"><ArrowUp className="w-5 h-5" /></button>
        <div />
        <button onClick={() => move(0, -1)} className="h-11 rounded-lg bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-white" aria-label="Left"><ArrowLeft className="w-5 h-5" /></button>
        <button onClick={() => move(1, 0)} className="h-11 rounded-lg bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-white" aria-label="Down"><ArrowDown className="w-5 h-5" /></button>
        <button onClick={() => move(0, 1)} className="h-11 rounded-lg bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-white" aria-label="Right"><ArrowRight className="w-5 h-5" /></button>
      </div>

      {won && (
        <div className="w-full p-4 rounded-xl bg-lime-400/15 border border-lime-400/40 text-center">
          <div className="text-lg font-extrabold text-lime-300">Maze Escaped in {moves} moves ({seconds}s)!</div>
          <button onClick={() => startMode(modeIdx)} className="mt-2 px-5 py-2 rounded-lg bg-lime-400 text-slate-950 font-bold text-sm">
            Generate Next Maze
          </button>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 3. SLIDING PUZZLE (3x3, 4x4, 5x5 Solvable 15-Puzzle)
// ============================================================================
function createSolvableSlide(size: number): number[] {
  const arr = Array.from({ length: size * size }, (_, i) => (i + 1) % (size * size));
  let empty = size * size - 1;
  let last = -1;
  const steps = size * size * 20;
  for (let i = 0; i < steps; i++) {
    const r = Math.floor(empty / size);
    const c = empty % size;
    const neighbors: number[] = [];
    if (r > 0) neighbors.push(empty - size);
    if (r < size - 1) neighbors.push(empty + size);
    if (c > 0) neighbors.push(empty - 1);
    if (c < size - 1) neighbors.push(empty + 1);
    const filtered = neighbors.filter((n) => n !== last);
    const pick = filtered[Math.floor(Math.random() * filtered.length)];
    [arr[empty], arr[pick]] = [arr[pick], arr[empty]];
    last = empty;
    empty = pick;
  }
  return arr;
}

function isSlideSolved(arr: number[]): boolean {
  for (let i = 0; i < arr.length - 1; i++) {
    if (arr[i] !== i + 1) return false;
  }
  return arr[arr.length - 1] === 0;
}

export const SlidingPuzzle: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const [size, setSize] = useState<3 | 4 | 5>(4);
  const [tiles, setTiles] = useState<number[]>(() => createSolvableSlide(4));
  const [moves, setMoves] = useState(0);
  const [won, setWon] = useState(false);

  const reset = useCallback((s: 3 | 4 | 5 = size) => {
    setSize(s);
    setTiles(createSolvableSlide(s));
    setMoves(0);
    setWon(false);
    soundFX.click();
  }, [size]);

  const tryMove = useCallback((idx: number) => {
    if (won) return;
    const empty = tiles.indexOf(0);
    const r1 = Math.floor(idx / size), c1 = idx % size;
    const r2 = Math.floor(empty / size), c2 = empty % size;
    if (Math.abs(r1 - r2) + Math.abs(c1 - c2) !== 1) return;
    const next = [...tiles];
    [next[idx], next[empty]] = [next[empty], next[idx]];
    const nextMoves = moves + 1;
    setTiles(next);
    setMoves(nextMoves);
    if (isSlideSolved(next)) {
      setWon(true);
      soundFX.victory();
      recordGameResult({
        gameId: 'sliding-puzzle',
        mode: size === 3 ? '3×3 (8-Puzzle)' : size === 4 ? '4×4 (15-Puzzle)' : '5×5 (24-Puzzle)',
        score: nextMoves,
        unit: 'moves',
      });
    } else {
      soundFX.tick();
    }
  }, [tiles, size, moves, won, recordGameResult]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const empty = tiles.indexOf(0);
      const r = Math.floor(empty / size), c = empty % size;
      if (e.key === 'ArrowUp' && r < size - 1) { e.preventDefault(); tryMove(empty + size); }
      else if (e.key === 'ArrowDown' && r > 0) { e.preventDefault(); tryMove(empty - size); }
      else if (e.key === 'ArrowLeft' && c < size - 1) { e.preventDefault(); tryMove(empty + 1); }
      else if (e.key === 'ArrowRight' && c > 0) { e.preventDefault(); tryMove(empty - 1); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [tiles, size, tryMove]);

  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-md mx-auto select-none">
      <div className="flex items-center justify-between w-full">
        <div className="flex gap-1.5">
          {([3, 4, 5] as const).map((s) => (
            <button
              key={s}
              onClick={() => reset(s)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${
                size === s ? 'bg-lime-400 text-slate-950 border-lime-400' : 'bg-slate-800 text-slate-300 border-slate-700'
              }`}
            >
              {s}×{s}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-3 text-sm font-bold text-slate-300">
          <span>Moves: <strong className="text-lime-400">{moves}</strong></span>
          <button onClick={() => reset()} className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white" aria-label="Shuffle">
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div
        className="grid gap-2 p-3 rounded-2xl bg-slate-900 border border-slate-800 w-full aspect-square max-w-[340px]"
        style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
      >
        {tiles.map((val, idx) => {
          const correct = val !== 0 && val === idx + 1;
          return (
            <button
              key={idx}
              type="button"
              onClick={() => tryMove(idx)}
              disabled={val === 0}
              className={`rounded-xl font-extrabold transition-all flex items-center justify-center ${
                size === 5 ? 'text-lg' : 'text-2xl'
              } ${
                val === 0
                  ? 'bg-slate-950/60 cursor-default'
                  : correct
                    ? 'bg-lime-400 text-slate-950 shadow-md shadow-lime-400/20'
                    : 'bg-slate-800 text-white hover:bg-slate-700 border border-slate-700'
              }`}
            >
              {val !== 0 ? val : ''}
            </button>
          );
        })}
      </div>

      {won && (
        <div className="w-full p-4 rounded-xl bg-lime-400/15 border border-lime-400/40 text-center">
          <div className="text-lg font-extrabold text-lime-300">Solved in {moves} moves!</div>
          <button onClick={() => reset()} className="mt-2 px-5 py-2 rounded-lg bg-lime-400 text-slate-950 font-bold text-sm">
            Scramble Again
          </button>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 4. LIGHTS OUT (4x4, 5x5, 6x6 Guaranteed Solvable Binary Toggle)
// ============================================================================
function toggleLightsAt(board: boolean[][], r: number, c: number): boolean[][] {
  const n = board.length;
  const next = board.map((row) => [...row]);
  const coords = [[r, c], [r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]];
  for (const [nr, nc] of coords) {
    if (nr >= 0 && nr < n && nc >= 0 && nc < n) next[nr][nc] = !next[nr][nc];
  }
  return next;
}

function generateLightsOut(n: number): boolean[][] {
  let b = Array.from({ length: n }, () => Array(n).fill(false));
  const clicks = n * 2 + 2;
  for (let i = 0; i < clicks; i++) {
    b = toggleLightsAt(b, Math.floor(Math.random() * n), Math.floor(Math.random() * n));
  }
  if (b.every((row) => row.every((v) => !v))) {
    b = toggleLightsAt(b, Math.floor(n / 2), Math.floor(n / 2));
  }
  return b;
}

export const LightsOut: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const [size, setSize] = useState<4 | 5 | 6>(5);
  const [board, setBoard] = useState<boolean[][]>(() => generateLightsOut(5));
  const [moves, setMoves] = useState(0);
  const [won, setWon] = useState(false);

  const reset = (s: 4 | 5 | 6 = size) => {
    setSize(s);
    setBoard(generateLightsOut(s));
    setMoves(0);
    setWon(false);
    soundFX.click();
  };

  const handleTap = (r: number, c: number) => {
    if (won) return;
    const next = toggleLightsAt(board, r, c);
    const nextMoves = moves + 1;
    setBoard(next);
    setMoves(nextMoves);
    const cleared = next.every((row) => row.every((v) => !v));
    if (cleared) {
      setWon(true);
      soundFX.victory();
      recordGameResult({
        gameId: 'lights-out',
        mode: size === 4 ? '4×4 Warmup' : size === 5 ? '5×5 Standard' : '6×6 Expert',
        score: nextMoves,
        unit: 'moves',
      });
    } else {
      soundFX.pop();
    }
  };

  const litCount = board.flat().filter(Boolean).length;

  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-md mx-auto select-none">
      <div className="flex items-center justify-between w-full">
        <div className="flex gap-1.5">
          {([4, 5, 6] as const).map((s) => (
            <button
              key={s}
              onClick={() => reset(s)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${
                size === s ? 'bg-lime-400 text-slate-950 border-lime-400' : 'bg-slate-800 text-slate-300 border-slate-700'
              }`}
            >
              {s}×{s}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-3 text-sm font-bold text-slate-300">
          <span>Lit: <strong className="text-amber-400">{litCount}</strong></span>
          <span>Moves: <strong className="text-white">{moves}</strong></span>
          <button onClick={() => reset()} className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white" aria-label="Reset">
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div
        className="grid gap-2 p-3 rounded-2xl bg-slate-950 border border-slate-800 w-full max-w-[340px] aspect-square"
        style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
      >
        {board.map((row, r) =>
          row.map((lit, c) => (
            <button
              key={`${r}-${c}`}
              type="button"
              onClick={() => handleTap(r, c)}
              className={`rounded-xl transition-all duration-150 border ${
                lit
                  ? 'bg-lime-400 border-lime-300 shadow-lg shadow-lime-400/40 scale-[0.98]'
                  : 'bg-slate-900 border-slate-800 hover:border-slate-600'
              }`}
              aria-label={`Row ${r + 1} Column ${c + 1} ${lit ? 'On' : 'Off'}`}
            />
          ))
        )}
      </div>

      {won && (
        <div className="w-full p-4 rounded-xl bg-lime-400/15 border border-lime-400/40 text-center">
          <div className="text-lg font-extrabold text-lime-300">All Lights Out in {moves} moves!</div>
          <button onClick={() => reset()} className="mt-2 px-5 py-2 rounded-lg bg-lime-400 text-slate-950 font-bold text-sm">
            Next Board
          </button>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 5. NONOGRAM (5x5 Mini & 7x7 Classic Picross Puzzles)
// ============================================================================
interface NonogramPuzzle {
  title: string;
  size: 5 | 7;
  grid: number[][];
}

const NONOGRAM_PUZZLES: NonogramPuzzle[] = [
  {
    title: 'Pixel Heart',
    size: 5,
    grid: [
      [0, 1, 0, 1, 0],
      [1, 1, 1, 1, 1],
      [1, 1, 1, 1, 1],
      [0, 1, 1, 1, 0],
      [0, 0, 1, 0, 0],
    ],
  },
  {
    title: 'Space Invader',
    size: 5,
    grid: [
      [1, 0, 0, 0, 1],
      [0, 1, 1, 1, 0],
      [1, 1, 1, 1, 1],
      [1, 0, 1, 0, 1],
      [0, 1, 0, 1, 0],
    ],
  },
  {
    title: 'Mini Trophy',
    size: 5,
    grid: [
      [1, 1, 1, 1, 1],
      [1, 1, 1, 1, 1],
      [0, 1, 1, 1, 0],
      [0, 0, 1, 0, 0],
      [0, 1, 1, 1, 0],
    ],
  },
  {
    title: 'Rocket Ship',
    size: 7,
    grid: [
      [0, 0, 0, 1, 0, 0, 0],
      [0, 0, 1, 1, 1, 0, 0],
      [0, 0, 1, 0, 1, 0, 0],
      [0, 1, 1, 1, 1, 1, 0],
      [1, 1, 1, 1, 1, 1, 1],
      [1, 0, 1, 1, 1, 0, 1],
      [0, 0, 1, 0, 1, 0, 0],
    ],
  },
  {
    title: 'Emerald Crown',
    size: 7,
    grid: [
      [1, 0, 0, 1, 0, 0, 1],
      [1, 1, 0, 1, 0, 1, 1],
      [1, 1, 1, 1, 1, 1, 1],
      [1, 0, 1, 1, 1, 0, 1],
      [1, 1, 1, 1, 1, 1, 1],
      [0, 1, 1, 1, 1, 1, 0],
      [0, 1, 1, 1, 1, 1, 0],
    ],
  },
  {
    title: 'Anchor',
    size: 7,
    grid: [
      [0, 0, 1, 1, 1, 0, 0],
      [0, 0, 1, 0, 1, 0, 0],
      [0, 0, 0, 1, 0, 0, 0],
      [0, 1, 1, 1, 1, 1, 0],
      [1, 0, 0, 1, 0, 0, 1],
      [1, 1, 0, 1, 0, 1, 1],
      [0, 1, 1, 1, 1, 1, 0],
    ],
  },
];

function computeClues(line: number[]): number[] {
  const runs: number[] = [];
  let count = 0;
  for (const v of line) {
    if (v === 1) count++;
    else if (count > 0) { runs.push(count); count = 0; }
  }
  if (count > 0) runs.push(count);
  return runs.length ? runs : [0];
}

export const Nonogram: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const [sizeFilter, setSizeFilter] = useState<5 | 7>(5);
  const pool = useMemo(() => NONOGRAM_PUZZLES.filter((p) => p.size === sizeFilter), [sizeFilter]);
  const [puzzleIdx, setPuzzleIdx] = useState(0);
  const puzzle = pool[puzzleIdx % pool.length];
  // 0 = empty, 1 = filled, 2 = X mark
  const [cells, setCells] = useState<number[][]>(() => Array.from({ length: 5 }, () => Array(5).fill(0)));
  const [tool, setTool] = useState<'fill' | 'mark'>('fill');
  const [mistakes, setMistakes] = useState(0);
  const [won, setWon] = useState(false);

  const loadPuzzle = useCallback((s: 5 | 7, idx: number) => {
    setSizeFilter(s);
    setPuzzleIdx(idx);
    setCells(Array.from({ length: s }, () => Array(s).fill(0)));
    setMistakes(0);
    setWon(false);
    soundFX.click();
  }, []);

  const rowClues = useMemo(() => puzzle.grid.map((r) => computeClues(r)), [puzzle]);
  const colClues = useMemo(
    () => Array.from({ length: puzzle.size }, (_, c) => computeClues(puzzle.grid.map((r) => r[c]))),
    [puzzle]
  );

  const interact = (r: number, c: number, forceMark = false) => {
    if (won) return;
    const mode = forceMark ? 'mark' : tool;
    const next = cells.map((row) => [...row]);
    if (mode === 'mark') {
      next[r][c] = next[r][c] === 2 ? 0 : 2;
      soundFX.tick();
    } else {
      if (next[r][c] === 1) {
        next[r][c] = 0;
      } else {
        next[r][c] = 1;
        if (puzzle.grid[r][c] !== 1) {
          setMistakes((m) => m + 1);
          soundFX.error();
        } else {
          soundFX.pop();
        }
      }
    }
    setCells(next);
    const solved = puzzle.grid.every((row, ri) => row.every((val, ci) => (val === 1 ? next[ri][ci] === 1 : next[ri][ci] !== 1)));
    if (solved) {
      setWon(true);
      soundFX.victory();
      const score = Math.max(100, (puzzle.size === 7 ? 700 : 400) - mistakes * 35);
      recordGameResult({ gameId: 'nonogram', mode: puzzle.size === 5 ? '5×5 Mini' : '7×7 Classic', score, unit: 'pts' });
    }
  };

  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-lg mx-auto select-none">
      <div className="flex flex-wrap items-center justify-between w-full gap-2">
        <div className="flex gap-1.5">
          {([5, 7] as const).map((s) => (
            <button
              key={s}
              onClick={() => loadPuzzle(s, 0)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${
                sizeFilter === s ? 'bg-lime-400 text-slate-950 border-lime-400' : 'bg-slate-800 text-slate-300 border-slate-700'
              }`}
            >
              {s === 5 ? '5×5 Mini' : '7×7 Classic'}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setTool('fill')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold ${tool === 'fill' ? 'bg-sky-400 text-slate-950' : 'bg-slate-800 text-slate-300'}`}
          >
            Fill ■
          </button>
          <button
            onClick={() => setTool('mark')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold ${tool === 'mark' ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-300'}`}
          >
            Mark ✕
          </button>
        </div>
      </div>

      <div className="flex items-center gap-4 text-xs text-slate-400">
        <span>Puzzle #{(puzzleIdx % pool.length) + 1} of {pool.length}</span>
        <span>Wrong fills: <strong className="text-rose-400">{mistakes}</strong></span>
        <button onClick={() => loadPuzzle(sizeFilter, (puzzleIdx + 1) % pool.length)} className="text-lime-400 font-bold hover:underline">
          Switch Puzzle →
        </button>
      </div>

      <div className="p-3 rounded-2xl bg-slate-900 border border-slate-800 overflow-x-auto">
        <table className="border-collapse">
          <thead>
            <tr>
              <th />
              {colClues.map((clue, ci) => (
                <th key={ci} className="pb-2 px-1 text-center align-bottom text-xs font-bold text-slate-300 leading-tight">
                  {clue.map((n, k) => <div key={k}>{n}</div>)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {cells.map((row, r) => (
              <tr key={r}>
                <td className="pr-2.5 text-right text-xs font-bold text-slate-300 whitespace-nowrap">
                  {rowClues[r].join(' ')}
                </td>
                {row.map((val, c) => (
                  <td key={c} className="p-0.5">
                    <button
                      type="button"
                      onClick={() => interact(r, c, false)}
                      onContextMenu={(e) => { e.preventDefault(); interact(r, c, true); }}
                      className={`w-9 h-9 sm:w-10 sm:h-10 rounded-md font-extrabold text-sm flex items-center justify-center transition-colors border ${
                        val === 1
                          ? puzzle.grid[r][c] === 1
                            ? 'bg-lime-400 border-lime-300 text-slate-950'
                            : 'bg-rose-500/80 border-rose-400 text-white'
                          : val === 2
                            ? 'bg-slate-950 border-slate-800 text-amber-400'
                            : 'bg-slate-800 border-slate-700 hover:bg-slate-700'
                      }`}
                    >
                      {val === 2 ? '✕' : ''}
                    </button>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {won && (
        <div className="w-full p-4 rounded-xl bg-lime-400/15 border border-lime-400/40 text-center">
          <div className="text-lg font-extrabold text-lime-300 flex items-center justify-center gap-2">
            Revealed: {puzzle.title}!
          </div>
          <button onClick={() => loadPuzzle(sizeFilter, (puzzleIdx + 1) % pool.length)} className="mt-2 px-5 py-2 rounded-lg bg-lime-400 text-slate-950 font-bold text-sm">
            Next Nonogram
          </button>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 6. TOWER OF HANOI (3 to 6 Disks with Optimal Benchmark)
// ============================================================================
const DISK_COLORS = ['bg-lime-400', 'bg-sky-400', 'bg-amber-400', 'bg-rose-400', 'bg-violet-400', 'bg-emerald-400'];

export const TowerOfHanoi: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const [diskCount, setDiskCount] = useState(4);
  const [pegs, setPegs] = useState<number[][]>(() => [Array.from({ length: 4 }, (_, i) => 4 - i), [], []]);
  const [selectedPeg, setSelectedPeg] = useState<number | null>(null);
  const [moves, setMoves] = useState(0);
  const [won, setWon] = useState(false);

  const optimal = Math.pow(2, diskCount) - 1;

  const reset = useCallback((count: number = diskCount) => {
    setDiskCount(count);
    setPegs([Array.from({ length: count }, (_, i) => count - i), [], []]);
    setSelectedPeg(null);
    setMoves(0);
    setWon(false);
    soundFX.click();
  }, [diskCount]);

  const selectPeg = useCallback((pegIdx: number) => {
    if (won) return;
    if (selectedPeg === null) {
      if (pegs[pegIdx].length === 0) return;
      setSelectedPeg(pegIdx);
      soundFX.tick();
      return;
    }
    if (selectedPeg === pegIdx) {
      setSelectedPeg(null);
      return;
    }
    const source = pegs[selectedPeg];
    const target = pegs[pegIdx];
    const moving = source[source.length - 1];
    const topTarget = target[target.length - 1];
    if (topTarget !== undefined && topTarget < moving) {
      soundFX.error();
      setSelectedPeg(null);
      return;
    }
    const next = pegs.map((p) => [...p]);
    next[selectedPeg].pop();
    next[pegIdx].push(moving);
    const nextMoves = moves + 1;
    setPegs(next);
    setMoves(nextMoves);
    setSelectedPeg(null);
    if (next[2].length === diskCount) {
      setWon(true);
      soundFX.victory();
      recordGameResult({
        gameId: 'tower-of-hanoi',
        mode: `${diskCount} Disks (${optimal} min)`,
        score: nextMoves,
        unit: 'moves',
      });
    } else {
      soundFX.pop();
    }
  }, [pegs, selectedPeg, moves, won, diskCount, optimal, recordGameResult]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === '1') selectPeg(0);
      else if (e.key === '2') selectPeg(1);
      else if (e.key === '3') selectPeg(2);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectPeg]);

  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-xl mx-auto select-none">
      <div className="flex flex-wrap items-center justify-between w-full gap-2">
        <div className="flex gap-1.5">
          {[3, 4, 5, 6].map((d) => (
            <button
              key={d}
              onClick={() => reset(d)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${
                diskCount === d ? 'bg-lime-400 text-slate-950 border-lime-400' : 'bg-slate-800 text-slate-300 border-slate-700'
              }`}
            >
              {d} Disks
            </button>
          ))}
        </div>
        <div className="flex items-center gap-4 text-sm font-bold text-slate-300">
          <span>Moves: <strong className="text-lime-400">{moves}</strong> <span className="text-xs text-slate-500">/ {optimal} opt</span></span>
          <button onClick={() => reset()} className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white" aria-label="Reset">
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3 w-full pt-4">
        {pegs.map((stack, pIdx) => {
          const isSel = selectedPeg === pIdx;
          return (
            <button
              key={pIdx}
              type="button"
              onClick={() => selectPeg(pIdx)}
              className={`relative h-56 rounded-2xl border-2 flex flex-col justify-end items-center pb-3 px-2 transition-all ${
                isSel ? 'bg-slate-800/90 border-lime-400' : 'bg-slate-900 border-slate-800 hover:border-slate-600'
              }`}
            >
              <div className="absolute bottom-3 top-6 w-2 rounded-full bg-slate-700" />
              <div className="relative z-10 w-full flex flex-col-reverse items-center gap-1">
                {stack.map((disk, idx) => {
                  const pct = 32 + (disk / diskCount) * 64;
                  const lifted = isSel && idx === stack.length - 1;
                  return (
                    <div
                      key={disk}
                      style={{ width: `${pct}%` }}
                      className={`h-6 rounded-md ${DISK_COLORS[(disk - 1) % DISK_COLORS.length]} text-slate-950 font-extrabold text-xs flex items-center justify-center transition-transform ${
                        lifted ? '-translate-y-3 ring-2 ring-white' : ''
                      }`}
                    >
                      {disk}
                    </div>
                  );
                })}
              </div>
              <div className="relative z-10 mt-2 text-[11px] font-bold text-slate-400">
                Peg {pIdx + 1} {pIdx === 2 ? '(Goal)' : ''}
              </div>
            </button>
          );
        })}
      </div>

      {won && (
        <div className="w-full p-4 rounded-xl bg-lime-400/15 border border-lime-400/40 text-center">
          <div className="text-lg font-extrabold text-lime-300">
            Tower Rebuilt in {moves} moves! {moves === optimal ? 'Perfect Optimal Score!' : `(Optimal: ${optimal})`}
          </div>
          <button onClick={() => reset()} className="mt-2 px-5 py-2 rounded-lg bg-lime-400 text-slate-950 font-bold text-sm">
            Play Again
          </button>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 7. COLOR FLOOD (10x10, 14x14, 18x18 Flood-Fill Puzzle)
// ============================================================================
const FLOOD_COLORS = [
  { bg: 'bg-lime-400', label: '1' },
  { bg: 'bg-sky-400', label: '2' },
  { bg: 'bg-rose-500', label: '3' },
  { bg: 'bg-amber-400', label: '4' },
  { bg: 'bg-violet-500', label: '5' },
  { bg: 'bg-teal-400', label: '6' },
];

const FLOOD_CONFIGS = [
  { label: '10×10 (18 moves)', size: 10, limit: 18 },
  { label: '14×14 (25 moves)', size: 14, limit: 25 },
  { label: '18×18 (32 moves)', size: 18, limit: 32 },
];

function makeFloodGrid(size: number): number[][] {
  return Array.from({ length: size }, () => Array.from({ length: size }, () => Math.floor(Math.random() * 6)));
}

function applyFlood(grid: number[][], newColor: number): number[][] {
  const n = grid.length;
  const oldColor = grid[0][0];
  if (oldColor === newColor) return grid;
  const next = grid.map((r) => [...r]);
  const visited = Array.from({ length: n }, () => Array(n).fill(false));
  const stack: [number, number][] = [[0, 0]];
  visited[0][0] = true;
  while (stack.length) {
    const [r, c] = stack.pop()!;
    next[r][c] = newColor;
    for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
      const nr = r + dr, nc = c + dc;
      if (nr >= 0 && nr < n && nc >= 0 && nc < n && !visited[nr][nc] && next[nr][nc] === oldColor) {
        visited[nr][nc] = true;
        stack.push([nr, nc]);
      }
    }
  }
  return next;
}

export const ColorFlood: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const [cfgIdx, setCfgIdx] = useState(0);
  const cfg = FLOOD_CONFIGS[cfgIdx];
  const [grid, setGrid] = useState<number[][]>(() => makeFloodGrid(10));
  const [moves, setMoves] = useState(0);
  const [status, setStatus] = useState<'playing' | 'won' | 'lost'>('playing');

  const reset = useCallback((idx: number = cfgIdx) => {
    setCfgIdx(idx);
    setGrid(makeFloodGrid(FLOOD_CONFIGS[idx].size));
    setMoves(0);
    setStatus('playing');
    soundFX.click();
  }, [cfgIdx]);

  const pickColor = useCallback((colorIdx: number) => {
    if (status !== 'playing' || grid[0][0] === colorIdx) return;
    const next = applyFlood(grid, colorIdx);
    const nextMoves = moves + 1;
    setGrid(next);
    setMoves(nextMoves);
    const allSame = next.every((row) => row.every((c) => c === colorIdx));
    if (allSame) {
      setStatus('won');
      soundFX.victory();
      recordGameResult({
        gameId: 'color-flood',
        mode: cfg.label,
        score: Math.max(0, cfg.limit - nextMoves),
        unit: 'moves left',
      });
    } else if (nextMoves >= cfg.limit) {
      setStatus('lost');
      soundFX.error();
    } else {
      soundFX.pop();
    }
  }, [status, grid, moves, cfg, recordGameResult]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const num = parseInt(e.key, 10);
      if (num >= 1 && num <= 6) pickColor(num - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pickColor]);

  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-md mx-auto select-none">
      <div className="flex flex-wrap items-center justify-center gap-1.5">
        {FLOOD_CONFIGS.map((c, idx) => (
          <button
            key={c.label}
            onClick={() => reset(idx)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${
              cfgIdx === idx ? 'bg-lime-400 text-slate-950 border-lime-400' : 'bg-slate-800 text-slate-300 border-slate-700'
            }`}
          >
            {c.size}×{c.size}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-4 text-sm font-bold text-slate-300">
        <span>Moves: <strong className={cfg.limit - moves <= 4 ? 'text-rose-400' : 'text-lime-400'}>{moves} / {cfg.limit}</strong></span>
        <button onClick={() => reset()} className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white" aria-label="Reset">
          <RotateCcw className="w-4 h-4" />
        </button>
      </div>

      <div
        className="grid p-1.5 rounded-xl bg-slate-950 border border-slate-800 w-full max-w-[330px] aspect-square overflow-hidden"
        style={{ gridTemplateColumns: `repeat(${cfg.size}, minmax(0, 1fr))` }}
      >
        {grid.map((row, r) =>
          row.map((cIdx, c) => (
            <div key={`${r}-${c}`} className={`${FLOOD_COLORS[cIdx].bg} transition-colors duration-150`} />
          ))
        )}
      </div>

      <div className="grid grid-cols-6 gap-2 w-full max-w-[330px]">
        {FLOOD_COLORS.map((col, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => pickColor(idx)}
            className={`h-11 rounded-xl font-extrabold text-slate-950 ${col.bg} transition-transform active:scale-95 ${
              grid[0][0] === idx ? 'ring-2 ring-white opacity-60' : 'hover:scale-105'
            }`}
          >
            {col.label}
          </button>
        ))}
      </div>

      {status !== 'playing' && (
        <div className={`w-full p-4 rounded-xl border text-center ${status === 'won' ? 'bg-lime-400/15 border-lime-400/40' : 'bg-rose-500/15 border-rose-500/40'}`}>
          <div className="text-lg font-extrabold text-white">
            {status === 'won' ? `Board Unified with ${cfg.limit - moves} moves left!` : 'Out of Moves Try Again!'}
          </div>
          <button onClick={() => reset()} className="mt-2 px-5 py-2 rounded-lg bg-lime-400 text-slate-950 font-bold text-sm">
            New Mosaic
          </button>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 8. WATER SORT (Color Tube Pouring Puzzle with Undo & Restart)
// ============================================================================
const TUBE_COLORS = [
  'bg-lime-400',
  'bg-sky-400',
  'bg-rose-500',
  'bg-amber-400',
  'bg-violet-500',
  'bg-teal-400',
  'bg-orange-400',
  'bg-pink-400',
  'bg-indigo-400',
];

function generateTubes(colorCount: number): number[][] {
  const layers: number[] = [];
  for (let c = 0; c < colorCount; c++) {
    for (let k = 0; k < 4; k++) layers.push(c);
  }
  for (let i = layers.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [layers[i], layers[j]] = [layers[j], layers[i]];
  }
  const tubes: number[][] = [];
  for (let i = 0; i < colorCount; i++) {
    tubes.push(layers.slice(i * 4, i * 4 + 4));
  }
  tubes.push([], []);
  return tubes;
}

function isWaterSolved(tubes: number[][]): boolean {
  return tubes.every((t) => t.length === 0 || (t.length === 4 && t.every((c) => c === t[0])));
}

export const WaterSort: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const [colorCount, setColorCount] = useState<5 | 7 | 9>(5);
  const [tubes, setTubes] = useState<number[][]>(() => generateTubes(5));
  const [history, setHistory] = useState<number[][][]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [level, setLevel] = useState(1);
  const [moves, setMoves] = useState(0);
  const [won, setWon] = useState(false);

  const reset = (colors: 5 | 7 | 9 = colorCount, nextLvl = 1) => {
    setColorCount(colors);
    setTubes(generateTubes(colors));
    setHistory([]);
    setSelected(null);
    setMoves(0);
    setLevel(nextLvl);
    setWon(false);
    soundFX.click();
  };

  const tapTube = (idx: number) => {
    if (won) return;
    if (selected === null) {
      if (tubes[idx].length === 0) return;
      setSelected(idx);
      soundFX.tick();
      return;
    }
    if (selected === idx) {
      setSelected(null);
      return;
    }
    const src = tubes[selected];
    const dst = tubes[idx];
    const topColor = src[src.length - 1];
    if (dst.length >= 4 || (dst.length > 0 && dst[dst.length - 1] !== topColor)) {
      soundFX.error();
      setSelected(null);
      return;
    }
    const next = tubes.map((t) => [...t]);
    setHistory((h) => [...h.slice(-20), tubes.map((t) => [...t])]);
    while (next[selected].length > 0 && next[selected][next[selected].length - 1] === topColor && next[idx].length < 4) {
      next[idx].push(next[selected].pop()!);
    }
    setTubes(next);
    setMoves((m) => m + 1);
    setSelected(null);
    if (isWaterSolved(next)) {
      setWon(true);
      soundFX.victory();
      recordGameResult({
        gameId: 'water-sort',
        mode: colorCount === 5 ? 'Easy (5 Colors)' : colorCount === 7 ? 'Classic (7 Colors)' : 'Master (9 Colors)',
        score: level,
        unit: 'levels',
      });
    } else {
      soundFX.pop();
    }
  };

  const undo = () => {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setTubes(prev);
    setHistory((h) => h.slice(0, -1));
    setSelected(null);
    soundFX.tick();
  };

  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-xl mx-auto select-none">
      <div className="flex flex-wrap items-center justify-between w-full gap-2">
        <div className="flex gap-1.5">
          {([5, 7, 9] as const).map((c) => (
            <button
              key={c}
              onClick={() => reset(c, 1)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${
                colorCount === c ? 'bg-lime-400 text-slate-950 border-lime-400' : 'bg-slate-800 text-slate-300 border-slate-700'
              }`}
            >
              {c} Colors
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2 text-xs font-bold text-slate-300">
          <span>Lvl <strong className="text-lime-400">{level}</strong></span>
          <span>Moves: <strong>{moves}</strong></span>
          <button onClick={undo} disabled={history.length === 0} className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 flex items-center gap-1">
            <Undo2 className="w-3.5 h-3.5" /> Undo
          </button>
          <button onClick={() => reset(colorCount, level)} className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700" aria-label="Restart">
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="flex flex-wrap justify-center gap-4 py-4">
        {tubes.map((tube, idx) => {
          const isSel = selected === idx;
          const completed = tube.length === 4 && tube.every((c) => c === tube[0]);
          return (
            <button
              key={idx}
              type="button"
              onClick={() => tapTube(idx)}
              className={`w-14 h-40 rounded-b-2xl rounded-t-md border-2 p-1 flex flex-col-reverse gap-1 transition-all ${
                isSel
                  ? '-translate-y-3 border-lime-400 bg-slate-800/80 shadow-lg shadow-lime-400/20'
                  : completed
                    ? 'border-emerald-400/60 bg-slate-900/90'
                    : 'border-slate-600 bg-slate-900/80 hover:border-slate-400'
              }`}
            >
              {tube.map((colorIdx, li) => (
                <div key={li} className={`w-full h-8 rounded-sm ${TUBE_COLORS[colorIdx % TUBE_COLORS.length]}`} />
              ))}
            </button>
          );
        })}
      </div>

      {won && (
        <div className="w-full p-4 rounded-xl bg-lime-400/15 border border-lime-400/40 text-center">
          <div className="text-lg font-extrabold text-lime-300">Level {level} Sorted in {moves} moves!</div>
          <button onClick={() => reset(colorCount, level + 1)} className="mt-2 px-5 py-2 rounded-lg bg-lime-400 text-slate-950 font-bold text-sm">
            Next Level ({level + 1})
          </button>
        </div>
      )}
    </div>
  );
};
