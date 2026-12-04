import React, { useCallback, useEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { usePlatform } from '../../context/PlatformContext';
import { soundFX } from '../../lib/audio/sound';

type ChallengeMode = 'stroop' | 'shade';

interface StroopColor {
  id: string;
  label: string;
  hex: string;
}

const STROOP_COLORS: StroopColor[] = [
  { id: 'red', label: 'RED', hex: '#EF4444' },
  { id: 'blue', label: 'BLUE', hex: '#38BDF8' },
  { id: 'green', label: 'GREEN', hex: '#22C55E' },
  { id: 'amber', label: 'YELLOW', hex: '#F59E0B' },
];

interface StroopPrompt {
  word: string;
  inkId: string;
  inkHex: string;
}

function nextStroopPrompt(): StroopPrompt {
  const wordObj = STROOP_COLORS[Math.floor(Math.random() * STROOP_COLORS.length)];
  const inkObj = STROOP_COLORS[Math.floor(Math.random() * STROOP_COLORS.length)];
  return { word: wordObj.label, inkId: inkObj.id, inkHex: inkObj.hex };
}

interface ShadeGrid {
  size: number;
  baseColor: string;
  oddColor: string;
  oddIndex: number;
}

function makeShadeGrid(round: number): ShadeGrid {
  const size = round < 3 ? 3 : round < 7 ? 4 : 5;
  const hue = Math.floor(Math.random() * 360);
  const sat = 58 + Math.floor(Math.random() * 20);
  const light = 46;
  const delta = Math.max(7, 22 - round * 1.4);
  const oddLight = Math.random() > 0.5 ? light + delta : light - delta;
  return {
    size,
    baseColor: `hsl(${hue}, ${sat}%, ${light}%)`,
    oddColor: `hsl(${hue}, ${sat}%, ${oddLight}%)`,
    oddIndex: Math.floor(Math.random() * size * size),
  };
}

export const ColorChallenge: React.FC = () => {
  const { recordGameResult, getBestScore } = usePlatform();
  const [mode, setMode] = useState<ChallengeMode>('stroop');
  const [status, setStatus] = useState<'idle' | 'running' | 'finished'>('idle');
  const [timeLeft, setTimeLeft] = useState(45);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [stroop, setStroop] = useState<StroopPrompt>(() => nextStroopPrompt());
  const [shadeRound, setShadeRound] = useState(0);
  const [shadeGrid, setShadeGrid] = useState<ShadeGrid>(() => makeShadeGrid(0));

  const scoreRef = useRef(0);
  scoreRef.current = score;

  const modeLabel = mode === 'stroop' ? 'Stroop Ink' : 'Odd Shade';
  const best = getBestScore('color-challenge', modeLabel);

  const start = useCallback(
    (nextMode = mode) => {
      setMode(nextMode);
      setScore(0);
      setStreak(0);
      setTimeLeft(45);
      setShadeRound(0);
      setStroop(nextStroopPrompt());
      setShadeGrid(makeShadeGrid(0));
      setStatus('running');
    },
    [mode]
  );

  useEffect(() => {
    if (status !== 'running') return;
    const t = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(t);
          setStatus('finished');
          soundFX.victory();
          recordGameResult({
            gameId: 'color-challenge',
            mode: mode === 'stroop' ? 'Stroop Ink' : 'Odd Shade',
            score: scoreRef.current,
            unit: 'pts',
            durationSec: 45,
          });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [status, mode, recordGameResult]);

  const handleStroopPick = useCallback(
    (colorId: string) => {
      if (status !== 'running') return;
      if (colorId === stroop.inkId) {
        soundFX.success();
        const nextStreak = streak + 1;
        setStreak(nextStreak);
        setScore((s) => s + 10 + Math.min(15, nextStreak));
      } else {
        soundFX.error();
        setStreak(0);
        setTimeLeft((t) => Math.max(1, t - 2));
      }
      setStroop(nextStroopPrompt());
    },
    [status, stroop.inkId, streak]
  );

  const handleShadePick = (idx: number) => {
    if (status !== 'running') return;
    if (idx === shadeGrid.oddIndex) {
      soundFX.success();
      const nextR = shadeRound + 1;
      const nextStreak = streak + 1;
      setShadeRound(nextR);
      setStreak(nextStreak);
      setScore((s) => s + 12 + Math.min(18, nextStreak * 2));
      setShadeGrid(makeShadeGrid(nextR));
    } else {
      soundFX.error();
      setStreak(0);
      setTimeLeft((t) => Math.max(1, t - 2));
    }
  };

  // Keys 1-4 for Stroop mode
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (status !== 'running' || mode !== 'stroop') return;
      const idx = parseInt(e.key, 10) - 1;
      if (idx >= 0 && idx < STROOP_COLORS.length) {
        handleStroopPick(STROOP_COLORS[idx].id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [status, mode, handleStroopPick]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
        <div className="flex gap-1 rounded-lg bg-[var(--bg-elevated)] p-1">
          <button
            type="button"
            onClick={() => {
              setMode('stroop');
              setStatus('idle');
            }}
            className={`rounded-md px-3 py-1.5 text-xs font-medium ${
              mode === 'stroop' ? 'bg-[var(--accent)] text-[var(--accent-fg)]' : 'text-[var(--text-secondary)]'
            }`}
          >
            Stroop Ink Match
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('shade');
              setStatus('idle');
            }}
            className={`rounded-md px-3 py-1.5 text-xs font-medium ${
              mode === 'shade' ? 'bg-[var(--accent)] text-[var(--accent-fg)]' : 'text-[var(--text-secondary)]'
            }`}
          >
            Odd Shade Grid
          </button>
        </div>

        <div className="flex items-center gap-5 font-mono text-sm tabular-nums">
          <span>Time: <strong className="text-[var(--accent)]">{timeLeft}s</strong></span>
          <span>Score: <strong>{score}</strong></span>
          <span>Best: <strong className="text-[var(--text-secondary)]">{best ? `${best.score}` : ''}</strong></span>
        </div>
      </div>

      {status === 'idle' ? (
        <div className="flex min-h-[300px] flex-col items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-main)] p-8 text-center">
          <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">
            {mode === 'stroop' ? 'Stroop Ink Match (45s)' : 'Odd Shade Visual Grid (45s)'}
          </h2>
          <p className="mt-2 max-w-md text-sm text-[var(--text-secondary)]">
            {mode === 'stroop'
              ? 'Select the INK COLOR of the word shownignore what the letters spell. Wrong picks cost 2 seconds.'
              : 'Spot and click the single square whose brightness differs subtly from the rest of the grid.'}
          </p>
          <button
            type="button"
            onClick={() => start(mode)}
            className="mt-6 rounded-lg bg-[var(--accent)] px-6 py-2.5 text-sm font-semibold text-[var(--accent-fg)]"
          >
            Start 45s Challenge
          </button>
        </div>
      ) : status === 'finished' ? (
        <div className="flex min-h-[300px] flex-col items-center justify-center rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-main)] p-8 text-center">
          <p className="text-xs font-medium text-[var(--accent)]">{modeLabel} Complete</p>
          <h2 className="mt-1 font-display text-4xl font-bold tabular-nums text-[var(--text-primary)]">
            {score} points
          </h2>
          <button
            type="button"
            onClick={() => start(mode)}
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[var(--accent)] px-6 py-2.5 text-sm font-semibold text-[var(--accent-fg)]"
          >
            <RotateCcw className="h-4 w-4" />
            Play Again
          </button>
        </div>
      ) : mode === 'stroop' ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-main)] p-8 text-center">
          <p className="text-xs text-[var(--text-muted)]">Pick the INK COLOR (Keys 1–4)</p>
          <p
            style={{ color: stroop.inkHex }}
            className="my-8 font-display text-6xl font-bold tracking-wider select-none"
          >
            {stroop.word}
          </p>
          <div className="grid w-full max-w-md grid-cols-2 gap-3 sm:grid-cols-4">
            {STROOP_COLORS.map((c, idx) => (
              <button
                key={c.id}
                type="button"
                onClick={() => handleStroopPick(c.id)}
                className="flex flex-col items-center justify-center rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] py-3.5 text-sm font-semibold text-[var(--text-primary)] transition-transform active:scale-95 hover:border-[var(--accent)]"
              >
                <span className="mb-1.5 h-3.5 w-10 rounded" style={{ backgroundColor: c.hex }} />
                <span>{c.label}</span>
                <span className="mt-0.5 font-mono text-[10px] text-[var(--text-muted)]">[{idx + 1}]</span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="flex justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-main)] p-6">
          <div
            style={{ gridTemplateColumns: `repeat(${shadeGrid.size}, minmax(0, 1fr))` }}
            className="grid w-full max-w-[340px] gap-2"
          >
            {Array.from({ length: shadeGrid.size * shadeGrid.size }).map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleShadePick(idx)}
                style={{
                  backgroundColor: idx === shadeGrid.oddIndex ? shadeGrid.oddColor : shadeGrid.baseColor,
                }}
                aria-label={`Color square ${idx + 1}`}
                className="aspect-square rounded-xl transition-transform active:scale-95 touch-manipulation"
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default ColorChallenge;
