import React, { useCallback, useEffect, useState } from 'react';
import { Bomb, Flag, Pickaxe, RotateCcw } from 'lucide-react';
import { usePlatform } from '../../context/PlatformContext';
import { soundFX } from '../../lib/audio/sound';

type Difficulty = 'Beginner' | 'Intermediate' | 'Expert';

interface Config {
  rows: number;
  cols: number;
  mines: number;
}

const CONFIGS: Record<Difficulty, Config> = {
  Beginner: { rows: 9, cols: 9, mines: 10 },
  Intermediate: { rows: 14, cols: 14, mines: 30 },
  Expert: { rows: 16, cols: 20, mines: 60 },
};

interface Cell {
  mine: boolean;
  revealed: boolean;
  flagged: boolean;
  adjacent: number;
}

function createEmptyGrid(rows: number, cols: number): Cell[][] {
  return Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => ({
      mine: false,
      revealed: false,
      flagged: false,
      adjacent: 0,
    }))
  );
}

function getNeighbors(r: number, c: number, rows: number, cols: number): [number, number][] {
  const out: [number, number][] = [];
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) out.push([nr, nc]);
    }
  }
  return out;
}

function populateMines(grid: Cell[][], safeR: number, safeC: number, mineCount: number): Cell[][] {
  const rows = grid.length;
  const cols = grid[0].length;
  const next = grid.map((row) => row.map((cell) => ({ ...cell })));
  const safeSet = new Set<string>([`${safeR},${safeC}`]);
  getNeighbors(safeR, safeC, rows, cols).forEach(([nr, nc]) => safeSet.add(`${nr},${nc}`));

  const candidates: [number, number][] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (!safeSet.has(`${r},${c}`)) candidates.push([r, c]);
    }
  }
  for (let i = candidates.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
  }
  candidates.slice(0, mineCount).forEach(([r, c]) => {
    next[r][c].mine = true;
  });

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (!next[r][c].mine) {
        next[r][c].adjacent = getNeighbors(r, c, rows, cols).filter(([nr, nc]) => next[nr][nc].mine).length;
      }
    }
  }
  return next;
}

function floodReveal(grid: Cell[][], startR: number, startC: number): Cell[][] {
  const rows = grid.length;
  const cols = grid[0].length;
  const next = grid.map((row) => row.map((cell) => ({ ...cell })));
  const stack: [number, number][] = [[startR, startC]];

  while (stack.length > 0) {
    const [r, c] = stack.pop()!;
    const cell = next[r][c];
    if (cell.revealed || cell.flagged) continue;
    cell.revealed = true;
    if (cell.adjacent === 0 && !cell.mine) {
      getNeighbors(r, c, rows, cols).forEach(([nr, nc]) => {
        if (!next[nr][nc].revealed && !next[nr][nc].flagged) {
          stack.push([nr, nc]);
        }
      });
    }
  }
  return next;
}

const NUMBER_COLORS: Record<number, string> = {
  1: 'text-[#38BDF8]',
  2: 'text-[#22C55E]',
  3: 'text-[#EF4444]',
  4: 'text-[#818CF8]',
  5: 'text-[#F59E0B]',
  6: 'text-[#14B8A6]',
  7: 'text-[#E879F9]',
  8: 'text-[var(--text-primary)]',
};

export const Minesweeper: React.FC = () => {
  const { recordGameResult, getBestScore } = usePlatform();
  const [difficulty, setDifficulty] = useState<Difficulty>('Beginner');
  const [grid, setGrid] = useState<Cell[][]>(() => createEmptyGrid(9, 9));
  const [status, setStatus] = useState<'idle' | 'playing' | 'won' | 'lost'>('idle');
  const [seconds, setSeconds] = useState(0);
  const [flagMode, setFlagMode] = useState(false);

  const cfg = CONFIGS[difficulty];
  const best = getBestScore('minesweeper', difficulty);

  const reset = useCallback(
    (nextDiff = difficulty) => {
      const c = CONFIGS[nextDiff];
      setDifficulty(nextDiff);
      setGrid(createEmptyGrid(c.rows, c.cols));
      setStatus('idle');
      setSeconds(0);
      setFlagMode(false);
    },
    [difficulty]
  );

  useEffect(() => {
    if (status !== 'playing') return;
    const t = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(t);
  }, [status]);

  const checkWin = (board: Cell[][]): boolean => {
    for (const row of board) {
      for (const cell of row) {
        if (!cell.mine && !cell.revealed) return false;
      }
    }
    return true;
  };

  const revealCell = (r: number, c: number) => {
    if (status === 'won' || status === 'lost') return;

    let current = grid;
    if (status === 'idle') {
      current = populateMines(grid, r, c, cfg.mines);
      setStatus('playing');
    }

    const cell = current[r][c];
    if (cell.flagged) return;

    // Chord reveal when clicking an already revealed numbered cell
    if (cell.revealed && cell.adjacent > 0) {
      const neighbors = getNeighbors(r, c, cfg.rows, cfg.cols);
      const flaggedCount = neighbors.filter(([nr, nc]) => current[nr][nc].flagged).length;
      if (flaggedCount === cell.adjacent) {
        let next = current;
        let hitMine = false;
        for (const [nr, nc] of neighbors) {
          if (!next[nr][nc].revealed && !next[nr][nc].flagged) {
            if (next[nr][nc].mine) {
              hitMine = true;
            } else {
              next = floodReveal(next, nr, nc);
            }
          }
        }
        if (hitMine) {
          soundFX.error();
          setGrid(next.map((row) => row.map((cl) => (cl.mine ? { ...cl, revealed: true } : cl))));
          setStatus('lost');
          return;
        }
        soundFX.tick();
        setGrid(next);
        if (checkWin(next)) {
          setStatus('won');
          soundFX.victory();
          recordGameResult({ gameId: 'minesweeper', mode: difficulty, score: Math.max(1, seconds), unit: 'sec' });
        }
      }
      return;
    }

    if (cell.revealed) return;

    if (cell.mine) {
      soundFX.error();
      setGrid(current.map((row) => row.map((cl) => (cl.mine ? { ...cl, revealed: true } : cl))));
      setStatus('lost');
      return;
    }

    soundFX.tick();
    const next = floodReveal(current, r, c);
    setGrid(next);

    if (checkWin(next)) {
      setStatus('won');
      soundFX.victory();
      recordGameResult({
        gameId: 'minesweeper',
        mode: difficulty,
        score: Math.max(1, seconds),
        unit: 'sec',
      });
    }
  };

  const toggleFlag = (r: number, c: number) => {
    if (status === 'won' || status === 'lost') return;
    if (grid[r][c].revealed) return;
    soundFX.click();
    setGrid((prev) =>
      prev.map((row, ri) =>
        row.map((cell, ci) => (ri === r && ci === c ? { ...cell, flagged: !cell.flagged } : cell))
      )
    );
  };

  const flaggedTotal = grid.flat().filter((c) => c.flagged).length;
  const minesRemaining = cfg.mines - flaggedTotal;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
        <div className="flex flex-wrap gap-1 rounded-lg bg-[var(--bg-elevated)] p-1">
          {(['Beginner', 'Intermediate', 'Expert'] as Difficulty[]).map((d) => (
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

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setFlagMode((f) => !f)}
            aria-pressed={flagMode}
            className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold ${
              flagMode
                ? 'border-[var(--status-error)] bg-[var(--status-error)]/15 text-[var(--status-error)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)]'
            }`}
          >
            {flagMode ? <Flag className="h-3.5 w-3.5" /> : <Pickaxe className="h-3.5 w-3.5" />}
            {flagMode ? 'Tap Mode: Flag' : 'Tap Mode: Reveal'}
          </button>

          <button
            type="button"
            onClick={() => reset(difficulty)}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 text-xs font-semibold text-[var(--accent-fg)]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            New Board
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 font-mono text-sm tabular-nums">
        <span>Mines Left: <strong className="text-[var(--accent)]">{minesRemaining}</strong></span>
        <span>Time: <strong>{seconds}s</strong></span>
        <span>Best ({difficulty}): <strong className="text-[var(--text-secondary)]">{best ? `${best.score}s` : ''}</strong></span>
      </div>

      {status === 'won' && (
        <div className="rounded-xl border border-[var(--status-success)] bg-[var(--status-success)]/15 px-4 py-3 text-center text-sm font-semibold text-[var(--status-success)]">
          Board Cleared in {seconds} seconds!
        </div>
      )}
      {status === 'lost' && (
        <div className="rounded-xl border border-[var(--status-error)] bg-[var(--status-error)]/15 px-4 py-3 text-center text-sm font-semibold text-[var(--status-error)]">
          You uncovered a mine. Click New Board to try again.
        </div>
      )}

      <div className="overflow-x-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-main)] p-3 sm:p-4">
        <div
          style={{ gridTemplateColumns: `repeat(${cfg.cols}, minmax(26px, 34px))` }}
          className="mx-auto grid w-fit gap-1 select-none"
        >
          {grid.map((row, r) =>
            row.map((cell, c) => (
              <button
                key={`${r}-${c}`}
                type="button"
                onClick={() => (flagMode ? toggleFlag(r, c) : revealCell(r, c))}
                onContextMenu={(e) => {
                  e.preventDefault();
                  toggleFlag(r, c);
                }}
                aria-label={`Row ${r + 1} Column ${c + 1}`}
                className={`flex aspect-square items-center justify-center rounded-md border font-mono text-sm font-bold transition-colors touch-manipulation ${
                  cell.revealed
                    ? cell.mine
                      ? 'border-[var(--status-error)] bg-[var(--status-error)]/25 text-[var(--status-error)]'
                      : 'border-[var(--border-subtle)]/50 bg-[var(--bg-main)]'
                    : 'border-[var(--border-strong)] bg-[var(--bg-elevated)] hover:border-[var(--accent)]/70'
                }`}
              >
                {cell.revealed ? (
                  cell.mine ? (
                    <Bomb className="h-4 w-4" aria-hidden="true" />
                  ) : cell.adjacent > 0 ? (
                    <span className={NUMBER_COLORS[cell.adjacent]}>{cell.adjacent}</span>
                  ) : null
                ) : cell.flagged ? (
                  <Flag className="h-3.5 w-3.5 text-[var(--status-error)]" aria-hidden="true" />
                ) : null}
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default Minesweeper;
