import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Flame,
  Play,
  Target,
  Trophy,
} from 'lucide-react';
import { getGameById, getGamePath, PUBLISHED_GAMES } from '../data/game-registry';
import { SITE_URL } from '../data/categories';
import { GameThumbnail } from '../components/game-cards/GameThumbnail';
import { usePlatform } from '../context/PlatformContext';
import { useSeoMeta } from '../lib/seo/head';
import { getTimeUntilNextUtcReset, getUtcDateKey } from '../lib/daily/seed';
import { getDailyFeaturedGame } from '../lib/progression/engine';
import { getCategoryTheme } from '../lib/design/theme-tokens';

export const DailyChallengesPage: React.FC = () => {
  const {
    dailyStreak,
    dailyCompletions,
    dailyMissions,
    weeklyMissions,
    progression,
    isDailyCompletedToday,
  } = usePlatform();
  const [countdown, setCountdown] = useState<string>(() => getTimeUntilNextUtcReset());
  const todayKey = getUtcDateKey();

  useEffect(() => {
    const timer = window.setInterval(() => {
      setCountdown(getTimeUntilNextUtcReset());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const dailyFeatured = useMemo(() => getDailyFeaturedGame(todayKey), [todayKey]);
  const dailyFeaturedTheme = getCategoryTheme(dailyFeatured.category);

  const dailyGames = useMemo(
    () => PUBLISHED_GAMES.filter((g) => g.dailyEligible),
    []
  );

  const completedToday = useMemo(
    () => dailyGames.filter((g) => isDailyCompletedToday(g.id)).length,
    [dailyGames, isDailyCompletedToday]
  );

  const getTodayScore = (gameId: string) => {
    const key = `${todayKey}::${gameId}`;
    return dailyCompletions.find((d) => d.key === key);
  };

  const recentDailyHistory = useMemo(
    () => [...dailyCompletions].sort((a, b) => b.completedAt.localeCompare(a.completedAt)).slice(0, 12),
    [dailyCompletions]
  );

  const jsonLd = useMemo(() => {
    const itemList = {
      '@type': 'ItemList',
      name: "Today's Daily Challenges on GamesToPlay",
      numberOfItems: dailyGames.length,
      itemListElement: dailyGames.map((game, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        name: game.name,
        url: `${SITE_URL}${getGamePath(game)}`,
      })),
    };
    return [
      {
        '@type': 'CollectionPage',
        name: "Today's Daily Games & Challenges GamesToPlay",
        description:
          'Play fresh synchronized daily puzzles every day including Daily Sudoku, Daily Word Puzzle, Word Guessing, Word Scramble, Typing Speed, Mental Math, Pattern Recognition, and Logic Puzzles.',
        url: `${SITE_URL}/daily-games`,
        inLanguage: 'en',
        isPartOf: { '@id': `${SITE_URL}/#website` },
        mainEntity: itemList,
      },
      itemList,
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'Daily Games',
            item: `${SITE_URL}/daily-games`,
          },
        ],
      },
    ];
  }, [dailyGames]);

  useSeoMeta({
    title: "Today's Daily Games & Challenges - New Puzzles Every Day | GamesToPlay",
    description:
      'Play fresh daily games every day including Daily Sudoku, Daily Word Puzzle, Word Guessing, Word Scramble, Typing Speed, Mental Math, Pattern Recognition, and Logic Puzzles.',
    canonicalPath: '/daily-games',
    jsonLd,
  });

  return (
    <div className="mx-auto max-w-[1280px] px-3 py-5 sm:px-5 lg:px-8">
      <nav aria-label="Breadcrumb" className="mb-2 flex items-center gap-1 text-xs text-[var(--text-muted)]">
        <Link to="/" className="hover:text-[var(--text-primary)]">
          Home
        </Link>
        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        <span className="text-[var(--text-secondary)]" aria-current="page">
          Daily Play
        </span>
      </nav>

      {/* Compact Header & Live UTC Countdown */}
      <header className="flex flex-col justify-between gap-3 border-b border-[var(--border-subtle)] pb-4 md:flex-row md:items-center">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
            Daily Play
          </h1>
        </div>

        <div className="grid grid-cols-3 gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2.5 sm:flex sm:flex-wrap sm:gap-4 sm:px-4">
          <div>
            <p className="text-[11px] text-[var(--text-muted)]">Next Reset (UTC)</p>
            <p className="font-mono text-sm font-bold tabular-nums text-[var(--text-primary)] sm:text-base">
              {countdown}
            </p>
          </div>
          <div className="border-l border-[var(--border-subtle)] pl-4">
            <p className="text-[11px] text-[var(--text-muted)]">Completed</p>
            <p className="font-mono text-sm font-bold tabular-nums text-[var(--accent)] sm:text-base">
              {completedToday}/{dailyGames.length}
            </p>
          </div>
          <div className="border-l border-[var(--border-subtle)] pl-4">
            <p className="flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
              <Flame className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
              Streak
            </p>
            <p className="font-mono text-sm font-bold tabular-nums text-[var(--text-primary)] sm:text-base">
              {dailyStreak} {dailyStreak === 1 ? 'day' : 'days'}
            </p>
          </div>
        </div>
      </header>

      {/* Today's Challenge */}
      <section className="mt-4" aria-label="Today's challenge">
        <article className="gtp-card group relative grid overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--accent)]/80 md:grid-cols-12">
          <div className="md:col-span-5 lg:col-span-4">
            <GameThumbnail
              gameId={dailyFeatured.id}
              name={dailyFeatured.name}
              className="aspect-[16/9] md:aspect-auto md:h-full"
            />
          </div>
          <div className="flex flex-col justify-between p-4 sm:p-5 md:col-span-7 lg:col-span-8">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                <span
                  className="inline-flex items-center gap-1 uppercase tracking-wider"
                  style={{ color: dailyFeaturedTheme.accent }}
                >
                  Today&rsquo;s Challenge ({todayKey})
                </span>
                <span aria-hidden="true" className="text-[var(--text-muted)]">·</span>
                <span className="text-[var(--text-muted)]">{dailyFeatured.categoryLabel}</span>
              </div>
              <h2 className="mt-1 font-display text-xl font-bold text-[var(--text-primary)] group-hover:text-[var(--accent)] sm:text-2xl">
                <Link
                  to={getGamePath(dailyFeatured)}
                  className="after:absolute after:inset-0 after:content-[''] focus:outline-none"
                >
                  {dailyFeatured.name}
                </Link>
              </h2>
              <p className="mt-1 line-clamp-2 max-w-2xl text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
                {dailyFeatured.shortDescription}
              </p>
            </div>
            <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3">
              <span className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2 text-sm font-bold text-[var(--accent-fg)] sm:min-h-[40px] sm:w-auto">
                <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                Play Challenge
              </span>
              <span className="font-mono text-xs text-[var(--text-muted)]">
                Lv.{progression.level} · {progression.totalXp} XP
              </span>
            </div>
          </div>
        </article>
      </section>

      {/* Daily & Weekly Missions */}
      <section className="mt-5 grid gap-4 lg:grid-cols-2" aria-label="Daily and weekly missions">
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-display text-base font-bold text-[var(--text-primary)]">
              <Target className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
              Today&rsquo;s Missions
            </h2>
            <span className="font-mono text-xs text-[var(--text-muted)]">
              {dailyMissions.filter((m) => m.completed).length}/{dailyMissions.length} done
            </span>
          </div>
          <ul className="mt-3 space-y-2.5">
            {dailyMissions.map((m) => {
              const pct = Math.min(100, Math.round((m.progress / m.target) * 100));
              return (
                <li
                  key={m.id}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] p-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-[var(--text-primary)]">
                        {m.completed && (
                          <CheckCircle2
                            className="mr-1.5 inline h-4 w-4 text-[var(--status-success)]"
                            aria-hidden="true"
                          />
                        )}
                        {m.title}
                      </p>
                      <p className="mt-0.5 text-xs text-[var(--text-muted)]">{m.description}</p>
                    </div>
                    <span className="shrink-0 font-mono text-xs font-bold text-[var(--accent)]">
                      +{m.xpReward} XP
                    </span>
                  </div>
                  <div className="mt-2.5 flex items-center justify-between gap-3">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                      <div
                        className="h-full rounded-full bg-[var(--accent)] transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="font-mono text-[11px] tabular-nums text-[var(--text-muted)]">
                      {m.progress}/{m.target}
                    </span>
                    {!m.completed && (
                      <Link
                        to={m.ctaPath}
                        className="text-xs font-semibold text-[var(--accent)] hover:underline"
                      >
                        {m.ctaLabel} →
                      </Link>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-display text-base font-bold text-[var(--text-primary)]">
              <Trophy className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
              Weekly Goals
            </h2>
            <span className="font-mono text-xs text-[var(--text-muted)]">
              {weeklyMissions.filter((m) => m.completed).length}/{weeklyMissions.length} done
            </span>
          </div>
          <ul className="mt-3 space-y-2.5">
            {weeklyMissions.map((m) => {
              const pct = Math.min(100, Math.round((m.progress / m.target) * 100));
              return (
                <li
                  key={m.id}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] p-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-[var(--text-primary)]">
                        {m.completed && (
                          <CheckCircle2
                            className="mr-1.5 inline h-4 w-4 text-[var(--status-success)]"
                            aria-hidden="true"
                          />
                        )}
                        {m.title}
                      </p>
                      <p className="mt-0.5 text-xs text-[var(--text-muted)]">{m.description}</p>
                    </div>
                    <span className="shrink-0 font-mono text-xs font-bold text-[var(--accent)]">
                      +{m.xpReward} XP
                    </span>
                  </div>
                  <div className="mt-2.5 flex items-center justify-between gap-3">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                      <div
                        className="h-full rounded-full bg-[var(--accent)] transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="font-mono text-[11px] tabular-nums text-[var(--text-muted)]">
                      {m.progress}/{m.target}
                    </span>
                    {!m.completed && (
                      <Link
                        to={m.ctaPath}
                        className="text-xs font-semibold text-[var(--accent)] hover:underline"
                      >
                        {m.ctaLabel} →
                      </Link>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* Seeded Daily Challenges Grid */}
      <section className="mt-6">
        <h2 className="mb-3 font-display text-lg font-bold text-[var(--text-primary)]">
          Daily Challenges ({dailyGames.length})
        </h2>
        <div className="grid grid-cols-1 gap-3 min-[320px]:grid-cols-2 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
          {dailyGames.map((game) => {
            const record = getTodayScore(game.id);
            const done = Boolean(record);
            return (
              <article
                key={game.id}
                className="gtp-card group relative flex flex-col overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:-translate-y-0.5 hover:border-[var(--accent)]/70"
              >
                <GameThumbnail gameId={game.id} name={game.name} />
                <div className="flex flex-1 flex-col justify-between p-3.5">
                  <div>
                    <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
                      <span className="truncate">{game.categoryLabel}</span>
                      {done ? (
                        <span className="inline-flex shrink-0 items-center gap-1 font-semibold text-[var(--status-success)]">
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Done
                        </span>
                      ) : (
                        <span className="inline-flex shrink-0 items-center gap-1">
                          <Calendar className="h-3 w-3" aria-hidden="true" />
                          Ready
                        </span>
                      )}
                    </div>
                    <h3 className="mt-1 truncate font-display text-sm font-bold text-[var(--text-primary)] group-hover:text-[var(--accent)] sm:text-base">
                      <Link
                        to={`${getGamePath(game)}?daily=1`}
                        className="after:absolute after:inset-0 focus:outline-none"
                      >
                        {game.name}
                      </Link>
                    </h3>
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-[var(--border-subtle)] pt-2.5 text-xs">
                    {record ? (
                      <span className="font-mono font-semibold tabular-nums text-[var(--accent)]">
                        {record.score} {record.unit}
                      </span>
                    ) : (
                      <span className="text-[var(--text-muted)]">Today&rsquo;s round</span>
                    )}
                    <span className="inline-flex items-center gap-1 font-semibold text-[var(--accent)]">
                      {done ? 'Replay' : 'Play Now'}
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Personal Daily Challenge History */}
      {recentDailyHistory.length > 0 && (
        <section className="mt-6 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5">
          <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
            Daily History
          </h2>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--border-subtle)] text-xs text-[var(--text-muted)]">
                <tr>
                  <th className="py-2 pr-4 font-semibold">Date (UTC)</th>
                  <th className="py-2 pr-4 font-semibold">Game</th>
                  <th className="py-2 font-semibold">Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {recentDailyHistory.map((item) => {
                  const game = getGameById(item.gameId);
                  return (
                    <tr key={item.key}>
                      <td className="py-2.5 pr-4 font-mono text-xs text-[var(--text-muted)]">
                        {item.dateKey}
                      </td>
                      <td className="py-2.5 pr-4 font-medium text-[var(--text-primary)]">
                        {game ? (
                          <Link to={getGamePath(game)} className="hover:text-[var(--accent)]">
                            {game.name}
                          </Link>
                        ) : (
                          item.gameId
                        )}
                      </td>
                      <td className="py-2.5 font-mono font-semibold tabular-nums text-[var(--accent)]">
                        {item.score} {item.unit}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
};

export default DailyChallengesPage;
