import React, { useCallback, useEffect, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { usePlatform } from '../../context/PlatformContext';
import { soundFX } from '../../lib/audio/sound';

type Cell = 'X' | 'O' | null;
type Opponent = 'ai-easy' | 'ai-medium' | 'ai-hard' | 'pvp';
type BoardSize = 3 | 4;

function getWinningLines(size: BoardSize): number[][] {
  const lines: number[][] = [];
  for (let r = 0; r < size; r++) {
    lines.push(Array.from({ length: size }, (_, c) => r * size + c));
  }
  for (let c = 0; c < size; c++) {
    lines.push(Array.from({ length: size }, (_, r) => r * size + c));
  }
  lines.push(Array.from({ length: size }, (_, i) => i * size + i));
  lines.push(Array.from({ length: size }, (_, i) => i * size + (size - 1 - i)));
  return lines;
}

function checkWinner(board: Cell[], size: BoardSize): { winner: Cell; line: number[] | null } {
  for (const line of getWinningLines(size)) {
    const first = board[line[0]];
    if (first && line.every((idx) => board[idx] === first)) {
      return { winner: first, line };
    }
  }
  return { winner: null, line: null };
}

function minimax3x3(board: Cell[], isMax: boolean, depth: number): number {
  const { winner } = checkWinner(board, 3);
  if (winner === 'O') return 10 - depth;
  if (winner === 'X') return depth - 10;
  if (board.every(Boolean)) return 0;

  if (isMax) {
    let best = -Infinity;
    for (let i = 0; i < 9; i++) {
      if (!board[i]) {
        board[i] = 'O';
        best = Math.max(best, minimax3x3(board, false, depth + 1));
        board[i] = null;
      }
    }
    return best;
  }
  let best = Infinity;
  for (let i = 0; i < 9; i++) {
    if (!board[i]) {
      board[i] = 'X';
      best = Math.min(best, minimax3x3(board, true, depth + 1));
      board[i] = null;
    }
  }
  return best;
}

function pickAiMove(board: Cell[], size: BoardSize, level: 'ai-easy' | 'ai-medium' | 'ai-hard'): number {
  const empty = board.map((v, i) => (v === null ? i : -1)).filter((i) => i !== -1);
  if (empty.length === 0) return -1;

  if (level === 'ai-easy') {
    return empty[Math.floor(Math.random() * empty.length)];
  }

  // Immediate win or block check
  for (const mark of ['O', 'X'] as const) {
    for (const idx of empty) {
      const test = [...board];
      test[idx] = mark;
      if (checkWinner(test, size).winner === mark) return idx;
    }
  }

  if (level === 'ai-medium' || size === 4) {
    const centers = size === 3 ? [4] : [5, 6, 9, 10];
    const openCenter = centers.find((c) => board[c] === null);
    if (openCenter !== undefined) return openCenter;
    return empty[Math.floor(Math.random() * empty.length)];
  }

  // Unbeatable 3x3 Minimax
  let bestScore = -Infinity;
  let bestMove = empty[0];
  for (const idx of empty) {
    const test = [...board];
    test[idx] = 'O';
    const score = minimax3x3(test, false, 0);
    if (score > bestScore) {
      bestScore = score;
      bestMove = idx;
    }
  }
  return bestMove;
}

export const TicTacToe: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const [size, setSize] = useState<BoardSize>(3);
  const [opponent, setOpponent] = useState<Opponent>('ai-medium');
  const [board, setBoard] = useState<Cell[]>(() => Array(9).fill(null));
  const [turn, setTurn] = useState<'X' | 'O'>('X');
  const [scores, setScores] = useState({ x: 0, o: 0, draws: 0 });
  const [thinking, setThinking] = useState(false);

  const { winner, line: winLine } = checkWinner(board, size);
  const isDraw = !winner && board.every(Boolean);
  const finished = Boolean(winner || isDraw);

  const resetRound = useCallback(
    (nextSize = size, nextOpp = opponent) => {
      setSize(nextSize);
      setOpponent(nextOpp);
      setBoard(Array(nextSize * nextSize).fill(null));
      setTurn('X');
      setThinking(false);
    },
    [size, opponent]
  );

  const applyMove = useCallback(
    (idx: number, mark: 'X' | 'O', currentBoard: Cell[]) => {
      const next = [...currentBoard];
      next[idx] = mark;
      setBoard(next);
      soundFX.click();

      const res = checkWinner(next, size);
      if (res.winner) {
        soundFX.victory();
        setScores((prev) => {
          const updated = {
            ...prev,
            x: res.winner === 'X' ? prev.x + 1 : prev.x,
            o: res.winner === 'O' ? prev.o + 1 : prev.o,
          };
          if (res.winner === 'X') {
            recordGameResult({
              gameId: 'tic-tac-toe',
              mode: `${size}x${size} ${opponent}`,
              score: updated.x,
              unit: 'wins',
            });
          }
          return updated;
        });
      } else if (next.every(Boolean)) {
        setScores((prev) => ({ ...prev, draws: prev.draws + 1 }));
      } else {
        setTurn(mark === 'X' ? 'O' : 'X');
      }
    },
    [size, opponent, recordGameResult]
  );

  // Computer turn
  useEffect(() => {
    if (opponent === 'pvp' || turn !== 'O' || finished) return;
    setThinking(true);
    const t = window.setTimeout(() => {
      const move = pickAiMove(board, size, opponent);
      setThinking(false);
      if (move !== -1) applyMove(move, 'O', board);
    }, 420);
    return () => window.clearTimeout(t);
  }, [opponent, turn, finished, board, size, applyMove]);

  const handleCellClick = (idx: number) => {
    if (finished || board[idx] || thinking) return;
    if (opponent !== 'pvp' && turn === 'O') return;
    applyMove(idx, turn, board);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
        <div className="flex flex-wrap gap-1 rounded-lg bg-[var(--bg-elevated)] p-1">
          {[
            { id: 'ai-easy', label: 'AI Easy' },
            { id: 'ai-medium', label: 'AI Medium' },
            { id: 'ai-hard', label: 'AI Unbeatable' },
            { id: 'pvp', label: '2 Players' },
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => resetRound(size, m.id as Opponent)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
                opponent === m.id
                  ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="flex gap-1 rounded-lg bg-[var(--bg-elevated)] p-1">
          {([3, 4] as BoardSize[]).map((sz) => (
            <button
              key={sz}
              type="button"
              onClick={() => resetRound(sz, opponent)}
              className={`rounded-md px-3 py-1 font-mono text-xs font-medium ${
                size === sz ? 'bg-[var(--bg-surface)] text-[var(--accent)]' : 'text-[var(--text-muted)]'
              }`}
            >
              {sz}×{sz}
            </button>
          ))}
        </div>
      </div>

      {/* Score Strip */}
      <div className="grid grid-cols-3 gap-3 text-center">
        <div className="rounded-xl bg-[var(--bg-elevated)] p-3">
          <p className="text-xs text-[var(--text-muted)]">{opponent === 'pvp' ? 'Player X' : 'You (X)'}</p>
          <p className="font-mono text-2xl font-bold tabular-nums text-[var(--accent)]">{scores.x}</p>
        </div>
        <div className="rounded-xl bg-[var(--bg-elevated)] p-3">
          <p className="text-xs text-[var(--text-muted)]">Draws</p>
          <p className="font-mono text-2xl font-bold tabular-nums text-[var(--text-secondary)]">{scores.draws}</p>
        </div>
        <div className="rounded-xl bg-[var(--bg-elevated)] p-3">
          <p className="text-xs text-[var(--text-muted)]">{opponent === 'pvp' ? 'Player O' : 'Computer (O)'}</p>
          <p className="font-mono text-2xl font-bold tabular-nums text-[#38BDF8]">{scores.o}</p>
        </div>
      </div>

      {/* Status + Board */}
      <div className="flex flex-col items-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-main)] p-6">
        <p className="mb-4 text-sm font-medium text-[var(--text-secondary)]">
          {winner
            ? `${winner === 'X' ? (opponent === 'pvp' ? 'Player X' : 'You') : opponent === 'pvp' ? 'Player O' : 'Computer'} won this round!`
            : isDraw
            ? 'Round ended in a Draw'
            : thinking
            ? 'Computer is thinking...'
            : `Turn: ${turn === 'X' ? (opponent === 'pvp' ? 'Player X' : 'Your Turn (X)') : 'Player O'}`}
        </p>

        <div
          style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
          className="grid w-full max-w-[340px] gap-2.5"
        >
          {board.map((cell, idx) => {
            const isWinCell = winLine?.includes(idx);
            return (
              <button
                key={idx}
                type="button"
                onClick={() => handleCellClick(idx)}
                aria-label={`Square ${idx + 1}: ${cell ?? 'empty'}`}
                className={`flex aspect-square items-center justify-center rounded-xl border-2 font-display text-4xl font-bold transition-colors touch-manipulation ${
                  isWinCell
                    ? 'border-[var(--accent)] bg-[var(--accent)]/20'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]'
                } ${cell === 'X' ? 'text-[var(--accent)]' : 'text-[#38BDF8]'}`}
              >
                {cell}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => resetRound(size, opponent)}
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[var(--accent)] px-5 py-2 text-sm font-semibold text-[var(--accent-fg)]"
        >
          <RotateCcw className="h-4 w-4" />
          New Round
        </button>
      </div>
    </div>
  );
};

export default TicTacToe;
