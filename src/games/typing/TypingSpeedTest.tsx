import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Check, RotateCcw, Share2 } from 'lucide-react';
import {
  COMMON_TYPING_WORDS,
  HARD_TYPING_WORDS,
  ORIGINAL_TYPING_PARAGRAPHS,
} from '../../data/dictionary/words';
import { usePlatform } from '../../context/PlatformContext';
import { soundFX } from '../../lib/audio/sound';
import { createDailyRng, getUtcDateKey, parseChallengeParams, pickSeeded } from '../../lib/daily/seed';
import { trackEvent } from '../../lib/analytics/tracker';

type DurationSec = 15 | 30 | 60 | 120 | 180 | 300 | 600;
type TypingMode = 'words' | 'paragraph' | 'punctuation' | 'numbers';
type Difficulty = 'standard' | 'advanced';

const DURATIONS: DurationSec[] = [15, 30, 60, 120, 180, 300, 600];

function generateWords(mode: TypingMode, difficulty: Difficulty, count: number, isDaily: boolean): string[] {
  const rng = isDaily ? createDailyRng('typing-speed-test') : Math.random;
  const pick = <T,>(arr: T[]) => (isDaily ? pickSeeded(arr, rng) : arr[Math.floor(rng() * arr.length)]);

  if (mode === 'paragraph') {
    const out: string[] = [];
    const pool = [...ORIGINAL_TYPING_PARAGRAPHS];
    let idx = isDaily ? Math.floor(rng() * pool.length) : Math.floor(Math.random() * pool.length);
    while (out.length < count) {
      const passage = pool[idx % pool.length];
      out.push(...passage.split(' '));
      idx++;
    }
    return out;
  }

  const vocab = difficulty === 'advanced' ? [...COMMON_TYPING_WORDS, ...HARD_TYPING_WORDS] : COMMON_TYPING_WORDS;
  const punctMarks = [',', '.', ';', '!', '?', ':'];
  const words: string[] = [];

  for (let i = 0; i < count; i++) {
    if (mode === 'numbers') {
      const digits = Math.floor(rng() * 4) + 2;
      let num = '';
      for (let d = 0; d < digits; d++) {
        num += Math.floor(rng() * 10);
      }
      words.push(num);
    } else {
      let w = pick(vocab);
      if (mode === 'punctuation') {
        const r = rng();
        if (r < 0.18) w = w.charAt(0).toUpperCase() + w.slice(1);
        if (r > 0.72) w = `${w}${pick(punctMarks)}`;
      }
      words.push(w);
    }
  }
  return words;
}

export const TypingSpeedTest: React.FC = () => {
  const location = useLocation();
  const { daily: initialDaily } = useMemo(() => parseChallengeParams(location.search), [location.search]);
  const { recordGameResult, getBestScore } = usePlatform();

  const [duration, setDuration] = useState<DurationSec>(initialDaily ? 60 : 60);
  const [mode, setMode] = useState<TypingMode>(initialDaily ? 'paragraph' : 'words');
  const [difficulty, setDifficulty] = useState<Difficulty>('standard');
  const [isDaily, setIsDaily] = useState<boolean>(Boolean(initialDaily));

  const [words, setWords] = useState<string[]>(() =>
    generateWords(initialDaily ? 'paragraph' : 'words', 'standard', 120, Boolean(initialDaily))
  );
  const [wordIndex, setWordIndex] = useState(0);
  const [typedWords, setTypedWords] = useState<string[]>([]);
  const [currentInput, setCurrentInput] = useState('');
  const [status, setStatus] = useState<'idle' | 'running' | 'finished'>('idle');
  const [timeLeft, setTimeLeft] = useState<number>(duration);
  const [wpmHistory, setWpmHistory] = useState<number[]>([]);
  const [correctKeys, setCorrectKeys] = useState(0);
  const [incorrectKeys, setIncorrectKeys] = useState(0);
  const [copiedScore, setCopiedScore] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const startTimeRef = useRef<number | null>(null);
  const statsRef = useRef({ correctKeys: 0, incorrectKeys: 0 });
  const finishedRef = useRef(false);

  statsRef.current = { correctKeys, incorrectKeys };

  const modeLabel = isDaily ? `Daily ${getUtcDateKey()}` : `${duration}s ${mode}`;
  const best = getBestScore('typing-speed-test', modeLabel);

  const resetTest = useCallback(
    (nextDuration = duration, nextMode = mode, nextDiff = difficulty, nextDaily = isDaily) => {
      const targetDur = nextDaily ? 60 : nextDuration;
      const targetMode = nextDaily ? 'paragraph' : nextMode;
      setWords(generateWords(targetMode, nextDiff, Math.max(120, targetDur * 3), nextDaily));
      setWordIndex(0);
      setTypedWords([]);
      setCurrentInput('');
      setStatus('idle');
      setTimeLeft(targetDur);
      setWpmHistory([]);
      setCorrectKeys(0);
      setIncorrectKeys(0);
      startTimeRef.current = null;
      finishedRef.current = false;
      setCopiedScore(false);
      setTimeout(() => inputRef.current?.focus(), 20);
    },
    [duration, mode, difficulty, isDaily]
  );

  // Timer loop using performance.now()
  useEffect(() => {
    if (status !== 'running') return;
    const interval = window.setInterval(() => {
      if (!startTimeRef.current) return;
      const elapsedSec = (performance.now() - startTimeRef.current) / 1000;
      const remaining = Math.max(0, Math.ceil(duration - elapsedSec));
      setTimeLeft(remaining);

      const mins = Math.max(elapsedSec / 60, 1 / 60);
      const instantWpm = Math.round(statsRef.current.correctKeys / 5 / mins);
      setWpmHistory((prev) => [...prev, instantWpm]);

      if (elapsedSec >= duration && !finishedRef.current) {
        finishedRef.current = true;
        setStatus('finished');
        soundFX.victory();
        const finalMins = duration / 60;
        const netWpm = Math.round(statsRef.current.correctKeys / 5 / finalMins);
        const total = statsRef.current.correctKeys + statsRef.current.incorrectKeys;
        const acc = total > 0 ? Math.round((statsRef.current.correctKeys / total) * 100) : 100;
        recordGameResult({
          gameId: 'typing-speed-test',
          mode: isDaily ? `Daily ${getUtcDateKey()}` : `${duration}s ${mode}`,
          score: netWpm,
          unit: 'WPM',
          accuracy: acc,
          durationSec: duration,
          isDaily,
        });
      }
    }, 1000);

    return () => window.clearInterval(interval);
  }, [status, duration, mode, isDaily, recordGameResult]);

  // Tab + Enter quick restart
  const tabPressedRef = useRef(false);
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Tab') {
        tabPressedRef.current = true;
        setTimeout(() => {
          tabPressedRef.current = false;
        }, 700);
      } else if (e.key === 'Enter' && tabPressedRef.current) {
        e.preventDefault();
        resetTest();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [resetTest]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (status === 'finished') return;
    const val = e.target.value;

    if (status === 'idle' && val.length > 0) {
      startTimeRef.current = performance.now();
      setStatus('running');
      trackEvent('game_start', { game_id: 'typing-speed-test', mode: modeLabel });
    }

    const expectedWord = words[wordIndex] || '';

    // Advance on space
    if (val.endsWith(' ')) {
      const trimmed = val.trim();
      if (trimmed.length === 0) {
        setCurrentInput('');
        return;
      }
      if (trimmed === expectedWord) {
        setCorrectKeys((c) => c + 1); // count space
        soundFX.tick();
      } else {
        setIncorrectKeys((c) => c + 1);
      }
      setTypedWords((prev) => [...prev, trimmed]);
      setWordIndex((idx) => idx + 1);
      setCurrentInput('');
      if (wordIndex + 25 >= words.length) {
        setWords((prev) => [...prev, ...generateWords(mode, difficulty, 60, false)]);
      }
      return;
    }

    // Track single newly added character accuracy
    if (val.length > currentInput.length) {
      const idx = val.length - 1;
      if (idx < expectedWord.length && val[idx] === expectedWord[idx]) {
        setCorrectKeys((c) => c + 1);
      } else {
        setIncorrectKeys((c) => c + 1);
      }
    }

    setCurrentInput(val);
  };

  // Compute live & final metrics
  const elapsedMinutes =
    status === 'finished'
      ? duration / 60
      : startTimeRef.current
      ? Math.max((performance.now() - startTimeRef.current) / 60000, 1 / 60)
      : 1;

  const netWpm = status === 'idle' ? 0 : Math.round(correctKeys / 5 / elapsedMinutes);
  const rawWpm = status === 'idle' ? 0 : Math.round((correctKeys + incorrectKeys) / 5 / elapsedMinutes);
  const cpm = status === 'idle' ? 0 : Math.round(correctKeys / elapsedMinutes);
  const totalKeystrokes = correctKeys + incorrectKeys;
  const accuracy = totalKeystrokes > 0 ? Math.round((correctKeys / totalKeystrokes) * 100) : 100;

  // Consistency (100 - normalized coefficient of variation of WPM samples)
  const consistency = useMemo(() => {
    if (wpmHistory.length < 2) return 100;
    const mean = wpmHistory.reduce((a, b) => a + b, 0) / wpmHistory.length;
    if (mean <= 0) return 0;
    const variance = wpmHistory.reduce((acc, v) => acc + (v - mean) ** 2, 0) / wpmHistory.length;
    const cv = Math.sqrt(variance) / mean;
    return Math.max(0, Math.min(100, Math.round((1 - cv) * 100)));
  }, [wpmHistory]);

  // Visible window of words around current wordIndex
  const windowStart = Math.max(0, Math.floor(wordIndex / 14) * 14);
  const visibleWords = words.slice(windowStart, windowStart + 42);

  const shareResult = async () => {
    const text = `GamesToPlay Typing Speed Test (${modeLabel}): ${netWpm} WPM | ${accuracy}% Accuracy | ${cpm} CPM https://gamestoplay.online/typing-test`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedScore(true);
      setTimeout(() => setCopiedScore(false), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-5">
      {/* Mode & Duration Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[var(--bg-elevated)] p-1">
          {(['words', 'paragraph', 'punctuation', 'numbers'] as TypingMode[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                setIsDaily(false);
                setMode(m);
                resetTest(duration, m, difficulty, false);
              }}
              className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize transition-colors whitespace-nowrap ${
                !isDaily && mode === m
                  ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {m}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setIsDaily(true);
              setDuration(60);
              setMode('paragraph');
              resetTest(60, 'paragraph', 'standard', true);
            }}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              isDaily
                ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Daily 60s
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isDaily && (
            <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[var(--bg-elevated)] p-1">
              {DURATIONS.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => {
                    setDuration(d);
                    resetTest(d, mode, difficulty, false);
                  }}
                  className={`rounded-md px-2.5 py-1 text-xs font-mono tabular-nums font-medium transition-colors ${
                    duration === d
                      ? 'bg-[var(--bg-surface)] text-[var(--accent)] shadow-sm'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {d >= 60 ? `${d / 60}m` : `${d}s`}
                </button>
              ))}
            </div>
          )}

          {mode === 'words' && !isDaily && (
            <button
              type="button"
              onClick={() => {
                const nextDiff: Difficulty = difficulty === 'standard' ? 'advanced' : 'standard';
                setDifficulty(nextDiff);
                resetTest(duration, mode, nextDiff, false);
              }}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              Vocab: {difficulty === 'standard' ? 'Standard' : 'Advanced'}
            </button>
          )}
        </div>
      </div>

      {/* Live Metric Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        <div className="rounded-xl bg-[var(--bg-elevated)] p-3">
          <p className="text-xs text-[var(--text-muted)]">Time Left</p>
          <p className="mt-0.5 font-mono text-2xl font-bold tabular-nums text-[var(--accent)]">
            {timeLeft}s
          </p>
        </div>
        <div className="rounded-xl bg-[var(--bg-elevated)] p-3">
          <p className="text-xs text-[var(--text-muted)]">Net WPM</p>
          <p className="mt-0.5 font-mono text-2xl font-bold tabular-nums text-[var(--text-primary)]">
            {netWpm}
          </p>
        </div>
        <div className="rounded-xl bg-[var(--bg-elevated)] p-3">
          <p className="text-xs text-[var(--text-muted)]">Raw WPM</p>
          <p className="mt-0.5 font-mono text-2xl font-bold tabular-nums text-[var(--text-secondary)]">
            {rawWpm}
          </p>
        </div>
        <div className="rounded-xl bg-[var(--bg-elevated)] p-3">
          <p className="text-xs text-[var(--text-muted)]">Accuracy</p>
          <p className="mt-0.5 font-mono text-2xl font-bold tabular-nums text-[var(--text-primary)]">
            {accuracy}%
          </p>
        </div>
        <div className="col-span-2 rounded-xl bg-[var(--bg-elevated)] p-3 sm:col-span-1">
          <p className="text-xs text-[var(--text-muted)]">Best ({modeLabel})</p>
          <p className="mt-0.5 font-mono text-xl font-bold tabular-nums text-[var(--text-secondary)]">
            {best ? `${best.score} WPM` : ''}
          </p>
        </div>
      </div>

      {status !== 'finished' ? (
        <>
          {/* Typing Passage Area */}
          <div
            onClick={() => inputRef.current?.focus()}
            className="cursor-text rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] p-5 font-mono text-lg leading-relaxed tracking-normal sm:p-6 sm:text-xl"
          >
            <div className="flex flex-wrap gap-x-2.5 gap-y-2 select-none">
              {visibleWords.map((word, offset) => {
                const globalIdx = windowStart + offset;
                const isPast = globalIdx < wordIndex;
                const isActive = globalIdx === wordIndex;
                const typed = isPast ? typedWords[globalIdx] || '' : isActive ? currentInput : '';

                return (
                  <span
                    key={`${globalIdx}-${word}`}
                    className={`rounded px-1 py-0.5 ${
                      isActive ? 'bg-[var(--bg-elevated)] ring-1 ring-[var(--accent)]/60' : ''
                    }`}
                  >
                    {word.split('').map((ch, ci) => {
                      let colorClass = 'text-[var(--text-muted)]';
                      if (ci < typed.length) {
                        colorClass =
                          typed[ci] === ch
                            ? 'text-[var(--accent)]'
                            : 'text-[var(--status-error)] underline decoration-2';
                      } else if (isPast) {
                        colorClass = 'text-[var(--status-error)]/70';
                      }
                      return (
                        <span key={ci} className={colorClass}>
                          {ch}
                        </span>
                      );
                    })}
                    {typed.length > word.length && (
                      <span className="text-[var(--status-error)] underline">
                        {typed.slice(word.length)}
                      </span>
                    )}
                  </span>
                );
              })}
            </div>
          </div>

          {/* Direct Input Bar */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <input
              ref={inputRef}
              type="text"
              value={currentInput}
              onChange={handleInputChange}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck={false}
              aria-label="Type the highlighted words here"
              placeholder={
                status === 'idle'
                  ? 'Start typing here to begin the timer...'
                  : 'Keep typing press Space after each word'
              }
              className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-main)] px-4 py-3 font-mono text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>
          <p className="text-xs text-[var(--text-muted)]">
            Shortcut: Press <kbd className="rounded border border-[var(--border-strong)] px-1.5 py-0.5 font-mono">Tab</kbd> then{' '}
            <kbd className="rounded border border-[var(--border-strong)] px-1.5 py-0.5 font-mono">Enter</kbd> to restart instantly.
          </p>
        </>
      ) : (
        /* Results & Performance Graph */
        <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-main)] p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-[var(--accent)]">Test Complete · {modeLabel}</p>
              <h2 className="mt-1 font-display text-3xl font-bold tabular-nums text-[var(--text-primary)]">
                {netWpm} WPM <span className="text-lg font-normal text-[var(--text-muted)]">({accuracy}% accuracy)</span>
              </h2>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={shareResult}
                className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] hover:border-[var(--accent)]"
              >
                {copiedScore ? <Check className="h-4 w-4 text-[var(--status-success)]" /> : <Share2 className="h-4 w-4" />}
                {copiedScore ? 'Scorecard Copied' : 'Share Scorecard'}
              </button>
              <button
                type="button"
                onClick={() => resetTest()}
                className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent)] px-5 py-2 text-sm font-semibold text-[var(--accent-fg)] hover:opacity-95"
              >
                <RotateCcw className="h-4 w-4" />
                Play Again
              </button>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-lg bg-[var(--bg-surface)] p-3">
              <p className="text-xs text-[var(--text-muted)]">Raw WPM</p>
              <p className="font-mono text-lg font-semibold tabular-nums">{rawWpm}</p>
            </div>
            <div className="rounded-lg bg-[var(--bg-surface)] p-3">
              <p className="text-xs text-[var(--text-muted)]">CPM</p>
              <p className="font-mono text-lg font-semibold tabular-nums">{cpm}</p>
            </div>
            <div className="rounded-lg bg-[var(--bg-surface)] p-3">
              <p className="text-xs text-[var(--text-muted)]">Consistency</p>
              <p className="font-mono text-lg font-semibold tabular-nums">{consistency}%</p>
            </div>
            <div className="rounded-lg bg-[var(--bg-surface)] p-3">
              <p className="text-xs text-[var(--text-muted)]">Keystrokes</p>
              <p className="font-mono text-lg font-semibold tabular-nums">
                <span className="text-[var(--status-success)]">{correctKeys}</span> /{' '}
                <span className="text-[var(--status-error)]">{incorrectKeys}</span>
              </p>
            </div>
          </div>

          {/* Per-Second WPM Graph */}
          {wpmHistory.length > 1 && (
            <div className="mt-6">
              <p className="mb-2 text-xs text-[var(--text-muted)]">WPM Pace Over Time</p>
              <div className="h-32 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
                <svg viewBox="0 0 600 100" className="h-full w-full" preserveAspectRatio="none" role="img" aria-label="WPM speed over time chart">
                  {(() => {
                    const maxVal = Math.max(...wpmHistory, 40);
                    const pts = wpmHistory
                      .map((v, i) => {
                        const x = (i / Math.max(1, wpmHistory.length - 1)) * 600;
                        const y = 92 - (v / maxVal) * 82;
                        return `${x.toFixed(1)},${y.toFixed(1)}`;
                      })
                      .join(' ');
                    return (
                      <polyline
                        fill="none"
                        stroke="var(--accent)"
                        strokeWidth="2.5"
                        strokeLinejoin="round"
                        strokeLinecap="round"
                        points={pts}
                      />
                    );
                  })()}
                </svg>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default TypingSpeedTest;
