import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FolderOpen, Search, Shuffle, X } from 'lucide-react';
import { ALL_LANDING_PAGES } from '../../data/categories';
import { getGamePath, PUBLISHED_GAMES } from '../../data/game-registry';
import { usePlatform } from '../../context/PlatformContext';
import { trackEvent } from '../../lib/analytics/tracker';

export const SearchModal: React.FC = () => {
  const { isSearchOpen, setSearchOpen } = usePlatform();
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (isSearchOpen) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [isSearchOpen]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isSearchOpen) {
        setSearchOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isSearchOpen, setSearchOpen]);

  const { gameResults, categoryResults } = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return {
        gameResults: PUBLISHED_GAMES.filter((g) => g.featured).slice(0, 10),
        categoryResults: [],
      };
    }

    const games = PUBLISHED_GAMES.filter(
      (g) =>
        g.name.toLowerCase().includes(q) ||
        g.categoryLabel.toLowerCase().includes(q) ||
        g.shortDescription.toLowerCase().includes(q) ||
        g.tags.some((t) => t.toLowerCase().includes(q)) ||
        g.seo.primaryKeyword.toLowerCase().includes(q)
    ).slice(0, 20);

    const categories = ALL_LANDING_PAGES.filter(
      (c) =>
        c.indexable !== false &&
        (c.name.toLowerCase().includes(q) ||
          c.shortName.toLowerCase().includes(q) ||
          c.slug.toLowerCase().includes(q))
    ).slice(0, 5);

    return { gameResults: games, categoryResults: categories };
  }, [query]);

  if (!isSearchOpen) return null;

  const navigateTo = (targetPath: string) => {
    if (query.trim()) {
      trackEvent('game_search', { query_length: query.trim().length });
    }
    setSearchOpen(false);
    navigate(targetPath);
  };

  const playRandom = () => {
    const pick = PUBLISHED_GAMES[Math.floor(Math.random() * PUBLISHED_GAMES.length)];
    navigateTo(getGamePath(pick));
  };

  const totalFound = gameResults.length + categoryResults.length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/70 px-4 pt-10 pb-6 sm:pt-20 sm:pb-10"
      role="dialog"
      aria-modal="true"
      aria-label="Search games"
      onClick={() => setSearchOpen(false)}
    >
      <div
        className="flex max-h-full w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex shrink-0 items-center gap-3 border-b border-[var(--border-subtle)] px-4 py-3.5">
          <Search className="h-5 w-5 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search games or categories (Sudoku, Cricket, Racing, 2-Player)..."
            aria-label="Search GamesToPlay catalogue"
            className="w-full bg-transparent text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setSearchOpen(false)}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
            aria-label="Close search"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-2 sm:max-h-96">
          {totalFound === 0 ? (
            <div className="px-4 py-10 text-center">
              <p className="text-sm text-[var(--text-secondary)]">No matching games found for &ldquo;{query}&rdquo;.</p>
              <button
                type="button"
                onClick={playRandom}
                className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-[var(--accent-fg)]"
              >
                <Shuffle className="h-4 w-4" />
                Play a Random Game
              </button>
            </div>
          ) : (
            <>
              {categoryResults.length > 0 && (
                <div className="mb-2 border-b border-[var(--border-subtle)] pb-2">
                  <p className="px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    Categories &amp; Collections
                  </p>
                  <div className="flex flex-wrap gap-1.5 px-2 pt-1">
                    {categoryResults.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => navigateTo(`/${cat.slug}`)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
                      >
                        <FolderOpen className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
                        {cat.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {gameResults.length > 0 && (
                <ul className="divide-y divide-[var(--border-subtle)]">
                  {gameResults.map((game) => (
                    <li key={game.id}>
                      <button
                        type="button"
                        onClick={() => navigateTo(getGamePath(game))}
                        className="flex w-full items-center justify-between gap-4 rounded-lg px-3 py-2.5 text-left transition-colors hover:bg-[var(--bg-elevated)]"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-[var(--text-primary)]">{game.name}</p>
                          <p className="truncate text-xs text-[var(--text-muted)]">
                            {game.categoryLabel} · {game.shortDescription}
                          </p>
                        </div>
                        <span className="shrink-0 text-xs font-medium text-[var(--accent)]">Play</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </div>

        <div className="flex shrink-0 items-center justify-between border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 px-4 py-2.5 text-xs text-[var(--text-muted)]">
          <span>Instant browser games</span>
          <button
            type="button"
            onClick={playRandom}
            className="inline-flex items-center gap-1.5 font-medium text-[var(--text-primary)] hover:text-[var(--accent)]"
          >
            <Shuffle className="h-3.5 w-3.5" />
            Random Game
          </button>
        </div>
      </div>
    </div>
  );
};
