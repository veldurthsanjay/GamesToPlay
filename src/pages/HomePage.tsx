import React, { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Calendar,
  Clock,
  Flame,
  Heart,
  Play,
  Search,
  Shuffle,
  TrendingUp,
} from 'lucide-react';
import {
  DISCOVERY_CATEGORIES,
  getCategoryBySlug,
  getLandingPagesByGroup,
  PRIMARY_CATEGORIES,
  SITE_URL,
} from '../data/categories';
import {
  getGameById,
  getGamePath,
  getGamesByCategory,
  getGamesForLandingPage,
  PUBLISHED_GAMES,
} from '../data/game-registry';
import { GameCard } from '../components/game-cards/GameCard';
import { GameThumbnail } from '../components/game-cards/GameThumbnail';
import { MoodDiscoveryBar } from '../components/discovery/MoodDiscoveryBar';
import { AdSlot } from '../components/advertising/AdSlot';
import { usePlatform } from '../context/PlatformContext';
import { useSeoMeta } from '../lib/seo/head';
import { getDailyFeaturedGame } from '../lib/progression/engine';
import { getCategoryTheme } from '../lib/design/theme-tokens';
import {
  buildPersonalRecommendations,
  getLocallyPlayedPopularGames,
} from '../lib/recommendations/engine';
import { trackEvent } from '../lib/analytics/tracker';

const EXTRA_HOME_SHOWCASE_SLUGS = [
  'puzzle-games',
  'racing-games',
  'sports-games',
  'board-games',
  'action-games',
  '2-player-games',
];

const QUICK_GENRE_CHIPS = [
  { slug: 'typing-games', label: 'Typing & Speed', cat: 'typing' as const },
  { slug: 'brain-games', label: 'Brain & Memory', cat: 'brain' as const },
  { slug: 'puzzle-games', label: 'Puzzles', cat: 'puzzle' as const },
  { slug: 'word-games', label: 'Word Games', cat: 'word' as const },
  { slug: 'casual-games', label: 'Arcade & Casual', cat: 'casual' as const },
  { slug: 'racing-games', label: 'Racing', cat: 'racing' as const },
  { slug: 'sports-games', label: 'Sports', cat: 'sports' as const },
  { slug: '2-player-games', label: '2-Player', cat: 'twoplayer' as const },
  { slug: 'relaxing-games', label: 'Relaxing', cat: 'relaxing' as const },
  { slug: 'board-games', label: 'Board & Card', cat: 'board' as const },
];

const HOME_FAQS = [
  {
    question: 'Where can I play free online games without downloading or signing up?',
    answer:
      'GamesToPlay (gamestoplay.online) offers free instant browser games that start instantly with no downloads, no installs, and no account registration required.',
  },
  {
    question: 'What games can I play when bored or during a 5-minute break?',
    answer:
      'Try 2048, Snake, Typing Speed Test, Daily Sudoku, Word Guessing, Cricket Batting, Highway Racer, Fruit Slice, or Water Sort, all launching in one click on desktop, Chromebook, tablet, or mobile.',
  },
  {
    question: 'What games can two people play on one computer?',
    answer:
      'GamesToPlay includes local two-player browser games on one keyboard or screen such as Tic Tac Toe, Connect Four, Checkers, Dots & Boxes, Pong, Sumo Tap Battle, and Quick Draw Duel.',
  },
  {
    question: 'Can I play any GamesToPlay browser games offline without Wi-Fi?',
    answer:
      'Yes. Twenty classic puzzles, memory challenges, and board gamesincluding Sudoku, 2048, Snake, Minesweeper, Solitaire, Word Guessing, and Typing Speed Testare pre-cached by your browser Service Worker for offline play.',
  },
];

export const HomePage: React.FC = () => {
  const {
    recentGames,
    savedBoardGames,
    favourites,
    history,
    dailyStreak,
    dailyMissions,
    progression,
    isDailyCompletedToday,
    openSearch,
  } = usePlatform();
  const navigate = useNavigate();

  const isFirstTimeUser =
    recentGames.length === 0 && history.length === 0 && savedBoardGames.length === 0;

  const dailyFeatured = useMemo(() => {
    if (isFirstTimeUser) {
      return getGameById('solitaire') || getDailyFeaturedGame();
    }
    return getDailyFeaturedGame();
  }, [isFirstTimeUser]);
  const dailyFeaturedTheme = getCategoryTheme(dailyFeatured.category);

  // Show 10 featured games immediately above the fold (2 rows of 5)
  const featuredGames = useMemo(() => {
    const featured = PUBLISHED_GAMES.filter((g) => g.featured);
    if (featured.length >= 10) return featured.slice(0, 10);
    const remaining = PUBLISHED_GAMES.filter((g) => !g.featured);
    return [...featured, ...remaining].slice(0, 10);
  }, []);

  // Merge saved-board games first, then recent games
  const continuePlayingGames = useMemo(() => {
    const orderedIds = Array.from(new Set([...savedBoardGames, ...recentGames]));
    return orderedIds
      .map((id) => getGameById(id))
      .filter((g): g is NonNullable<typeof g> => Boolean(g && g.published))
      .slice(0, 5);
  }, [savedBoardGames, recentGames]);

  const savedBoardSet = useMemo(() => new Set(savedBoardGames), [savedBoardGames]);

  const favouriteGameDefs = useMemo(
    () =>
      favourites
        .map((id) => getGameById(id))
        .filter((g): g is NonNullable<typeof g> => Boolean(g && g.published))
        .slice(0, 5),
    [favourites]
  );

  // Genuine local popularity (only renders when the player has actual local sessions)
  const localMostPlayed = useMemo(
    () => getLocallyPlayedPopularGames(history, recentGames, 5),
    [history, recentGames]
  );

  // Deterministic local-first personalized recommendation shelves
  const recommendationShelves = useMemo(
    () =>
      buildPersonalRecommendations({
        history,
        recentGames,
        favourites,
      }).slice(0, 2),
    [history, recentGames, favourites]
  );

  const dailyGames = useMemo(() => PUBLISHED_GAMES.filter((g) => g.dailyEligible), []);

  const completedDailyCount = useMemo(
    () => dailyGames.filter((g) => isDailyCompletedToday(g.id)).length,
    [dailyGames, isDailyCompletedToday]
  );

  const completedMissionsCount = useMemo(
    () => dailyMissions.filter((m) => m.completed).length,
    [dailyMissions]
  );

  const extraShowcases = useMemo(
    () =>
      EXTRA_HOME_SHOWCASE_SLUGS.map((slug) => getCategoryBySlug(slug))
        .filter((cat): cat is NonNullable<typeof cat> => Boolean(cat))
        .map((cat) => ({
          category: cat,
          games: getGamesForLandingPage(cat).slice(0, 5),
        })),
    []
  );

  const directoryGroups = useMemo(() => {
    const pickIndexable = (group: Parameters<typeof getLandingPagesByGroup>[0]) =>
      getLandingPagesByGroup(group).filter((p) => p.indexable !== false && !p.canonicalTarget);

    return [
      { title: 'All Categories', pages: pickIndexable('category') },
      {
        title: 'Play by Mood & Format',
        pages: [...pickIndexable('primary'), ...pickIndexable('intent'), ...pickIndexable('seasonal')],
      },
      { title: 'By Age & Group', pages: pickIndexable('audience') },
      { title: 'By Device & Controls', pages: pickIndexable('device') },
    ];
  }, []);

  const jsonLd = useMemo(() => {
    const featuredList = {
      '@type': 'ItemList',
      name: 'Featured Online Browser Games on GamesToPlay',
      numberOfItems: featuredGames.length,
      itemListElement: featuredGames.map((game, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: game.name,
        url: `${SITE_URL}${getGamePath(game)}`,
      })),
    };
    return [
      {
        '@type': 'CollectionPage',
        name: 'Free Online Games to Play Now GamesToPlay',
        description:
          'Play free online browser games instantly with no login or downloads across typing, brain, puzzle, arcade, word, racing, sports, card, board, and local 2-player genres.',
        url: `${SITE_URL}/`,
        inLanguage: 'en',
        isPartOf: { '@id': `${SITE_URL}/#website` },
        mainEntity: featuredList,
      },
      featuredList,
      {
        '@type': 'FAQPage',
        mainEntity: HOME_FAQS.map((faq) => ({
          '@type': 'Question',
          name: faq.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: faq.answer,
          },
        })),
      },
    ];
  }, [featuredGames]);

  useSeoMeta({
    title: 'Games to Play Online - Free Browser Games | GamesToPlay',
    description:
      'Play free online browser games instantly with no login or downloads. Typing tests, brain puzzles, Sudoku, racing, cricket, sports, card, board, word, and 2-player games.',
    canonicalPath: '/',
    jsonLd,
  });

  const handleRandomGame = () => {
    const pick = PUBLISHED_GAMES[Math.floor(Math.random() * PUBLISHED_GAMES.length)];
    if (pick) {
      trackEvent('random_game_launch', { game_id: pick.id, mode: 'home-surprise' });
      navigate(getGamePath(pick));
    }
  };

  return (
    <div className="mx-auto max-w-[1440px] px-3 py-4 sm:px-5 lg:px-8">
      {/* 1. Unified Hero & Game of the Day Card */}
      <section className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-xs">
        <div className="flex flex-col justify-between gap-4 px-5 py-5 sm:flex-row sm:items-start sm:px-8 sm:py-7">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[var(--text-muted)]">
              <span className="text-[var(--accent)]">Instant Browser Games</span>
              <span aria-hidden="true">·</span>
              <span>No Downloads</span>
              <span aria-hidden="true">·</span>
              <span>No Sign-Up</span>
            </div>
            <h1 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-3xl lg:text-4xl">
              Free Online Games to Play Now
            </h1>
            <p className="mt-2.5 max-w-3xl text-sm leading-relaxed text-[var(--text-secondary)] sm:text-[15px]">
              Jump straight into typing tests, daily Sudoku, word puzzles, arcade classics, racing, sports, and 2-player challenges, with progress saved locally on your device.
            </p>
          </div>

          <Link
            to="/random-game"
            className="hidden h-10 shrink-0 items-center gap-2 self-start whitespace-nowrap rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)] sm:inline-flex sm:text-sm"
            title="Mood & Surprise Game Finder"
          >
            <Shuffle className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
            <span>Surprise Me</span>
          </Link>
        </div>

        {/* Game of the Day Featured Spotlight */}
        <div className="px-5 pb-5 sm:px-8 sm:pb-7">
          <article className="group relative flex cursor-pointer flex-col gap-4 overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-main)]/50 p-3.5 transition-colors hover:border-[var(--accent)]/80 hover:bg-[var(--bg-elevated)]/35 sm:flex-row sm:items-center sm:gap-6 sm:p-4">
            <div className="w-full shrink-0 overflow-hidden rounded-xl border border-[var(--border-subtle)] sm:w-[220px] md:w-[250px]">
              <GameThumbnail
                gameId={dailyFeatured.id}
                name={dailyFeatured.name}
                className="aspect-[16/10]"
              />
            </div>
            <div className="flex min-w-0 flex-1 flex-col justify-between gap-3">
              <div>
                <p
                  className="truncate text-[11px] font-bold uppercase tracking-wider"
                  style={{ color: dailyFeaturedTheme.accent }}
                >
                  Game of the Day · {dailyFeatured.categoryLabel}
                </p>
                <h2 className="mt-1 font-display text-lg font-bold leading-snug text-[var(--text-primary)] transition-colors group-hover:text-[var(--accent)] sm:text-2xl">
                  <Link
                    to={getGamePath(dailyFeatured)}
                    className="after:absolute after:inset-0 after:content-[''] focus:outline-none"
                  >
                    {dailyFeatured.name}
                  </Link>
                </h2>
                <p className="mt-1.5 line-clamp-2 max-w-2xl text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
                  {dailyFeatured.shortDescription}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <span className="inline-flex min-h-[44px] w-full shrink-0 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[var(--accent)] px-4 py-2 text-sm font-bold text-[var(--accent-fg)] shadow-xs transition-opacity group-hover:opacity-95 sm:min-h-0 sm:w-auto sm:rounded-lg sm:text-sm">
                  <Play className="h-3.5 w-3.5 shrink-0 fill-current" aria-hidden="true" />
                  Play Instant
                </span>
                <span className="hidden truncate whitespace-nowrap font-mono text-[11px] text-[var(--text-muted)] sm:inline">
                  {dailyFeatured.supportedControls.slice(0, 2).join(' · ')}
                </span>
              </div>
            </div>
          </article>
        </div>
      </section>

      {/* 3. Continue Playing (When User Has Played or Saved Boards) */}
      {continuePlayingGames.length > 0 && (
        <section className="mt-5 sm:mt-6">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
              <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
                Continue Playing
              </h2>
            </div>
            <Link
              to="/recently-played"
              className="text-xs font-semibold text-[var(--accent)] hover:underline sm:text-sm"
            >
              View all
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-3 min-[320px]:grid-cols-2 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
            {continuePlayingGames.map((game) => (
              <GameCard
                key={game.id}
                game={game}
                subtitle={savedBoardSet.has(game.id) ? 'Saved Board' : undefined}
              />
            ))}
          </div>
        </section>
      )}

      {/* 4. Featured Games Immediately Visible Above the Fold */}
      <section className="mt-6">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold text-[var(--text-primary)] sm:text-xl">
            Featured Games
          </h2>
          <Link
            to="/games"
            className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-semibold text-[var(--accent)] hover:underline sm:text-sm"
          >
            All games
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-3 min-[320px]:grid-cols-2 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
          {featuredGames.map((game) => (
            <GameCard key={game.id} game={game} />
          ))}
        </div>
      </section>

      {/* 5. Interactive Mood, Time & Style Game Finder */}
      <div className="mt-5 sm:mt-7">
        <MoodDiscoveryBar compact maxResults={5} />
      </div>

      {/* 6. Daily Play, Missions & Level Banner */}
      <section className="mt-5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:mt-7 sm:p-5">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div className="min-w-0 flex-1 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--bg-elevated)] text-[var(--accent)]">
                  <Calendar className="h-4 w-4" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
                    Daily Play &amp; Missions
                  </h2>
                  <p className="text-xs text-[var(--text-muted)]">
                    New challenges &amp; XP missions every 24h.
                  </p>
                </div>
              </div>
              <span className="shrink-0 rounded-lg bg-[var(--accent)]/12 px-2.5 py-1 font-mono text-xs font-bold text-[var(--accent)] md:hidden">
                Lv.{progression.level}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center sm:gap-2.5">
              <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3 py-2 text-xs">
                <span className="text-[var(--text-muted)]">Daily Rounds</span>
                <span className="font-mono font-bold tabular-nums text-[var(--text-primary)]">
                  {completedDailyCount}/{dailyGames.length}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3 py-2 text-xs">
                <span className="text-[var(--text-muted)]">Missions</span>
                <span className="font-mono font-bold tabular-nums text-[var(--text-primary)]">
                  {completedMissionsCount}/{dailyMissions.length}
                </span>
              </div>
              <div className="hidden items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3 py-2 text-xs md:flex">
                <span className="text-[var(--text-muted)]">Level</span>
                <span className="font-mono font-bold tabular-nums text-[var(--accent)]">
                  Lv.{progression.level}
                </span>
              </div>
            </div>
          </div>

          <Link
            to="/daily-games"
            className="inline-flex min-h-[44px] w-full shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[var(--accent)] px-5 text-sm font-bold text-[var(--accent-fg)] transition-opacity hover:opacity-90 md:min-h-[42px] md:w-auto"
          >
            Daily Play
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>

      {/* 7. Your Favourites (When Saved) */}
      {favouriteGameDefs.length > 0 && (
        <section className="mt-5 sm:mt-7">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-[var(--text-primary)]">
              <Heart className="h-4 w-4 fill-rose-400 text-rose-400" aria-hidden="true" />
              Your Favourites
            </h2>
            <Link
              to="/favourites"
              className="text-xs font-semibold text-[var(--accent)] hover:underline sm:text-sm"
            >
              View all
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-3 min-[320px]:grid-cols-2 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
            {favouriteGameDefs.map((game) => (
              <GameCard key={game.id} game={game} />
            ))}
          </div>
        </section>
      )}

      {/* 8. Your Most Played (Only shown when real on-device play history exists) */}
      {localMostPlayed.length >= 2 && (
        <section className="mt-5 sm:mt-7">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-[var(--text-primary)]">
              <TrendingUp className="h-4 w-4 shrink-0 text-[var(--accent)]" aria-hidden="true" />
              Your Most Played
            </h2>
          </div>
          <div className="grid grid-cols-1 gap-3 min-[320px]:grid-cols-2 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
            {localMostPlayed.map((game) => (
              <GameCard key={game.id} game={game} />
            ))}
          </div>
        </section>
      )}

      {/* 9. Smart Local Recommendations */}
      {recommendationShelves.length > 0 && (
        <div className="mt-5 space-y-5 sm:mt-7 sm:space-y-7">
          {recommendationShelves.map((shelf) => (
            <section key={shelf.id}>
              <div className="mb-3 flex items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-lg font-bold text-[var(--text-primary)] sm:text-xl">
                    {shelf.title}
                  </h2>
                  <p className="text-xs text-[var(--text-muted)]">{shelf.subtitle}</p>
                </div>
                <Link
                  to={shelf.seeAllPath}
                  className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-xs font-semibold text-[var(--accent)] hover:underline sm:text-sm"
                >
                  View all
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
              <div className="grid grid-cols-1 gap-3 min-[320px]:grid-cols-2 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
                {shelf.games.slice(0, 5).map((game) => (
                  <GameCard
                    key={game.id}
                    game={game}
                    onCardClick={() =>
                      trackEvent('recommendation_click', { game_id: game.id, mode: shelf.id })
                    }
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      <AdSlot placement="home" />

      {/* 10. Browse by Category Dense Curated Rows */}
      <div className="mt-6 space-y-6 sm:mt-8 sm:space-y-8">
        {PRIMARY_CATEGORIES.map((cat) => {
          const games =
            cat.primaryFilter
              ? getGamesByCategory(cat.primaryFilter).slice(0, 5)
              : getGamesForLandingPage(cat).slice(0, 5);
          return (
            <section key={cat.id}>
              <div className="mb-3 flex items-center justify-between gap-2">
                <h2 className="font-display text-lg font-bold text-[var(--text-primary)] sm:text-xl">
                  {cat.name}
                </h2>
                <Link
                  to={`/${cat.slug}`}
                  className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-semibold text-[var(--accent)] hover:underline sm:text-sm"
                >
                  View all
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
              <div className="grid grid-cols-1 gap-3 min-[320px]:grid-cols-2 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
                {games.map((game) => (
                  <GameCard key={game.id} game={game} />
                ))}
              </div>
            </section>
          );
        })}

        {extraShowcases.map(({ category, games }) => (
          <section key={category.id}>
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-[var(--text-primary)] sm:text-xl">
                {category.name}
              </h2>
              <Link
                to={`/${category.slug}`}
                className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-semibold text-[var(--accent)] hover:underline sm:text-sm"
              >
                View all
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
            <div className="grid grid-cols-1 gap-3 min-[320px]:grid-cols-2 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
              {games.map((game) => (
                <GameCard key={game.id} game={game} />
              ))}
            </div>
          </section>
        ))}
      </div>

      {/* 11. Quick Collections */}
      <section className="mt-10 border-t border-[var(--border-subtle)] pt-7">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
            Popular Collections
          </h2>
          <Link
            to="/random-game"
            className="text-xs font-semibold text-[var(--accent)] hover:underline"
          >
            Mood &amp; Random Picker
          </Link>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-4">
          {DISCOVERY_CATEGORIES.map((cat) => (
            <Link
              key={cat.id}
              to={`/${cat.slug}`}
              className="group flex items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)] sm:text-sm"
            >
              <span className="truncate">{cat.shortName}</span>
              <ArrowRight
                className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--accent)]"
                aria-hidden="true"
              />
            </Link>
          ))}
        </div>
      </section>

      {/* 12. Complete Crawlable Category & Topic Directory (Zero Orphan Pages) */}
      <section className="mt-8 border-t border-[var(--border-subtle)] pt-6">
        <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
          Explore Every Game Genre &amp; Collection
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {directoryGroups.map((group) => (
            <div key={group.title}>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                {group.title}
              </h3>
              <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1.5 text-xs text-[var(--text-secondary)]">
                {group.pages.map((page) => (
                  <li key={page.slug}>
                    <Link to={`/${page.slug}`} className="hover:text-[var(--accent)] hover:underline">
                      {page.shortName}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* 13. Concise Crawlable Platform Summary & FAQs */}
      <section className="mt-8 border-t border-[var(--border-subtle)] pt-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
              Instant Browser Games, Saved on Your Device
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
              GamesToPlay lets you jump straight into free browser games across typing tests, Sudoku and brain puzzles, racing tracks, cricket and sports shootouts, strategy defense, classic card and board games, drawing canvases, and local two-player battles without creating an account or installing anything.
            </p>
            <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
              Your personal bests, play history, daily streaks, player XP, and favourites are saved on your device, with simple one-click{' '}
              <Link to="/settings" className="text-[var(--accent)] hover:underline">
                backup and restore progress
              </Link>{' '}
              whenever you switch browsers.
            </p>
          </div>
          <div>
            <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
              Editor&rsquo;s Picks
            </h3>
            <ul className="mt-2 space-y-1.5 text-sm text-[var(--text-secondary)]">
              <li>
                <Link to="/games/typing-test" className="hover:text-[var(--accent)]">
                  Typing Speed Test (WPM)
                </Link>
              </li>
              <li>
                <Link to="/games/sudoku" className="hover:text-[var(--accent)]">
                  Daily Sudoku
                </Link>
              </li>
              <li>
                <Link to="/games/cricket-batting" className="hover:text-[var(--accent)]">
                  Cricket Batting Challenge
                </Link>
              </li>
              <li>
                <Link to="/games/highway-racer" className="hover:text-[var(--accent)]">
                  Highway Racer
                </Link>
              </li>
              <li>
                <Link to="/games/2048" className="hover:text-[var(--accent)]">
                  2048 Number Puzzle
                </Link>
              </li>
              <li>
                <Link to="/games/solitaire" className="hover:text-[var(--accent)]">
                  Klondike Solitaire
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Concise Natural-Language Q&A (Matches FAQPage Schema 1:1) */}
        <div className="mt-6 border-t border-[var(--border-subtle)] pt-5">
          <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
            Frequently Asked Questions
          </h2>
          <dl className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
            {HOME_FAQS.map((faq) => (
              <div
                key={faq.question}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5"
              >
                <dt className="text-sm font-semibold text-[var(--text-primary)]">{faq.question}</dt>
                <dd className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {faq.answer}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
    </div>
  );
};

export default HomePage;
