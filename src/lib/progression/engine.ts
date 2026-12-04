import {
  DailyCompletionRecord,
  GameSessionRecord,
  PersonalBestRecord,
} from '../storage/db';
import {
  GameCategory,
  GameDefinition,
  getGameById,
  PUBLISHED_GAMES,
} from '../../data/game-registry';
import {
  calculateDailyStreak,
  createSeededRng,
  getUtcDateKey,
  hashStringToSeed,
} from '../daily/seed';
import { COSMETIC_ACCENT_THEMES, CosmeticAccentId } from '../design/theme-tokens';

/**
 * Local-First Player Progression, Daily/Weekly Missions & Anti-Abuse XP Engine.
 *
 * Rules:
 * - XP has zero monetary value and is strictly local browser progression.
 * - Duplicate or rapid-fire completion triggers for the same game within a cooldown window
 *   do NOT grant extra XP (prevents refresh/replay farming).
 * - Missions are deterministic per UTC day / ISO week and achievable with registered games.
 * - Zero artificial urgency or punitive streak decay mechanics.
 */

export const XP_REWARDS = {
  SESSION_COMPLETE: 25,
  FIRST_GAME_DISCOVERY: 40,
  NEW_PERSONAL_BEST: 35,
  DAILY_CHALLENGE_COMPLETE: 60,
  DAILY_MISSION_BONUS: 50,
  WEEKLY_MISSION_BONUS: 120,
} as const;

export const DUPLICATE_SESSION_COOLDOWN_MS = 20_000;
export const MAX_XP_SESSIONS_PER_GAME_PER_DAY = 5;

export interface MissionDefinition {
  id: string;
  scope: 'daily' | 'weekly';
  title: string;
  description: string;
  target: number;
  progress: number;
  completed: boolean;
  xpReward: number;
  ctaPath: string;
  ctaLabel: string;
}

export interface PlayerProgressionSummary {
  totalXp: number;
  level: number;
  levelTitle: string;
  xpIntoLevel: number;
  xpForNextLevel: number;
  levelProgressPct: number;
  gamesCompleted: number;
  uniqueGamesPlayed: number;
  personalBestsCount: number;
  dailyStreak: number;
  totalTrackedMinutes: number;
  sessionsToday: number;
  sessionsThisWeek: number;
  favoriteCategory: { category: GameCategory; label: string; count: number } | null;
  unlockedCosmeticThemes: CosmeticAccentId[];
}

export interface SessionRewardOutcome {
  xpAwarded: number;
  duplicateSuppressed: boolean;
  suppressionReason?: string;
  breakdown: { label: string; xp: number }[];
}

const LEVEL_TITLES = [
  'Newcomer',
  'Casual Player',
  'Arcade Regular',
  'Puzzle Seeker',
  'Skill Contender',
  'Daily Challenger',
  'Genre Explorer',
  'High-Score Hunter',
  'Tactical Ace',
  'Arcade Veteran',
  'Grand Competitor',
  'GamesToPlay Legend',
];

export function xpRequiredForLevel(level: number): number {
  if (level <= 1) return 0;
  // Smooth quadratic progression: L2=120, L3=280, L4=480, L5=720, L6=1000, L8=1680...
  return Math.round(80 * (level - 1) + 20 * (level - 1) * (level - 1));
}

export function computeLevelFromXp(totalXp: number): {
  level: number;
  levelTitle: string;
  xpIntoLevel: number;
  xpForNextLevel: number;
  levelProgressPct: number;
} {
  let level = 1;
  while (level < 50 && totalXp >= xpRequiredForLevel(level + 1)) {
    level++;
  }
  const currentFloor = xpRequiredForLevel(level);
  const nextFloor = xpRequiredForLevel(level + 1);
  const span = Math.max(1, nextFloor - currentFloor);
  const xpIntoLevel = Math.max(0, totalXp - currentFloor);
  const levelProgressPct = Math.min(100, Math.round((xpIntoLevel / span) * 100));
  const titleIdx = Math.min(LEVEL_TITLES.length - 1, Math.floor((level - 1) / 2));

  return {
    level,
    levelTitle: LEVEL_TITLES[titleIdx],
    xpIntoLevel,
    xpForNextLevel: span,
    levelProgressPct,
  };
}

export function getUtcWeekKey(date = new Date()): string {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

/**
 * Deterministic daily featured game consistent for all visitors on the same UTC date.
 */
export function getDailyFeaturedGame(dateKey = getUtcDateKey()): GameDefinition {
  const pool = PUBLISHED_GAMES.filter((g) => g.featured || g.dailyEligible);
  const candidates = pool.length > 0 ? pool : PUBLISHED_GAMES;
  const rng = createSeededRng(hashStringToSeed(`gtp::daily-featured::${dateKey}`));
  return candidates[Math.floor(rng() * candidates.length)] || PUBLISHED_GAMES[0];
}

/**
 * Checks whether a newly completed session is eligible for XP or should be suppressed
 * to prevent duplicate farming (rapid reloads, repeated triggers with same score/timestamp).
 */
export function evaluateSessionReward(params: {
  gameId: string;
  score: number;
  isNewBest: boolean;
  isDaily?: boolean;
  existingHistory: GameSessionRecord[];
  existingDailyCompletions: DailyCompletionRecord[];
  nowMs?: number;
  dateKey?: string;
}): SessionRewardOutcome {
  const nowMs = params.nowMs ?? Date.now();
  const dateKey = params.dateKey ?? getUtcDateKey(new Date(nowMs));

  // Ignore zero/negative non-meaningful completions
  if (!Number.isFinite(params.score) || params.score <= 0) {
    return {
      xpAwarded: 0,
      duplicateSuppressed: true,
      suppressionReason: 'Complete a scored round to earn XP.',
      breakdown: [],
    };
  }

  // Cooldown guard: prevent rapid duplicate completion triggers for the same game
  const recentSameGame = params.existingHistory.find((h) => {
    if (h.gameId !== params.gameId) return false;
    const t = Date.parse(h.playedAt);
    return Number.isFinite(t) && Math.abs(nowMs - t) < DUPLICATE_SESSION_COOLDOWN_MS;
  });

  if (recentSameGame) {
    return {
      xpAwarded: 0,
      duplicateSuppressed: true,
      suppressionReason: 'Round recorded duplicate XP cooldown active.',
      breakdown: [],
    };
  }

  // Daily cap per single game so refreshing/repeating one tiny round cannot farm infinite XP
  const sameGameTodayCount = params.existingHistory.filter(
    (h) => h.gameId === params.gameId && h.dateKey === dateKey
  ).length;

  const breakdown: { label: string; xp: number }[] = [];

  if (sameGameTodayCount < MAX_XP_SESSIONS_PER_GAME_PER_DAY) {
    breakdown.push({ label: 'Round completed', xp: XP_REWARDS.SESSION_COMPLETE });
  }

  const playedBefore = params.existingHistory.some((h) => h.gameId === params.gameId);
  if (!playedBefore) {
    breakdown.push({ label: 'New game discovered', xp: XP_REWARDS.FIRST_GAME_DISCOVERY });
  }

  if (params.isNewBest) {
    breakdown.push({ label: 'New personal best', xp: XP_REWARDS.NEW_PERSONAL_BEST });
  }

  if (params.isDaily) {
    const alreadyDoneToday = params.existingDailyCompletions.some(
      (d) => d.key === `${dateKey}::${params.gameId}`
    );
    if (!alreadyDoneToday) {
      breakdown.push({ label: 'Daily challenge cleared', xp: XP_REWARDS.DAILY_CHALLENGE_COMPLETE });
    }
  }

  const xpAwarded = breakdown.reduce((sum, b) => sum + b.xp, 0);
  if (xpAwarded === 0) {
    return {
      xpAwarded: 0,
      duplicateSuppressed: true,
      suppressionReason: 'Daily XP limit reached for this game try another game for more XP!',
      breakdown: [],
    };
  }

  return {
    xpAwarded,
    duplicateSuppressed: false,
    breakdown,
  };
}

/**
 * Deterministic daily missions (3 per UTC day) + weekly missions (3 per ISO week),
 * evaluated directly from real local gameplay history and personal bests.
 */
export function evaluateDailyMissions(
  history: GameSessionRecord[],
  bestScores: PersonalBestRecord[],
  dateKey = getUtcDateKey()
): MissionDefinition[] {
  const todaySessions = history.filter((h) => h.dateKey === dateKey);
  const priorGames = new Set(history.filter((h) => h.dateKey < dateKey).map((h) => h.gameId));
  const todayUniqueGames = new Set(todaySessions.map((h) => h.gameId));
  const newGamesToday = [...todayUniqueGames].filter((id) => !priorGames.has(id)).length;
  const bestsUpdatedToday = bestScores.filter((b) => b.updatedAt.slice(0, 10) === dateKey).length;

  const hasCategoryToday = (cats: GameCategory[]) =>
    todaySessions.some((s) => {
      const g = getGameById(s.gameId);
      return Boolean(g && cats.includes(g.category));
    });

  const missionPool: MissionDefinition[] = [
    {
      id: `daily-brain-${dateKey}`,
      scope: 'daily',
      title: 'Sharpen Your Mind',
      description: 'Complete 1 Brain, Puzzle, or Math game today.',
      target: 1,
      progress: hasCategoryToday(['brain', 'puzzle', 'math']) ? 1 : 0,
      completed: hasCategoryToday(['brain', 'puzzle', 'math']),
      xpReward: XP_REWARDS.DAILY_MISSION_BONUS,
      ctaPath: '/brain-games',
      ctaLabel: 'Browse Brain Games',
    },
    {
      id: `daily-arcade-${dateKey}`,
      scope: 'daily',
      title: 'Arcade Warmup',
      description: 'Complete 1 Arcade, Action, Racing, or Runner game today.',
      target: 1,
      progress: hasCategoryToday(['casual', 'action', 'racing', 'runner', 'retro', 'sports']) ? 1 : 0,
      completed: hasCategoryToday(['casual', 'action', 'racing', 'runner', 'retro', 'sports']),
      xpReward: XP_REWARDS.DAILY_MISSION_BONUS,
      ctaPath: '/arcade-games',
      ctaLabel: 'Browse Arcade',
    },
    {
      id: `daily-typing-word-${dateKey}`,
      scope: 'daily',
      title: 'Words & Keys',
      description: 'Complete 1 Typing or Word game today.',
      target: 1,
      progress: hasCategoryToday(['typing', 'word']) ? 1 : 0,
      completed: hasCategoryToday(['typing', 'word']),
      xpReward: XP_REWARDS.DAILY_MISSION_BONUS,
      ctaPath: '/typing-games',
      ctaLabel: 'Browse Typing & Word',
    },
    {
      id: `daily-discover-${dateKey}`,
      scope: 'daily',
      title: 'Discover Something New',
      description: 'Finish a round in a game you have not played before.',
      target: 1,
      progress: Math.min(1, newGamesToday),
      completed: newGamesToday >= 1,
      xpReward: XP_REWARDS.DAILY_MISSION_BONUS,
      ctaPath: '/random-game',
      ctaLabel: 'Surprise Me',
    },
    {
      id: `daily-trio-${dateKey}`,
      scope: 'daily',
      title: 'Triple Variety',
      description: 'Complete rounds in 3 different games today.',
      target: 3,
      progress: Math.min(3, todayUniqueGames.size),
      completed: todayUniqueGames.size >= 3,
      xpReward: XP_REWARDS.DAILY_MISSION_BONUS,
      ctaPath: '/games',
      ctaLabel: 'Explore Library',
    },
    {
      id: `daily-record-${dateKey}`,
      scope: 'daily',
      title: 'Set a Personal Record',
      description: 'Record a new personal best in any game today.',
      target: 1,
      progress: Math.min(1, bestsUpdatedToday),
      completed: bestsUpdatedToday >= 1,
      xpReward: XP_REWARDS.DAILY_MISSION_BONUS,
      ctaPath: '/popular-games',
      ctaLabel: 'Featured Classics',
    },
  ];

  // Deterministically select 3 varied missions for this UTC date
  const rng = createSeededRng(hashStringToSeed(`gtp::missions::${dateKey}`));
  const shuffled = [...missionPool].sort(() => rng() - 0.5);
  return shuffled.slice(0, 3);
}

export function evaluateWeeklyMissions(
  history: GameSessionRecord[],
  dailyCompletions: DailyCompletionRecord[],
  now = new Date()
): MissionDefinition[] {
  const weekKey = getUtcWeekKey(now);
  const weekSessions = history.filter((h) => {
    const d = new Date(`${h.dateKey}T00:00:00Z`);
    return !Number.isNaN(d.getTime()) && getUtcWeekKey(d) === weekKey;
  });
  const weekUniqueGames = new Set(weekSessions.map((h) => h.gameId)).size;
  const weekUniqueCategories = new Set(
    weekSessions.map((h) => getGameById(h.gameId)?.category).filter(Boolean)
  ).size;
  const weekDailyCount = dailyCompletions.filter((d) => {
    const dt = new Date(`${d.dateKey}T00:00:00Z`);
    return !Number.isNaN(dt.getTime()) && getUtcWeekKey(dt) === weekKey;
  }).length;

  return [
    {
      id: `weekly-explorer-${weekKey}`,
      scope: 'weekly',
      title: 'Weekly Explorer',
      description: 'Complete rounds in 5 different games this week.',
      target: 5,
      progress: Math.min(5, weekUniqueGames),
      completed: weekUniqueGames >= 5,
      xpReward: XP_REWARDS.WEEKLY_MISSION_BONUS,
      ctaPath: '/games',
      ctaLabel: 'Explore Games',
    },
    {
      id: `weekly-genres-${weekKey}`,
      scope: 'weekly',
      title: 'Multi-Genre Sampler',
      description: 'Play across 3 distinct game categories this week.',
      target: 3,
      progress: Math.min(3, weekUniqueCategories),
      completed: weekUniqueCategories >= 3,
      xpReward: XP_REWARDS.WEEKLY_MISSION_BONUS,
      ctaPath: '/random-game',
      ctaLabel: 'Mood Finder',
    },
    {
      id: `weekly-daily-${weekKey}`,
      scope: 'weekly',
      title: 'Daily Regular',
      description: 'Complete 3 Daily Challenges this week.',
      target: 3,
      progress: Math.min(3, weekDailyCount),
      completed: weekDailyCount >= 3,
      xpReward: XP_REWARDS.WEEKLY_MISSION_BONUS,
      ctaPath: '/daily-games',
      ctaLabel: 'Daily Challenges',
    },
  ];
}

/**
 * Computes full player progression deterministically from stored local history,
 * best scores, and daily completions enforcing per-game daily caps so stored
 * XP cannot be inflated artificially.
 */
export function evaluatePlayerProgression(params: {
  history: GameSessionRecord[];
  bestScores: PersonalBestRecord[];
  dailyCompletions: DailyCompletionRecord[];
  now?: Date;
}): PlayerProgressionSummary {
  const { history, bestScores, dailyCompletions } = params;
  const now = params.now ?? new Date();
  const todayKey = getUtcDateKey(now);
  const weekKey = getUtcWeekKey(now);

  // Deduplicate & cap XP per game per day
  const perGameDayCount = new Map<string, number>();
  const lastAcceptedMsByGame = new Map<string, number>();
  const sortedAsc = [...history].sort((a, b) => a.playedAt.localeCompare(b.playedAt));

  let sessionXp = 0;
  let totalTrackedSeconds = 0;
  const categoryCounts = new Map<GameCategory, number>();
  const uniqueGames = new Set<string>();
  let sessionsToday = 0;
  let sessionsThisWeek = 0;

  for (const h of sortedAsc) {
    if (!h.gameId) continue;
    uniqueGames.add(h.gameId);
    if (h.dateKey === todayKey) sessionsToday++;
    const hDate = new Date(`${h.dateKey}T00:00:00Z`);
    if (!Number.isNaN(hDate.getTime()) && getUtcWeekKey(hDate) === weekKey) {
      sessionsThisWeek++;
    }
    if (typeof h.durationSec === 'number' && h.durationSec > 0 && h.durationSec < 7200) {
      totalTrackedSeconds += h.durationSec;
    }
    const g = getGameById(h.gameId);
    if (g) {
      categoryCounts.set(g.category, (categoryCounts.get(g.category) || 0) + 1);
    }

    if (!Number.isFinite(h.score) || h.score <= 0) continue;
    const t = Date.parse(h.playedAt);
    const prevT = lastAcceptedMsByGame.get(h.gameId);
    if (Number.isFinite(t) && prevT !== undefined && Math.abs(t - prevT) < DUPLICATE_SESSION_COOLDOWN_MS) {
      continue;
    }

    const dayKey = `${h.gameId}::${h.dateKey}`;
    const countToday = perGameDayCount.get(dayKey) || 0;
    if (countToday >= MAX_XP_SESSIONS_PER_GAME_PER_DAY) continue;

    perGameDayCount.set(dayKey, countToday + 1);
    if (Number.isFinite(t)) lastAcceptedMsByGame.set(h.gameId, t);
    sessionXp += XP_REWARDS.SESSION_COMPLETE;
  }

  const discoveryXp = uniqueGames.size * XP_REWARDS.FIRST_GAME_DISCOVERY;
  const bestXp = bestScores.length * XP_REWARDS.NEW_PERSONAL_BEST;
  const dailyXp = dailyCompletions.length * XP_REWARDS.DAILY_CHALLENGE_COMPLETE;

  const dailyMissions = evaluateDailyMissions(history, bestScores, todayKey);
  const weeklyMissions = evaluateWeeklyMissions(history, dailyCompletions, now);
  const missionXp =
    dailyMissions.filter((m) => m.completed).reduce((s, m) => s + m.xpReward, 0) +
    weeklyMissions.filter((m) => m.completed).reduce((s, m) => s + m.xpReward, 0);

  const totalXp = sessionXp + discoveryXp + bestXp + dailyXp + missionXp;
  const levelInfo = computeLevelFromXp(totalXp);

  let favoriteCategory: PlayerProgressionSummary['favoriteCategory'] = null;
  for (const [cat, count] of categoryCounts.entries()) {
    if (!favoriteCategory || count > favoriteCategory.count) {
      const sample = PUBLISHED_GAMES.find((g) => g.category === cat);
      favoriteCategory = {
        category: cat,
        label: sample?.categoryLabel || cat,
        count,
      };
    }
  }

  const unlockedCosmeticThemes = COSMETIC_ACCENT_THEMES.filter(
    (t) => levelInfo.level >= t.unlockLevel
  ).map((t) => t.id);

  return {
    totalXp,
    ...levelInfo,
    gamesCompleted: history.length,
    uniqueGamesPlayed: uniqueGames.size,
    personalBestsCount: bestScores.length,
    dailyStreak: calculateDailyStreak(dailyCompletions.map((d) => d.dateKey)),
    totalTrackedMinutes: Math.round(totalTrackedSeconds / 60),
    sessionsToday,
    sessionsThisWeek,
    favoriteCategory,
    unlockedCosmeticThemes,
  };
}
