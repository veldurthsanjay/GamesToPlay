import React, { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  Check,
  CheckCircle2,
  Clock,
  Download,
  Flame,
  Heart,
  Lock,
  Moon,
  Palette,
  Sun,
  Target,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { getGameById, getGamePath, PUBLISHED_GAMES } from '../data/game-registry';
import { GameCard } from '../components/game-cards/GameCard';
import { PlayerAvatar } from '../components/player/PlayerAvatar';
import { usePlatform } from '../context/PlatformContext';
import { useSeoMeta } from '../lib/seo/head';
import { exportAllLocalData, importLocalData } from '../lib/storage/db';
import {
  COSMETIC_ACCENT_THEMES,
  PLAYER_AVATAR_PRESETS,
} from '../lib/design/theme-tokens';
import { buildPersonalRecommendations } from '../lib/recommendations/engine';

/* =========================================================================
 * 1. FAVOURITES PAGE (noindex, nofollow)
 * ========================================================================= */
export const FavouritesPage: React.FC = () => {
  const { favourites } = usePlatform();

  useSeoMeta({
    title: 'Your Favourite Games | GamesToPlay',
    description: 'Access games you have bookmarked on GamesToPlay.',
    canonicalPath: '/favourites',
    noindex: true,
  });

  const favGames = useMemo(
    () =>
      favourites
        .map((id) => getGameById(id))
        .filter((g): g is NonNullable<typeof g> => Boolean(g && g.published)),
    [favourites]
  );

  return (
    <div className="mx-auto max-w-[1440px] px-3 py-6 sm:px-5 lg:px-8">
      <header className="border-b border-[var(--border-subtle)] pb-4">
        <div className="flex items-center gap-2">
          <Heart className="h-5 w-5 text-[var(--accent)]" aria-hidden="true" />
          <h1 className="font-display text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
            Favourite Games
          </h1>
        </div>
        <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
          Saved on your device. Tap the heart icon on any game card or game toolbar to add or remove favourites.
        </p>
      </header>

      {favGames.length > 0 ? (
        <div className="mt-5 grid grid-cols-1 gap-3 min-[320px]:grid-cols-2 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
          {favGames.map((game) => (
            <GameCard key={game.id} game={game} />
          ))}
        </div>
      ) : (
        <div className="mt-8 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center">
          <p className="font-display text-base font-semibold text-[var(--text-primary)]">
            No favourite games saved yet
          </p>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-[var(--text-secondary)]">
            Bookmark your go-to typing tests, puzzles, or word games for one-click access anytime.
          </p>
          <Link
            to="/games"
            className="mt-5 inline-flex h-10 items-center rounded-lg bg-[var(--accent)] px-5 text-sm font-semibold text-[var(--accent-fg)]"
          >
            All Games
          </Link>
        </div>
      )}
    </div>
  );
};

/* =========================================================================
 * 2. RECENTLY PLAYED PAGE (noindex, nofollow)
 * ========================================================================= */
export const RecentlyPlayedPage: React.FC = () => {
  const { recentGames, savedBoardGames } = usePlatform();

  useSeoMeta({
    title: 'Recently Played Games | GamesToPlay',
    description: 'Jump back into games you recently played on GamesToPlay.',
    canonicalPath: '/recently-played',
    noindex: true,
  });

  const savedSet = useMemo(() => new Set(savedBoardGames), [savedBoardGames]);
  const recentDefs = useMemo(
    () =>
      Array.from(new Set([...savedBoardGames, ...recentGames]))
        .map((id) => getGameById(id))
        .filter((g): g is NonNullable<typeof g> => Boolean(g && g.published)),
    [recentGames, savedBoardGames]
  );

  return (
    <div className="mx-auto max-w-[1440px] px-3 py-6 sm:px-5 lg:px-8">
      <header className="border-b border-[var(--border-subtle)] pb-4">
        <div className="flex items-center gap-2">
          <Clock className="h-5 w-5 text-[var(--accent)]" aria-hidden="true" />
          <h1 className="font-display text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
            Recently Played
          </h1>
        </div>
        <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
          Games you opened recently or saved mid-board, stored locally on your device.
        </p>
      </header>

      {recentDefs.length > 0 ? (
        <div className="mt-5 grid grid-cols-1 gap-3 min-[320px]:grid-cols-2 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
          {recentDefs.map((game) => (
            <GameCard
              key={game.id}
              game={game}
              subtitle={savedSet.has(game.id) ? 'Saved Board' : undefined}
            />
          ))}
        </div>
      ) : (
        <div className="mt-8 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center">
          <p className="font-display text-base font-semibold text-[var(--text-primary)]">
            You haven&rsquo;t played any games yet
          </p>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-[var(--text-secondary)]">
            Open any game to start tracking your recent sessions and personal bests.
          </p>
          <Link
            to="/games"
            className="mt-5 inline-flex h-10 items-center rounded-lg bg-[var(--accent)] px-5 text-sm font-semibold text-[var(--accent-fg)]"
          >
            All Games
          </Link>
        </div>
      )}
    </div>
  );
};

/* =========================================================================
 * 3. PERSONAL PLAYER HUB (/my-statistics noindex, nofollow)
 * ========================================================================= */
export const MyStatisticsPage: React.FC = () => {
  const {
    history,
    bestScores,
    dailyStreak,
    achievements,
    progression,
    dailyMissions,
    favourites,
    recentGames,
    savedBoardGames,
    nickname,
    setNickname,
    avatarId,
    setAvatarId,
    accentTheme,
    setAccentTheme,
    theme,
  } = usePlatform();

  const [nicknameInput, setNicknameInput] = useState(nickname);
  const [profileSaved, setProfileSaved] = useState(false);
  const [achFilter, setAchFilter] = useState<'all' | 'unlocked' | 'locked'>('all');

  useSeoMeta({
    title: 'Player Hub, Statistics & Achievements | GamesToPlay',
    description:
      'View your local player level, XP, daily missions, favourites, personal bests, cosmetic themes, and achievements on GamesToPlay.',
    canonicalPath: '/my-statistics',
    noindex: true,
  });

  const unlockedCount = useMemo(
    () => achievements.filter((a) => a.unlocked).length,
    [achievements]
  );

  const filteredAchievements = useMemo(() => {
    if (achFilter === 'unlocked') return achievements.filter((a) => a.unlocked);
    if (achFilter === 'locked') return achievements.filter((a) => !a.unlocked);
    return achievements;
  }, [achievements, achFilter]);

  const continueGames = useMemo(
    () =>
      Array.from(new Set([...savedBoardGames, ...recentGames]))
        .map((id) => getGameById(id))
        .filter((g): g is NonNullable<typeof g> => Boolean(g && g.published))
        .slice(0, 6),
    [savedBoardGames, recentGames]
  );

  const favGames = useMemo(
    () =>
      favourites
        .map((id) => getGameById(id))
        .filter((g): g is NonNullable<typeof g> => Boolean(g && g.published))
        .slice(0, 6),
    [favourites]
  );

  const personalShelves = useMemo(
    () =>
      buildPersonalRecommendations({
        history,
        recentGames,
        favourites,
      }).slice(0, 1),
    [history, recentGames, favourites]
  );

  const handleSaveNickname = (e: React.FormEvent) => {
    e.preventDefault();
    setNickname(nicknameInput);
    setProfileSaved(true);
    setTimeout(() => setProfileSaved(false), 1800);
  };

  return (
    <div className="mx-auto max-w-[1280px] px-3 py-5 sm:px-5 lg:px-8">
      {/* Player Profile Banner & Level Progress */}
      <header className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-6">
        <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
          <div className="flex items-center gap-3.5">
            <PlayerAvatar avatarId={avatarId} size="lg" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="truncate font-display text-xl font-extrabold text-[var(--text-primary)] sm:text-3xl">
                  {nickname || 'My Play'}
                </h1>
                <span className="shrink-0 rounded-lg bg-[var(--accent)]/15 px-2.5 py-0.5 font-mono text-xs font-bold text-[var(--accent)]">
                  Lv.{progression.level} · {progression.levelTitle}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/daily-games"
              className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[var(--accent)] px-3.5 text-xs font-bold text-[var(--accent-fg)]"
            >
              <Flame className="h-3.5 w-3.5" aria-hidden="true" />
              Daily Play
            </Link>
            <Link
              to="/settings"
              className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)]"
            >
              Settings
            </Link>
          </div>
        </div>

        {/* XP Bar */}
        <div className="mt-4">
          <div className="flex items-center justify-between text-xs">
            <span className="font-mono font-semibold text-[var(--text-primary)]">
              {progression.totalXp} XP
            </span>
            <span className="font-mono text-[var(--text-muted)]">
              {progression.xpIntoLevel} / {progression.xpForNextLevel} to Lv.{progression.level + 1}
            </span>
          </div>
          <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
            <div
              className="h-full rounded-full bg-[var(--accent)] transition-all"
              style={{ width: `${progression.levelProgressPct}%` }}
            />
          </div>
        </div>

        {/* Local Nickname & Avatar Picker */}
        <div className="mt-4 grid gap-3 border-t border-[var(--border-subtle)] pt-3.5 lg:grid-cols-2 lg:items-center">
          <form onSubmit={handleSaveNickname} className="flex items-center gap-2">
            <label htmlFor="gtp-nickname" className="sr-only">
              Nickname
            </label>
            <input
              id="gtp-nickname"
              type="text"
              maxLength={20}
              value={nicknameInput}
              onChange={(e) => setNicknameInput(e.target.value)}
              placeholder="Nickname"
              className="h-10 min-w-0 flex-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-main)] px-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
            />
            <button
              type="submit"
              className="inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)]"
            >
              {profileSaved ? <Check className="h-3.5 w-3.5 text-[var(--status-success)]" /> : null}
              {profileSaved ? 'Saved' : 'Save'}
            </button>
          </form>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-xs font-medium text-[var(--text-muted)]">Avatar:</span>
            {PLAYER_AVATAR_PRESETS.map((preset) => {
              const selected = avatarId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setAvatarId(preset.id)}
                  title={preset.label}
                  aria-label={`Select ${preset.label} avatar`}
                  aria-pressed={selected}
                  className={`rounded-full p-0.5 transition-transform ${
                    selected ? 'ring-2 ring-[var(--accent)] scale-105' : 'opacity-75 hover:opacity-100'
                  }`}
                >
                  <PlayerAvatar avatarId={preset.id} size="xs" />
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Compact 6-Stat Strip */}
      <section className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-6 sm:gap-3" aria-label="Gameplay statistics">
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
          <p className="truncate text-[11px] text-[var(--text-muted)]">Rounds</p>
          <p className="mt-0.5 font-mono text-lg font-bold tabular-nums text-[var(--text-primary)] sm:text-xl">
            {progression.gamesCompleted}
          </p>
        </div>
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
          <p className="truncate text-[11px] text-[var(--text-muted)]">Played</p>
          <p className="mt-0.5 font-mono text-lg font-bold tabular-nums text-[var(--text-primary)] sm:text-xl">
            {progression.uniqueGamesPlayed}
          </p>
        </div>
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
          <p className="truncate text-[11px] text-[var(--text-muted)]">Bests</p>
          <p className="mt-0.5 font-mono text-lg font-bold tabular-nums text-[var(--accent)] sm:text-xl">
            {progression.personalBestsCount}
          </p>
        </div>
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
          <p className="truncate text-[11px] text-[var(--text-muted)]">Streak</p>
          <p className="mt-0.5 font-mono text-lg font-bold tabular-nums text-[var(--accent)] sm:text-xl">
            {dailyStreak}d
          </p>
        </div>
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
          <p className="truncate text-[11px] text-[var(--text-muted)]">Badges</p>
          <p className="mt-0.5 font-mono text-lg font-bold tabular-nums text-[var(--text-primary)] sm:text-xl">
            {unlockedCount}/{achievements.length}
          </p>
        </div>
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
          <p className="truncate text-[11px] text-[var(--text-muted)]">Top Genre</p>
          <p className="mt-0.5 truncate font-display text-sm font-bold text-[var(--text-primary)] sm:text-base">
            {progression.favoriteCategory ? progression.favoriteCategory.label : '-'}
          </p>
        </div>
      </section>

      {/* Expandable Accent Themes */}
      <details className="group mt-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-2 font-display text-sm font-bold text-[var(--text-primary)] sm:text-base">
          <span className="flex items-center gap-2">
            <Palette className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
            Accent Themes
          </span>
          <span className="text-xs font-medium text-[var(--text-muted)]">
            {progression.unlockedCosmeticThemes.length}/{COSMETIC_ACCENT_THEMES.length} unlocked
          </span>
        </summary>
        <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
          {COSMETIC_ACCENT_THEMES.map((item) => {
            const unlocked = progression.unlockedCosmeticThemes.includes(item.id);
            const active = accentTheme === item.id;
            const swatch = theme === 'dark' ? item.swatchDark : item.swatchLight;
            return (
              <button
                key={item.id}
                type="button"
                disabled={!unlocked}
                onClick={() => unlocked && setAccentTheme(item.id)}
                className={`flex flex-col items-start rounded-xl border p-3 text-left transition-colors ${
                  active
                    ? 'border-[var(--accent)] bg-[var(--accent)]/10'
                    : unlocked
                      ? 'border-[var(--border-subtle)] bg-[var(--bg-main)] hover:border-[var(--border-strong)]'
                      : 'cursor-not-allowed border-[var(--border-subtle)] bg-[var(--bg-main)]/50 opacity-60'
                }`}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span
                    className="h-5 w-5 rounded-full border border-white/20"
                    style={{ backgroundColor: swatch }}
                    aria-hidden="true"
                  />
                  {active ? (
                    <span className="text-[11px] font-bold text-[var(--accent)]">Active</span>
                  ) : unlocked ? (
                    <span className="text-[11px] text-[var(--text-muted)]">Unlocked</span>
                  ) : (
                    <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--text-muted)]">
                      <Lock className="h-3 w-3" aria-hidden="true" />
                      Lv.{item.unlockLevel}
                    </span>
                  )}
                </div>
                <p className="mt-2 text-xs font-bold text-[var(--text-primary)]">{item.name}</p>
                <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">{item.description}</p>
              </button>
            );
          })}
        </div>
      </details>

      {/* Active Daily Missions Snapshot */}
      <section className="mt-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 font-display text-sm font-bold text-[var(--text-primary)] sm:text-base">
            <Target className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
            Today&rsquo;s Missions
          </h2>
          <Link to="/daily-games" className="text-xs font-semibold text-[var(--accent)] hover:underline">
            Daily Play →
          </Link>
        </div>
        <div className="mt-3 grid gap-3 md:grid-cols-3">
          {dailyMissions.map((m) => (
            <div
              key={m.id}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] p-3.5"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold text-[var(--text-primary)]">
                  {m.completed && (
                    <CheckCircle2
                      className="mr-1 inline h-4 w-4 text-[var(--status-success)]"
                      aria-hidden="true"
                    />
                  )}
                  {m.title}
                </p>
                <span className="font-mono text-xs font-bold text-[var(--accent)]">
                  +{m.xpReward} XP
                </span>
              </div>
              <p className="mt-1 text-xs text-[var(--text-muted)]">{m.description}</p>
              <div className="mt-2.5 flex items-center justify-between text-xs">
                <span className="font-mono text-[var(--text-muted)]">
                  {m.progress}/{m.target}
                </span>
                {!m.completed && (
                  <Link to={m.ctaPath} className="font-semibold text-[var(--accent)] hover:underline">
                    {m.ctaLabel} →
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Continue Playing & Favourites */}
      {continueGames.length > 0 && (
        <section className="mt-7">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
              Continue Playing
            </h2>
            <Link to="/recently-played" className="text-xs font-semibold text-[var(--accent)] hover:underline">
              See all
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-3 min-[320px]:grid-cols-2 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
            {continueGames.map((g) => (
              <GameCard key={g.id} game={g} />
            ))}
          </div>
        </section>
      )}

      {favGames.length > 0 && (
        <section className="mt-7">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
              Your Favourites
            </h2>
            <Link to="/favourites" className="text-xs font-semibold text-[var(--accent)] hover:underline">
              See all
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-3 min-[320px]:grid-cols-2 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
            {favGames.map((g) => (
              <GameCard key={g.id} game={g} />
            ))}
          </div>
        </section>
      )}

      {/* Recommended Next */}
      {personalShelves.map((shelf) => (
        <section key={shelf.id} className="mt-7">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
                {shelf.title}
              </h2>
              <p className="text-xs text-[var(--text-muted)]">{shelf.subtitle}</p>
            </div>
            <Link to={shelf.seeAllPath} className="text-xs font-semibold text-[var(--accent)] hover:underline">
              Explore
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-3 min-[320px]:grid-cols-2 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
            {shelf.games.map((g) => (
              <GameCard key={g.id} game={g} />
            ))}
          </div>
        </section>
      ))}

      {/* Achievements (Expandable Panel) */}
      <details className="mt-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
        <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-2 font-display text-sm font-bold text-[var(--text-primary)] sm:text-base">
          <span className="flex items-center gap-2">
            <Award className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
            Achievements ({unlockedCount}/{achievements.length})
          </span>
          <span className="text-xs font-medium text-[var(--text-muted)]">Tap to view</span>
        </summary>
        <div className="mt-3 flex gap-1.5">
          {(['all', 'unlocked', 'locked'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setAchFilter(tab)}
              className={`rounded-lg border px-3 py-1 text-xs font-semibold capitalize ${
                achFilter === tab
                  ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-main)] text-[var(--text-secondary)]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredAchievements.map((ach) => (
            <div
              key={ach.id}
              className={`rounded-xl border p-3 ${
                ach.unlocked
                  ? 'border-[var(--accent)]/50 bg-[var(--bg-main)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-main)]/50 opacity-70'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="font-display text-xs font-bold text-[var(--text-primary)] sm:text-sm">
                  {ach.title}
                </p>
                <span
                  className={`text-[11px] font-semibold ${
                    ach.unlocked ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'
                  }`}
                >
                  {ach.unlocked ? 'Unlocked' : 'Locked'}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{ach.description}</p>
            </div>
          ))}
        </div>
      </details>

      {/* Personal Bests (Expandable Panel) */}
      <details className="mt-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-2 font-display text-sm font-bold text-[var(--text-primary)] sm:text-base">
          <span>Personal Bests ({bestScores.length})</span>
          <span className="text-xs font-medium text-[var(--text-muted)]">Tap to view</span>
        </summary>
        {bestScores.length > 0 ? (
          <div className="mt-3 overflow-x-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)]">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="border-b border-[var(--border-subtle)] text-xs text-[var(--text-muted)]">
                <tr>
                  <th className="px-3 py-2.5 font-semibold">Game</th>
                  <th className="px-3 py-2.5 font-semibold">Mode</th>
                  <th className="px-3 py-2.5 font-semibold">Best</th>
                  <th className="px-3 py-2.5 font-semibold">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {bestScores.map((b) => {
                  const game = getGameById(b.gameId);
                  return (
                    <tr key={b.key}>
                      <td className="px-3 py-2.5 font-medium text-[var(--text-primary)]">
                        {game ? (
                          <Link to={getGamePath(game)} className="hover:text-[var(--accent)]">
                            {game.name}
                          </Link>
                        ) : (
                          b.gameId
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-[var(--text-secondary)]">{b.mode}</td>
                      <td className="px-3 py-2.5 font-mono font-semibold tabular-nums text-[var(--accent)]">
                        {b.score} {b.unit}
                      </td>
                      <td className="px-3 py-2.5 font-mono text-xs text-[var(--text-muted)]">
                        {b.updatedAt.slice(0, 10)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="mt-2.5 text-xs text-[var(--text-secondary)] sm:text-sm">
            Finish a game round to record your first personal best.
          </p>
        )}
      </details>

      {/* Recent Session History (Expandable Panel) */}
      <details className="mt-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-2 font-display text-sm font-bold text-[var(--text-primary)] sm:text-base">
          <span>Recent History ({history.length})</span>
          <span className="text-xs font-medium text-[var(--text-muted)]">Tap to view</span>
        </summary>
        {history.length > 0 ? (
          <div className="mt-3 overflow-x-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)]">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="border-b border-[var(--border-subtle)] text-xs text-[var(--text-muted)]">
                <tr>
                  <th className="px-3 py-2.5 font-semibold">Game</th>
                  <th className="px-3 py-2.5 font-semibold">Mode</th>
                  <th className="px-3 py-2.5 font-semibold">Score</th>
                  <th className="px-3 py-2.5 font-semibold">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {history.slice(0, 20).map((h) => {
                  const game = getGameById(h.gameId);
                  return (
                    <tr key={h.id}>
                      <td className="px-3 py-2.5 font-medium text-[var(--text-primary)]">
                        {game ? (
                          <Link to={getGamePath(game)} className="hover:text-[var(--accent)]">
                            {game.name}
                          </Link>
                        ) : (
                          h.gameId
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-[var(--text-secondary)]">
                        {h.mode}
                        {h.isDaily ? ' · Daily' : ''}
                      </td>
                      <td className="px-3 py-2.5 font-mono tabular-nums text-[var(--text-primary)]">
                        {h.score} {h.unit}
                        {typeof h.accuracy === 'number' ? ` · ${h.accuracy}%` : ''}
                      </td>
                      <td className="px-3 py-2.5 font-mono text-xs text-[var(--text-muted)]">
                        {h.playedAt.slice(0, 10)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="mt-2.5 text-xs text-[var(--text-secondary)] sm:text-sm">
            No completed sessions logged yet.
          </p>
        )}
      </details>
    </div>
  );
};

/* =========================================================================
 * 4. SETTINGS PAGE (noindex, nofollow)
 * ========================================================================= */
export const SettingsPage: React.FC = () => {
  const {
    theme,
    toggleTheme,
    soundEnabled,
    toggleSound,
    reducedMotion,
    setReducedMotion,
    analyticsConsent,
    setAnalyticsConsent,
    adConsent,
    setAdConsent,
    cmpState,
    openCmpDialog,
    refreshData,
    resetAllData,
  } = usePlatform();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  useSeoMeta({
    title: 'Settings & Progress Backup | GamesToPlay',
    description:
      'Configure theme, reduced motion, sound effects, privacy preferences, and backup or restore your game progress.',
    canonicalPath: '/settings',
    noindex: true,
  });

  const handleExport = async () => {
    const data = await exportAllLocalData();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gamestoplay-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMessage('Progress backup downloaded to your device.');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const result = await importLocalData(text);
    if (result.ok) {
      await refreshData();
      setStatusMessage('Progress restored successfully.');
    } else {
      setStatusMessage(result.error || 'Could not restore progress from that file.');
    }
    e.target.value = '';
  };

  const handleConfirmClear = async () => {
    await resetAllData();
    setConfirmClear(false);
    setStatusMessage('All progress saved on this device was cleared.');
  };

  return (
    <div className="mx-auto max-w-3xl px-3 py-6 sm:px-5 lg:px-8">
      <header className="border-b border-[var(--border-subtle)] pb-4">
        <h1 className="font-display text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
          Settings
        </h1>
        <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
          Customize display, accessibility, sound, privacy preferences, and manage progress saved on your device.
        </p>
      </header>

      {statusMessage && (
        <div
          role="status"
          className="mt-5 rounded-xl border border-[var(--accent)]/50 bg-[var(--bg-surface)] px-4 py-3 text-sm text-[var(--text-primary)]"
        >
          {statusMessage}
        </div>
      )}

      <div className="mt-6 space-y-5">
        {/* Preferences */}
        <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
          <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
            Display, Motion &amp; Audio
          </h2>

          <div className="mt-3 divide-y divide-[var(--border-subtle)]">
            <div className="flex items-center justify-between gap-4 py-3.5">
              <div>
                <p className="text-sm font-semibold text-[var(--text-primary)]">Theme</p>
                <p className="text-xs text-[var(--text-secondary)]">
                  Switch between dark mode and high-contrast light mode.
                </p>
              </div>
              <button
                type="button"
                onClick={toggleTheme}
                className="inline-flex h-10 shrink-0 items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 text-xs font-semibold text-[var(--text-primary)]"
              >
                {theme === 'dark' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
                {theme === 'dark' ? 'Dark' : 'Light'}
              </button>
            </div>

            <div className="flex items-center justify-between gap-4 py-3.5">
              <div>
                <p className="text-sm font-semibold text-[var(--text-primary)]">Reduced Motion</p>
                <p className="text-xs text-[var(--text-secondary)]">
                  Minimize card hover transitions and interface animations.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={reducedMotion}
                aria-label="Toggle reduced motion"
                onClick={() => setReducedMotion(!reducedMotion)}
                className={`h-9 shrink-0 rounded-lg border px-4 text-xs font-semibold transition-colors ${
                  reducedMotion
                    ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]'
                    : 'border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                }`}
              >
                {reducedMotion ? 'On' : 'Off'}
              </button>
            </div>

            <div className="flex items-center justify-between gap-4 py-3.5">
              <div>
                <p className="text-sm font-semibold text-[var(--text-primary)]">Sound Effects</p>
                <p className="text-xs text-[var(--text-secondary)]">
                  Toggle click, match, and round completion audio feedback.
                </p>
              </div>
              <button
                type="button"
                onClick={toggleSound}
                className="inline-flex h-10 shrink-0 items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 text-xs font-semibold text-[var(--text-primary)]"
              >
                {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
                {soundEnabled ? 'On' : 'Muted'}
              </button>
            </div>
          </div>
        </section>

        {/* Separate Privacy, Analytics & Advertising Consent */}
        <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
          <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
            Privacy &amp; Consent Preferences
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
            Analytics and advertising preferences are stored and enforced independently. Enabling analytics never enables advertising.
          </p>

          <div className="mt-3 divide-y divide-[var(--border-subtle)]">
            {/* 1. Analytics Consent */}
            <div className="flex items-center justify-between gap-4 py-3.5">
              <div>
                <p className="text-sm font-semibold text-[var(--text-primary)]">
                  Optional Anonymous Analytics
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                  Off by default. Controls anonymous page views, game completions, and observable referral domains only. Keystrokes and typed words are never collected, and this setting never authorizes advertising.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={analyticsConsent}
                onClick={() => setAnalyticsConsent(!analyticsConsent)}
                className={`h-9 shrink-0 rounded-lg border px-4 text-xs font-semibold transition-colors ${
                  analyticsConsent
                    ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]'
                    : 'border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                }`}
              >
                {analyticsConsent ? 'Enabled' : 'Disabled'}
              </button>
            </div>

            {/* 2. Advertising Consent */}
            <div className="py-3.5">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <p className="text-sm font-semibold text-[var(--text-primary)]">
                    Advertising Preferences
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                    Off by default. Ads remain disabled until approved and configured, never load on child-directed or classroom pages, and require verified regional CMP consent where applicable.
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap gap-1.5" role="group" aria-label="Advertising consent preference">
                  {(
                    [
                      { id: 'denied', label: 'Off' },
                      { id: 'non_personalized', label: 'Non-Personalized' },
                      { id: 'personalized', label: 'Personalized' },
                    ] as const
                  ).map((opt) => {
                    const active = adConsent === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setAdConsent(opt.id)}
                        className={`h-9 rounded-lg border px-3 text-xs font-semibold transition-colors ${
                          active
                            ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]'
                            : 'border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {cmpState.cmpAvailable && (
                <div className="mt-3">
                  <button
                    type="button"
                    onClick={() => {
                      const opened = openCmpDialog();
                      if (!opened) {
                        setStatusMessage('Regional consent dialog is currently unavailable.');
                      }
                    }}
                    className="inline-flex h-8 items-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent)]"
                  >
                    Manage Regional Consent (CMP)
                  </button>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Backup & Restore Progress */}
        <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
          <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
            Backup and Restore Progress
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
            Your high scores, daily streaks, player XP, themes, and favourites are saved on your device. Download a backup file to keep a copy or transfer progress to another browser.
          </p>

          <div className="mt-4 flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-[var(--accent)] px-4 text-xs font-semibold text-[var(--accent-fg)]"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Backup Progress
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 text-xs font-semibold text-[var(--text-primary)]"
            >
              <Upload className="h-4 w-4" aria-hidden="true" />
              Restore Progress
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportFile}
              className="hidden"
            />
          </div>

          <div className="mt-5 border-t border-[var(--border-subtle)] pt-4">
            {!confirmClear ? (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-[var(--status-error)]/40 px-4 text-xs font-semibold text-[var(--status-error)] hover:bg-[var(--status-error)]/10"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                Clear Saved Progress
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-3">
                <p className="text-xs font-medium text-[var(--status-error)]">
                  Permanently remove all scores, history, streaks, and favourites saved on this device?
                </p>
                <button
                  type="button"
                  onClick={handleConfirmClear}
                  className="h-9 rounded-lg bg-[var(--status-error)] px-4 text-xs font-semibold text-white"
                >
                  Yes, Clear Everything
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="h-9 rounded-lg border border-[var(--border-strong)] px-4 text-xs font-medium text-[var(--text-secondary)]"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
