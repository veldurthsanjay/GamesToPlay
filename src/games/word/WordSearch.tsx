import React, { useCallback, useEffect, useState } from 'react';
import { Lightbulb, RotateCcw } from 'lucide-react';
import { THEMED_WORD_PACKS } from '../../data/dictionary/words';
import { usePlatform } from '../../context/PlatformContext';
import { soundFX } from '../../lib/audio/sound';

interface PlacedWord {
  word: string;
  cells: [number, number][];
  directionLabel: 'Horizontal' | 'Vertical' | 'Diagonal';
}

const DIRECTIONS: { dr: number; dc: number; label: 'Horizontal' | 'Vertical' | 'Diagonal' }[] = [
  { dr: 0, dc: 1, label: 'Horizontal' },
  { dr: 1, dc: 0, label: 'Vertical' },
  { dr: 1, dc: 1, label: 'Diagonal' },
  { dr: 1, dc: -1, label: 'Diagonal' },
];

function generateWordSearch(packId: string, gridSize: number): { grid: string[][]; placed: PlacedWord[] } {
  const pack = THEMED_WORD_PACKS.find((p) => p.id === packId) || THEMED_WORD_PACKS[0];
  const candidates = [...pack.words]
    .map((w) => w.word)
    .filter((w) => w.length <= gridSize - 1)
    .sort(() => Math.random() - 0.5)
    .slice(0, gridSize === 10 ? 7 : 9);

  const grid: string[][] = Array.from({ length: gridSize }, () => Array(gridSize).fill(''));
  const placed: PlacedWord[] = [];

  for (const word of candidates) {
    let success = false;
    for (let attempt = 0; attempt < 90 && !success; attempt++) {
      const dir = DIRECTIONS[Math.floor(Math.random() * DIRECTIONS.length)];
      const r0 = Math.floor(Math.random() * gridSize);
      const c0 = Math.floor(Math.random() * gridSize);
      const endR = r0 + dir.dr * (word.length - 1);
      const endC = c0 + dir.dc * (word.length - 1);
      if (endR < 0 || endR >= gridSize || endC < 0 || endC >= gridSize) continue;

      let fits = true;
      const cells: [number, number][] = [];
      for (let i = 0; i < word.length; i++) {
        const r = r0 + dir.dr * i;
        const c = c0 + dir.dc * i;
        if (grid[r][c] !== '' && grid[r][c] !== word[i]) {
          fits = false;
          break;
        }
        cells.push([r, c]);
      }
      if (fits) {
        cells.forEach(([r, c], i) => {
          grid[r][c] = word[i];
        });
        placed.push({ word, cells, directionLabel: dir.label });
        success = true;
      }
    }
  }

  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  for (let r = 0; r < gridSize; r++) {
    for (let c = 0; c < gridSize; c++) {
      if (!grid[r][c]) {
        grid[r][c] = alphabet[Math.floor(Math.random() * alphabet.length)];
      }
    }
  }

  return { grid, placed };
}

function getLineCells(r1: number, c1: number, r2: number, c2: number): [number, number][] | null {
  const dr = r2 - r1;
  const dc = c2 - c1;
  const steps = Math.max(Math.abs(dr), Math.abs(dc));
  if (steps === 0) return [[r1, c1]];
  const validLine = dr === 0 || dc === 0 || Math.abs(dr) === Math.abs(dc);
  if (!validLine) return null;
  const stepR = dr === 0 ? 0 : dr / Math.abs(dr);
  const stepC = dc === 0 ? 0 : dc / Math.abs(dc);
  return Array.from({ length: steps + 1 }, (_, i) => [r1 + stepR * i, c1 + stepC * i]);
}

export const WordSearch: React.FC = () => {
  const { recordGameResult, getBestScore } = usePlatform();
  const [themeId, setThemeId] = useState(THEMED_WORD_PACKS[0].id);
  const [gridSize, setGridSize] = useState<10 | 12>(10);
  const [puzzle, setPuzzle] = useState(() => generateWordSearch(THEMED_WORD_PACKS[0].id, 10));
  const [foundWords, setFoundWords] = useState<Set<string>>(() => new Set());
  const [anchor, setAnchor] = useState<[number, number] | null>(null);
  const [hoverCell, setHoverCell] = useState<[number, number] | null>(null);
  const [dragging, setDragging] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [won, setWon] = useState(false);

  // 4-tier progressive hint system
  const [hintTier, setHintTier] = useState(0);
  const [hintText, setHintText] = useState('');
  const [hintCell, setHintCell] = useState<string | null>(null);

  const best = getBestScore('word-search', `${gridSize}x${gridSize}`);

  const reset = useCallback(
    (nextTheme = themeId, nextSize = gridSize) => {
      setThemeId(nextTheme);
      setGridSize(nextSize);
      setPuzzle(generateWordSearch(nextTheme, nextSize));
      setFoundWords(new Set());
      setAnchor(null);
      setHoverCell(null);
      setDragging(false);
      setSeconds(0);
      setWon(false);
      setHintTier(0);
      setHintText('');
      setHintCell(null);
    },
    [themeId, gridSize]
  );

  useEffect(() => {
    if (won) return;
    const t = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(t);
  }, [won]);

  const foundCellSet = new Set<string>();
  puzzle.placed.forEach((p) => {
    if (foundWords.has(p.word)) {
      p.cells.forEach(([r, c]) => foundCellSet.add(`${r},${c}`));
    }
  });

  const activeLine =
    anchor && hoverCell ? getLineCells(anchor[0], anchor[1], hoverCell[0], hoverCell[1]) : anchor ? [anchor] : null;
  const activeSet = new Set((activeLine ?? []).map(([r, c]) => `${r},${c}`));

  const commitSelection = (r2: number, c2: number) => {
    if (!anchor) return;
    const line = getLineCells(anchor[0], anchor[1], r2, c2);
    if (!line || line.length < 2) {
      setAnchor(null);
      setHoverCell(null);
      return;
    }

    const forward = line.map(([r, c]) => puzzle.grid[r][c]).join('');
    const backward = [...forward].reverse().join('');

    const matched = puzzle.placed.find(
      (p) => !foundWords.has(p.word) && (p.word === forward || p.word === backward)
    );

    if (matched) {
      soundFX.success();
      const nextFound = new Set(foundWords);
      nextFound.add(matched.word);
      setFoundWords(nextFound);
      setHintTier(0);
      setHintText('');
      setHintCell(null);

      if (nextFound.size === puzzle.placed.length) {
        setWon(true);
        soundFX.victory();
        recordGameResult({
          gameId: 'word-search',
          mode: `${gridSize}x${gridSize}`,
          score: Math.max(1, seconds),
          unit: 'sec',
        });
      }
    } else {
      soundFX.tick();
    }

    setAnchor(null);
    setHoverCell(null);
  };

  const handleCellClick = (r: number, c: number) => {
    if (won) return;
    if (!anchor) {
      setAnchor([r, c]);
      setHoverCell([r, c]);
      soundFX.click();
    } else if (anchor[0] === r && anchor[1] === c) {
      setAnchor(null);
      setHoverCell(null);
    } else {
      commitSelection(r, c);
    }
  };

  const triggerHint = () => {
    const remaining = puzzle.placed.find((p) => !foundWords.has(p.word));
    if (!remaining) return;
    const nextTier = (hintTier % 4) + 1;
    setHintTier(nextTier);
    const [r0, c0] = remaining.cells[0];

    if (nextTier === 1) {
      setHintText(`Clue 1/4: Look for "${remaining.word}" (${remaining.word.length} letters).`);
      setHintCell(null);
    } else if (nextTier === 2) {
      setHintText(`Clue 2/4: "${remaining.word}" is oriented ${remaining.directionLabel}.`);
      setHintCell(null);
    } else if (nextTier === 3) {
      setHintText(`Clue 3/4: "${remaining.word}" starts in Column ${c0 + 1}, Row ${r0 + 1}.`);
      setHintCell(null);
    } else {
      setHintText(`Clue 4/4: First letter of "${remaining.word}" highlighted on the grid.`);
      setHintCell(`${r0},${c0}`);
    }
    soundFX.pop();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
        <div className="flex flex-wrap gap-1 rounded-lg bg-[var(--bg-elevated)] p-1">
          {THEMED_WORD_PACKS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => reset(p.id, gridSize)}
              className={`rounded-md px-2.5 py-1.5 text-xs font-medium ${
                themeId === p.id ? 'bg-[var(--accent)] text-[var(--accent-fg)]' : 'text-[var(--text-secondary)]'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="flex gap-1 rounded-lg bg-[var(--bg-elevated)] p-1">
            {([10, 12] as const).map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => reset(themeId, sz)}
                className={`rounded-md px-2.5 py-1 font-mono text-xs font-medium ${
                  gridSize === sz ? 'bg-[var(--bg-surface)] text-[var(--accent)]' : 'text-[var(--text-muted)]'
                }`}
              >
                {sz}×{sz}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => reset(themeId, gridSize)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-fg)]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            New Grid
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Letter Grid */}
        <div className="lg:col-span-2">
          <div
            onMouseLeave={() => {
              if (dragging) {
                setDragging(false);
                setAnchor(null);
                setHoverCell(null);
              }
            }}
            className="overflow-x-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-main)] p-3 sm:p-5"
          >
            <div
              style={{ gridTemplateColumns: `repeat(${gridSize}, minmax(26px, 1fr))` }}
              className="mx-auto grid max-w-[480px] gap-1 select-none"
            >
              {puzzle.grid.map((row, r) =>
                row.map((ch, c) => {
                  const key = `${r},${c}`;
                  const isFound = foundCellSet.has(key);
                  const isSelected = activeSet.has(key);
                  const isHint = hintCell === key;

                  return (
                    <button
                      key={key}
                      type="button"
                      onMouseDown={() => {
                        if (won) return;
                        setDragging(true);
                        setAnchor([r, c]);
                        setHoverCell([r, c]);
                      }}
                      onMouseEnter={() => {
                        if (dragging || anchor) setHoverCell([r, c]);
                      }}
                      onMouseUp={() => {
                        if (dragging) {
                          setDragging(false);
                          if (anchor && (anchor[0] !== r || anchor[1] !== c)) {
                            commitSelection(r, c);
                          }
                        }
                      }}
                      onClick={() => handleCellClick(r, c)}
                      className={`flex aspect-square items-center justify-center rounded-lg font-mono text-sm font-bold transition-colors sm:text-base touch-manipulation ${
                        isSelected
                          ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                          : isFound
                          ? 'bg-[var(--status-success)]/25 text-[var(--accent)] ring-1 ring-[var(--status-success)]/60'
                          : isHint
                          ? 'bg-[#F59E0B] text-[#0D1321]'
                          : 'bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
                      }`}
                    >
                      {ch}
                    </button>
                  );
                })
              )}
            </div>
          </div>
          <p className="mt-2 text-xs text-[var(--text-muted)]">
            Select words by dragging across letters, or click the first letter and then click the last letter.
          </p>
        </div>

        {/* Word List & Hint Sidebar */}
        <div className="space-y-4">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] p-4">
            <div className="flex items-center justify-between font-mono text-xs text-[var(--text-muted)]">
              <span>Found: <strong className="text-[var(--accent)]">{foundWords.size}/{puzzle.placed.length}</strong></span>
              <span>Time: <strong>{seconds}s</strong></span>
            </div>
            {best && (
              <p className="mt-1 font-mono text-xs text-[var(--text-muted)]">
                Best ({gridSize}×{gridSize}): {best.score}s
              </p>
            )}

            <ul className="mt-4 grid grid-cols-2 gap-2 lg:grid-cols-1">
              {puzzle.placed.map((p) => {
                const done = foundWords.has(p.word);
                return (
                  <li
                    key={p.word}
                    className={`rounded-lg border px-3 py-2 font-mono text-sm font-semibold tracking-wider ${
                      done
                        ? 'border-[var(--status-success)]/40 bg-[var(--status-success)]/10 text-[var(--status-success)] line-through'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
                    }`}
                  >
                    {p.word}
                  </li>
                );
              })}
            </ul>

            {!won ? (
              <div className="mt-4 space-y-2 border-t border-[var(--border-subtle)] pt-4">
                <button
                  type="button"
                  onClick={triggerHint}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent)]"
                >
                  <Lightbulb className="h-3.5 w-3.5 text-[var(--accent)]" />
                  Progressive Hint ({hintTier}/4)
                </button>
                {hintText && (
                  <p className="text-xs leading-relaxed text-[var(--text-secondary)]">{hintText}</p>
                )}
              </div>
            ) : (
              <div className="mt-4 rounded-lg border border-[var(--accent)] bg-[var(--accent)]/10 p-3 text-center">
                <p className="text-sm font-bold text-[var(--accent)]">All Words Found in {seconds}s!</p>
                <button
                  type="button"
                  onClick={() => reset(themeId, gridSize)}
                  className="mt-2 rounded-lg bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-fg)]"
                >
                  Generate Fresh Grid
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default WordSearch;
