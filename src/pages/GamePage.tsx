import React, { Suspense, useMemo } from 'react';
import { useParams } from 'react-router-dom';
import { getGameBySlug, getGameMetadataSummary, getGamePath } from '../data/game-registry';
import { SITE_URL } from '../data/categories';
import { GAME_COMPONENTS } from '../games/loader';
import { GameShell } from '../components/game-shell/GameShell';
import { useSeoMeta } from '../lib/seo/head';
import { NotFoundPage } from './NotFoundPage';

const GameLoadingFallback: React.FC<{ name: string }> = ({ name }) => (
  <div
    className="flex min-h-[380px] flex-col items-center justify-center rounded-xl bg-[var(--bg-main)]/60 p-6 text-center"
    role="status"
    aria-live="polite"
  >
    <div className="w-full max-w-md space-y-3">
      <div className="animate-gtp-skeleton mx-auto h-5 w-44 rounded-md bg-[var(--bg-elevated)]" />
      <div className="animate-gtp-skeleton mx-auto h-44 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/80" />
      <div className="flex justify-center gap-2 pt-1">
        <div className="animate-gtp-skeleton h-9 w-28 rounded-lg bg-[var(--bg-elevated)]" />
        <div className="animate-gtp-skeleton h-9 w-28 rounded-lg bg-[var(--bg-elevated)]" />
      </div>
    </div>
    <p className="mt-4 text-xs font-medium text-[var(--text-muted)]">Loading {name}…</p>
  </div>
);

export const GamePage: React.FC = () => {
  const { gameSlug } = useParams<{ gameSlug: string }>();
  const game = gameSlug ? getGameBySlug(gameSlug) : undefined;
  const GameComponent = game ? GAME_COMPONENTS[game.id] : undefined;

  const jsonLd = useMemo(() => {
    if (!game) return undefined;
    const geo = getGameMetadataSummary(game);
    const canonicalUrl = `${SITE_URL}${getGamePath(game)}`;
    const schemas: Record<string, unknown>[] = [
      {
        '@type': 'VideoGame',
        name: game.name,
        url: canonicalUrl,
        description: game.seo.metaDescription,
        genre: game.categoryLabel,
        inLanguage: 'en',
        isAccessibleForFree: true,
        playMode: geo.playerCountMax > 1 ? ['SinglePlayer', 'MultiPlayer'] : 'SinglePlayer',
        numberOfPlayers: {
          '@type': 'QuantitativeValue',
          minValue: geo.playerCountMin,
          maxValue: geo.playerCountMax,
        },
        applicationCategory: 'Game',
        gamePlatform: ['Web Browser', ...game.supportedDevices],
        operatingSystem: 'Any (Web Browser)',
        keywords: [game.seo.primaryKeyword, ...game.seo.secondaryKeywords.slice(0, 5)].join(', '),
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'USD',
        },
        publisher: {
          '@type': 'Organization',
          name: 'GamesToPlay',
          url: SITE_URL,
        },
      },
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
            name: game.categoryLabel,
            item: `${SITE_URL}/${game.categorySlug}`,
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: game.name,
            item: canonicalUrl,
          },
        ],
      },
    ];

    if (game.seo.faqs && game.seo.faqs.length > 0) {
      schemas.push({
        '@type': 'FAQPage',
        mainEntity: game.seo.faqs.map((faq) => ({
          '@type': 'Question',
          name: faq.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: faq.answer,
          },
        })),
      });
    }

    return schemas;
  }, [game]);

  useSeoMeta(
    game
      ? {
          title: game.seo.title,
          description: game.seo.metaDescription,
          canonicalPath: getGamePath(game),
          noindex: !game.indexable,
          jsonLd,
        }
      : {
          title: 'Game Not Found | GamesToPlay',
          description: 'The requested game could not be found on GamesToPlay.',
          canonicalPath: '/404',
          noindex: true,
        }
  );

  if (!game || !game.published || !GameComponent) {
    return <NotFoundPage />;
  }

  return (
    <GameShell game={game}>
      <Suspense fallback={<GameLoadingFallback name={game.name} />}>
        <GameComponent />
      </Suspense>
    </GameShell>
  );
};

export default GamePage;
