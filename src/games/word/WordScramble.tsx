import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Lightbulb, RotateCcw, Shuffle, SkipForward } from 'lucide-react';
import { WORDS_4, WORDS_5, WORDS_6, HARD_TYPING_WORDS } from '../../data/dictionary/words';
import {
  WORD_SCRAMBLE_CATEGORIES,
  WordScrambleCategoryId,
  getThemedWordPool,
} from '../../data/dictionary/word-scramble-themes';
import { usePlatform } from '../../context/PlatformContext';
import { soundFX } from '../../lib/audio/sound';
import { createDailyRng, getUtcDateKey, parseChallengeParams, pickSeeded, shuffleSeeded } from '../../lib/daily/seed';

type Difficulty = 'Easy' | 'Medium' | 'Hard';
type PlayMode = 'Timed' | 'Untimed' | 'Daily';

function getClassicPool(diff: Difficulty): string[] {
  if (diff === 'Easy') return [...WORDS_4.slice(0, 120), ...WORDS_5.slice(0, 120)];
  if (diff === 'Medium') return WORDS_6.slice(0, 220);
  return HARD_TYPING_WORDS.map((w) => w.toUpperCase()).filter((w) => w.length >= 7 && w.length <= 10);
}

function getPool(diff: Difficulty, category: WordScrambleCategoryId): string[] {
  if (category === 'all') {
    const merged = new Set<string>([...getClassicPool(diff), ...getThemedWordPool('all', diff)]);
    return Array.from(merged);
  }
  return getThemedWordPool(category, diff);
}

function pickNextWord(pool: string[], excludeWord?: string): string {
  if (pool.length <= 1) return pool[0] || 'PUZZLE';
  const candidates = excludeWord ? pool.filter((w) => w !== excludeWord) : pool;
  const source = candidates.length > 0 ? candidates : pool;
  return source[Math.floor(Math.random() * source.length)];
}

function scrambleWord(word: string, rng: () => number): string[] {
  const letters = word.split('');
  let shuffled = shuffleSeeded(letters, rng);
  let tries = 0;
  while (shuffled.join('') === word && tries < 8) {
    shuffled = shuffleSeeded(letters, rng);
    tries++;
  }
  return shuffled;
}

export const WordScramble: React.FC = () => {
  const location = useLocation();
  const { daily: initialDaily } = useMemo(() => parseChallengeParams(location.search), [location.search]);
  const { recordGameResult, getBestScore } = usePlatform();

  const [playMode, setPlayMode] = useState<PlayMode>(initialDaily ? 'Daily' : 'Timed');
  const [difficulty, setDifficulty] = useState<Difficulty>('Easy');
  const [category, setCategory] = useState<WordScrambleCategoryId>('all');
  const [dailyQueue, setDailyQueue] = useState<string[]>([]);
  const [dailyIdx, setDailyIdx] = useState(0);
  const [target, setTarget] = useState('');
  const [tiles, setTiles] = useState<{ id: number; ch: string; used: boolean }[]>([]);
  const [answerIds, setAnswerIds] = useState<number[]>([]);
  const [score, setScore] = useState(0);
  const [solved, setSolved] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [timeLeft, setTimeLeft] = useState(90);
  const [status, setStatus] = useState<'playing' | 'finished'>('playing');
  const [feedback, setFeedback] = useState<string>('');

  const activeCategoryLabel = useMemo(() => {
    if (category === 'all') return 'All Categories';
    return WORD_SCRAMBLE_CATEGORIES.find((c) => c.id === category)?.label || 'All Categories';
  }, [category]);

  const modeKey =
    playMode === 'Daily'
      ? `Daily ${getUtcDateKey()}`
      : category === 'all'
        ? `${playMode} ${difficulty}`
        : `${playMode} ${difficulty} · ${activeCategoryLabel}`;
  const best = getBestScore('word-scramble', modeKey);

  const loadWord = useCallback((word: string, rng: () => number = Math.random) => {
    setTarget(word);
    const scrambled = scrambleWord(word, rng);
    setTiles(scrambled.map((ch, id) => ({ id, ch, used: false })));
    setAnswerIds([]);
    setHintsUsed(0);
    setFeedback('');
  }, []);

  const initSession = useCallback(
    (nextMode = playMode, nextDiff = difficulty, nextCat = category) => {
      setPlayMode(nextMode);
      setDifficulty(nextDiff);
      setCategory(nextCat);
      setScore(0);
      setSolved(0);
      setTimeLeft(90);
      setStatus('playing');

      if (nextMode === 'Daily') {
        const rng = createDailyRng('word-scramble');
        const pool = [...WORDS_5.slice(0, 180), ...WORDS_6.slice(0, 180)];
        const picked: string[] = [];
        while (picked.length < 5) {
          const w = pickSeeded(pool, rng);
          if (!picked.includes(w)) picked.push(w);
        }
        setDailyQueue(picked);
        setDailyIdx(0);
        loadWord(picked[0], rng);
      } else {
        const pool = getPool(nextDiff, nextCat);
        const w = pickNextWord(pool);
        loadWord(w);
      }
    },
    [playMode, difficulty, category, loadWord]
  );

  useEffect(() => {
    initSession(initialDaily ? 'Daily' : 'Timed', 'Easy', 'all');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Countdown timer for Timed mode
  useEffect(() => {
    if (playMode !== 'Timed' || status !== 'playing') return;
    const t = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(t);
          setStatus('finished');
          soundFX.victory();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [playMode, status]);

  // Save timed result when timer reaches 0
  useEffect(() => {
    if (playMode === 'Timed' && status === 'finished' && score > 0) {
      recordGameResult({
        gameId: 'word-scramble',
        mode: modeKey,
        score,
        unit: 'pts',
        durationSec: 90,
      });
    }
  }, [playMode, status, score, modeKey, recordGameResult]);

  const currentAnswer = answerIds
    .map((id) => tiles.find((t) => t.id === id)?.ch ?? '')
    .join('');

  const handleCorrectWord = useCallback(
    (bonusPoints: number) => {
      soundFX.success();
      const nextScore = score + bonusPoints;
      const nextSolved = solved + 1;
      setScore(nextScore);
      setSolved(nextSolved);
      setFeedback(`Correct! +${bonusPoints} pts`);

      if (playMode === 'Daily') {
        const nextIdx = dailyIdx + 1;
        if (nextIdx >= dailyQueue.length) {
          setStatus('finished');
          soundFX.victory();
          recordGameResult({
            gameId: 'word-scramble',
            mode: `Daily ${getUtcDateKey()}`,
            score: nextScore,
            unit: 'pts',
            isDaily: true,
          });
          return;
        }
        setDailyIdx(nextIdx);
        setTimeout(() => loadWord(dailyQueue[nextIdx]), 420);
      } else {
        const pool = getPool(difficulty, category);
        const nextWord = pickNextWord(pool, target);
        setTimeout(() => loadWord(nextWord), 380);
      }
    },
    [score, solved, playMode, dailyIdx, dailyQueue, difficulty, category, target, loadWord, recordGameResult]
  );

  const pickTile = useCallback(
    (tileId: number) => {
      if (status !== 'playing') return;
      const tile = tiles.find((t) => t.id === tileId);
      if (!tile || tile.used) return;
      soundFX.click();

      const nextTiles = tiles.map((t) => (t.id === tileId ? { ...t, used: true } : t));
      const nextIds = [...answerIds, tileId];
      setTiles(nextTiles);
      setAnswerIds(nextIds);

      const formed = nextIds.map((id) => nextTiles.find((t) => t.id === id)!.ch).join('');
      if (formed.length === target.length) {
        if (formed === target) {
          const pts = Math.max(10, target.length * 15 - hintsUsed * 15);
          handleCorrectWord(pts);
        } else {
          soundFX.error();
          setFeedback('Not quite tap letters to adjust or press Backspace.');
        }
      }
    },
    [status, tiles, answerIds, target, hintsUsed, handleCorrectWord]
  );

  const removeLastTile = useCallback(() => {
    if (answerIds.length === 0 || status !== 'playing') return;
    const lastId = answerIds[answerIds.length - 1];
    setAnswerIds((prev) => prev.slice(0, -1));
    setTiles((prev) => prev.map((t) => (t.id === lastId ? { ...t, used: false } : t)));
    setFeedback('');
  }, [answerIds, status]);

  const removeSpecificAnswerIndex = (idx: number) => {
    if (status !== 'playing') return;
    const removedId = answerIds[idx];
    setAnswerIds((prev) => prev.filter((_, i) => i !== idx));
    setTiles((prev) => prev.map((t) => (t.id === removedId ? { ...t, used: false } : t)));
    setFeedback('');
  };

  const shuffleRemaining = useCallback(() => {
    setTiles((prev) => {
      const copy = [...prev];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    });
  }, []);

  const useHint = () => {
    if (status !== 'playing' || !target) return;
    // Place the next correct letter in position
    let prefixMatch = 0;
    while (prefixMatch < currentAnswer.length && currentAnswer[prefixMatch] === target[prefixMatch]) {
      prefixMatch++;
    }
    const keptIds = answerIds.slice(0, prefixMatch);
    const neededChar = target[prefixMatch];
    if (!neededChar) return;

    const keptSet = new Set(keptIds);
    const matchingTile = tiles.find((t) => t.ch === neededChar && !keptSet.has(t.id));
    if (!matchingTile) return;

    const nextIds = [...keptIds, matchingTile.id];
    const nextUsedSet = new Set(nextIds);
    const nextTiles = tiles.map((t) => ({ ...t, used: nextUsedSet.has(t.id) }));
    setTiles(nextTiles);
    setAnswerIds(nextIds);
    setHintsUsed((h) => h + 1);
    soundFX.pop();

    const formed = nextIds.map((id) => nextTiles.find((t) => t.id === id)!.ch).join('');
    if (formed === target) {
      handleCorrectWord(Math.max(10, target.length * 15 - (hintsUsed + 1) * 15));
    }
  };

  const skipWord = () => {
    if (status !== 'playing') return;
    soundFX.error();
    if (playMode === 'Daily') {
      const nextIdx = dailyIdx + 1;
      if (nextIdx >= dailyQueue.length) {
        setStatus('finished');
        recordGameResult({
          gameId: 'word-scramble',
          mode: `Daily ${getUtcDateKey()}`,
          score,
          unit: 'pts',
          isDaily: true,
        });
        return;
      }
      setDailyIdx(nextIdx);
      loadWord(dailyQueue[nextIdx]);
    } else {
      const pool = getPool(difficulty, category);
      loadWord(pickNextWord(pool, target));
    }
  };

  // Physical keyboard support
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (status !== 'playing') return;
      if (e.key === 'Backspace') {
        e.preventDefault();
        removeLastTile();
        return;
      }
      if (e.key === ' ') {
        e.preventDefault();
        shuffleRemaining();
        return;
      }
      const ch = e.key.toUpperCase();
      if (/^[A-Z]$/.test(ch)) {
        const match = tiles.find((t) => !t.used && t.ch === ch);
        if (match) pickTile(match.id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [status, tiles, pickTile, removeLastTile, shuffleRemaining]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
        <div className="flex flex-wrap gap-1 rounded-lg bg-[var(--bg-elevated)] p-1">
          {(['Timed', 'Untimed', 'Daily'] as PlayMode[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => initSession(m, difficulty)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium ${
                playMode === m ? 'bg-[var(--accent)] text-[var(--accent-fg)]' : 'text-[var(--text-secondary)]'
              }`}
            >
              {m === 'Timed' ? 'Timed 90s' : m === 'Daily' ? 'Daily (5 Words)' : 'Untimed'}
            </button>
          ))}
        </div>

        {playMode !== 'Daily' && (
          <div className="flex gap-1 rounded-lg bg-[var(--bg-elevated)] p-1">
            {(['Easy', 'Medium', 'Hard'] as Difficulty[]).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => initSession(playMode, d, category)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                  difficulty === d ? 'bg-[var(--bg-surface)] text-[var(--accent)]' : 'text-[var(--text-muted)]'
                }`}
              >
                {d}
              </button>
            ))}
          </div>
        )}
      </div>

      {playMode !== 'Daily' && (
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Word category">
          <button
            type="button"
            onClick={() => initSession(playMode, difficulty, 'all')}
            className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
              category === 'all'
                ? 'border-[var(--accent)] bg-[var(--accent)]/15 text-[var(--accent)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            All Categories
          </button>
          {WORD_SCRAMBLE_CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => initSession(playMode, difficulty, c.id)}
              className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                category === c.id
                  ? 'border-[var(--accent)] bg-[var(--accent)]/15 text-[var(--accent)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {c.shortLabel}
            </button>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4 font-mono text-sm tabular-nums">
        <div className="flex items-center gap-5">
          {playMode === 'Timed' && (
            <span>Time: <strong className="text-[var(--accent)]">{timeLeft}s</strong></span>
          )}
          {playMode === 'Daily' && (
            <span>Word: <strong className="text-[var(--accent)]">{dailyIdx + 1} / 5</strong></span>
          )}
          <span>Score: <strong>{score}</strong></span>
          <span>Solved: <strong>{solved}</strong></span>
        </div>
        <span>Best: <strong className="text-[var(--text-secondary)]">{best ? `${best.score} pts` : ''}</strong></span>
      </div>

      {status === 'playing' ? (
        <div className="flex flex-col items-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-main)] p-6 text-center sm:p-8">
          <p className="text-xs text-[var(--text-muted)]">
            {playMode !== 'Daily' && category !== 'all' ? `${activeCategoryLabel} · ` : ''}
            Tap letter tiles or type directly on your keyboard ({target.length} letters)
          </p>

          {/* Answer Slots */}
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            {Array.from({ length: target.length }).map((_, idx) => {
              const tileId = answerIds[idx];
              const letter = tileId !== undefined ? tiles.find((t) => t.id === tileId)?.ch : '';
              return (
                <button
                  key={idx}
                  type="button"
                  disabled={!letter}
                  onClick={() => removeSpecificAnswerIndex(idx)}
                  aria-label={letter ? `Remove ${letter}` : `Empty slot ${idx + 1}`}
                  className={`flex h-13 w-12 items-center justify-center rounded-xl border-2 font-mono text-2xl font-bold transition-colors sm:h-14 sm:w-13 ${
                    letter
                      ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]'
                      : 'border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] text-transparent'
                  }`}
                >
                  {letter || '_'}
                </button>
              );
            })}
          </div>

          <p className="mt-3 min-h-[20px] text-xs font-medium text-[var(--text-secondary)]">
            {feedback}
          </p>

          {/* Scrambled Pool Tiles */}
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {tiles.map((t) => (
              <button
                key={t.id}
                type="button"
                disabled={t.used}
                onClick={() => pickTile(t.id)}
                className={`flex h-13 w-12 items-center justify-center rounded-xl border-2 font-mono text-2xl font-bold transition-all sm:h-14 sm:w-13 touch-manipulation ${
                  t.used
                    ? 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]/30 text-[var(--text-muted)] opacity-30'
                    : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent)] active:scale-95'
                }`}
              >
                {t.ch}
              </button>
            ))}
          </div>

          {/* Utility Buttons */}
          <div className="mt-7 flex flex-wrap justify-center gap-2.5">
            <button
              type="button"
              onClick={shuffleRemaining}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)]"
            >
              <Shuffle className="h-3.5 w-3.5" />
              Shuffle
            </button>
            <button
              type="button"
              onClick={useHint}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)]"
            >
              <Lightbulb className="h-3.5 w-3.5 text-[var(--accent)]" />
              Hint (-15 pts)
            </button>
            <button
              type="button"
              onClick={skipWord}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs font-medium text-[var(--text-secondary)]"
            >
              <SkipForward className="h-3.5 w-3.5" />
              Skip
            </button>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-main)] p-8 text-center">
          <p className="text-xs font-medium text-[var(--accent)]">{modeKey} Complete</p>
          <h2 className="mt-1 font-display text-4xl font-bold tabular-nums text-[var(--text-primary)]">
            {score} points
          </h2>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            {solved} words unscrambled
          </p>
          <button
            type="button"
            onClick={() => initSession(playMode, difficulty)}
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

export default WordScramble;
