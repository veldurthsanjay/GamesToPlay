import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { GameDefinition } from '../../data/game-registry';
import { GameCard } from './GameCard';

interface GameRowCarouselProps {
  games: GameDefinition[];
  getSubtitle?: (game: GameDefinition) => string | undefined;
  onCardClick?: (game: GameDefinition) => void;
}

/**
 * Single-row horizontal game carousel with left/right scroll buttons.
 * Shows 2 cards on mobile, 3 on tablet, 4 on laptop, and 5 on wide desktop
 * with zero orphan wrapping rows.
 */
export const GameRowCarousel: React.FC<GameRowCarouselProps> = ({
  games,
  getSubtitle,
  onCardClick,
}) => {
  const trackRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateScrollState = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    updateScrollState();
    const el = trackRef.current;
    if (!el) return;
    const ro = new ResizeObserver(updateScrollState);
    ro.observe(el);
    window.addEventListener('resize', updateScrollState);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', updateScrollState);
    };
  }, [games.length, updateScrollState]);

  const scrollByPage = (direction: -1 | 1) => {
    const el = trackRef.current;
    if (!el) return;
    const step = Math.max(240, Math.round(el.clientWidth * 0.8));
    el.scrollBy({ left: direction * step, behavior: 'smooth' });
  };

  return (
    <div className="group/carousel relative">
      {canScrollLeft && (
        <button
          type="button"
          onClick={() => scrollByPage(-1)}
          aria-label="Scroll games left"
          className="absolute -left-2 top-1/2 z-20 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)]/95 text-[var(--text-primary)] shadow-md backdrop-blur-xs transition-all hover:border-[var(--accent)] hover:text-[var(--accent)] sm:-left-3 sm:h-10 sm:w-10"
        >
          <ChevronLeft className="h-5 w-5" aria-hidden="true" />
        </button>
      )}

      <div
        ref={trackRef}
        onScroll={updateScrollState}
        className="no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth py-0.5 sm:gap-4"
      >
        {games.map((game) => (
          <div
            key={game.id}
            className="w-[calc((100%-12px)/2)] shrink-0 snap-start sm:w-[calc((100%-32px)/3)] lg:w-[calc((100%-48px)/4)] xl:w-[calc((100%-64px)/5)]"
          >
            <GameCard
              game={game}
              subtitle={getSubtitle ? getSubtitle(game) : undefined}
              onCardClick={onCardClick ? () => onCardClick(game) : undefined}
            />
          </div>
        ))}
      </div>

      {canScrollRight && (
        <button
          type="button"
          onClick={() => scrollByPage(1)}
          aria-label="Scroll games right"
          className="absolute -right-2 top-1/2 z-20 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)]/95 text-[var(--text-primary)] shadow-md backdrop-blur-xs transition-all hover:border-[var(--accent)] hover:text-[var(--accent)] sm:-right-3 sm:h-10 sm:w-10"
        >
          <ChevronRight className="h-5 w-5" aria-hidden="true" />
        </button>
      )}
    </div>
  );
};
