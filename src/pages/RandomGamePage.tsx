import React, { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronRight, Shuffle } from 'lucide-react';
import { SITE_URL } from '../data/categories';
import { getGamePath, PUBLISHED_GAMES } from '../data/game-registry';
import { MoodDiscoveryBar } from '../components/discovery/MoodDiscoveryBar';
import { useSeoMeta } from '../lib/seo/head';
import { trackEvent } from '../lib/analytics/tracker';

export const RandomGamePage: React.FC = () => {
  const navigate = useNavigate();

  const jsonLd = useMemo(
    () => [
      {
        '@type': 'WebApplication',
        name: 'GamesToPlay Random Game Picker',
        url: `${SITE_URL}/random-game`,
        description: `Filter by mood, time budget, or play style and launch a surprise free online browser game from ${PUBLISHED_GAMES.length} playable titles with zero downloads or registration.`,
        applicationCategory: 'GameApplication',
        operatingSystem: 'Any (Web Browser)',
        inLanguage: 'en',
        isAccessibleForFree: true,
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
        isPartOf: { '@id': `${SITE_URL}/#website` },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
          { '@type': 'ListItem', position: 2, name: 'Random Game', item: `${SITE_URL}/random-game` },
        ],
      },
    ],
    []
  );

  useSeoMeta({
    title: 'Random Game Picker - Play a Surprise Free Browser Game | GamesToPlay',
    description:
      'Can not decide what to play? Filter by mood or time and launch a random free browser game instantly across puzzle, arcade, racing, sports, and word genres.',
    canonicalPath: '/random-game',
    jsonLd,
  });

  const handleLaunchAnyRandom = () => {
    const picked = PUBLISHED_GAMES[Math.floor(Math.random() * PUBLISHED_GAMES.length)];
    if (picked) {
      trackEvent('random_game_launch', { game_id: picked.id, mode: 'random-page-all' });
      navigate(getGamePath(picked));
    }
  };

  return (
    <div className="mx-auto max-w-[1440px] px-3 py-5 sm:px-5 lg:px-8">
      <nav aria-label="Breadcrumb" className="mb-2 flex items-center gap-1 text-xs text-[var(--text-muted)]">
        <Link to="/" className="hover:text-[var(--text-primary)]">
          Home
        </Link>
        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        <span className="text-[var(--text-secondary)]" aria-current="page">
          Random Game
        </span>
      </nav>

      <header className="mb-6 flex flex-col justify-between gap-4 border-b border-[var(--border-subtle)] pb-5 md:flex-row md:items-end">
        <div className="max-w-2xl">
          <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
            Play a Random Browser Game
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">
            Filter instant browser games by your current mood, how many minutes you have, and preferred play style or jump straight into a surprise game.
          </p>
        </div>

        <button
          type="button"
          onClick={handleLaunchAnyRandom}
          className="inline-flex h-10 shrink-0 items-center gap-2 rounded-xl bg-[var(--accent)] px-5 text-sm font-bold text-[var(--accent-fg)] transition-opacity hover:opacity-90 active:scale-[0.98]"
        >
          <Shuffle className="h-4 w-4" aria-hidden="true" />
          Surprise Me
        </button>
      </header>

      <MoodDiscoveryBar maxResults={12} />

      <section className="mt-10 border-t border-[var(--border-subtle)] pt-6">
        <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
          More Ways to Discover Games
        </h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {[
            { to: '/games', label: 'All Games' },
            { to: '/games-when-bored', label: 'Games When Bored' },
            { to: '/quick-games', label: 'Quick Games' },
            { to: '/daily-games', label: "Today's Challenge" },
            { to: '/2-player-games', label: '2-Player Games' },
            { to: '/popular-games', label: 'Popular Games' },
            { to: '/new-games', label: 'New Games' },
          ].map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
            >
              {link.label}
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
};

export default RandomGamePage;
