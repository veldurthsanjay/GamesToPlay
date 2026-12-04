import React from 'react';
import { Link } from 'react-router-dom';

export const Footer: React.FC = () => {
  return (
    <footer className="mt-8 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] sm:mt-12">
      <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <div className="grid grid-cols-2 gap-6 sm:gap-8 md:grid-cols-5">
          <div className="col-span-2 md:col-span-1">
            <Link
              to="/"
              className="inline-flex items-center gap-2 font-display text-base font-bold text-[var(--text-primary)]"
            >
              <span>GamesToPlay</span>
            </Link>
            <p className="mt-2 text-xs leading-relaxed text-[var(--text-muted)] sm:text-sm">
              Play. Think. Type. Compete. Free instant browser games with progress saved on your device.
            </p>
          </div>

          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)]">
              Top Categories
            </h2>
            <ul className="mt-2.5 space-y-1.5 text-sm text-[var(--text-secondary)]">
              <li><Link to="/typing-games" className="hover:text-[var(--accent)]">Typing &amp; Speed</Link></li>
              <li><Link to="/brain-games" className="hover:text-[var(--accent)]">Brain &amp; Memory</Link></li>
              <li><Link to="/puzzle-games" className="hover:text-[var(--accent)]">Puzzle &amp; Logic</Link></li>
              <li><Link to="/casual-games" className="hover:text-[var(--accent)]">Casual &amp; Arcade</Link></li>
              <li><Link to="/word-games" className="hover:text-[var(--accent)]">Word &amp; Spelling</Link></li>
              <li><Link to="/racing-games" className="hover:text-[var(--accent)]">Racing &amp; Sports</Link></li>
            </ul>
          </div>

          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)]">
              Discover
            </h2>
            <ul className="mt-2.5 space-y-1.5 text-sm text-[var(--text-secondary)]">
              <li><Link to="/games" className="hover:text-[var(--accent)]">All Games</Link></li>
              <li><Link to="/daily-games" className="hover:text-[var(--accent)]">Daily Play</Link></li>
              <li><Link to="/random-game" className="hover:text-[var(--accent)]">Random Game</Link></li>
              <li><Link to="/2-player-games" className="hover:text-[var(--accent)]">2-Player Games</Link></li>
              <li><Link to="/games-when-bored" className="hover:text-[var(--accent)]">Games When Bored</Link></li>
              <li><Link to="/offline-games" className="hover:text-[var(--accent)]">Offline-Ready Games</Link></li>
            </ul>
          </div>

          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)]">
              Your Play
            </h2>
            <ul className="mt-2.5 space-y-1.5 text-sm text-[var(--text-secondary)]">
              <li><Link to="/favourites" className="hover:text-[var(--accent)]">Favourites</Link></li>
              <li><Link to="/recently-played" className="hover:text-[var(--accent)]">Recently Played</Link></li>
              <li><Link to="/my-statistics" className="hover:text-[var(--accent)]">My Play</Link></li>
              <li><Link to="/settings" className="hover:text-[var(--accent)]">Settings &amp; Backup</Link></li>
              <li><Link to="/games-for-kids" className="hover:text-[var(--accent)]">Games for Kids</Link></li>
              <li><Link to="/relaxing-games" className="hover:text-[var(--accent)]">Relaxing Games</Link></li>
            </ul>
          </div>

          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)]">
              Information
            </h2>
            <ul className="mt-2.5 space-y-1.5 text-sm text-[var(--text-secondary)]">
              <li><Link to="/about" className="hover:text-[var(--accent)]">About</Link></li>
              <li><Link to="/contact" className="hover:text-[var(--accent)]">Contact</Link></li>
              <li><Link to="/privacy" className="hover:text-[var(--accent)]">Privacy Policy</Link></li>
              <li><Link to="/terms" className="hover:text-[var(--accent)]">Terms of Use</Link></li>
              <li><Link to="/accessibility" className="hover:text-[var(--accent)]">Accessibility</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-7 flex flex-col items-start justify-between gap-2.5 border-t border-[var(--border-subtle)] pt-5 text-xs text-[var(--text-muted)] sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} GamesToPlay.online Instant browser games.</p>
          <div className="flex flex-wrap items-center gap-3">
            <Link to="/settings" className="hover:text-[var(--text-primary)]">Privacy &amp; Storage Settings</Link>
            <span aria-hidden="true">·</span>
            <Link to="/games" className="hover:text-[var(--text-primary)]">All Games</Link>
            <span aria-hidden="true">·</span>
            <Link to="/daily-games" className="hover:text-[var(--text-primary)]">Daily Play</Link>
          </div>
        </div>
      </div>
    </footer>
  );
};
