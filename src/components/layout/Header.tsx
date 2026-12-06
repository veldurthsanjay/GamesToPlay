import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Flame, Heart, Menu, Moon, Search, Shuffle, Sun, Trophy, X } from 'lucide-react';
import { usePlatform } from '../../context/PlatformContext';
import { getGameBySlug } from '../../data/game-registry';
import { PlayerAvatar } from '../player/PlayerAvatar';

const NAV_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'All Games', to: '/games' },
  { label: 'Typing', to: '/typing-games' },
  { label: 'Brain', to: '/brain-games' },
  { label: 'Casual', to: '/casual-games' },
  { label: 'Word', to: '/word-games' },
  { label: 'Daily', to: '/daily-games' },
];

export const Header: React.FC = () => {
  const {
    theme,
    toggleTheme,
    favourites,
    openSearch,
    progression,
    dailyStreak,
    avatarId,
    nickname,
  } = usePlatform();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  const activeSlug = location.pathname.replace(/^\/games\//, '').replace(/^\//, '');
  const currentGame = activeSlug ? getGameBySlug(activeSlug) : undefined;
  const activeNavTarget = currentGame
    ? currentGame.categorySlug === 'online-games'
      ? '/casual-games'
      : `/${currentGame.categorySlug}`
    : location.pathname;

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-main)]/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-3 px-3 sm:gap-4 sm:px-5 lg:gap-6 lg:px-8">
        {/* Zone 1: Brand Wordmark */}
        <Link
          to="/"
          className="flex shrink-0 items-center gap-2.5 whitespace-nowrap font-display text-base font-bold tracking-tight text-[var(--text-primary)] sm:text-xl"
          aria-label="GamesToPlay Home"
        >
          <svg
            width="28"
            height="28"
            viewBox="0 0 64 64"
            fill="none"
            aria-hidden="true"
            className="h-7 w-7 shrink-0"
          >
            <rect width="64" height="64" rx="14" fill="#131C2E" stroke="#334155" strokeWidth="2.5" />
            <path d="M23 19L47 32L23 45V19Z" fill="var(--accent-bright)" />
            <rect x="16" y="19" width="3.5" height="26" rx="1.75" fill="#F8FAFC" />
          </svg>
          <span>GamesToPlay</span>
        </Link>

        {/* Zone 2: Single-Row Navigation */}
        <nav aria-label="Primary navigation" className="hidden min-w-0 items-center gap-5 lg:flex xl:gap-7">
          {NAV_LINKS.map((item) => {
            const active = activeNavTarget === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                aria-current={location.pathname === item.to ? 'page' : undefined}
                className={`relative shrink-0 whitespace-nowrap px-1 py-1.5 text-[15px] font-medium transition-colors ${
                  active
                    ? 'font-semibold text-[var(--accent)] after:absolute after:-bottom-[15px] after:left-0 after:right-0 after:h-[2px] after:bg-[var(--accent)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Zone 3: Gaming Utility Controls */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
          <button
            type="button"
            onClick={openSearch}
            className="flex h-10 w-10 items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-sm text-[var(--text-secondary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--text-primary)] sm:w-auto sm:px-3.5"
            aria-label="Search games"
            aria-keyshortcuts="Control+k Meta+k"
          >
            <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">Search</span>
            <kbd className="hidden rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)] xl:inline">
              Ctrl K
            </kbd>
          </button>

          <Link
            to="/my-statistics"
            className={`hidden h-10 w-10 items-center justify-center rounded-lg border transition-colors lg:flex ${
              location.pathname === '/my-statistics'
                ? 'border-[var(--accent)] bg-[var(--bg-surface)] text-[var(--accent)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
            }`}
            aria-label={`My Play Level ${progression.level}`}
            title={nickname ? `${nickname} · My Play (Lv.${progression.level})` : `My Play · Level ${progression.level}`}
          >
            <Trophy className="h-[18px] w-[18px]" aria-hidden="true" />
          </Link>

          <Link
            to="/favourites"
            className={`relative hidden h-10 w-10 items-center justify-center rounded-lg border transition-colors lg:flex ${
              location.pathname === '/favourites'
                ? 'border-[var(--accent)] bg-[var(--bg-surface)] text-[var(--accent)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
            }`}
            aria-label={`Favourites (${favourites.length} saved)`}
            title="Favourites"
          >
            <Heart
              className="h-[18px] w-[18px]"
              fill={favourites.length > 0 ? 'currentColor' : 'none'}
              aria-hidden="true"
            />
            {favourites.length > 0 && (
              <span
                aria-hidden="true"
                className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--accent)] px-1 font-mono text-[10px] font-bold leading-none text-[var(--accent-fg)]"
              >
                {favourites.length > 9 ? '9+' : favourites.length}
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={toggleTheme}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          >
            {theme === 'dark' ? (
              <Sun className="h-[18px] w-[18px]" aria-hidden="true" />
            ) : (
              <Moon className="h-[18px] w-[18px]" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)] lg:hidden"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Responsive Mobile Navigation Drawer */}
      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 shadow-lg lg:hidden"
        >
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
            {NAV_LINKS.map((item) => {
              const active = activeNavTarget === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className={`flex min-h-[44px] items-center rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                    active
                      ? 'bg-[var(--accent)] font-semibold text-[var(--accent-fg)]'
                      : 'text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            <Link
              to="/random-game"
              onClick={() => setMobileOpen(false)}
              className="flex min-h-[44px] items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
            >
              <Shuffle className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
              Mood Finder
            </Link>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-[var(--border-subtle)] pt-3 text-xs font-medium text-[var(--text-secondary)]">
            <Link to="/my-statistics" onClick={() => setMobileOpen(false)} className="py-1 hover:text-[var(--accent)]">
              My Play (Lv.{progression.level})
            </Link>
            <Link to="/favourites" onClick={() => setMobileOpen(false)} className="py-1 hover:text-[var(--accent)]">
              Favourites ({favourites.length})
            </Link>
            <Link to="/recently-played" onClick={() => setMobileOpen(false)} className="py-1 hover:text-[var(--accent)]">
              Recently Played
            </Link>
            <Link to="/settings" onClick={() => setMobileOpen(false)} className="py-1 hover:text-[var(--accent)]">
              Settings
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
};
