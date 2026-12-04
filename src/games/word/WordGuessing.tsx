import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Check, Delete, RotateCcw, Share2 } from 'lucide-react';
import { WORDS_4, WORDS_5, WORDS_6 } from '../../data/dictionary/words';
import { usePlatform } from '../../context/PlatformContext';
import { soundFX } from '../../lib/audio/sound';
import { createDailyRng, getUtcDateKey, parseChallengeParams, pickSeeded } from '../../lib/daily/seed';

type GuessMode = 'daily-5' | 'unlimited-4' | 'unlimited-5' | 'unlimited-6';
type LetterState = 'correct' | 'present' | 'absent';

const MAX_ATTEMPTS = 6;
const KB_ROWS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];

function getDict(length: number): string[] {
  if (length === 4) return WORDS_4;
  if (length === 6) return WORDS_6;
  return WORDS_5;
}

function evaluateGuess(guess: string, target: string): LetterState[] {
  const result: LetterState[] = Array(target.length).fill('absent');
  const counts: Record<string, number> = {};

  for (let i = 0; i < target.length; i++) {
    if (guess[i] === target[i]) {
      result[i] = 'correct';
    } else {
      counts[target[i]] = (counts[target[i]] || 0) + 1;
    }
  }
  for (let i = 0; i < target.length; i++) {
    if (result[i] === 'correct') continue;
    const ch = guess[i];
    if (counts[ch] && counts[ch] > 0) {
      result[i] = 'present';
      counts[ch] -= 1;
    }
  }
  return result;
}

export const WordGuessing: React.FC = () => {
  const location = useLocation();
  const { daily: initialDaily } = useMemo(() => parseChallengeParams(location.search), [location.search]);
  const { recordGameResult, getBestScore } = usePlatform();

  const [mode, setMode] = useState<GuessMode>(initialDaily ? 'daily-5' : 'daily-5');
  const wordLength = mode === 'unlimited-4' ? 4 : mode === 'unlimited-6' ? 6 : 5;
  const isDaily = mode === 'daily-5';

  const pickTarget = useCallback((m: GuessMode): string => {
    if (m === 'daily-5') {
      const rng = createDailyRng('word-guessing');
      return pickSeeded(WORDS_5, rng);
    }
    const len = m === 'unlimited-4' ? 4 : m === 'unlimited-6' ? 6 : 5;
    const pool = getDict(len);
    return pool[Math.floor(Math.random() * pool.length)];
  }, []);

  const [target, setTarget] = useState<string>(() => pickTarget('daily-5'));
  const [guesses, setGuesses] = useState<string[]>([]);
  const [current, setCurrent] = useState('');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState<'playing' | 'won' | 'lost'>('playing');
  const [streak, setStreak] = useState(0);
  const [copied, setCopied] = useState(false);

  const dictSet = useMemo(() => new Set(getDict(wordLength)), [wordLength]);
  const best = getBestScore('word-guessing', isDaily ? 'Daily' : `${wordLength}-Letter`);

  const resetGame = useCallback(
    (nextMode = mode, keepStreak = true) => {
      setMode(nextMode);
      setTarget(pickTarget(nextMode));
      setGuesses([]);
      setCurrent('');
      setMessage('');
      setStatus('playing');
      setCopied(false);
      if (!keepStreak) setStreak(0);
    },
    [mode, pickTarget]
  );

  const evaluations = useMemo(
    () => guesses.map((g) => evaluateGuess(g, target)),
    [guesses, target]
  );

  // Best known state per keyboard letter
  const keyStates = useMemo(() => {
    const rank: Record<LetterState, number> = { absent: 1, present: 2, correct: 3 };
    const map: Record<string, LetterState> = {};
    guesses.forEach((g, gi) => {
      g.split('').forEach((ch, ci) => {
        const st = evaluations[gi][ci];
        if (!map[ch] || rank[st] > rank[map[ch]]) {
          map[ch] = st;
        }
      });
    });
    return map;
  }, [guesses, evaluations]);

  const submitGuess = useCallback(() => {
    if (status !== 'playing') return;
    if (current.length < wordLength) {
      setMessage(`Enter a ${wordLength}-letter word.`);
      soundFX.error();
      return;
    }
    if (!dictSet.has(current)) {
      setMessage(`"${current}" is not in the local word list.`);
      soundFX.error();
      return;
    }

    const nextGuesses = [...guesses, current];
    setGuesses(nextGuesses);
    setCurrent('');
    setMessage('');

    if (current === target) {
      setStatus('won');
      soundFX.victory();
      const nextStreak = streak + 1;
      setStreak(nextStreak);
      recordGameResult({
        gameId: 'word-guessing',
        mode: isDaily ? 'Daily' : `${wordLength}-Letter`,
        score: nextStreak,
        unit: 'streak',
        isDaily,
      });
    } else if (nextGuesses.length >= MAX_ATTEMPTS) {
      setStatus('lost');
      setStreak(0);
      soundFX.error();
    } else {
      soundFX.pop();
    }
  }, [status, current, wordLength, dictSet, guesses, target, streak, isDaily, recordGameResult]);

  const handleKeyInput = useCallback(
    (key: string) => {
      if (status !== 'playing') return;
      if (key === 'ENTER') {
        submitGuess();
        return;
      }
      if (key === 'BACK') {
        setCurrent((prev) => prev.slice(0, -1));
        setMessage('');
        return;
      }
      if (/^[A-Z]$/.test(key) && current.length < wordLength) {
        soundFX.tick();
        setCurrent((prev) => prev + key);
        setMessage('');
      }
    },
    [status, submitGuess, current.length, wordLength]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'Enter') {
        e.preventDefault();
        handleKeyInput('ENTER');
      } else if (e.key === 'Backspace') {
        handleKeyInput('BACK');
      } else if (/^[a-zA-Z]$/.test(e.key)) {
        handleKeyInput(e.key.toUpperCase());
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleKeyInput]);

  const shareGrid = async () => {
    const rows = evaluations
      .map((row) =>
        row.map((st) => (st === 'correct' ? '🟩' : st === 'present' ? '🟨' : '⬛')).join('')
      )
      .join('\n');
    const header = isDaily
      ? `GamesToPlay Word Guessing (${getUtcDateKey()}) ${status === 'won' ? guesses.length : 'X'}/${MAX_ATTEMPTS}`
      : `GamesToPlay ${wordLength}-Letter Word Guessing ${status === 'won' ? guesses.length : 'X'}/${MAX_ATTEMPTS}`;
    try {
      await navigator.clipboard.writeText(`${header}\n${rows}\nhttps://gamestoplay.online/word-guessing`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const stateClasses = (st: LetterState) => {
    if (st === 'correct') return 'border-[#22C55E] bg-[#22C55E] text-[#0D1321]';
    if (st === 'present') return 'border-[#F59E0B] bg-[#F59E0B] text-[#0D1321]';
    return 'border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-muted)]';
  };

  const stateSymbol = (st: LetterState) => (st === 'correct' ? '✓' : st === 'present' ? '~' : '×');

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
        <div className="flex flex-wrap gap-1 rounded-lg bg-[var(--bg-elevated)] p-1">
          {[
            { id: 'daily-5', label: 'Daily 5-Letter' },
            { id: 'unlimited-4', label: '4 Letters' },
            { id: 'unlimited-5', label: '5 Letters' },
            { id: 'unlimited-6', label: '6 Letters' },
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => resetGame(m.id as GuessMode, false)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium ${
                mode === m.id ? 'bg-[var(--accent)] text-[var(--accent-fg)]' : 'text-[var(--text-secondary)]'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-4 font-mono text-xs tabular-nums text-[var(--text-muted)]">
          <span>Streak: <strong className="text-[var(--accent)]">{streak}</strong></span>
          <span>Best: <strong className="text-[var(--text-secondary)]">{best ? best.score : ''}</strong></span>
        </div>
      </div>

      <div className="flex flex-col items-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3 py-6 sm:p-6">
        {isDaily && (
          <p className="mb-3 text-xs text-[var(--text-muted)]">
            Today&rsquo;s Challenge · {getUtcDateKey()}
          </p>
        )}

        {/* Guess Board */}
        <div className="space-y-2">
          {Array.from({ length: MAX_ATTEMPTS }).map((_, rowIdx) => {
            const committed = rowIdx < guesses.length;
            const isCurrentRow = rowIdx === guesses.length && status === 'playing';
            const rowWord = committed ? guesses[rowIdx] : isCurrentRow ? current : '';

            return (
              <div
                key={rowIdx}
                style={{ gridTemplateColumns: `repeat(${wordLength}, minmax(0, 1fr))` }}
                className="grid gap-1.5 sm:gap-2"
              >
                {Array.from({ length: wordLength }).map((__, colIdx) => {
                  const ch = rowWord[colIdx] || '';
                  const st = committed ? evaluations[rowIdx][colIdx] : null;

                  return (
                    <div
                      key={colIdx}
                      aria-label={st ? `${ch}: ${st}` : ch || 'empty'}
                      className={`relative flex h-12 w-12 items-center justify-center rounded-lg border-2 font-mono text-xl font-bold sm:h-14 sm:w-14 sm:text-2xl ${
                        st
                          ? stateClasses(st)
                          : ch
                          ? 'border-[var(--accent)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)]'
                      }`}
                    >
                      <span>{ch}</span>
                      {st && (
                        <span className="absolute right-1 top-0.5 text-[9px] font-bold opacity-75" aria-hidden="true">
                          {stateSymbol(st)}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>

        {/* Status / Message */}
        <div className="mt-4 min-h-[24px] text-center">
          {message && <p className="text-xs font-medium text-[var(--status-warning)]">{message}</p>}
          {status === 'won' && (
            <p className="text-sm font-bold text-[var(--status-success)]">
              Solved in {guesses.length}/{MAX_ATTEMPTS} attempts!
            </p>
          )}
          {status === 'lost' && (
            <p className="text-sm font-bold text-[var(--status-error)]">
              The word was <span className="font-mono">{target}</span>.
            </p>
          )}
        </div>

        {status !== 'playing' && (
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={shareGrid}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-medium text-[var(--text-primary)]"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-[var(--status-success)]" /> : <Share2 className="h-3.5 w-3.5" />}
              {copied ? 'Result Copied' : 'Share Result'}
            </button>
            <button
              type="button"
              onClick={() => resetGame(isDaily ? 'unlimited-5' : mode, status === 'won')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-fg)]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {isDaily ? 'Play Unlimited 5-Letter' : 'Next Word'}
            </button>
          </div>
        )}

        {/* On-Screen QWERTY Keyboard */}
        <div className="mt-5 w-full max-w-lg space-y-1.5">
          {KB_ROWS.map((row, ri) => (
            <div key={ri} className="flex justify-center gap-1 sm:gap-1.5">
              {ri === 2 && (
                <button
                  type="button"
                  onClick={() => handleKeyInput('ENTER')}
                  className="flex h-11 items-center justify-center rounded-lg bg-[var(--accent)] px-2.5 text-xs font-bold text-[var(--accent-fg)] sm:px-3"
                >
                  ENTER
                </button>
              )}
              {row.split('').map((letter) => {
                const st = keyStates[letter];
                return (
                  <button
                    key={letter}
                    type="button"
                    onClick={() => handleKeyInput(letter)}
                    className={`flex h-11 flex-1 items-center justify-center rounded-lg border font-mono text-xs font-bold sm:text-sm touch-manipulation ${
                      st
                        ? stateClasses(st)
                        : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    {letter}
                  </button>
                );
              })}
              {ri === 2 && (
                <button
                  type="button"
                  onClick={() => handleKeyInput('BACK')}
                  aria-label="Backspace"
                  className="flex h-11 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 text-[var(--text-primary)] sm:px-3"
                >
                  <Delete className="h-4 w-4" />
                </button>
              )}
            </div>
          ))}
        </div>

        <p className="mt-4 text-[11px] text-[var(--text-muted)]">
          Legend: ✓ Exact spot · ~ In word, different spot · × Not in word
        </p>
      </div>
    </div>
  );
};

export default WordGuessing;
