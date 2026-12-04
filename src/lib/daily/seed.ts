/**
 * Deterministic UTC daily challenge seed engine + validated challenge URL parser.
 * Reset policy: 00:00:00 UTC every calendar day.
 */

export function getUtcDateKey(date = new Date()): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTimeUntilNextUtcReset(now = new Date()): string {
  const next = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1, 0, 0, 0);
  const diffMs = Math.max(0, next - now.getTime());
  const hours = Math.floor(diffMs / 3600000);
  const minutes = Math.floor((diffMs % 3600000) / 60000);
  const seconds = Math.floor((diffMs % 60000) / 1000);
  return `${String(hours).padStart(2, '0')}h ${String(minutes).padStart(2, '0')}m ${String(seconds).padStart(2, '0')}s`;
}

export function hashStringToSeed(input: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Mulberry32 deterministic PRNG returning values in [0, 1).
 */
export function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createDailyRng(gameId: string, dateKey = getUtcDateKey()): () => number {
  return createSeededRng(hashStringToSeed(`gtp::daily::${dateKey}::${gameId}`));
}

export function pickSeeded<T>(items: T[], rng: () => number): T {
  return items[Math.floor(rng() * items.length)];
}

export function shuffleSeeded<T>(items: T[], rng: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export interface ChallengeParams {
  seed?: string;
  mode?: string;
  daily?: boolean;
}

/**
 * Safely parses and sanitizes optional challenge URL query parameters.
 */
export function parseChallengeParams(search: string): ChallengeParams {
  const params = new URLSearchParams(search);
  const rawSeed = params.get('seed');
  const rawMode = params.get('mode');
  const rawDaily = params.get('daily');

  const safeSeed = rawSeed && /^[a-zA-Z0-9_-]{1,32}$/.test(rawSeed) ? rawSeed : undefined;
  const safeMode = rawMode && /^[a-zA-Z0-9 _()-]{1,32}$/.test(rawMode) ? rawMode : undefined;
  const daily = rawDaily === '1' || rawDaily === 'true';

  return { seed: safeSeed, mode: safeMode, daily };
}

export function calculateDailyStreak(dateKeys: string[]): number {
  const uniqueDates = new Set(dateKeys);
  if (uniqueDates.size === 0) return 0;

  const today = new Date();
  let streak = 0;
  let cursor = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));

  // If user hasn't played today yet, check starting from yesterday
  if (!uniqueDates.has(getUtcDateKey(cursor))) {
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }

  while (uniqueDates.has(getUtcDateKey(cursor))) {
    streak++;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }

  return streak;
}
