import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Delete, RotateCcw } from 'lucide-react';
import { usePlatform } from '../../context/PlatformContext';
import { soundFX } from '../../lib/audio/sound';

type NumberMode = 'integer' | 'decimal' | 'mixed';
type DurationOption = 30 | 60 | 120;

function generateNumberToken(mode: NumberMode): string {
  if (mode === 'integer') {
    const len = Math.floor(Math.random() * 4) + 3;
    let s = String(Math.floor(Math.random() * 9) + 1);
    for (let i = 1; i < len; i++) s += Math.floor(Math.random() * 10);
    return s;
  }
  if (mode === 'decimal') {
    const whole = Math.floor(Math.random() * 900) + 10;
    const dec = String(Math.floor(Math.random() * 100)).padStart(2, '0');
    return `${whole}.${dec}`;
  }
  const r = Math.random();
  if (r < 0.45) return generateNumberToken('integer');
  if (r < 0.85) return generateNumberToken('decimal');
  return `${Math.floor(Math.random() * 900 + 100)}-${Math.floor(Math.random() * 9000 + 1000)}`;
}

function makeQueue(mode: NumberMode, count = 40): string[] {
  return Array.from({ length: count }, () => generateNumberToken(mode));
}

export const NumberTypingTest: React.FC = () => {
  const { recordGameResult, getBestScore } = usePlatform();
  const [mode, setMode] = useState<NumberMode>('integer');
  const [duration, setDuration] = useState<DurationOption>(60);
  const [queue, setQueue] = useState<string[]>(() => makeQueue('integer'));
  const [index, setIndex] = useState(0);
  const [input, setInput] = useState('');
  const [status, setStatus] = useState<'idle' | 'running' | 'finished'>('idle');
  const [timeLeft, setTimeLeft] = useState<number>(60);
  const [correctChars, setCorrectChars] = useState(0);
  const [totalChars, setTotalChars] = useState(0);
  const [solvedCount, setSolvedCount] = useState(0);

  const inputRef = useRef<HTMLInputElement>(null);
  const statsRef = useRef({ correctChars: 0, totalChars: 0 });
  statsRef.current = { correctChars, totalChars };

  const modeKey = `${duration}s ${mode}`;
  const best = getBestScore('number-typing-test', modeKey);

  const reset = useCallback(
    (nextMode = mode, nextDur = duration) => {
      setQueue(makeQueue(nextMode));
      setIndex(0);
      setInput('');
      setStatus('idle');
      setTimeLeft(nextDur);
      setCorrectChars(0);
      setTotalChars(0);
      setSolvedCount(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    },
    [mode, duration]
  );

  useEffect(() => {
    if (status !== 'running') return;
    const timer = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          setStatus('finished');
          soundFX.victory();
          const cpm = Math.round(statsRef.current.correctChars / (duration / 60));
          const acc =
            statsRef.current.totalChars > 0
              ? Math.round((statsRef.current.correctChars / statsRef.current.totalChars) * 100)
              : 100;
          recordGameResult({
            gameId: 'number-typing-test',
            mode: `${duration}s ${mode}`,
            score: cpm,
            unit: 'CPM',
            accuracy: acc,
            durationSec: duration,
          });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [status, duration, mode, recordGameResult]);

  const target = queue[index] || '';

  const submitValue = (val: string) => {
    if (status === 'finished') return;
    if (status === 'idle' && val.length > 0) setStatus('running');

    const cleaned = val.trim();
    if (cleaned === target) {
      soundFX.tick();
      setCorrectChars((c) => c + target.length);
      setTotalChars((c) => c + target.length);
      setSolvedCount((s) => s + 1);
      setIndex((i) => i + 1);
      setInput('');
      if (index + 10 >= queue.length) {
        setQueue((q) => [...q, ...makeQueue(mode, 25)]);
      }
    } else if (val.endsWith(' ')) {
      soundFX.error();
      setTotalChars((c) => c + Math.max(target.length, cleaned.length));
      setIndex((i) => i + 1);
      setInput('');
    } else {
      setInput(val);
    }
  };

  const handlePadPress = (ch: string) => {
    if (status === 'finished') return;
    if (ch === 'BACK') {
      setInput((prev) => prev.slice(0, -1));
      return;
    }
    if (ch === 'ENTER') {
      submitValue(`${input} `);
      return;
    }
    submitValue(input + ch);
  };

  const elapsedSec = Math.max(1, duration - timeLeft);
  const cpm = status === 'idle' ? 0 : Math.round((correctChars / elapsedSec) * 60);
  const kph = cpm * 60;
  const accuracy = totalChars > 0 ? Math.round((correctChars / totalChars) * 100) : 100;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
        <div className="flex gap-1 rounded-lg bg-[var(--bg-elevated)] p-1">
          {(['integer', 'decimal', 'mixed'] as NumberMode[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                setMode(m);
                reset(m, duration);
              }}
              className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize ${
                mode === m
                  ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {m}
            </button>
          ))}
        </div>

        <div className="flex gap-1 rounded-lg bg-[var(--bg-elevated)] p-1">
          {([30, 60, 120] as DurationOption[]).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => {
                setDuration(d);
                reset(mode, d);
              }}
              className={`rounded-md px-3 py-1.5 font-mono text-xs font-medium ${
                duration === d
                  ? 'bg-[var(--bg-surface)] text-[var(--accent)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {d}s
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl bg-[var(--bg-elevated)] p-3">
          <p className="text-xs text-[var(--text-muted)]">Time</p>
          <p className="font-mono text-2xl font-bold tabular-nums text-[var(--accent)]">{timeLeft}s</p>
        </div>
        <div className="rounded-xl bg-[var(--bg-elevated)] p-3">
          <p className="text-xs text-[var(--text-muted)]">Speed (CPM / KPH)</p>
          <p className="font-mono text-xl font-bold tabular-nums text-[var(--text-primary)]">
            {cpm} <span className="text-xs font-normal text-[var(--text-muted)]">/ {kph.toLocaleString()}</span>
          </p>
        </div>
        <div className="rounded-xl bg-[var(--bg-elevated)] p-3">
          <p className="text-xs text-[var(--text-muted)]">Accuracy</p>
          <p className="font-mono text-2xl font-bold tabular-nums">{accuracy}%</p>
        </div>
        <div className="rounded-xl bg-[var(--bg-elevated)] p-3">
          <p className="text-xs text-[var(--text-muted)]">Personal Best</p>
          <p className="font-mono text-xl font-bold tabular-nums text-[var(--text-secondary)]">
            {best ? `${best.score} CPM` : ''}
          </p>
        </div>
      </div>

      {status !== 'finished' ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
          <div className="space-y-4 lg:col-span-3">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] p-6 text-center">
              <p className="text-xs text-[var(--text-muted)]">Current Number ({solvedCount} completed)</p>
              <div className="mt-3 font-mono text-4xl font-bold tracking-wider sm:text-5xl">
                {target.split('').map((ch, i) => {
                  const typed = input[i];
                  const cls =
                    typed === undefined
                      ? 'text-[var(--text-primary)]'
                      : typed === ch
                      ? 'text-[var(--accent)]'
                      : 'text-[var(--status-error)] underline';
                  return (
                    <span key={i} className={cls}>
                      {ch}
                    </span>
                  );
                })}
              </div>
              <div className="mt-4 flex justify-center gap-4 font-mono text-sm text-[var(--text-muted)]">
                <span>Next: {queue[index + 1]}</span>
                <span>·</span>
                <span>{queue[index + 2]}</span>
              </div>
            </div>

            <div className="flex gap-2">
              <input
                ref={inputRef}
                type="text"
                inputMode="decimal"
                value={input}
                onChange={(e) => submitValue(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    submitValue(`${input} `);
                  }
                }}
                placeholder="Type number (auto-advances when exact)..."
                aria-label="Number typing input"
                className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-main)] px-4 py-3 font-mono text-lg text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => reset()}
                className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 text-sm font-medium text-[var(--text-primary)]"
              >
                <RotateCcw className="h-4 w-4" />
                Reset
              </button>
            </div>
          </div>

          {/* Interactive 10-Key NumPad for touch or visual guidance */}
          <div className="grid grid-cols-3 gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] p-4 lg:col-span-2">
            {['7', '8', '9', '4', '5', '6', '1', '2', '3', '.', '0', '-'].map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => handlePadPress(k)}
                className="h-12 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] font-mono text-lg font-semibold text-[var(--text-primary)] active:scale-95 hover:border-[var(--accent)]"
              >
                {k}
              </button>
            ))}
            <button
              type="button"
              onClick={() => handlePadPress('BACK')}
              className="col-span-1 flex h-11 items-center justify-center rounded-lg bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
              aria-label="Backspace"
            >
              <Delete className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => handlePadPress('ENTER')}
              className="col-span-2 h-11 rounded-lg bg-[var(--accent)] text-sm font-semibold text-[var(--accent-fg)]"
            >
              Skip / Next
            </button>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-main)] p-6 text-center">
          <p className="text-xs font-medium text-[var(--accent)]">10-Key Session Finished</p>
          <h2 className="mt-1 font-display text-3xl font-bold tabular-nums text-[var(--text-primary)]">
            {cpm} CPM ({kph.toLocaleString()} KPH)
          </h2>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            {solvedCount} sequences completed · {accuracy}% accuracy
          </p>
          <button
            type="button"
            onClick={() => reset()}
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)]"
          >
            <RotateCcw className="h-4 w-4" />
            Practice Again
          </button>
        </div>
      )}
    </div>
  );
};

export default NumberTypingTest;
