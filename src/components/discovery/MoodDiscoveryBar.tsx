import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Clock, Shuffle, SlidersHorizontal } from 'lucide-react';
import { getGamePath } from '../../data/game-registry';
import {
  DiscoveryMood,
  filterGamesByDiscovery,
  MOOD_OPTIONS,
  PlayerPreference,
  PREFERENCE_OPTIONS,
  TIME_BUDGET_OPTIONS,
  TimeBudget,
} from '../../lib/recommendations/engine';
import { usePlatform } from '../../context/PlatformContext';
import { trackEvent } from '../../lib/analytics/tracker';
import { GameCard } from '../game-cards/GameCard';
import { GameRowCarousel } from '../game-cards/GameRowCarousel';

interface MoodDiscoveryBarProps {
  compact?: boolean;
  initialMood?: DiscoveryMood;
  maxResults?: number;
}

/**
 * Interactive local-first Mood + Time Budget + Play Style discovery engine.
 * Zero external AI APIs filters all 113 registered games instantaneously using real metadata
 * and the player's local history.
 */
export const MoodDiscoveryBar: React.FC<MoodDiscoveryBarProps> = ({
  compact = false,
  initialMood = 'all',
  maxResults = 6,
}) => {
  const navigate = useNavigate();
  const { history, recentGames } = usePlatform();
  const [mood, setMood] = useState<DiscoveryMood>(initialMood);
  const [timeBudget, setTimeBudget] = useState<TimeBudget>('any');
  const [preference, setPreference] = useState<PlayerPreference>('any');
  const [showFilters, setShowFilters] = useState(!compact);

  const playedGameIds = useMemo(() => {
    return new Set<string>([...recentGames, ...history.map((h) => h.gameId)]);
  }, [history, recentGames]);

  const matchedGames = useMemo(
    () =>
      filterGamesByDiscovery({
        mood,
        timeBudget,
        preference,
        playedGameIds,
      }),
    [mood, timeBudget, preference, playedGameIds]
  );

  const visibleGames = matchedGames.slice(0, maxResults);

  const handleMoodSelect = (nextMood: DiscoveryMood) => {
    setMood(nextMood);
    trackEvent('mood_discovery_used', { mode: `${nextMood}:${timeBudget}:${preference}` });
  };

  const handleSurpriseFromMatches = () => {
    const pool = matchedGames.length > 0 ? matchedGames : [];
    if (pool.length === 0) return;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    trackEvent('random_game_launch', { game_id: pick.id, mode: `mood-${mood}` });
    navigate(getGamePath(pick));
  };

  return (
    <section
      aria-label="Mood and time game finder"
      className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-[var(--text-primary)] sm:text-xl">
            Find a Game by Mood &amp; Time
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-muted)] sm:text-sm">
            Pick how you feel and how many minutes you have for instant game matches.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {compact && (
            <button
              type="button"
              onClick={() => setShowFilters((v) => !v)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--accent)]"
              aria-expanded={showFilters}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              {showFilters ? 'Hide Time & Style' : 'Time & Style'}
            </button>
          )}
          <button
            type="button"
            onClick={handleSurpriseFromMatches}
            disabled={matchedGames.length === 0}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 text-xs font-bold text-[var(--accent-fg)] transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
            Play Match
          </button>
        </div>
      </div>

      {/* Mood Selector */}
      <div className="no-scrollbar mt-4 flex gap-2 overflow-x-auto pb-1">
        {MOOD_OPTIONS.map((option) => {
          const active = mood === option.id;
          return (
            <button
              key={option.id}
              type="button"
              onClick={() => handleMoodSelect(option.id)}
              className={`shrink-0 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
                active
                  ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-main)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
              }`}
              title={option.hint}
            >
              {compact ? option.shortLabel : option.label}
            </button>
          );
        })}
      </div>

      {/* Optional Time Budget & Player Style Filters */}
      {showFilters && (
        <div className="mt-3 grid gap-3 border-t border-[var(--border-subtle)] pt-3 sm:grid-cols-2">
          <div>
            <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              Available Time
            </p>
            <div className="flex flex-wrap gap-1.5">
              {TIME_BUDGET_OPTIONS.map((t) => {
                const active = timeBudget === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setTimeBudget(t.id);
                      trackEvent('mood_discovery_used', { mode: `${mood}:${t.id}:${preference}` });
                    }}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                      active
                        ? 'border-[var(--accent)] bg-[var(--accent)]/15 text-[var(--accent)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-main)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Play Style
            </p>
            <div className="flex flex-wrap gap-1.5">
              {PREFERENCE_OPTIONS.map((pref) => {
                const active = preference === pref.id;
                return (
                  <button
                    key={pref.id}
                    type="button"
                    onClick={() => {
                      setPreference(pref.id);
                      trackEvent('mood_discovery_used', { mode: `${mood}:${timeBudget}:${pref.id}` });
                    }}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                      active
                        ? 'border-[var(--accent)] bg-[var(--accent)]/15 text-[var(--accent)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-main)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    {pref.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Instant Matching Games Grid / Carousel */}
      {visibleGames.length > 0 ? (
        compact ? (
          <div className="mt-4">
            <GameRowCarousel
              games={visibleGames}
              onCardClick={(game) =>
                trackEvent('recommendation_click', { game_id: game.id, mode: `mood-${mood}` })
              }
            />
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-3 min-[320px]:grid-cols-2 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
            {visibleGames.map((game) => (
              <GameCard
                key={game.id}
                game={game}
                onCardClick={() =>
                  trackEvent('recommendation_click', { game_id: game.id, mode: `mood-${mood}` })
                }
              />
            ))}
          </div>
        )
      ) : (
        <div className="mt-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] p-4 text-center text-sm text-[var(--text-secondary)]">
          No exact match for that combination.{' '}
          <button
            type="button"
            onClick={() => {
              setMood('all');
              setTimeBudget('any');
              setPreference('any');
            }}
            className="font-semibold text-[var(--accent)] underline underline-offset-2"
          >
            Reset filters
          </button>
        </div>
      )}
    </section>
  );
};
