import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { usePlatform } from '../../context/PlatformContext';
import { soundFX } from '../../lib/audio/sound';

// ============================================================================
// 1. TYPING PRACTICE
// ============================================================================
const LESSONS: Record<string, { label: string; drills: string[] }> = {
  'Home Row': {
    label: 'Home Row',
    drills: [
      'asdf jkl; asdf jkl; dad sad lad fad ask flask fall hall half dash flash glad',
      'all salads fall fast; a lad asks dad; glass flask had a half dash of salt',
      'ask a glad lad; a dash of salad; fall half past a dark hall; sad lads dash',
    ],
  },
  'Top Row': {
    label: 'Top Row',
    drills: [
      'qwer tyui op qwer tyui op write quiet power tower route quote poet type',
      'two quiet writers type proper reports; pure power tower top tier priority',
      'try to write quick witty poetry; our outer route requires top effort',
    ],
  },
  'Bottom Row': {
    label: 'Bottom Row',
    drills: [
      'zxcv bnm, ./ zxcv bnm, zoom calm vibe moon comb zone zinc cabin move',
      'brave zebras climb vivid canyons; nimble mice move bamboo boxes back',
      'calm ocean waves carve bronze caves; cozy cabins beckon brave nomads',
    ],
  },
  'All Letters': {
    label: 'All Letters',
    drills: [
      'the quick brown fox jumps over the lazy dog while crisp winds blow across hills',
      'steady rhythm and clean posture turn daily typing practice into effortless speed',
      'focus on crisp keystrokes first and watch your words per minute climb naturally',
    ],
  },
  'Symbols & Numbers': {
    label: 'Symbols & Numbers',
    drills: [
      'order #402: 18 items @ $24.50 = $441.00 (10% off!) confirm by 09:30 AM',
      'ping 192.168.1.42 [ok: 14ms] -> sync(v2.8) & verify 100% checksum',
      'flight #789 departs gate B-12 at 16:45; seats 14A, 14B & 14C confirmed',
    ],
  },
};

export const TypingPractice: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const [lessonKey, setLessonKey] = useState<string>('Home Row');
  const [drillIdx, setDrillIdx] = useState(0);
  const [typed, setTyped] = useState('');
  const [startTime, setStartTime] = useState<number | null>(null);
  const [finished, setFinished] = useState(false);
  const [errors, setErrors] = useState(0);
  const [finalStats, setFinalStats] = useState<{ wpm: number; accuracy: number } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const target = LESSONS[lessonKey].drills[drillIdx % LESSONS[lessonKey].drills.length];

  const resetLesson = (newLesson = lessonKey, nextIdx = drillIdx) => {
    setLessonKey(newLesson);
    setDrillIdx(nextIdx);
    setTyped('');
    setStartTime(null);
    setFinished(false);
    setErrors(0);
    setFinalStats(null);
    setTimeout(() => inputRef.current?.focus(), 20);
  };

  const handleChange = (val: string) => {
    if (finished) return;
    const now = performance.now();
    const start = startTime ?? now;
    if (!startTime && val.length > 0) setStartTime(start);

    if (val.length > typed.length) {
      const idx = val.length - 1;
      if (val[idx] !== target[idx]) {
        setErrors((e) => e + 1);
        soundFX.error();
      } else {
        soundFX.tick();
      }
    }

    setTyped(val);

    if (val.length >= target.length) {
      const elapsedMin = Math.max((now - start) / 60000, 1 / 60);
      let correct = 0;
      for (let i = 0; i < target.length; i++) {
        if (val[i] === target[i]) correct++;
      }
      const wpm = Math.max(1, Math.round(correct / 5 / elapsedMin));
      const accuracy = Math.max(0, Math.round(((target.length - errors) / Math.max(1, target.length)) * 100));
      setFinished(true);
      setFinalStats({ wpm, accuracy });
      soundFX.victory();
      recordGameResult({ gameId: 'typing-practice', mode: lessonKey, score: wpm, unit: 'WPM', accuracy });
    }
  };

  const nextChar = target[typed.length] || '';
  const progress = Math.min(100, Math.round((typed.length / target.length) * 100));

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {Object.keys(LESSONS).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => resetLesson(k, 0)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                lessonKey === k
                  ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                  : 'border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {k}
            </button>
          ))}
        </div>
        <div className="font-mono text-xs text-[var(--text-muted)]">
          Next key:{' '}
          <span className="rounded bg-[var(--accent)] px-2 py-0.5 font-bold text-[var(--accent-fg)]">
            {nextChar === ' ' ? 'SPACE' : nextChar || 'DONE'}
          </span>
        </div>
      </div>

      <div className="h-2 overflow-hidden rounded-full bg-[var(--bg-elevated)]">
        <div className="h-full bg-[var(--accent)] transition-all duration-150" style={{ width: `${progress}%` }} />
      </div>

      <div
        onClick={() => inputRef.current?.focus()}
        className="cursor-text rounded-xl border border-[var(--border-strong)] bg-[var(--bg-main)] p-5 font-mono text-lg leading-relaxed tracking-wide sm:text-xl"
      >
        {target.split('').map((ch, idx) => {
          const isCurrent = idx === typed.length && !finished;
          const isTyped = idx < typed.length;
          const isCorrect = isTyped && typed[idx] === ch;
          return (
            <span
              key={idx}
              className={
                isCurrent
                  ? 'rounded bg-[var(--accent)] px-0.5 text-[var(--accent-fg)]'
                  : isTyped
                    ? isCorrect
                      ? 'text-[var(--status-success)]'
                      : 'rounded bg-[var(--status-error)]/25 text-[var(--status-error)]'
                    : 'text-[var(--text-secondary)]'
              }
            >
              {ch}
            </span>
          );
        })}
      </div>

      <input
        ref={inputRef}
        type="text"
        value={typed}
        onChange={(e) => handleChange(e.target.value)}
        placeholder="Click here and start typing the highlighted text..."
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
        className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3 font-mono text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
      />

      {finished && finalStats && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[var(--accent)]/50 bg-[var(--bg-elevated)] p-4">
          <div className="flex gap-6">
            <div>
              <p className="text-xs text-[var(--text-muted)]">Net Speed</p>
              <p className="font-mono text-2xl font-bold text-[var(--accent)]">{finalStats.wpm} WPM</p>
            </div>
            <div>
              <p className="text-xs text-[var(--text-muted)]">Accuracy</p>
              <p className="font-mono text-2xl font-bold text-[var(--text-primary)]">{finalStats.accuracy}%</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => resetLesson(lessonKey, drillIdx + 1)}
            className="rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-[var(--accent-fg)]"
          >
            Next Drill
          </button>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 2. TYPING RACE
// ============================================================================
const RACE_PASSAGES = [
  'The green lights flash and every racer launches down the straightaway while clean keystrokes build unstoppable speed across the finish line.',
  'Consistency beats frantic bursts in every typing race because steady hands avoid backspaces and carry momentum through the final stretch.',
  'Precision drivers watch two corners ahead just like fast typists read the next word before finishing the current one.',
];

const BOT_TIERS: Record<string, { label: string; speeds: [number, number, number] }> = {
  'Casual (45 WPM)': { label: 'Casual (45 WPM)', speeds: [34, 42, 48] },
  'Pro (70 WPM)': { label: 'Pro (70 WPM)', speeds: [56, 66, 74] },
  'Turbo (95 WPM)': { label: 'Turbo (95 WPM)', speeds: [78, 88, 98] },
};

export const TypingRace: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const [tier, setTier] = useState<string>('Casual (45 WPM)');
  const [passageIdx, setPassageIdx] = useState(0);
  const [phase, setPhase] = useState<'ready' | 'racing' | 'done'>('ready');
  const [wordIdx, setWordIdx] = useState(0);
  const [currentInput, setCurrentInput] = useState('');
  const [botProgress, setBotProgress] = useState<[number, number, number]>([0, 0, 0]);
  const [startMs, setStartMs] = useState(0);
  const [result, setResult] = useState<{ wpm: number; place: number } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const words = useMemo(
    () => RACE_PASSAGES[passageIdx % RACE_PASSAGES.length].split(' '),
    [passageIdx]
  );

  const startRace = (nextTier = tier, nextPassage = passageIdx) => {
    setTier(nextTier);
    setPassageIdx(nextPassage);
    setWordIdx(0);
    setCurrentInput('');
    setBotProgress([0, 0, 0]);
    setResult(null);
    setStartMs(performance.now());
    setPhase('racing');
    soundFX.click();
    setTimeout(() => inputRef.current?.focus(), 20);
  };

  useEffect(() => {
    if (phase !== 'racing') return;
    const speeds = BOT_TIERS[tier].speeds;
    const totalChars = words.join(' ').length;
    const id = window.setInterval(() => {
      const elapsedMin = (performance.now() - startMs) / 60000;
      setBotProgress([
        Math.min(100, (speeds[0] * 5 * elapsedMin * 100) / totalChars),
        Math.min(100, (speeds[1] * 5 * elapsedMin * 100) / totalChars),
        Math.min(100, (speeds[2] * 5 * elapsedMin * 100) / totalChars),
      ]);
    }, 80);
    return () => window.clearInterval(id);
  }, [phase, tier, startMs, words]);

  const handleInput = (val: string) => {
    if (phase !== 'racing') return;
    const targetWord = words[wordIdx];
    const isLast = wordIdx === words.length - 1;

    if ((!isLast && val === `${targetWord} `) || (isLast && val === targetWord)) {
      soundFX.tick();
      const nextWordIdx = wordIdx + 1;
      setWordIdx(nextWordIdx);
      setCurrentInput('');
      if (nextWordIdx >= words.length) {
        const elapsedMin = Math.max((performance.now() - startMs) / 60000, 1 / 60);
        const wpm = Math.round(words.join(' ').length / 5 / elapsedMin);
        const aheadBots = botProgress.filter((b) => b >= 100).length;
        const place = aheadBots + 1;
        setPhase('done');
        setResult({ wpm, place });
        soundFX.victory();
        recordGameResult({ gameId: 'typing-race', mode: tier, score: wpm, unit: 'WPM' });
      }
      return;
    }
    setCurrentInput(val);
  };

  const playerPct = Math.round((wordIdx / words.length) * 100);
  const racers = [
    { name: 'You', pct: playerPct, color: 'bg-[var(--accent)]', isPlayer: true },
    { name: `Bot Pace A (${BOT_TIERS[tier].speeds[0]} WPM)`, pct: Math.round(botProgress[0]), color: 'bg-sky-400', isPlayer: false },
    { name: `Bot Pace B (${BOT_TIERS[tier].speeds[1]} WPM)`, pct: Math.round(botProgress[1]), color: 'bg-amber-400', isPlayer: false },
    { name: `Bot Pace C (${BOT_TIERS[tier].speeds[2]} WPM)`, pct: Math.round(botProgress[2]), color: 'bg-rose-400', isPlayer: false },
  ];

  const activeWord = words[wordIdx] || '';
  const hasTypo = currentInput.length > 0 && !activeWord.startsWith(currentInput.trimEnd());

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {Object.keys(BOT_TIERS).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => startRace(k, passageIdx)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                tier === k
                  ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                  : 'border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
              }`}
            >
              {k}
            </button>
          ))}
        </div>
        {phase === 'ready' && (
          <button
            type="button"
            onClick={() => startRace(tier, passageIdx)}
            className="rounded-lg bg-[var(--accent)] px-4 py-1.5 text-xs font-bold text-[var(--accent-fg)]"
          >
            Start Race
          </button>
        )}
      </div>

      {/* Live Track */}
      <div className="space-y-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] p-4">
        {racers.map((r) => (
          <div key={r.name} className="space-y-1">
            <div className="flex justify-between text-xs">
              <span className={r.isPlayer ? 'font-bold text-[var(--accent)]' : 'text-[var(--text-secondary)]'}>
                {r.name}
              </span>
              <span className="font-mono text-[var(--text-muted)]">{r.pct}%</span>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full bg-[var(--bg-elevated)]">
              <div className={`h-full rounded-full transition-all duration-100 ${r.color}`} style={{ width: `${r.pct}%` }} />
            </div>
          </div>
        ))}
      </div>

      {/* Passage */}
      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] p-4 font-mono text-base leading-relaxed">
        {words.map((w, i) => (
          <span
            key={i}
            className={`mr-1.5 inline-block rounded px-1 ${
              i < wordIdx
                ? 'text-[var(--status-success)]'
                : i === wordIdx
                  ? hasTypo
                    ? 'bg-[var(--status-error)]/25 text-[var(--status-error)] underline'
                    : 'bg-[var(--accent)]/20 text-[var(--text-primary)] underline decoration-[var(--accent)]'
                  : 'text-[var(--text-secondary)]'
            }`}
          >
            {w}
          </span>
        ))}
      </div>

      <input
        ref={inputRef}
        type="text"
        value={currentInput}
        disabled={phase !== 'racing'}
        onChange={(e) => handleInput(e.target.value)}
        placeholder={phase === 'ready' ? 'Press Start Race to begin!' : 'Type the underlined word and press Space...'}
        autoComplete="off"
        spellCheck={false}
        className={`w-full rounded-xl border px-4 py-3 font-mono text-sm focus:outline-none ${
          hasTypo
            ? 'border-[var(--status-error)] bg-[var(--status-error)]/10 text-[var(--text-primary)]'
            : 'border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-primary)] focus:border-[var(--accent)]'
        }`}
      />

      {phase === 'done' && result && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[var(--accent)]/50 bg-[var(--bg-elevated)] p-4">
          <div>
            <p className="font-display text-lg font-bold text-[var(--accent)]">
              Finished #{result.place} {result.wpm} WPM!
            </p>
            <p className="text-xs text-[var(--text-secondary)]">Your personal best WPM was saved locally.</p>
          </div>
          <button
            type="button"
            onClick={() => startRace(tier, passageIdx + 1)}
            className="rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-[var(--accent-fg)]"
          >
            Race Next Track
          </button>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 3. KEY REFLEX SPRINT
// ============================================================================
const KEY_SETS: Record<string, string[]> = {
  'Home Keys': ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
  'Full Alphabet': 'ABCDEFGHIJKLMNOPQRSTUVWX'.split(''),
  'Arrows + WASD': ['W', 'A', 'S', 'D', '↑', '←', '↓', '→'],
};

const ARROW_MAP: Record<string, string> = {
  ArrowUp: '↑',
  ArrowLeft: '←',
  ArrowDown: '↓',
  ArrowRight: '→',
};

export const KeyReflexSprint: React.FC = () => {
  const { recordGameResult } = usePlatform();
  const [mode, setMode] = useState<string>('Home Keys');
  const [phase, setPhase] = useState<'ready' | 'playing' | 'done'>('ready');
  const [timeLeft, setTimeLeft] = useState(30);
  const [target, setTarget] = useState('A');
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [flashErr, setFlashErr] = useState(false);

  const keys = KEY_SETS[mode];

  const pickNext = useCallback(
    (exclude?: string) => {
      const pool = keys.filter((k) => k !== exclude);
      return pool[Math.floor(Math.random() * pool.length)] || keys[0];
    },
    [keys]
  );

  const start = (nextMode = mode) => {
    setMode(nextMode);
    const pool = KEY_SETS[nextMode];
    setTarget(pool[Math.floor(Math.random() * pool.length)]);
    setScore(0);
    setStreak(0);
    setTimeLeft(30);
    setPhase('playing');
    soundFX.click();
  };

  const handleHit = useCallback(
    (pressed: string) => {
      if (phase !== 'playing') return;
      if (pressed === target) {
        const nextStreak = streak + 1;
        const mult = Math.min(5, 1 + Math.floor(nextStreak / 5));
        setStreak(nextStreak);
        setScore((s) => s + 10 * mult);
        setTarget(pickNext(target));
        soundFX.pop();
      } else {
        setStreak(0);
        setFlashErr(true);
        soundFX.error();
        setTimeout(() => setFlashErr(false), 180);
      }
    },
    [phase, target, streak, pickNext]
  );

  useEffect(() => {
    if (phase !== 'playing') return;
    const onKey = (e: KeyboardEvent) => {
      const mapped = ARROW_MAP[e.key] || e.key.toUpperCase();
      if (keys.includes(mapped)) {
        e.preventDefault();
        handleHit(mapped);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, keys, handleHit]);

  useEffect(() => {
    if (phase !== 'playing') return;
    const id = window.setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          window.clearInterval(id);
          setPhase('done');
          soundFX.victory();
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase]);

  useEffect(() => {
    if (phase === 'done' && score > 0) {
      recordGameResult({ gameId: 'key-reflex-sprint', mode, score, unit: 'pts' });
    }
  }, [phase, score, mode, recordGameResult]);

  return (
    <div className="mx-auto max-w-2xl space-y-5 text-center">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {Object.keys(KEY_SETS).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => start(k)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                mode === k
                  ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                  : 'border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
              }`}
            >
              {k}
            </button>
          ))}
        </div>
        <div className="flex gap-4 font-mono text-sm">
          <span>Time: <strong className="text-[var(--accent)]">{timeLeft}s</strong></span>
          <span>Score: <strong>{score}</strong></span>
          <span>Streak: <strong className="text-amber-400">{streak}×</strong></span>
        </div>
      </div>

      {phase === 'ready' ? (
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] p-10">
          <p className="text-sm text-[var(--text-secondary)]">
            Strike each glowing key on your keyboard or tap the matching tile for 30 seconds.
          </p>
          <button
            type="button"
            onClick={() => start(mode)}
            className="mt-4 rounded-xl bg-[var(--accent)] px-6 py-3 font-display text-base font-bold text-[var(--accent-fg)]"
          >
            Start 30s Sprint
          </button>
        </div>
      ) : phase === 'done' ? (
        <div className="rounded-xl border border-[var(--accent)]/50 bg-[var(--bg-main)] p-8">
          <p className="text-xs uppercase tracking-wider text-[var(--text-muted)]">Sprint Complete</p>
          <p className="mt-1 font-mono text-4xl font-bold text-[var(--accent)]">{score} pts</p>
          <button
            type="button"
            onClick={() => start(mode)}
            className="mt-4 rounded-lg bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)]"
          >
            Play Again
          </button>
        </div>
      ) : (
        <>
          <div
            className={`mx-auto flex h-28 w-28 items-center justify-center rounded-2xl border-2 font-mono text-5xl font-extrabold transition-all ${
              flashErr
                ? 'border-[var(--status-error)] bg-[var(--status-error)]/20 text-[var(--status-error)]'
                : 'border-[var(--accent)] bg-[var(--bg-main)] text-[var(--accent)] shadow-lg'
            }`}
          >
            {target}
          </div>

          <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
            {keys.map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => handleHit(k)}
                className={`h-12 rounded-xl border font-mono text-base font-bold transition-transform active:scale-95 ${
                  k === target
                    ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                }`}
              >
                {k}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
};
