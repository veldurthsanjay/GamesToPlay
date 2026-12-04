import React, { useCallback, useEffect, useState } from 'react';
import {
  Anchor,
  Compass,
  Crown,
  Diamond,
  Feather,
  Flame,
  Globe,
  Key,
  Leaf,
  Moon,
  Mountain,
  Music,
  RotateCcw,
  Shield,
  Sparkles,
  Sun,
} from 'lucide-react';
import { usePlatform } from '../../context/PlatformContext';
import { soundFX } from '../../lib/audio/sound';

type BoardSize = '4x3' | '4x4' | '6x4';

const ICON_POOL = [
  { id: 'sun', label: 'Sun', Icon: Sun },
  { id: 'moon', label: 'Moon', Icon: Moon },
  { id: 'flame', label: 'Flame', Icon: Flame },
  { id: 'leaf', label: 'Leaf', Icon: Leaf },
  { id: 'anchor', label: 'Anchor', Icon: Anchor },
  { id: 'compass', label: 'Compass', Icon: Compass },
  { id: 'crown', label: 'Crown', Icon: Crown },
  { id: 'diamond', label: 'Diamond', Icon: Diamond },
  { id: 'feather', label: 'Feather', Icon: Feather },
  { id: 'globe', label: 'Globe', Icon: Globe },
  { id: 'key', label: 'Key', Icon: Key },
  { id: 'mountain', label: 'Mountain', Icon: Mountain },
  { id: 'music', label: 'Music', Icon: Music },
  { id: 'shield', label: 'Shield', Icon: Shield },
  { id: 'sparkles', label: 'Star', Icon: Sparkles },
];

interface CardItem {
  uid: number;
  iconId: string;
  matched: boolean;
}

const PAIR_COUNT: Record<BoardSize, number> = {
  '4x3': 6,
  '4x4': 8,
  '6x4': 12,
};

function createDeck(size: BoardSize): CardItem[] {
  const pairs = PAIR_COUNT[size];
  const chosen = ICON_POOL.slice(0, pairs);
  const deck: CardItem[] = [];
  let uid = 0;
  for (const item of chosen) {
    deck.push({ uid: uid++, iconId: item.id, matched: false });
    deck.push({ uid: uid++, iconId: item.id, matched: false });
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export const MemoryCards: React.FC = () => {
  const { recordGameResult, getBestScore } = usePlatform();
  const [boardSize, setBoardSize] = useState<BoardSize>('4x4');
  const [cards, setCards] = useState<CardItem[]>(() => createDeck('4x4'));
  const [flippedIds, setFlippedIds] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [started, setStarted] = useState(false);
  const [won, setWon] = useState(false);
  const [locked, setLocked] = useState(false);

  const best = getBestScore('memory-cards', boardSize);

  const reset = useCallback((nextSize = boardSize) => {
    setBoardSize(nextSize);
    setCards(createDeck(nextSize));
    setFlippedIds([]);
    setMoves(0);
    setSeconds(0);
    setStarted(false);
    setWon(false);
    setLocked(false);
  }, [boardSize]);

  useEffect(() => {
    if (!started || won) return;
    const t = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(t);
  }, [started, won]);

  const handleFlip = (uid: number) => {
    if (locked || won) return;
    const card = cards.find((c) => c.uid === uid);
    if (!card || card.matched || flippedIds.includes(uid)) return;

    if (!started) setStarted(true);
    soundFX.click();

    const nextFlipped = [...flippedIds, uid];
    setFlippedIds(nextFlipped);

    if (nextFlipped.length === 2) {
      const nextMoves = moves + 1;
      setMoves(nextMoves);
      const [firstId, secondId] = nextFlipped;
      const first = cards.find((c) => c.uid === firstId)!;
      const second = cards.find((c) => c.uid === secondId)!;

      if (first.iconId === second.iconId) {
        soundFX.success();
        const updated = cards.map((c) =>
          c.uid === firstId || c.uid === secondId ? { ...c, matched: true } : c
        );
        setCards(updated);
        setFlippedIds([]);

        if (updated.every((c) => c.matched)) {
          setWon(true);
          soundFX.victory();
          recordGameResult({
            gameId: 'memory-cards',
            mode: boardSize,
            score: nextMoves,
            unit: 'moves',
            durationSec: seconds,
          });
        }
      } else {
        setLocked(true);
        setTimeout(() => {
          setFlippedIds([]);
          setLocked(false);
        }, 680);
      }
    }
  };

  const gridColsClass =
    boardSize === '6x4' ? 'grid-cols-4 sm:grid-cols-6' : 'grid-cols-4';

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
        <div className="flex gap-1 rounded-lg bg-[var(--bg-elevated)] p-1">
          {(['4x3', '4x4', '6x4'] as BoardSize[]).map((sz) => (
            <button
              key={sz}
              type="button"
              onClick={() => reset(sz)}
              className={`rounded-md px-3 py-1.5 font-mono text-xs font-medium ${
                boardSize === sz
                  ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {sz} ({PAIR_COUNT[sz] * 2})
            </button>
          ))}
        </div>

        <div className="flex items-center gap-5 font-mono text-sm tabular-nums">
          <span>Moves: <strong className="text-[var(--accent)]">{moves}</strong></span>
          <span>Time: <strong>{seconds}s</strong></span>
          <span>Best: <strong className="text-[var(--text-secondary)]">{best ? `${best.score} moves` : ''}</strong></span>
          <button
            type="button"
            onClick={() => reset(boardSize)}
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 font-sans text-xs font-medium text-[var(--text-primary)]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            New Deck
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-main)] p-4 sm:p-6">
        <div className={`mx-auto grid max-w-2xl gap-2.5 sm:gap-3 ${gridColsClass}`}>
          {cards.map((card) => {
            const revealed = card.matched || flippedIds.includes(card.uid);
            const iconDef = ICON_POOL.find((i) => i.id === card.iconId)!;
            const Icon = iconDef.Icon;

            return (
              <button
                key={card.uid}
                type="button"
                onClick={() => handleFlip(card.uid)}
                aria-label={revealed ? `${iconDef.label} card` : 'Hidden card'}
                className={`flex aspect-square flex-col items-center justify-center rounded-xl border-2 transition-all duration-150 touch-manipulation ${
                  card.matched
                    ? 'border-[var(--status-success)]/60 bg-[var(--status-success)]/15 text-[var(--accent)]'
                    : revealed
                    ? 'border-[var(--accent)] bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:border-[var(--border-strong)]'
                }`}
              >
                {revealed ? (
                  <>
                    <Icon className="h-7 w-7 sm:h-8 sm:w-8" aria-hidden="true" />
                    <span className="mt-1 text-[10px] font-medium text-[var(--text-muted)]">{iconDef.label}</span>
                  </>
                ) : (
                  <span className="h-3 w-3 rounded-full bg-[var(--border-strong)]" />
                )}
              </button>
            );
          })}
        </div>

        {won && (
          <div className="mt-6 rounded-xl border border-[var(--accent)]/50 bg-[var(--bg-surface)] p-5 text-center">
            <p className="text-xs font-medium text-[var(--accent)]">All Pairs Matched</p>
            <p className="mt-1 font-display text-2xl font-bold text-[var(--text-primary)]">
              Completed in {moves} moves ({seconds}s)
            </p>
            <button
              type="button"
              onClick={() => reset(boardSize)}
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[var(--accent)] px-5 py-2 text-sm font-semibold text-[var(--accent-fg)]"
            >
              <RotateCcw className="h-4 w-4" />
              Shuffle & Play Again
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default MemoryCards;
