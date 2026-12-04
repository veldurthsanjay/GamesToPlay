import React, { useCallback, useEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { COMMON_TYPING_WORDS, HARD_TYPING_WORDS } from '../../data/dictionary/words';
import { usePlatform } from '../../context/PlatformContext';
import { soundFX } from '../../lib/audio/sound';

type VocabMode = 'Standard' | 'Hard';

function pickWord(vocab: VocabMode, solvedCount: number): string {
  const pool =
    vocab === 'Hard' || solvedCount >= 18
      ? [...COMMON_TYPING_WORDS.filter((w) => w.length >= 5), ...HARD_TYPING_WORDS]
      : solvedCount >= 8
      ? COMMON_TYPING_WORDS.filter((w) => w.length >= 4)
      : COMMON_TYPING_WORDS.filter((w) => w.length <= 6);
  return pool[Math.floor(Math.random() * pool.length)];
}

export const WordTyper: React.FC = () => {
  const { recordGameResult, getBestScore } = usePlatform();
  const [vocab, setVocab] = useState<VocabMode>('Standard');
  const [status, setStatus] = useState<'idle' | 'running' | 'finished'>('idle');
  const [timeLeft, setTimeLeft] = useState(60);
  const [word, setWord] = useState(() => pickWord('Standard', 0));
  const [nextWord, setNextWord] = useState(() => pickWord('Standard', 1));
  const [typed, setTyped] = useState('');
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [solvedWords, setSolvedWords] = useState(0);
  const [correctKeys, setCorrectKeys] = useState(0);
  const [wrongKeys, setWrongKeys] = useState(0);
  const [flashError, setFlashError] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const stateRef = useRef({ score: 0, correctKeys: 0, wrongKeys: 0 });
  stateRef.current = { score, correctKeys, wrongKeys };

  const best = getBestScore('word-typer', vocab);

  const start = useCallback(
    (nextVocab = vocab) => {
      setVocab(nextVocab);
      setWord(pickWord(nextVocab, 0));
      setNextWord(pickWord(nextVocab, 1));
      setTyped('');
      setScore(0);
      setCombo(0);
      setSolvedWords(0);
      setCorrectKeys(0);
      setWrongKeys(0);
      setTimeLeft(60);
      setStatus('running');
      setTimeout(() => inputRef.current?.focus(), 20);
    },
    [vocab]
  );

  useEffect(() => {
    if (status !== 'running') return;
    const t = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(t);
          setStatus('finished');
          soundFX.victory();
          const total = stateRef.current.correctKeys + stateRef.current.wrongKeys;
          const acc = total > 0 ? Math.round((stateRef.current.correctKeys / total) * 100) : 100;
          recordGameResult({
            gameId: 'word-typer',
            mode: vocab,
            score: stateRef.current.score,
            unit: 'pts',
            accuracy: acc,
            durationSec: 60,
          });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [status, vocab, recordGameResult]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (status === 'finished') return;
    const val = e.target.value.toLowerCase().replace(/[^a-z]/g, '');
    if (status === 'idle' && val.length > 0) {
      setStatus('running');
    }

    if (val.length > typed.length) {
      const idx = val.length - 1;
      if (word[idx] === val[idx]) {
        setCorrectKeys((c) => c + 1);
        soundFX.tick();
        if (val === word) {
          const nextCombo = combo + 1;
          const mult = Math.min(5, 1 + Math.floor(nextCombo / 3));
          setScore((s) => s + word.length * 5 * mult);
          setCombo(nextCombo);
          const nextSolved = solvedWords + 1;
          setSolvedWords(nextSolved);
          setWord(nextWord);
          setNextWord(pickWord(vocab, nextSolved + 1));
          setTyped('');
          soundFX.success();
          return;
        }
        setTyped(val);
      } else {
        // Reject wrong character, flash feedback, reset combo
        setWrongKeys((w) => w + 1);
        setCombo(0);
        soundFX.error();
        setFlashError(true);
        setTimeout(() => setFlashError(false), 180);
      }
    } else {
      setTyped(val);
    }
  };

  const multiplier = Math.min(5, 1 + Math.floor(combo / 3));
  const totalKeys = correctKeys + wrongKeys;
  const accuracy = totalKeys > 0 ? Math.round((correctKeys / totalKeys) * 100) : 100;
  const elapsedSec = Math.max(1, 60 - timeLeft);
  const wpm = status === 'idle' ? 0 : Math.round(correctKeys / 5 / (elapsedSec / 60));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
        <div className="flex gap-1 rounded-lg bg-[var(--bg-elevated)] p-1">
          {(['Standard', 'Hard'] as VocabMode[]).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => start(v)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium ${
                vocab === v ? 'bg-[var(--accent)] text-[var(--accent-fg)]' : 'text-[var(--text-secondary)]'
              }`}
            >
              {v} Vocab
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-5 font-mono text-sm tabular-nums">
          <span>Time: <strong className="text-[var(--accent)]">{timeLeft}s</strong></span>
          <span>Score: <strong>{score}</strong></span>
          <span>Combo: <strong className="text-[var(--accent)]">{multiplier}×</strong></span>
          <span>Best: <strong className="text-[var(--text-secondary)]">{best ? `${best.score} pts` : ''}</strong></span>
        </div>
      </div>

      {status !== 'finished' ? (
        <div
          onClick={() => inputRef.current?.focus()}
          className={`flex flex-col items-center justify-center rounded-2xl border-2 bg-[var(--bg-main)] px-6 py-10 text-center transition-colors ${
            flashError ? 'border-[var(--status-error)]' : 'border-[var(--border-subtle)]'
          }`}
        >
          <p className="text-xs text-[var(--text-muted)]">
            {solvedWords} words cleared · {accuracy}% accuracy · {wpm} WPM
          </p>

          <div className="my-6 font-mono text-4xl font-bold tracking-wider sm:text-5xl select-none">
            {word.split('').map((ch, i) => (
              <span
                key={i}
                className={
                  i < typed.length
                    ? 'text-[var(--accent)]'
                    : i === typed.length
                    ? 'text-[var(--text-primary)] underline decoration-[var(--accent)] decoration-2 underline-offset-8'
                    : 'text-[var(--text-muted)]'
                }
              >
                {ch}
              </span>
            ))}
          </div>

          <p className="text-xs font-mono text-[var(--text-muted)]">Next up: {nextWord}</p>

          <div className="mt-6 flex w-full max-w-sm">
            <input
              ref={inputRef}
              type="text"
              value={typed}
              onChange={handleChange}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck={false}
              aria-label="Type the displayed word"
              placeholder={status === 'idle' ? 'Start typing the word above...' : 'Keep typing...'}
              className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-3 text-center font-mono text-lg text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-main)] p-8 text-center">
          <p className="text-xs font-medium text-[var(--accent)]">60s Word Typer Finished</p>
          <h2 className="mt-1 font-display text-4xl font-bold tabular-nums text-[var(--text-primary)]">
            {score} points
          </h2>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            {solvedWords} words · {wpm} WPM · {accuracy}% accuracy
          </p>
          <button
            type="button"
            onClick={() => start(vocab)}
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[var(--accent)] px-6 py-2.5 text-sm font-semibold text-[var(--accent-fg)]"
          >
            <RotateCcw className="h-4 w-4" />
            Play Again
          </button>
        </div>
      )}
    </div>
  );
};

export default WordTyper;
