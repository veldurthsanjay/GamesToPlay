import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { usePlatform } from '../../context/PlatformContext';
import { soundFX } from '../../lib/audio/sound';
import { createDailyRng, createSeededRng, parseChallengeParams } from '../../lib/daily/seed';

// ============================================================================
// 1. VERBAL MEMORY
// ============================================================================
const VERBAL_BANK = [
  'lantern', 'compass', 'glacier', 'velvet', 'harbor', 'canyon', 'prism', 'orchard',
  'quartz', 'nebula', 'meadow', 'anchor', 'breeze', 'cipher', 'falcon', 'garnet',
  'horizon', 'island', 'jasmine', 'kinetic', 'lagoon', 'marble', 'nectar', 'oasis',
  'pebble', 'quiver', 'ripple', 'summit', 'timber', 'umbra', 'valley', 'whisper',
  'zenith', 'amber', 'beacon', 'cobalt', 'delta', 'ember', 'fjord', 'grove',
  'hearth', 'indigo', 'jigsaw', 'kelvin', 'linden', 'mosaic', 'nomad', 'opal',
  'palace', 'quartzite', 'raven', 'saffron', 'thistle', 'utopia', 'vortex', 'willow',
  'yarrow', 'zephyr', 'acorn', 'basalt', 'cedar', 'drizzle', 'echo', 'fossil',
  'geyser', 'halcyon', 'ivory', 'juniper', 'kestrel', 'luster', 'monarch', 'nautilus',
  'obsidian', 'parchment', 'quasar', 'redwood', 'solstice', 'tundra', 'veranda', 'wisteria',
];

export const VerbalMemory: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const [phase, setPhase] = useState<'ready' | 'playing' | 'over'>('ready');
  const [seen, setSeen] = useState<string[]>([]);
  const [currentWord, setCurrentWord] = useState('');
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);

  const pickNextWord = useCallback((seenList: string[], lastWord: string) => {
    const shouldRepeat = seenList.length >= 2 && Math.random() < 0.46;
    if (shouldRepeat) {
      const candidates = seenList.filter((w) => w !== lastWord);
      return candidates[Math.floor(Math.random() * candidates.length)] || seenList[0];
    }
    const fresh = VERBAL_BANK.filter((w) => !seenList.includes(w));
    if (fresh.length === 0) return seenList[Math.floor(Math.random() * seenList.length)];
    return fresh[Math.floor(Math.random() * fresh.length)];
  }, []);

  const start = () => {
    const first = VERBAL_BANK[Math.floor(Math.random() * VERBAL_BANK.length)];
    setSeen([]);
    setCurrentWord(first);
    setScore(0);
    setLives(3);
    setPhase('playing');
    soundFX.click();
  };

  const answer = useCallback(
    (choice: 'seen' | 'new') => {
      if (phase !== 'playing') return;
      const alreadySeen = seen.includes(currentWord);
      const correct = (choice === 'seen' && alreadySeen) || (choice === 'new' && !alreadySeen);
      const nextSeen = alreadySeen ? seen : [...seen, currentWord];
      setSeen(nextSeen);

      if (correct) {
        soundFX.pop();
        setScore((s) => s + 1);
        setCurrentWord(pickNextWord(nextSeen, currentWord));
      } else {
        soundFX.error();
        const nextLives = lives - 1;
        setLives(nextLives);
        if (nextLives <= 0) {
          setPhase('over');
          recordGameResult({ gameId: 'verbal-memory', mode: 'Standard', score, unit: 'pts' });
        } else {
          setCurrentWord(pickNextWord(nextSeen, currentWord));
        }
      }
    },
    [phase, seen, currentWord, lives, score, pickNextWord, recordGameResult]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (phase !== 'playing') return;
      if (e.key.toLowerCase() === 's') answer('seen');
      if (e.key.toLowerCase() === 'n') answer('new');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, answer]);

  return (
    <div className="mx-auto max-w-xl space-y-6 py-4 text-center">
      {phase === 'ready' ? (
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] p-8">
          <p className="text-sm text-[var(--text-secondary)]">
            Words appear one by one. Tap <strong>SEEN</strong> if a word appeared earlier this run, or <strong>NEW</strong> if it is brand new.
          </p>
          <button
            type="button"
            onClick={start}
            className="mt-5 rounded-xl bg-[var(--accent)] px-6 py-3 font-display text-base font-bold text-[var(--accent-fg)]"
          >
            Start Verbal Memory
          </button>
        </div>
      ) : phase === 'over' ? (
        <div className="rounded-xl border border-[var(--accent)]/50 bg-[var(--bg-main)] p-8">
          <p className="text-xs uppercase tracking-wider text-[var(--text-muted)]">Run Complete</p>
          <p className="mt-2 font-mono text-4xl font-bold text-[var(--accent)]">{score} words</p>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">Unique words held in memory: {seen.length}</p>
          <button
            type="button"
            onClick={start}
            className="mt-5 rounded-lg bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)]"
          >
            Play Again
          </button>
        </div>
      ) : (
        <>
          <div className="flex justify-center gap-6 font-mono text-sm">
            <span>Lives: <strong className="text-rose-400">{'♥'.repeat(lives)}{'♡'.repeat(3 - lives)}</strong></span>
            <span>Score: <strong className="text-[var(--accent)]">{score}</strong></span>
          </div>

          <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-main)] px-6 py-12">
            <p className="font-display text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl">
              {currentWord}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => answer('seen')}
              className="h-14 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] font-display text-base font-bold text-[var(--text-primary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
            >
              SEEN <span className="ml-1 font-mono text-xs text-[var(--text-muted)]">(S)</span>
            </button>
            <button
              type="button"
              onClick={() => answer('new')}
              className="h-14 rounded-xl bg-[var(--accent)] font-display text-base font-bold text-[var(--accent-fg)] transition-opacity hover:opacity-90"
            >
              NEW <span className="ml-1 font-mono text-xs opacity-80">(N)</span>
            </button>
          </div>
        </>
      )}
    </div>
  );
};

// ============================================================================
// 2. SUDOKU (9×9 GENERATOR + DAILY SUDOKU + NOTES + HINTS)
// ============================================================================
const BASE_SUDOKU = [
  [5, 3, 4, 6, 7, 8, 9, 1, 2],
  [6, 7, 2, 1, 9, 5, 3, 4, 8],
  [1, 9, 8, 3, 4, 2, 5, 6, 7],
  [8, 5, 9, 7, 6, 1, 4, 2, 3],
  [4, 2, 6, 8, 5, 3, 7, 9, 1],
  [7, 1, 3, 9, 2, 4, 8, 5, 6],
  [9, 6, 1, 5, 3, 7, 2, 8, 4],
  [2, 8, 7, 4, 1, 9, 6, 3, 5],
  [3, 4, 5, 2, 8, 6, 1, 7, 9],
];

function generateSudokuBoard(difficulty: string, rng: () => number) {
  // Permute digits, bands, rows within bands, stacks, cols within stacks => millions of valid unique 9x9 solutions
  const digits = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  for (let i = digits.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [digits[i], digits[j]] = [digits[j], digits[i]];
  }
  const shuffle3 = () => {
    const a = [0, 1, 2];
    for (let i = 2; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const rowOrder = shuffle3().flatMap((b) => shuffle3().map((r) => b * 3 + r));
  const colOrder = shuffle3().flatMap((b) => shuffle3().map((c) => b * 3 + c));

  const solution = rowOrder.map((r) => colOrder.map((c) => digits[BASE_SUDOKU[r][c] - 1]));
  const blanks =
    difficulty === 'Easy' ? 34 : difficulty === 'Hard' ? 50 : difficulty === 'Daily Sudoku' ? 43 : 42;

  const puzzle = solution.map((row) => [...row]);
  const indices = Array.from({ length: 81 }, (_, i) => i);
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  for (let k = 0; k < blanks; k++) {
    const idx = indices[k];
    puzzle[Math.floor(idx / 9)][idx % 9] = 0;
  }
  return { puzzle, solution };
}

export const Sudoku: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const location = useLocation();
  const params = useMemo(() => parseChallengeParams(location.search), [location.search]);

  const [mode, setMode] = useState<string>(params.daily ? 'Daily Sudoku' : 'Medium');
  const [boardData, setBoardData] = useState(() =>
    generateSudokuBoard(
      params.daily ? 'Daily Sudoku' : 'Medium',
      params.daily ? createDailyRng('sudoku') : createSeededRng(Date.now())
    )
  );
  const [grid, setGrid] = useState<number[][]>(() => boardData.puzzle.map((r) => [...r]));
  const [notes, setNotes] = useState<Record<string, number[]>>({});
  const [selected, setSelected] = useState<[number, number] | null>([0, 0]);
  const [notesMode, setNotesMode] = useState(false);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [solved, setSolved] = useState(false);

  const startBoard = useCallback((nextMode: string) => {
    const rng = nextMode === 'Daily Sudoku' ? createDailyRng('sudoku') : createSeededRng(Date.now() + Math.floor(Math.random() * 99999));
    const fresh = generateSudokuBoard(nextMode, rng);
    setMode(nextMode);
    setBoardData(fresh);
    setGrid(fresh.puzzle.map((r) => [...r]));
    setNotes({});
    setSelected([0, 0]);
    setHintsUsed(0);
    setElapsed(0);
    setSolved(false);
    soundFX.click();
  }, []);

  useEffect(() => {
    if (solved) return;
    const id = window.setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [solved]);

  const placeNumber = useCallback(
    (num: number) => {
      if (!selected || solved) return;
      const [r, c] = selected;
      if (boardData.puzzle[r][c] !== 0) return;

      if (notesMode && num !== 0) {
        const key = `${r}-${c}`;
        setNotes((prev) => {
          const cur = prev[key] || [];
          const next = cur.includes(num) ? cur.filter((x) => x !== num) : [...cur, num].sort();
          return { ...prev, [key]: next };
        });
        soundFX.tick();
        return;
      }

      const nextGrid = grid.map((row) => [...row]);
      nextGrid[r][c] = num;
      setGrid(nextGrid);
      if (num !== 0) {
        setNotes((prev) => {
          const copy = { ...prev };
          delete copy[`${r}-${c}`];
          return copy;
        });
      }

      if (num === 0) {
        soundFX.tick();
      } else if (num === boardData.solution[r][c]) {
        soundFX.pop();
      } else {
        soundFX.error();
      }

      // Check completion
      const done = nextGrid.every((row, ri) =>
        row.every((val, ci) => val === boardData.solution[ri][ci])
      );
      if (done) {
        setSolved(true);
        soundFX.victory();
        const base = mode === 'Hard' ? 1200 : mode === 'Easy' ? 600 : 900;
        const score = Math.max(100, base - Math.floor(elapsed / 2) - hintsUsed * 80);
        recordGameResult({
          gameId: 'sudoku',
          mode,
          score,
          unit: 'pts',
          durationSec: elapsed,
          isDaily: mode === 'Daily Sudoku',
        });
      }
    },
    [selected, solved, boardData, notesMode, grid, mode, elapsed, hintsUsed, recordGameResult]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (solved) return;
      if (e.key >= '1' && e.key <= '9') {
        placeNumber(Number(e.key));
      } else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') {
        placeNumber(0);
      } else if (e.key.toLowerCase() === 'n') {
        setNotesMode((v) => !v);
      } else if (selected) {
        const [r, c] = selected;
        if (e.key === 'ArrowUp') setSelected([(r + 8) % 9, c]);
        if (e.key === 'ArrowDown') setSelected([(r + 1) % 9, c]);
        if (e.key === 'ArrowLeft') setSelected([r, (c + 8) % 9]);
        if (e.key === 'ArrowRight') setSelected([r, (c + 1) % 9]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [solved, selected, placeNumber]);

  const giveHint = () => {
    if (solved) return;
    const target = selected && grid[selected[0]][selected[1]] === 0 ? selected : null;
    let cell = target;
    if (!cell) {
      for (let r = 0; r < 9 && !cell; r++) {
        for (let c = 0; c < 9 && !cell; c++) {
          if (grid[r][c] !== boardData.solution[r][c]) cell = [r, c];
        }
      }
    }
    if (!cell) return;
    setSelected(cell);
    setHintsUsed((h) => h + 1);
    const nextGrid = grid.map((row) => [...row]);
    nextGrid[cell[0]][cell[1]] = boardData.solution[cell[0]][cell[1]];
    setGrid(nextGrid);
    soundFX.success();
    if (nextGrid.every((row, ri) => row.every((val, ci) => val === boardData.solution[ri][ci]))) {
      setSolved(true);
      recordGameResult({
        gameId: 'sudoku',
        mode,
        score: Math.max(100, 800 - elapsed - (hintsUsed + 1) * 80),
        unit: 'pts',
        isDaily: mode === 'Daily Sudoku',
      });
    }
  };

  const mins = String(Math.floor(elapsed / 60)).padStart(2, '0');
  const secs = String(elapsed % 60).padStart(2, '0');

  return (
    <div className="mx-auto max-w-lg space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {['Easy', 'Medium', 'Hard', 'Daily Sudoku'].map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => startBoard(m)}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                mode === m
                  ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                  : 'border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
              }`}
            >
              {m}
            </button>
          ))}
        </div>
        <span className="font-mono text-xs text-[var(--text-muted)]">
          {mins}:{secs}
        </span>
      </div>

      {/* 9x9 Grid */}
      <div className="mx-auto grid aspect-square w-full max-w-[420px] grid-cols-9 overflow-hidden rounded-xl border-2 border-[var(--border-strong)] bg-[var(--bg-main)]">
        {grid.map((row, r) =>
          row.map((val, c) => {
            const fixed = boardData.puzzle[r][c] !== 0;
            const isSel = selected?.[0] === r && selected?.[1] === c;
            const sameLine = selected && (selected[0] === r || selected[1] === c);
            const isWrong = val !== 0 && !fixed && val !== boardData.solution[r][c];
            const cellNotes = notes[`${r}-${c}`] || [];
            const borderRight = c === 2 || c === 5 ? 'border-r-2 border-r-[var(--border-strong)]' : 'border-r border-r-[var(--border-subtle)]';
            const borderBottom = r === 2 || r === 5 ? 'border-b-2 border-b-[var(--border-strong)]' : 'border-b border-b-[var(--border-subtle)]';

            return (
              <button
                key={`${r}-${c}`}
                type="button"
                onClick={() => setSelected([r, c])}
                className={`relative flex items-center justify-center font-mono text-base font-bold transition-colors sm:text-lg ${borderRight} ${borderBottom} ${
                  isSel
                    ? 'bg-[var(--accent)]/25 ring-2 ring-inset ring-[var(--accent)]'
                    : sameLine
                      ? 'bg-[var(--bg-elevated)]/65'
                      : 'bg-transparent'
                } ${
                  isWrong
                    ? 'text-[var(--status-error)]'
                    : fixed
                      ? 'text-[var(--text-primary)]'
                      : 'text-[var(--accent)]'
                }`}
              >
                {val !== 0 ? (
                  val
                ) : cellNotes.length > 0 ? (
                  <span className="grid grid-cols-3 text-[8px] leading-none text-[var(--text-muted)]">
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
                      <span key={n}>{cellNotes.includes(n) ? n : ''}</span>
                    ))}
                  </span>
                ) : null}
              </button>
            );
          })
        )}
      </div>

      {/* Number Pad + Tools */}
      <div className="space-y-2">
        <div className="grid grid-cols-9 gap-1.5">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => placeNumber(n)}
              className="h-11 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] font-mono text-base font-bold text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
            >
              {n}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setNotesMode((v) => !v)}
              className={`rounded-lg border px-3 py-2 text-xs font-semibold ${
                notesMode
                  ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
              }`}
            >
              Notes: {notesMode ? 'ON' : 'OFF'}
            </button>
            <button
              type="button"
              onClick={() => placeNumber(0)}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              Erase
            </button>
            <button
              type="button"
              onClick={giveHint}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--accent)]"
            >
              Hint ({hintsUsed})
            </button>
          </div>
          {solved && (
            <span className="font-display text-sm font-bold text-[var(--status-success)]">
              Sudoku Solved!
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 3. PATTERN RECOGNITION
// ============================================================================
interface PatternQuestion {
  prompt: string;
  sequence: string[];
  options: string[];
  answerIndex: number;
  rule: string;
}

function buildPatternQuestion(round: number, rng: () => number): PatternQuestion {
  const kind = round % 4;
  if (kind === 0) {
    const start = Math.floor(rng() * 8) + 2;
    const step = Math.floor(rng() * 5) + 3;
    const seq = [0, 1, 2, 3].map((i) => String(start + step * i));
    const ans = start + step * 4;
    const opts = [ans, ans + step, ans - 2, ans + 3].map(String);
    return shufflePattern('Find the next number in the sequence', seq, opts, 0, `Adds +${step} each step.`);
  }
  if (kind === 1) {
    const base = Math.floor(rng() * 4) + 2;
    const seq = [0, 1, 2, 3].map((i) => String(base * Math.pow(2, i)));
    const ans = base * 16;
    const opts = [ans, ans / 2 + base, ans + base * 2, ans * 2].map(String);
    return shufflePattern('Identify the geometric growth pattern', seq, opts, 0, 'Each term doubles the previous value.');
  }
  if (kind === 2) {
    const shapes = ['▲', '◆', '●', '■'];
    const offset = Math.floor(rng() * 4);
    const seq = [0, 1, 2, 3].map((i) => shapes[(offset + i) % 4].repeat((i % 2) + 1));
    const ans = shapes[offset % 4].repeat(1);
    const opts = [ans, shapes[(offset + 1) % 4], shapes[offset % 4].repeat(2), shapes[(offset + 2) % 4]];
    return shufflePattern('Complete the repeating symbol cycle', seq, opts, 0, 'Cycles ▲ → ◆ → ● → ■ while alternating 1 and 2 symbols.');
  }
  const n = Math.floor(rng() * 4) + 2;
  const seq = [0, 1, 2, 3].map((i) => String((n + i) * (n + i)));
  const ans = (n + 4) * (n + 4);
  const opts = [ans, ans + 4, ans - 3, (n + 5) * (n + 5)].map(String);
  return shufflePattern('Spot the square-number progression', seq, opts, 0, `Consecutive squares starting at ${n}².`);
}

function shufflePattern(
  prompt: string,
  sequence: string[],
  rawOptions: string[],
  correctIdx: number,
  rule: string
): PatternQuestion {
  const unique = Array.from(new Set(rawOptions));
  while (unique.length < 4) unique.push(String(Number(unique[0] || 10) + unique.length * 7));
  const correctVal = rawOptions[correctIdx];
  const shuffled = [...unique.slice(0, 4)].sort(() => Math.random() - 0.5);
  return {
    prompt,
    sequence,
    options: shuffled,
    answerIndex: shuffled.indexOf(correctVal),
    rule,
  };
}

export const PatternRecognition: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const location = useLocation();
  const params = useMemo(() => parseChallengeParams(location.search), [location.search]);

  const [isDaily, setIsDaily] = useState(Boolean(params.daily));
  const [round, setRound] = useState(0);
  const [score, setScore] = useState(0);
  const [feedback, setFeedback] = useState<{ ok: boolean; rule: string } | null>(null);
  const [done, setDone] = useState(false);

  const questions = useMemo(() => {
    const rng = isDaily ? createDailyRng('pattern-recognition') : createSeededRng(Date.now());
    return Array.from({ length: 10 }, (_, i) => buildPatternQuestion(i, rng));
  }, [isDaily]);

  const current = questions[round];

  const pick = (idx: number) => {
    if (feedback || done) return;
    const ok = idx === current.answerIndex;
    const nextScore = ok ? score + 100 : score;
    setScore(nextScore);
    setFeedback({ ok, rule: current.rule });
    if (ok) soundFX.success();
    else soundFX.error();

    setTimeout(() => {
      if (round + 1 >= questions.length) {
        setDone(true);
        soundFX.victory();
        recordGameResult({
          gameId: 'pattern-recognition',
          mode: isDaily ? 'Daily Challenge' : 'Classic 10 Rounds',
          score: nextScore,
          unit: 'pts',
          isDaily,
        });
      } else {
        setRound((r) => r + 1);
        setFeedback(null);
      }
    }, 900);
  };

  const reset = (dailyMode: boolean) => {
    setIsDaily(dailyMode);
    setRound(0);
    setScore(0);
    setFeedback(null);
    setDone(false);
  };

  return (
    <div className="mx-auto max-w-2xl space-y-5 text-center">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => reset(false)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
              !isDaily ? 'bg-[var(--accent)] text-[var(--accent-fg)]' : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
            }`}
          >
            Classic 10 Rounds
          </button>
          <button
            type="button"
            onClick={() => reset(true)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
              isDaily ? 'bg-[var(--accent)] text-[var(--accent-fg)]' : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
            }`}
          >
            Daily Challenge
          </button>
        </div>
        <span className="font-mono text-xs text-[var(--text-muted)]">
          Round {Math.min(round + 1, 10)}/10 · <strong className="text-[var(--accent)]">{score} pts</strong>
        </span>
      </div>

      {done ? (
        <div className="rounded-xl border border-[var(--accent)]/50 bg-[var(--bg-main)] p-8">
          <p className="font-mono text-3xl font-bold text-[var(--accent)]">{score} / 1000 pts</p>
          <button
            type="button"
            onClick={() => reset(isDaily)}
            className="mt-4 rounded-lg bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)]"
          >
            Play Another Set
          </button>
        </div>
      ) : (
        <>
          <p className="text-sm font-medium text-[var(--text-secondary)]">{current.prompt}</p>
          <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3">
            {current.sequence.map((item, i) => (
              <div
                key={i}
                className="flex h-16 min-w-16 items-center justify-center rounded-xl border border-[var(--border-strong)] bg-[var(--bg-main)] px-3 font-mono text-xl font-bold text-[var(--text-primary)]"
              >
                {item}
              </div>
            ))}
            <div className="flex h-16 min-w-16 items-center justify-center rounded-xl border-2 border-dashed border-[var(--accent)] bg-[var(--accent)]/10 px-3 font-mono text-xl font-bold text-[var(--accent)]">
              ?
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {current.options.map((opt, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => pick(idx)}
                className="h-14 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] font-mono text-lg font-bold text-[var(--text-primary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
              >
                {opt}
              </button>
            ))}
          </div>

          {feedback && (
            <p className={`text-sm font-medium ${feedback.ok ? 'text-[var(--status-success)]' : 'text-[var(--status-error)]'}`}>
              {feedback.ok ? 'Correct! ' : 'Not quite '}
              {feedback.rule}
            </p>
          )}
        </>
      )}
    </div>
  );
};

// ============================================================================
// 4. LOGIC PUZZLES
// ============================================================================
const LOGIC_BANK = [
  {
    clues: [
      'Four runners Ava, Ben, Chloe, and Dev finished 1st through 4th with no ties.',
      'Ava finished immediately ahead of Ben.',
      'Dev finished last (4th).',
      'Chloe did not finish 1st.',
    ],
    question: 'Who finished in 1st place?',
    options: ['Ava', 'Ben', 'Chloe', 'Dev'],
    answer: 0,
    proof: 'Dev is 4th. Chloe is not 1st, and Ava is immediately ahead of Ben, so the only order is 1st Ava, 2nd Ben, 3rd Chloe, 4th Dev.',
  },
  {
    clues: [
      'Three boxes are labeled APPLES, ORANGES, and MIXED every single label is WRONG.',
      'You pull one fruit from the box labeled MIXED and it is an Apple.',
    ],
    question: 'What is inside the box labeled ORANGES?',
    options: ['Apples only', 'Oranges only', 'Mixed Apples & Oranges', 'Empty'],
    answer: 2,
    proof: 'The MIXED-labeled box must hold Apples only. Therefore the box labeled ORANGES cannot hold Oranges or Apples only it must hold Mixed.',
  },
  {
    clues: [
      'A secret 3-digit PIN has all different digits.',
      '682: One digit is right and in the right place.',
      '614: One digit is right, but in the wrong place.',
      '206: Two digits are right, but both in the wrong place.',
      '738: Nothing is correct.',
    ],
    question: 'What is the 3-digit PIN?',
    options: ['042', '062', '402', '240'],
    answer: 0,
    proof: '7, 3, 8 are out. From 682 and 614, 6 is ruled out so 2 is 3rd. From 206, 0 must be 1st. From 614, 4 must be 2nd → 042.',
  },
  {
    clues: [
      'On an island, Knights always tell the truth and Knaves always lie.',
      'Alex says: "At least one of us is a Knave."',
    ],
    question: 'What are Alex and Sam?',
    options: ['Both Knights', 'Alex is a Knight, Sam is a Knave', 'Alex is a Knave, Sam is a Knight', 'Both Knaves'],
    answer: 1,
    proof: 'If Alex were a Knave, the statement would be true (contradiction). So Alex is a Knight, making the statement true thus Sam must be a Knave.',
  },
  {
    clues: [
      'Five books (Red, Blue, Green, Yellow, White) sit left-to-right on a shelf.',
      'Green is in the exact middle (3rd).',
      'Red is directly to the left of Green.',
      'White is at one of the two ends, and Blue is directly right of Green.',
    ],
    question: 'Which book sits in position 2?',
    options: ['Red', 'Blue', 'Yellow', 'White'],
    answer: 0,
    proof: 'Green is 3rd and Red sits directly to its left, locking Red firmly into position 2.',
  },
  {
    clues: [
      'A clock chimes once at 1:00, twice at 2:00, up to 12 times at 12:00.',
      'It takes 5 seconds between the first chime and the final chime at 6:00.',
    ],
    question: 'How many seconds does it take to chime 12:00?',
    options: ['10 seconds', '11 seconds', '12 seconds', '13 seconds'],
    answer: 1,
    proof: '6 chimes have 5 gaps → 1 second per gap. 12 chimes have 11 gaps → 11 seconds!',
  },
  {
    clues: [
      'In a tournament of 16 players, every match eliminates 1 player until 1 champion remains.',
    ],
    question: 'How many total matches are played?',
    options: ['14', '15', '16', '31'],
    answer: 1,
    proof: 'To crown 1 winner out of 16 players, exactly 15 players must be eliminated requiring exactly 15 matches.',
  },
  {
    clues: [
      'Maya is taller than Liam. Noah is shorter than Liam. Zara is taller than Maya.',
    ],
    question: 'Who is the second tallest?',
    options: ['Zara', 'Maya', 'Liam', 'Noah'],
    answer: 1,
    proof: 'Tallest to shortest: Zara > Maya > Liam > Noah. Maya is second tallest.',
  },
];

export const LogicPuzzles: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const location = useLocation();
  const params = useMemo(() => parseChallengeParams(location.search), [location.search]);

  const [isDaily, setIsDaily] = useState(Boolean(params.daily));
  const [idx, setIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [done, setDone] = useState(false);

  const deck = useMemo(() => {
    const rng = isDaily ? createDailyRng('logic-puzzles') : createSeededRng(Date.now());
    return [...LOGIC_BANK].sort(() => rng() - 0.5).slice(0, 6);
  }, [isDaily]);

  const puzzle = deck[idx];

  const choose = (optIdx: number) => {
    if (picked !== null) return;
    setPicked(optIdx);
    const ok = optIdx === puzzle.answer;
    if (ok) {
      setScore((s) => s + 150);
      soundFX.success();
    } else {
      soundFX.error();
    }
  };

  const next = () => {
    if (idx + 1 >= deck.length) {
      setDone(true);
      soundFX.victory();
      recordGameResult({
        gameId: 'logic-puzzles',
        mode: isDaily ? 'Daily Logic' : 'Standard Set',
        score,
        unit: 'pts',
        isDaily,
      });
    } else {
      setIdx((i) => i + 1);
      setPicked(null);
    }
  };

  const reset = (dailyMode: boolean) => {
    setIsDaily(dailyMode);
    setIdx(0);
    setScore(0);
    setPicked(null);
    setDone(false);
  };

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => reset(false)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
              !isDaily ? 'bg-[var(--accent)] text-[var(--accent-fg)]' : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
            }`}
          >
            Standard Set
          </button>
          <button
            type="button"
            onClick={() => reset(true)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
              isDaily ? 'bg-[var(--accent)] text-[var(--accent-fg)]' : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
            }`}
          >
            Daily Logic
          </button>
        </div>
        <span className="font-mono text-xs text-[var(--text-muted)]">
          Puzzle {Math.min(idx + 1, deck.length)}/{deck.length} · <strong className="text-[var(--accent)]">{score} pts</strong>
        </span>
      </div>

      {done ? (
        <div className="rounded-xl border border-[var(--accent)]/50 bg-[var(--bg-main)] p-8 text-center">
          <p className="font-mono text-3xl font-bold text-[var(--accent)]">{score} pts</p>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">Logic deduction set completed!</p>
          <button
            type="button"
            onClick={() => reset(isDaily)}
            className="mt-4 rounded-lg bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)]"
          >
            Play Again
          </button>
        </div>
      ) : (
        <div className="space-y-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] p-5">
          <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-[var(--text-secondary)]">
            {puzzle.clues.map((c, i) => (
              <li key={i}>{c}</li>
            ))}
          </ul>
          <p className="font-display text-base font-bold text-[var(--text-primary)]">{puzzle.question}</p>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {puzzle.options.map((opt, oi) => {
              const chosen = picked === oi;
              const isCorrect = oi === puzzle.answer;
              return (
                <button
                  key={oi}
                  type="button"
                  onClick={() => choose(oi)}
                  className={`rounded-xl border px-4 py-3 text-left text-sm font-semibold transition-colors ${
                    picked === null
                      ? 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:border-[var(--accent)]'
                      : isCorrect
                        ? 'border-[var(--status-success)] bg-[var(--status-success)]/15 text-[var(--status-success)]'
                        : chosen
                          ? 'border-[var(--status-error)] bg-[var(--status-error)]/15 text-[var(--status-error)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 text-[var(--text-muted)]'
                  }`}
                >
                  {opt}
                </button>
              );
            })}
          </div>

          {picked !== null && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 text-xs">
              <p className="flex-1 leading-relaxed text-[var(--text-secondary)]">
                <strong className="text-[var(--text-primary)]">Proof:</strong> {puzzle.proof}
              </p>
              <button
                type="button"
                onClick={next}
                className="shrink-0 rounded-lg bg-[var(--accent)] px-4 py-2 font-semibold text-[var(--accent-fg)]"
              >
                {idx + 1 >= deck.length ? 'Finish' : 'Next Puzzle'}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
