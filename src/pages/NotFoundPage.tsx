import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Search } from 'lucide-react';
import { PRIMARY_CATEGORIES } from '../data/categories';
import { usePlatform } from '../context/PlatformContext';
import { useSeoMeta } from '../lib/seo/head';

export const NotFoundPage: React.FC = () => {
  const { openSearch } = usePlatform();

  useSeoMeta({
    title: 'Page Not Found | GamesToPlay',
    description: 'The requested page could not be found on GamesToPlay. Browse free online typing, brain, casual, and word games.',
    canonicalPath: '/404',
    noindex: true,
  });

  return (
    <div className="mx-auto max-w-4xl px-4 py-16 text-center sm:px-6 lg:px-8">
      <p className="font-mono text-sm font-semibold text-[var(--accent)]">404</p>
      <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl">
        Game or Page Not Found
      </h1>
      <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-[var(--text-secondary)]">
        That link does not match an active game or category on GamesToPlay. Search our live catalogue or jump straight into a category below.
      </p>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link
          to="/"
          className="inline-flex h-11 items-center gap-2 rounded-lg bg-[var(--accent)] px-5 text-sm font-semibold text-[var(--accent-fg)] transition-opacity hover:opacity-90"
        >
          Back to Home
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
        <button
          type="button"
          onClick={openSearch}
          className="inline-flex h-11 items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-5 text-sm font-medium text-[var(--text-primary)] hover:border-[var(--accent)]"
        >
          <Search className="h-4 w-4" aria-hidden="true" />
          Search Games
        </button>
      </div>

      <div className="mt-12 grid grid-cols-1 gap-4 text-left sm:grid-cols-2">
        {PRIMARY_CATEGORIES.map((cat) => (
          <Link
            key={cat.id}
            to={`/${cat.slug}`}
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 transition-colors hover:border-[var(--accent)]"
          >
            <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">{cat.name}</h2>
            <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">{cat.intro}</p>
          </Link>
        ))}
      </div>
    </div>
  );
};

export default NotFoundPage;
