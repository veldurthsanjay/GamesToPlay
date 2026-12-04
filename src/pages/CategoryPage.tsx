import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, ChevronRight, Search, WifiOff } from 'lucide-react';
import { CategoryDefinition, getCategoryBySlug, SITE_URL } from '../data/categories';
import { getGameById, getGamePath, getGamesForLandingPage } from '../data/game-registry';
import { GameCard } from '../components/game-cards/GameCard';
import { AdSlot } from '../components/advertising/AdSlot';
import { useSeoMeta } from '../lib/seo/head';
import { trackEvent } from '../lib/analytics/tracker';
import { isChildDirectedCategory } from '../lib/advertising/policy';

interface CategoryPageProps {
  category: CategoryDefinition;
}

type FilterOption = 'all' | 'keyboard' | 'touch' | 'quick' | 'daily' | 'two-player' | 'easy' | 'hard';

const FILTER_LABELS: { id: FilterOption; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'keyboard', label: 'Keyboard' },
  { id: 'touch', label: 'Touch Friendly' },
  { id: 'quick', label: 'Quick' },
  { id: 'daily', label: 'Daily Challenge' },
  { id: 'two-player', label: '2-Player' },
  { id: 'easy', label: 'Easy / Chill' },
  { id: 'hard', label: 'Challenging' },
];

export const CategoryPage: React.FC<CategoryPageProps> = ({ category }) => {
  const [searchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') || '';
  const [activeFilter, setActiveFilter] = useState<FilterOption>('all');
  const [searchText, setSearchText] = useState(initialQuery);
  const [swReady, setSwReady] = useState(false);

  // Reset filters cleanly when navigating between landing pages (preserve ?q= when deep-linked)
  useEffect(() => {
    setActiveFilter('all');
    setSearchText(searchParams.get('q') || '');
    trackEvent('category_view', { category: category.slug });
  }, [category.slug, searchParams]);

  useEffect(() => {
    if (!category.isOfflineHub) return;
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
    let active = true;
    if (navigator.serviceWorker.controller) {
      setSwReady(true);
    }
    navigator.serviceWorker.ready
      .then((reg) => {
        if (active && reg.active) setSwReady(true);
      })
      .catch(() => {
        // Service worker unavailable in restricted frame
      });
    return () => {
      active = false;
    };
  }, [category.isOfflineHub]);

  const categoryGames = useMemo(() => getGamesForLandingPage(category), [category]);

  const recommendedGames = useMemo(() => {
    if (!category.recommendedGameIds || category.recommendedGameIds.length === 0) return [];
    return category.recommendedGameIds
      .map((id) => getGameById(id))
      .filter((g): g is NonNullable<typeof g> => Boolean(g && g.published));
  }, [category.recommendedGameIds]);

  const filteredGames = useMemo(() => {
    let list = categoryGames;
    switch (activeFilter) {
      case 'keyboard':
        list = list.filter((g) => g.supportedControls.includes('Keyboard'));
        break;
      case 'touch':
        list = list.filter((g) => g.supportedControls.includes('Touch'));
        break;
      case 'quick':
        list = list.filter((g) => g.quickGame);
        break;
      case 'daily':
        list = list.filter((g) => g.dailyEligible);
        break;
      case 'two-player':
        list = list.filter((g) => g.localTwoPlayer || g.tags.includes('2-player'));
        break;
      case 'easy':
        list = list.filter((g) => g.difficultyLevel === 'easy');
        break;
      case 'hard':
        list = list.filter((g) => g.difficultyLevel === 'hard');
        break;
      default:
        break;
    }

    const q = searchText.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (g) =>
          g.name.toLowerCase().includes(q) ||
          g.categoryLabel.toLowerCase().includes(q) ||
          g.tags.some((t) => t.toLowerCase().includes(q))
      );
    }
    return list;
  }, [categoryGames, activeFilter, searchText]);

  const relatedCategories = useMemo(
    () =>
      category.relatedSlugs
        .map((slug) => {
          if (slug === 'daily-games' || slug === 'daily-challenges') {
            return { slug: 'daily-games', name: "Today's Daily Games" };
          }
          if (slug === 'random-game') {
            return { slug: 'random-game', name: 'Random Game Picker' };
          }
          const found = getCategoryBySlug(slug);
          return found ? { slug: found.slug, name: found.name } : null;
        })
        .filter((x): x is { slug: string; name: string } => Boolean(x)),
    [category.relatedSlugs]
  );

  const canonicalPath = category.canonicalTarget || `/${category.slug}`;
  const isNoindex = category.indexable === false;

  const jsonLd = useMemo(() => {
    const itemList = {
      '@type': 'ItemList',
      name: category.h1,
      numberOfItems: categoryGames.length,
      itemListElement: categoryGames.map((game, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        name: game.name,
        url: `${SITE_URL}${getGamePath(game)}`,
      })),
    };

    const graph: Record<string, unknown>[] = [
      {
        '@type': 'CollectionPage',
        name: category.h1,
        description: category.metaDescription,
        url: `${SITE_URL}${canonicalPath}`,
        inLanguage: 'en',
        isPartOf: { '@id': `${SITE_URL}/#website` },
        mainEntity: itemList,
      },
      itemList,
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: `${SITE_URL}/`,
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: category.name,
            item: `${SITE_URL}${canonicalPath}`,
          },
        ],
      },
    ];

    if (category.faqs && category.faqs.length > 0) {
      graph.push({
        '@type': 'FAQPage',
        mainEntity: category.faqs.map((faq) => ({
          '@type': 'Question',
          name: faq.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: faq.answer,
          },
        })),
      });
    }

    return graph;
  }, [category, categoryGames, canonicalPath]);

  useSeoMeta({
    title: category.seoTitle,
    description: category.metaDescription,
    canonicalPath,
    noindex: isNoindex,
    jsonLd,
  });

  const showInlineSearch = categoryGames.length >= 18;

  return (
    <div className="mx-auto max-w-[1440px] px-3 py-5 sm:px-5 lg:px-8">
      {/* Breadcrumbs */}
      <nav aria-label="Breadcrumb" className="mb-2 flex items-center gap-1 text-xs text-[var(--text-muted)]">
        <Link to="/" className="hover:text-[var(--text-primary)]">
          Home
        </Link>
        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        <span className="text-[var(--text-secondary)]" aria-current="page">
          {category.name}
        </span>
      </nav>

      {/* Compact Header */}
      <header className="border-b border-[var(--border-subtle)] pb-4">
        <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
          {category.h1}
        </h1>
      </header>

      {/* Verified Offline Readiness Strip (shown only on /offline-games) */}
      {category.isOfflineHub && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-xs">
          <div className="flex items-center gap-2 text-[var(--text-primary)]">
            {swReady ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--accent)]" aria-hidden="true" />
            ) : (
              <WifiOff className="h-4 w-4 shrink-0 text-[var(--accent)]" aria-hidden="true" />
            )}
            <span>
              {swReady
                ? `Offline cache active all ${categoryGames.length} verified games below are ready to launch without Wi-Fi.`
                : `All ${categoryGames.length} games below are pre-cached by your browser once loaded online, with scores saved on your device.`}
            </span>
          </div>
          <span className="font-mono text-[11px] text-[var(--text-muted)]">
            {categoryGames.length} verified titles
          </span>
        </div>
      )}

      {/* Filter & Inline Search Toolbar */}
      <div className="mt-4 flex flex-col justify-between gap-2.5 sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2" role="group" aria-label="Filter games">
          {FILTER_LABELS.map((f) => {
            const active = activeFilter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setActiveFilter(f.id)}
                aria-pressed={active}
                className={`h-9 whitespace-nowrap rounded-lg border px-3 text-xs font-medium transition-colors ${
                  active
                    ? 'border-[var(--accent)] bg-[var(--accent)] font-semibold text-[var(--accent-fg)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>

        {showInlineSearch && (
          <div className="relative w-full sm:w-64">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder={`Filter ${category.shortName.toLowerCase()}...`}
              aria-label={`Filter games in ${category.name}`}
              className="h-9 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] pl-8 pr-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>
        )}
      </div>

      {/* Responsive Game Grid (5-col desktop, 3-col tablet, 2-col mobile) */}
      {filteredGames.length > 0 ? (
        <div className="mt-5 grid grid-cols-1 gap-3 min-[320px]:grid-cols-2 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
          {filteredGames.map((game) => (
            <GameCard key={game.id} game={game} />
          ))}
        </div>
      ) : (
        <div className="mt-6 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center">
          <p className="font-display text-base font-semibold text-[var(--text-primary)]">
            No games match that filter in {category.name}.
          </p>
          <button
            type="button"
            onClick={() => {
              setActiveFilter('all');
              setSearchText('');
            }}
            className="mt-3 rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-fg)]"
          >
            Show All Games
          </button>
        </div>
      )}

      <AdSlot placement="category" childDirected={isChildDirectedCategory(category)} />

      {/* Supporting Editorial, Gameplay Guidance & Related Categories */}
      <section className="mt-10 grid grid-cols-1 gap-6 border-t border-[var(--border-subtle)] pt-6 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <div>
            <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
              About {category.name}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
              {category.supportingContent}
            </p>
          </div>

          {category.guidanceTips && category.guidanceTips.length > 0 && (
            <div>
              <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
                Gameplay Tips
              </h3>
              <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-[var(--text-secondary)]">
                {category.guidanceTips.map((tip, i) => (
                  <li key={i}>{tip}</li>
                ))}
              </ul>
            </div>
          )}

          {category.faqs && category.faqs.length > 0 && (
            <div className="pt-2">
              <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
                Frequently Asked Questions
              </h3>
              <dl className="mt-2 space-y-3">
                {category.faqs.map((faq, idx) => (
                  <div key={idx} className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5">
                    <dt className="text-sm font-semibold text-[var(--text-primary)]">{faq.question}</dt>
                    <dd className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
                      {faq.answer}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </div>

        {relatedCategories.length > 0 && (
          <div>
            <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
              Related Categories
            </h2>
            <ul className="mt-2.5 space-y-1.5">
              {relatedCategories.map((rel) => (
                <li key={rel.slug}>
                  <Link
                    to={`/${rel.slug}`}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--accent)] hover:underline"
                  >
                    {rel.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </div>
  );
};

export default CategoryPage;
