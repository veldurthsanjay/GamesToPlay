import {
  GameCategory,
  GameDefinition,
  getGameById,
  getRelatedGames,
  PUBLISHED_GAMES,
} from '../../data/game-registry';
import { GameSessionRecord } from '../storage/db';
import { createSeededRng, getUtcDateKey, hashStringToSeed } from '../daily/seed';

export type DiscoveryMood =
  | 'all'
  | 'bored'
  | 'relax'
  | 'brain'
  | 'exciting'
  | 'skills'
  | 'friends'
  | 'quick-break'
  | 'new';

export type TimeBudget = 'any' | '1m' | '3m' | '5m' | '10m' | 'unlimited';

export type PlayerPreference =
  | 'any'
  | 'single'
  | 'two-player'
  | 'family'
  | 'brain'
  | 'skill'
  | 'relaxing'
  | 'competitive';

export interface DiscoveryQuery {
  mood: DiscoveryMood;
  timeBudget: TimeBudget;
  preference: PlayerPreference;
  playedGameIds?: Set<string>;
  preferTouch?: boolean;
}

export const MOOD_OPTIONS: { id: DiscoveryMood; label: string; shortLabel: string; hint: string }[] = [
  { id: 'all', label: 'Any Vibe', shortLabel: 'All', hint: 'Full curated catalogue' },
  { id: 'bored', label: 'I am bored', shortLabel: 'Bored', hint: 'Instant pick-up-and-play hits' },
  { id: 'relax', label: 'I want to relax', shortLabel: 'Relax', hint: 'Untimed, calm & creative' },
  { id: 'brain', label: 'Challenge my brain', shortLabel: 'Brain', hint: 'Logic, memory & Sudoku' },
  { id: 'exciting', label: 'Something exciting', shortLabel: 'Exciting', hint: 'Fast racing, action & arcade' },
  { id: 'skills', label: 'Improve my skills', shortLabel: 'Skills', hint: 'Typing, math & reflexes' },
  { id: 'friends', label: 'Play with friends', shortLabel: '2-Player', hint: 'Same-device multiplayer' },
  { id: 'quick-break', label: 'Take a quick break', shortLabel: 'Quick Break', hint: 'Under 3 minutes' },
  { id: 'new', label: 'Try something new', shortLabel: 'Unplayed', hint: 'Fresh games you have not tried' },
];

export const TIME_BUDGET_OPTIONS: { id: TimeBudget; label: string }[] = [
  { id: 'any', label: 'Any time' },
  { id: '1m', label: '1 min' },
  { id: '3m', label: '3 min' },
  { id: '5m', label: '5 min' },
  { id: '10m', label: '10 min' },
  { id: 'unlimited', label: 'Unlimited' },
];

export const PREFERENCE_OPTIONS: { id: PlayerPreference; label: string }[] = [
  { id: 'any', label: 'All Styles' },
  { id: 'single', label: 'Single Player' },
  { id: 'two-player', label: 'Two Players' },
  { id: 'family', label: 'Family-Friendly' },
  { id: 'brain', label: 'Brain Games' },
  { id: 'skill', label: 'Skill Games' },
  { id: 'relaxing', label: 'Relaxing' },
  { id: 'competitive', label: 'Competitive' },
];

function estimateMinutes(game: GameDefinition): number {
  if (game.tags.includes('1-minute') || game.id === 'click-speed-test' || game.id === 'spacebar-counter') {
    return 1;
  }
  if (game.quickGame) return 3;
  if (['typing', 'sports', 'racing', 'runner', 'casual', 'retro'].includes(game.category)) return 4;
  if (['word', 'math', 'quiz', 'brain', 'merge'].includes(game.category)) return 5;
  if (['puzzle', 'board', 'strategy'].includes(game.category)) return 10;
  if (['relaxing', 'drawing'].includes(game.category)) return 15;
  return 5;
}

export function filterGamesByDiscovery(query: DiscoveryQuery): GameDefinition[] {
  const { mood, timeBudget, preference, playedGameIds, preferTouch } = query;

  const matchesMood = (g: GameDefinition): boolean => {
    switch (mood) {
      case 'bored':
        return g.tags.includes('bored') || g.featured || ['casual', 'runner', 'arcade', 'sports'].includes(g.category);
      case 'relax':
        return ['relaxing', 'drawing'].includes(g.category) || g.tags.includes('relaxing') || g.tags.includes('calm');
      case 'brain':
        return ['brain', 'puzzle', 'math', 'strategy', 'quiz'].includes(g.category) || g.tags.includes('logic');
      case 'exciting':
        return ['racing', 'action', 'runner', 'sports', 'retro', 'casual'].includes(g.category);
      case 'skills':
        return ['typing', 'math', 'quiz', 'word'].includes(g.category) || g.tags.includes('typing') || g.tags.includes('reflex');
      case 'friends':
        return Boolean(g.localTwoPlayer || g.category === 'twoplayer' || g.tags.includes('2-player'));
      case 'quick-break':
        return Boolean(g.quickGame) || estimateMinutes(g) <= 3;
      case 'new':
        return !playedGameIds || !playedGameIds.has(g.id);
      default:
        return true;
    }
  };

  const matchesTime = (g: GameDefinition): boolean => {
    const mins = estimateMinutes(g);
    switch (timeBudget) {
      case '1m':
        return mins <= 2 || Boolean(g.quickGame);
      case '3m':
        return mins <= 3 || Boolean(g.quickGame);
      case '5m':
        return mins <= 5;
      case '10m':
        return mins <= 10;
      case 'unlimited':
        return mins >= 5 || ['relaxing', 'drawing', 'puzzle', 'strategy', 'board'].includes(g.category);
      default:
        return true;
    }
  };

  const matchesPreference = (g: GameDefinition): boolean => {
    switch (preference) {
      case 'single':
        return !g.localTwoPlayer || g.category !== 'twoplayer';
      case 'two-player':
        return Boolean(g.localTwoPlayer || g.category === 'twoplayer' || g.tags.includes('2-player'));
      case 'family':
        return (
          g.tags.includes('family') ||
          g.tags.includes('kids') ||
          ['drawing', 'word', 'board', 'quiz', 'puzzle', 'relaxing'].includes(g.category)
        );
      case 'brain':
        return ['brain', 'puzzle', 'math', 'strategy', 'word'].includes(g.category);
      case 'skill':
        return ['typing', 'action', 'racing', 'sports', 'runner'].includes(g.category);
      case 'relaxing':
        return ['relaxing', 'drawing', 'merge'].includes(g.category) || g.tags.includes('relaxing');
      case 'competitive':
        return Boolean(g.localTwoPlayer || g.difficultyLevel === 'hard' || ['typing', 'sports', 'racing', 'twoplayer'].includes(g.category));
      default:
        return true;
    }
  };

  let results = PUBLISHED_GAMES.filter(
    (g) => matchesMood(g) && matchesTime(g) && matchesPreference(g)
  );

  // Sort deterministically: device-compatible first, then unplayed bonus, then featured
  results = [...results].sort((a, b) => {
    let scoreA = (a.featured ? 3 : 0) + (a.dailyEligible ? 1 : 0);
    let scoreB = (b.featured ? 3 : 0) + (b.dailyEligible ? 1 : 0);
    if (preferTouch) {
      if (a.supportedControls.includes('Touch')) scoreA += 2;
      if (b.supportedControls.includes('Touch')) scoreB += 2;
    }
    if (mood === 'new' && playedGameIds) {
      if (!playedGameIds.has(a.id)) scoreA += 4;
      if (!playedGameIds.has(b.id)) scoreB += 4;
    }
    if (scoreB !== scoreA) return scoreB - scoreA;
    return a.name.localeCompare(b.name);
  });

  return results;
}

export interface RecommendationShelf {
  id: string;
  title: string;
  subtitle: string;
  seeAllPath: string;
  games: GameDefinition[];
}

/**
 * Transparent, deterministic local-first recommendation engine.
 * Uses only real on-device activity (history, recentGames, favourites) and actual game metadata.
 */
export function buildPersonalRecommendations(params: {
  history: GameSessionRecord[];
  recentGames: string[];
  favourites: string[];
  preferTouch?: boolean;
  dateKey?: string;
}): RecommendationShelf[] {
  const { history, recentGames, favourites, preferTouch } = params;
  const dateKey = params.dateKey ?? getUtcDateKey();
  const playedSet = new Set<string>([...recentGames, ...history.map((h) => h.gameId)]);
  const shelves: RecommendationShelf[] = [];

  // 1. Because You Played [Most Recent Game]
  const anchorId = recentGames[0] || history[0]?.gameId;
  const anchorGame = anchorId ? getGameById(anchorId) : undefined;
  if (anchorGame) {
    const related = getRelatedGames(anchorGame);
    const sameCat = PUBLISHED_GAMES.filter(
      (g) => g.id !== anchorGame.id && g.category === anchorGame.category && !related.some((r) => r.id === g.id)
    );
    const picks = [...related, ...sameCat].slice(0, 6);
    if (picks.length >= 3) {
      shelves.push({
        id: 'because-you-played',
        title: `Because You Played ${anchorGame.name}`,
        subtitle: `Similar mechanics and pacing from ${anchorGame.categoryLabel}.`,
        seeAllPath: `/${anchorGame.categorySlug}`,
        games: picks,
      });
    }
  }

  // 2. Your Favorite Category (computed from real history + favourites)
  const catWeights = new Map<GameCategory, number>();
  for (const h of history) {
    const g = getGameById(h.gameId);
    if (g) catWeights.set(g.category, (catWeights.get(g.category) || 0) + 2);
  }
  for (const favId of favourites) {
    const g = getGameById(favId);
    if (g) catWeights.set(g.category, (catWeights.get(g.category) || 0) + 3);
  }
  let topCat: GameCategory | null = null;
  let topWeight = 0;
  for (const [cat, weight] of catWeights.entries()) {
    if (weight > topWeight) {
      topWeight = weight;
      topCat = cat;
    }
  }
  if (topCat) {
    const unplayedInTop = PUBLISHED_GAMES.filter(
      (g) => g.category === topCat && !playedSet.has(g.id)
    );
    const allInTop = PUBLISHED_GAMES.filter((g) => g.category === topCat);
    const pool = unplayedInTop.length >= 4 ? unplayedInTop : allInTop;
    const sample = allInTop[0];
    if (sample && pool.length >= 3) {
      shelves.push({
        id: 'favorite-category',
        title: `More in ${sample.categoryLabel}`,
        subtitle: 'Matched to your most-played genre on this device.',
        seeAllPath: `/${sample.categorySlug}`,
        games: pool.slice(0, 6),
      });
    }
  }

  // 3. Try Something Different (genres the player has NOT tried yet)
  const playedCats = new Set<GameCategory>(
    [...playedSet].map((id) => getGameById(id)?.category).filter((c): c is GameCategory => Boolean(c))
  );
  const freshGenreGames = PUBLISHED_GAMES.filter(
    (g) => !playedCats.has(g.category) && (!preferTouch || g.supportedControls.includes('Touch'))
  );
  if (freshGenreGames.length >= 6) {
    const rng = createSeededRng(hashStringToSeed(`gtp::try-different::${dateKey}`));
    const picked: GameDefinition[] = [];
    const usedCats = new Set<GameCategory>();
    const shuffled = [...freshGenreGames].sort(() => rng() - 0.5);
    for (const g of shuffled) {
      if (!usedCats.has(g.category)) {
        usedCats.add(g.category);
        picked.push(g);
        if (picked.length >= 6) break;
      }
    }
    if (picked.length >= 4) {
      shelves.push({
        id: 'try-something-different',
        title: 'Try Something Different',
        subtitle: 'Fresh genres you have not explored yet.',
        seeAllPath: '/random-game',
        games: picked,
      });
    }
  }

  // 4. Hidden Gems (curated non-featured high-craft games, rotated deterministically daily)
  const nonFeatured = PUBLISHED_GAMES.filter((g) => !g.featured && !playedSet.has(g.id));
  const gemPool = nonFeatured.length >= 6 ? nonFeatured : PUBLISHED_GAMES.filter((g) => !g.featured);
  const gemRng = createSeededRng(hashStringToSeed(`gtp::hidden-gems::${dateKey}`));
  const hiddenGems = [...gemPool].sort(() => gemRng() - 0.5).slice(0, 6);
  if (hiddenGems.length >= 4) {
    shelves.push({
      id: 'hidden-gems',
      title: 'Hidden Gems to Discover',
      subtitle: 'Hand-picked original games beyond the spotlight.',
      seeAllPath: '/new-games',
      games: hiddenGems,
    });
  }

  return shelves;
}

/**
 * Returns most-played games based strictly on genuine on-device activity (never fabricated).
 */
export function getLocallyPlayedPopularGames(
  history: GameSessionRecord[],
  recentGames: string[],
  limit = 6
): GameDefinition[] {
  const counts = new Map<string, number>();
  for (const h of history) {
    counts.set(h.gameId, (counts.get(h.gameId) || 0) + 2);
  }
  for (const id of recentGames) {
    counts.set(id, (counts.get(id) || 0) + 1);
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([id]) => getGameById(id))
    .filter((g): g is GameDefinition => Boolean(g && g.published))
    .slice(0, limit);
}
