import React, { useCallback, useEffect, useState } from 'react';
import { Lightbulb, RotateCcw } from 'lucide-react';
import { THEMED_WORD_PACKS } from '../../data/dictionary/words';
import { usePlatform } from '../../context/PlatformContext';
import { soundFX } from '../../lib/audio/sound';

const MAX_WRONG = 6;
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

interface TargetWord {
  word: string;
  hint: string;
  category: string;
}

function pickRandomWord(packId: string): TargetWord {
  const packs =
    packId === 'all'
      ? THEMED_WORD_PACKS
      : THEMED_WORD_PACKS.filter((p) => p.id === packId);
  const chosenPack = packs[Math.floor(Math.random() * packs.length)] || THEMED_WORD_PACKS[0];
  const entry = chosenPack.words[Math.floor(Math.random() * chosenPack.words.length)];
  return { word: entry.word, hint: entry.hint, category: chosenPack.label };
}

export const Hangman: React.FC = () => {
  const { recordGameResult, getBestScore } = usePlatform();
  const [packId, setPackId] = useState('all');
  const [target, setTarget] = useState<TargetWord>(() => pickRandomWord('all'));
  const [guessed, setGuessed] = useState<Set<string>>(() => new Set());
  const [showHint, setShowHint] = useState(false);
  const [streak, setStreak] = useState(0);

  const best = getBestScore('hangman', 'Streak');

  const wrongLetters = Array.from(guessed).filter((ch) => !target.word.includes(ch));
  const wrongCount = wrongLetters.length;
  const isWon = target.word.split('').every((ch) => guessed.has(ch));
  const isLost = wrongCount >= MAX_WRONG;
  const finished = isWon || isLost;

  const startNext = useCallback(
    (nextPack = packId, keepStreak = true) => {
      setPackId(nextPack);
      setTarget(pickRandomWord(nextPack));
      setGuessed(new Set());
      setShowHint(false);
      if (!keepStreak) setStreak(0);
    },
    [packId]
  );

  const guessLetter = useCallback(
    (letter: string) => {
      if (finished || guessed.has(letter)) return;
      const next = new Set(guessed);
      next.add(letter);
      setGuessed(next);

      if (target.word.includes(letter)) {
        soundFX.pop();
        const solvedNow = target.word.split('').every((ch) => next.has(ch));
        if (solvedNow) {
          soundFX.victory();
          const nextStreak = streak + 1;
          setStreak(nextStreak);
          recordGameResult({
            gameId: 'hangman',
            mode: 'Streak',
            score: nextStreak,
            unit: 'streak',
          });
        }
      } else {
        soundFX.error();
        const wrongs = Array.from(next).filter((ch) => !target.word.includes(ch)).length;
        if (wrongs >= MAX_WRONG) {
          setStreak(0);
        }
      }
    },
    [finished, guessed, target.word, streak, recordGameResult]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (finished) {
        if (e.key === 'Enter') startNext(packId, isWon);
        return;
      }
      const ch = e.key.toUpperCase();
      if (/^[A-Z]$/.test(ch)) guessLetter(ch);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [finished, isWon, packId, guessLetter, startNext]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
        <div className="flex flex-wrap gap-1 rounded-lg bg-[var(--bg-elevated)] p-1">
          <button
            type="button"
            onClick={() => startNext('all', false)}
            className={`rounded-md px-2.5 py-1.5 text-xs font-medium ${
              packId === 'all' ? 'bg-[var(--accent)] text-[var(--accent-fg)]' : 'text-[var(--text-secondary)]'
            }`}
          >
            All Themes
          </button>
          {THEMED_WORD_PACKS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => startNext(p.id, false)}
              className={`rounded-md px-2.5 py-1.5 text-xs font-medium ${
                packId === p.id ? 'bg-[var(--accent)] text-[var(--accent-fg)]' : 'text-[var(--text-secondary)]'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-5 font-mono text-sm tabular-nums">
          <span>Streak: <strong className="text-[var(--accent)]">{streak}</strong></span>
          <span>Best: <strong className="text-[var(--text-secondary)]">{best ? best.score : ''}</strong></span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-main)] p-6 md:grid-cols-5">
        {/* Original Clean Vector Gallows Figure */}
        <div className="flex flex-col items-center justify-center md:col-span-2">
          <svg viewBox="0 0 200 200" className="h-48 w-48" role="img" aria-label={`Hangman figure: ${wrongCount} of ${MAX_WRONG} misses`}>
            {/* Gallows Frame */}
            <path d="M24 182 H130 M56 182 V24 H136 V46" stroke="var(--text-muted)" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            {/* 1. Head */}
            {wrongCount >= 1 && (
              <circle cx="136" cy="64" r="18" fill="none" stroke="var(--accent)" strokeWidth="4" />
            )}
            {/* 2. Torso */}
            {wrongCount >= 2 && (
              <line x1="136" y1="82" x2="136" y2="128" stroke="var(--accent)" strokeWidth="4" strokeLinecap="round" />
            )}
            {/* 3. Left Arm */}
            {wrongCount >= 3 && (
              <line x1="136" y1="94" x2="112" y2="114" stroke="var(--accent)" strokeWidth="4" strokeLinecap="round" />
            )}
            {/* 4. Right Arm */}
            {wrongCount >= 4 && (
              <line x1="136" y1="94" x2="160" y2="114" stroke="var(--accent)" strokeWidth="4" strokeLinecap="round" />
            )}
            {/* 5. Left Leg */}
            {wrongCount >= 5 && (
              <line x1="136" y1="128" x2="116" y2="160" stroke="var(--accent)" strokeWidth="4" strokeLinecap="round" />
            )}
            {/* 6. Right Leg */}
            {wrongCount >= 6 && (
              <line x1="136" y1="128" x2="156" y2="160" stroke="var(--status-error)" strokeWidth="4" strokeLinecap="round" />
            )}
          </svg>
          <p className="mt-2 font-mono text-xs text-[var(--text-muted)]">
            {MAX_WRONG - wrongCount} guesses remaining · Category: {target.category}
          </p>
        </div>

        {/* Word Display + Keyboard */}
        <div className="flex flex-col justify-between space-y-5 md:col-span-3">
          <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
            {target.word.split('').map((ch, idx) => {
              const revealed = guessed.has(ch) || isLost;
              return (
                <span
                  key={idx}
                  className={`flex h-12 w-10 items-center justify-center border-b-2 font-mono text-2xl font-bold ${
                    isLost && !guessed.has(ch)
                      ? 'border-[var(--status-error)] text-[var(--status-error)]'
                      : revealed
                      ? 'border-[var(--accent)] text-[var(--text-primary)]'
                      : 'border-[var(--border-strong)] text-transparent'
                  }`}
                >
                  {revealed ? ch : '_'}
                </span>
              );
            })}
          </div>

          <div className="text-center">
            {showHint ? (
              <p className="text-sm text-[var(--text-secondary)]">Clue: {target.hint}</p>
            ) : (
              !finished && (
                <button
                  type="button"
                  onClick={() => setShowHint(true)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent)] hover:underline"
                >
                  <Lightbulb className="h-3.5 w-3.5" />
                  Show Category Clue
                </button>
              )
            )}
          </div>

          {finished ? (
            <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-4 text-center">
              <p className={`text-sm font-bold ${isWon ? 'text-[var(--status-success)]' : 'text-[var(--status-error)]'}`}>
                {isWon ? `Solved! The word was ${target.word}.` : `Out of guesses the word was ${target.word}.`}
              </p>
              <button
                type="button"
                onClick={() => startNext(packId, isWon)}
                className="mt-3 inline-flex items-center gap-2 rounded-lg bg-[var(--accent)] px-5 py-2 text-sm font-semibold text-[var(--accent-fg)]"
              >
                <RotateCcw className="h-4 w-4" />
                {isWon ? 'Next Word' : 'Try Again'}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-7 gap-1.5 sm:grid-cols-9">
              {ALPHABET.map((letter) => {
                const used = guessed.has(letter);
                const hit = used && target.word.includes(letter);
                return (
                  <button
                    key={letter}
                    type="button"
                    disabled={used}
                    onClick={() => guessLetter(letter)}
                    className={`h-10 rounded-lg border font-mono text-sm font-bold transition-colors touch-manipulation ${
                      hit
                        ? 'border-[var(--status-success)] bg-[var(--status-success)]/20 text-[var(--status-success)]'
                        : used
                        ? 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 text-[var(--text-muted)] opacity-35'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent)]'
                    }`}
                  >
                    {letter}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Hangman;
