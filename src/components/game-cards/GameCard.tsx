import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Heart } from 'lucide-react';
import { GameDefinition, getGamePath } from '../../data/game-registry';
import { usePlatform } from '../../context/PlatformContext';
import { GameThumbnail } from './GameThumbnail';

interface GameCardProps {
  game: GameDefinition;
  subtitle?: string;
  onCardClick?: () => void;
}

/**
 * Clean 4-column card layout:
 * - Rounded-2xl surface with subtle border & hover lift
 * - Preserved 4:3 game thumbnail with top-right circular Favourite control
 * - Category + optional status/best score, bold title + diagonal arrow, 2-line description
 */
export const GameCard: React.FC<GameCardProps> = ({ game, subtitle, onCardClick }) => {
  const { isFavourite, toggleFavourite, getBestScore } = usePlatform();
  const fav = isFavourite(game.id);
  const best = getBestScore(game.id);

  const metaNote =
    subtitle ||
    (game.quickGame
      ? 'Quick'
      : game.localTwoPlayer
        ? '2P'
        : game.dailyEligible
          ? 'Daily'
          : undefined);

  return (
    <article className="gtp-card group relative flex flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:-translate-y-0.5 hover:border-[var(--accent)]/80 focus-within:ring-2 focus-within:ring-[var(--accent)] active:scale-[0.99]">
      {/* Visual 4:3 Thumbnail Cover */}
      <div className="relative">
        <GameThumbnail gameId={game.id} name={game.name} />

        {/* Independent Favourite Control */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            toggleFavourite(game.id);
          }}
          aria-label={fav ? `Remove ${game.name} from favourites` : `Add ${game.name} to favourites`}
          aria-pressed={fav}
          className={`absolute right-2 top-2 z-10 flex h-7 w-7 items-center justify-center rounded-full border shadow-xs backdrop-blur-xs transition-all duration-150 sm:right-2.5 sm:top-2.5 sm:h-8 sm:w-8 ${
            fav
              ? 'border-rose-400/50 bg-[#0B1120]/85 text-rose-400 opacity-100'
              : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]/90 text-[var(--text-muted)] opacity-85 hover:border-[var(--accent)]/60 hover:text-[var(--text-primary)] sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100'
          }`}
        >
          <Heart className="h-3.5 w-3.5" fill={fav ? 'currentColor' : 'none'} aria-hidden="true" />
        </button>
      </div>

      {/* Card Body */}
      <div className="flex flex-1 flex-col justify-between border-t border-[var(--border-subtle)] p-2.5 sm:p-4">
        <div>
          <div className="flex items-center justify-between gap-1.5 text-[11px] leading-tight sm:gap-2 sm:text-xs">
            <span className="truncate font-medium text-[var(--text-muted)]">
              {game.categoryLabel}
            </span>
            {best ? (
              <span className="shrink-0 font-mono font-semibold tabular-nums text-[var(--accent)]">
                {best.score} {best.unit}
              </span>
            ) : metaNote ? (
              <span className="shrink-0 font-semibold text-[var(--accent)]">{metaNote}</span>
            ) : null}
          </div>

          <div className="mt-1 flex items-center justify-between gap-1.5 sm:gap-2">
            <h3 className="truncate font-display text-[13px] font-bold leading-snug text-[var(--text-primary)] transition-colors group-hover:text-[var(--accent)] sm:text-[15px]">
              <Link
                to={getGamePath(game)}
                onClick={onCardClick}
                className="after:absolute after:inset-0 after:content-[''] focus:outline-none"
              >
                {game.name}
              </Link>
            </h3>
            <ArrowUpRight
              className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)] transition-transform duration-150 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[var(--accent)] sm:h-4 sm:w-4"
              aria-hidden="true"
            />
          </div>
        </div>
      </div>
    </article>
  );
};
