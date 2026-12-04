import React, { useCallback, useEffect, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { usePlatform } from '../../context/PlatformContext';
import { soundFX } from '../../lib/audio/sound';

const ROWS = 6;
const COLS = 7;
type Player = 1 | 2; // 1 = Lime (You / P1), 2 = Amber (AI / P2)
type Mode = 'ai-easy' | 'ai-medium' | 'ai-hard' | 'pvp';

function emptyBoard(): number[][] {
  return Array.from({ length: ROWS }, () => Array(COLS).fill(0));
}

function getDropRow(board: number[][], col: number): number {
  for (let r = ROWS - 1; r >= 0; r--) {
    if (board[r][col] === 0) return r;
  }
  return -1;
}

function findWin(board: number[][]): { winner: Player | 0; cells: [number, number][] } {
  const dirs: [number, number][] = [
    [0, 1],
    [1, 0],
    [1, 1],
    [1, -1],
  ];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const p = board[r][c];
      if (!p) continue;
      for (const [dr, dc] of dirs) {
        const line: [number, number][] = [[r, c]];
        for (let k = 1; k < 4; k++) {
          const nr = r + dr * k;
          const nc = c + dc * k;
          if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && board[nr][nc] === p) {
            line.push([nr, nc]);
          } else break;
        }
        if (line.length === 4) return { winner: p as Player, cells: line };
      }
    }
  }
  return { winner: 0, cells: [] };
}

function evaluateBoard(board: number[][]): number {
  let score = 0;
  // Center column control
  for (let r = 0; r < ROWS; r++) {
    if (board[r][3] === 2) score += 4;
    if (board[r][3] === 1) score -= 3;
  }
  const scoreWindow = (w: number[]) => {
    const ai = w.filter((x) => x === 2).length;
    const hu = w.filter((x) => x === 1).length;
    const empty = w.filter((x) => x === 0).length;
    if (ai === 4) return 1000;
    if (ai === 3 && empty === 1) return 14;
    if (ai === 2 && empty === 2) return 4;
    if (hu === 3 && empty === 1) return -18;
    return 0;
  };
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c <= COLS - 4; c++) {
      score += scoreWindow([board[r][c], board[r][c + 1], board[r][c + 2], board[r][c + 3]]);
    }
  }
  for (let c = 0; c < COLS; c++) {
    for (let r = 0; r <= ROWS - 4; r++) {
      score += scoreWindow([board[r][c], board[r + 1][c], board[r + 2][c], board[r + 3][c]]);
    }
  }
  for (let r = 0; r <= ROWS - 4; r++) {
    for (let c = 0; c <= COLS - 4; c++) {
      score += scoreWindow([board[r][c], board[r + 1][c + 1], board[r + 2][c + 2], board[r + 3][c + 3]]);
      score += scoreWindow([board[r + 3][c], board[r + 2][c + 1], board[r + 1][c + 2], board[r][c + 3]]);
    }
  }
  return score;
}

function minimaxC4(
  board: number[][],
  depth: number,
  alpha: number,
  beta: number,
  maximizing: boolean
): { col: number; score: number } {
  const validCols = [3, 2, 4, 1, 5, 0, 6].filter((c) => getDropRow(board, c) !== -1);
  const { winner } = findWin(board);
  if (winner === 2) return { col: -1, score: 100000 + depth };
  if (winner === 1) return { col: -1, score: -100000 - depth };
  if (validCols.length === 0) return { col: -1, score: 0 };
  if (depth === 0) return { col: -1, score: evaluateBoard(board) };

  if (maximizing) {
    let bestScore = -Infinity;
    let bestCol = validCols[0];
    for (const col of validCols) {
      const r = getDropRow(board, col);
      board[r][col] = 2;
      const val = minimaxC4(board, depth - 1, alpha, beta, false).score;
      board[r][col] = 0;
      if (val > bestScore) {
        bestScore = val;
        bestCol = col;
      }
      alpha = Math.max(alpha, val);
      if (alpha >= beta) break;
    }
    return { col: bestCol, score: bestScore };
  } else {
    let bestScore = Infinity;
    let bestCol = validCols[0];
    for (const col of validCols) {
      const r = getDropRow(board, col);
      board[r][col] = 1;
      const val = minimaxC4(board, depth - 1, alpha, beta, true).score;
      board[r][col] = 0;
      if (val < bestScore) {
        bestScore = val;
        bestCol = col;
      }
      beta = Math.min(beta, val);
      if (alpha >= beta) break;
    }
    return { col: bestCol, score: bestScore };
  }
}

export const ConnectFour: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const [mode, setMode] = useState<Mode>('ai-medium');
  const [board, setBoard] = useState<number[][]>(() => emptyBoard());
  const [turn, setTurn] = useState<Player>(1);
  const [hoverCol, setHoverCol] = useState<number | null>(null);
  const [scores, setScores] = useState({ p1: 0, p2: 0 });
  const [thinking, setThinking] = useState(false);

  const { winner, cells: winCells } = findWin(board);
  const isDraw = !winner && board[0].every((v) => v !== 0);
  const finished = Boolean(winner || isDraw);

  const reset = useCallback(
    (nextMode = mode) => {
      setMode(nextMode);
      setBoard(emptyBoard());
      setTurn(1);
      setThinking(false);
    },
    [mode]
  );

  const dropInCol = useCallback(
    (col: number, player: Player, currentBoard: number[][]) => {
      const r = getDropRow(currentBoard, col);
      if (r === -1) return;
      const next = currentBoard.map((row) => [...row]);
      next[r][col] = player;
      setBoard(next);
      soundFX.pop();

      const res = findWin(next);
      if (res.winner) {
        soundFX.victory();
        setScores((prev) => {
          const updated = {
            p1: res.winner === 1 ? prev.p1 + 1 : prev.p1,
            p2: res.winner === 2 ? prev.p2 + 1 : prev.p2,
          };
          if (res.winner === 1) {
            recordGameResult({ gameId: 'connect-four', mode, score: updated.p1, unit: 'wins' });
          }
          return updated;
        });
      } else {
        setTurn(player === 1 ? 2 : 1);
      }
    },
    [mode, recordGameResult]
  );

  // Computer move
  useEffect(() => {
    if (mode === 'pvp' || turn !== 2 || finished) return;
    setThinking(true);
    const t = window.setTimeout(() => {
      const validCols = [0, 1, 2, 3, 4, 5, 6].filter((c) => getDropRow(board, c) !== -1);
      let chosen = validCols[0];
      if (mode === 'ai-easy') {
        chosen = validCols[Math.floor(Math.random() * validCols.length)];
      } else {
        const clone = board.map((r) => [...r]);
        const depth = mode === 'ai-medium' ? 2 : 4;
        chosen = minimaxC4(clone, depth, -Infinity, Infinity, true).col;
      }
      setThinking(false);
      if (chosen !== -1) dropInCol(chosen, 2, board);
    }, 420);
    return () => window.clearTimeout(t);
  }, [mode, turn, finished, board, dropInCol]);

  // Keys 1-7 support
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (finished || thinking || (mode !== 'pvp' && turn === 2)) return;
      const col = parseInt(e.key, 10) - 1;
      if (col >= 0 && col < COLS) dropInCol(col, turn, board);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [finished, thinking, mode, turn, board, dropInCol]);

  const winSet = new Set(winCells.map(([r, c]) => `${r},${c}`));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
        <div className="flex flex-wrap gap-1 rounded-lg bg-[var(--bg-elevated)] p-1">
          {[
            { id: 'ai-easy', label: 'AI Easy' },
            { id: 'ai-medium', label: 'AI Medium' },
            { id: 'ai-hard', label: 'AI Hard' },
            { id: 'pvp', label: '2 Players' },
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => reset(m.id as Mode)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium ${
                mode === m.id
                  ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-5 font-mono text-sm tabular-nums">
          <span>{mode === 'pvp' ? 'P1' : 'You'}: <strong className="text-[var(--accent)]">{scores.p1}</strong></span>
          <span>{mode === 'pvp' ? 'P2' : 'AI'}: <strong className="text-[#F59E0B]">{scores.p2}</strong></span>
          {(winner !== 0 || isDraw) && (
            <button
              type="button"
              onClick={() => reset(mode)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3 py-1.5 font-sans text-xs font-semibold text-[var(--accent-fg)]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Play Again
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-col items-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-main)] p-4 sm:p-6">
        <p className="mb-4 text-sm font-medium text-[var(--text-secondary)]">
          {winner === 1
            ? `${mode === 'pvp' ? 'Player 1 (Lime)' : 'You'} connected four and won!`
            : winner === 2
            ? `${mode === 'pvp' ? 'Player 2 (Amber)' : 'Computer AI'} connected four!`
            : isDraw
            ? 'Board full Draw!'
            : thinking
            ? 'Computer AI is choosing a column...'
            : `Turn: ${turn === 1 ? (mode === 'pvp' ? 'Player 1 (Lime)' : 'Your Turn (Lime)') : 'Player 2 (Amber)'}`}
        </p>

        <div className="w-full max-w-[440px] rounded-2xl border border-[var(--border-strong)] bg-[#151E2F] p-2.5 sm:p-3">
          {/* Column drop triggers */}
          <div className="mb-2 grid grid-cols-7 gap-1.5">
            {Array.from({ length: COLS }).map((_, col) => (
              <button
                key={col}
                type="button"
                disabled={finished || thinking || getDropRow(board, col) === -1 || (mode !== 'pvp' && turn === 2)}
                onMouseEnter={() => setHoverCol(col)}
                onMouseLeave={() => setHoverCol(null)}
                onClick={() => dropInCol(col, turn, board)}
                aria-label={`Drop disc in column ${col + 1}`}
                className="flex h-8 items-center justify-center rounded-lg bg-[#1E293B] font-mono text-xs font-semibold text-slate-300 hover:bg-[#334155] disabled:opacity-30"
              >
                {col + 1}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
            {board.map((row, r) =>
              row.map((val, c) => {
                const isWin = winSet.has(`${r},${c}`);
                const isHoveredCol = hoverCol === c && !finished;
                return (
                  <button
                    key={`${r}-${c}`}
                    type="button"
                    onClick={() => {
                      if (!finished && !thinking && (mode === 'pvp' || turn === 1)) {
                        dropInCol(c, turn, board);
                      }
                    }}
                    aria-label={`Column ${c + 1} Row ${r + 1}`}
                    className={`aspect-square rounded-full border-2 transition-all duration-150 ${
                      val === 1
                        ? 'border-[#BEF264] bg-[#A3E635]'
                        : val === 2
                        ? 'border-[#FDE047] bg-[#F59E0B]'
                        : isHoveredCol
                        ? 'border-slate-600 bg-[#0D1321]/80'
                        : 'border-[#243247] bg-[#0D1321]'
                    } ${isWin ? 'ring-4 ring-white scale-105' : ''}`}
                  />
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ConnectFour;
