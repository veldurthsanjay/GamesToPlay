/**
 * Local Data Architecture:
 * - IndexedDB ('GamesToPlayDB', schema v1) for structured game history, personal bests,
 *   saved game boards, daily completions, and unlocked achievements.
 * - localStorage for lightweight synchronous preferences (theme, sound, favourites, consent).
 * - Graceful in-memory fallback when browser storage is unavailable or restricted.
 */

export interface GameSessionRecord {
  id: string;
  gameId: string;
  mode: string;
  score: number;
  unit: string;
  accuracy?: number;
  durationSec?: number;
  playedAt: string; // ISO timestamp
  dateKey: string; // YYYY-MM-DD UTC
  isDaily?: boolean;
}

export interface PersonalBestRecord {
  key: string; // `${gameId}::${mode}`
  gameId: string;
  mode: string;
  score: number;
  unit: string;
  updatedAt: string;
}

export interface DailyCompletionRecord {
  key: string; // `${dateKey}::${gameId}`
  dateKey: string;
  gameId: string;
  score: number;
  unit: string;
  completedAt: string;
}

export interface SavedBoardRecord {
  gameId: string;
  schemaVersion: number;
  payload: unknown;
  updatedAt: string;
}

export interface ExportedUserData {
  format: 'gamestoplay-backup';
  schemaVersion: number;
  exportedAt: string;
  preferences: {
    theme: 'dark' | 'light';
    soundEnabled: boolean;
    favourites: string[];
    recentGames: string[];
    nickname?: string;
    avatarId?: string;
    accentTheme?: string;
    reducedMotion?: boolean;
  };
  history: GameSessionRecord[];
  bestScores: PersonalBestRecord[];
  dailyCompletions: DailyCompletionRecord[];
}

const DB_NAME = 'GamesToPlayDB';
const DB_VERSION = 1;

const PREF_KEYS = {
  theme: 'gtp_theme',
  sound: 'gtp_sound',
  favourites: 'gtp_favourites',
  recent: 'gtp_recent',
  consent: 'gtp_consent_analytics',
  adConsent: 'gtp_consent_ads',
  nickname: 'gtp_nickname',
  avatarId: 'gtp_avatar_id',
  accentTheme: 'gtp_accent_theme',
  reducedMotion: 'gtp_reduced_motion',
} as const;

// In-memory fallback stores if IndexedDB is blocked
const memoryFallback = {
  history: [] as GameSessionRecord[],
  bestScores: new Map<string, PersonalBestRecord>(),
  dailyCompletions: new Map<string, DailyCompletionRecord>(),
  savedBoards: new Map<string, SavedBoardRecord>(),
};

let dbPromise: Promise<IDBDatabase | null> | null = null;

function openDB(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve) => {
    try {
      const request = window.indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains('history')) {
          const store = db.createObjectStore('history', { keyPath: 'id' });
          store.createIndex('byGame', 'gameId', { unique: false });
          store.createIndex('byDate', 'dateKey', { unique: false });
        }
        if (!db.objectStoreNames.contains('bestScores')) {
          db.createObjectStore('bestScores', { keyPath: 'key' });
        }
        if (!db.objectStoreNames.contains('dailyCompletions')) {
          db.createObjectStore('dailyCompletions', { keyPath: 'key' });
        }
        if (!db.objectStoreNames.contains('savedBoards')) {
          db.createObjectStore('savedBoards', { keyPath: 'gameId' });
        }
      };

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });

  return dbPromise;
}

function readLocal<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeLocal(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private-mode errors gracefully
  }
}

export const preferencesStorage = {
  getTheme(): 'dark' | 'light' {
    try {
      const val = window.localStorage.getItem(PREF_KEYS.theme);
      return val === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  },
  setTheme(theme: 'dark' | 'light'): void {
    try {
      window.localStorage.setItem(PREF_KEYS.theme, theme);
    } catch {
      // ignore
    }
  },
  getSoundEnabled(): boolean {
    return readLocal<boolean>(PREF_KEYS.sound, true);
  },
  setSoundEnabled(enabled: boolean): void {
    writeLocal(PREF_KEYS.sound, enabled);
  },
  getFavourites(): string[] {
    return readLocal<string[]>(PREF_KEYS.favourites, []);
  },
  setFavourites(ids: string[]): void {
    writeLocal(PREF_KEYS.favourites, ids);
  },
  getRecentGames(): string[] {
    return readLocal<string[]>(PREF_KEYS.recent, []);
  },
  setRecentGames(ids: string[]): void {
    writeLocal(PREF_KEYS.recent, ids.slice(0, 12));
  },
  hasAnalyticsConsentChoice(): boolean {
    if (typeof window === 'undefined') return true;
    try {
      return window.localStorage.getItem(PREF_KEYS.consent) !== null;
    } catch {
      return true;
    }
  },
  getAnalyticsConsent(): boolean {
    return readLocal<boolean>(PREF_KEYS.consent, false);
  },
  setAnalyticsConsent(consent: boolean): void {
    writeLocal(PREF_KEYS.consent, consent);
  },
  getAdConsent(): 'denied' | 'non_personalized' | 'personalized' {
    const val = readLocal<string>(PREF_KEYS.adConsent, 'denied');
    if (val === 'non_personalized' || val === 'personalized') return val;
    return 'denied';
  },
  setAdConsent(mode: 'denied' | 'non_personalized' | 'personalized'): void {
    writeLocal(PREF_KEYS.adConsent, mode);
  },
  getNickname(): string {
    return readLocal<string>(PREF_KEYS.nickname, '');
  },
  setNickname(name: string): void {
    writeLocal(PREF_KEYS.nickname, name.trim().slice(0, 20));
  },
  getAvatarId(): string {
    return readLocal<string>(PREF_KEYS.avatarId, 'bolt');
  },
  setAvatarId(id: string): void {
    writeLocal(PREF_KEYS.avatarId, id);
  },
  getAccentTheme(): string {
    return readLocal<string>(PREF_KEYS.accentTheme, 'arcade-lime');
  },
  setAccentTheme(themeId: string): void {
    writeLocal(PREF_KEYS.accentTheme, themeId);
  },
  getReducedMotion(): boolean {
    return readLocal<boolean>(PREF_KEYS.reducedMotion, false);
  },
  setReducedMotion(enabled: boolean): void {
    writeLocal(PREF_KEYS.reducedMotion, enabled);
  },
};

async function getAllFromStore<T>(storeName: string): Promise<T[] | null> {
  const db = await openDB();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).getAll();
      req.onsuccess = () => resolve(req.result as T[]);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function putInStore(storeName: string, value: unknown): Promise<boolean> {
  const db = await openDB();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).put(value);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

export async function getAllHistory(): Promise<GameSessionRecord[]> {
  const res = await getAllFromStore<GameSessionRecord>('history');
  const items = res ?? memoryFallback.history;
  return [...items].sort((a, b) => b.playedAt.localeCompare(a.playedAt));
}

export async function addSessionRecord(record: GameSessionRecord): Promise<void> {
  memoryFallback.history.unshift(record);
  await putInStore('history', record);
}

export async function getAllBestScores(): Promise<PersonalBestRecord[]> {
  const res = await getAllFromStore<PersonalBestRecord>('bestScores');
  if (res) return res;
  return Array.from(memoryFallback.bestScores.values());
}

export async function savePersonalBest(record: PersonalBestRecord): Promise<void> {
  memoryFallback.bestScores.set(record.key, record);
  await putInStore('bestScores', record);
}

export async function getAllDailyCompletions(): Promise<DailyCompletionRecord[]> {
  const res = await getAllFromStore<DailyCompletionRecord>('dailyCompletions');
  if (res) return res;
  return Array.from(memoryFallback.dailyCompletions.values());
}

export async function saveDailyCompletion(record: DailyCompletionRecord): Promise<void> {
  memoryFallback.dailyCompletions.set(record.key, record);
  await putInStore('dailyCompletions', record);
}

export async function loadSavedBoard<T>(gameId: string, expectedVersion: number): Promise<T | null> {
  const db = await openDB();
  if (!db) {
    const item = memoryFallback.savedBoards.get(gameId);
    return item && item.schemaVersion === expectedVersion ? (item.payload as T) : null;
  }
  return new Promise((resolve) => {
    try {
      const tx = db.transaction('savedBoards', 'readonly');
      const req = tx.objectStore('savedBoards').get(gameId);
      req.onsuccess = () => {
        const rec = req.result as SavedBoardRecord | undefined;
        if (rec && rec.schemaVersion === expectedVersion) {
          resolve(rec.payload as T);
        } else {
          resolve(null);
        }
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function saveBoardState(gameId: string, schemaVersion: number, payload: unknown): Promise<void> {
  const rec: SavedBoardRecord = {
    gameId,
    schemaVersion,
    payload,
    updatedAt: new Date().toISOString(),
  };
  memoryFallback.savedBoards.set(gameId, rec);
  await putInStore('savedBoards', rec);
}

export async function getSavedBoardGameIds(): Promise<string[]> {
  const res = await getAllFromStore<SavedBoardRecord>('savedBoards');
  const items = res ?? Array.from(memoryFallback.savedBoards.values());
  return [...items]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .map((item) => item.gameId);
}

export async function exportAllLocalData(): Promise<ExportedUserData> {
  const [history, bestScores, dailyCompletions] = await Promise.all([
    getAllHistory(),
    getAllBestScores(),
    getAllDailyCompletions(),
  ]);
  return {
    format: 'gamestoplay-backup',
    schemaVersion: DB_VERSION,
    exportedAt: new Date().toISOString(),
    preferences: {
      theme: preferencesStorage.getTheme(),
      soundEnabled: preferencesStorage.getSoundEnabled(),
      favourites: preferencesStorage.getFavourites(),
      recentGames: preferencesStorage.getRecentGames(),
      nickname: preferencesStorage.getNickname(),
      avatarId: preferencesStorage.getAvatarId(),
      accentTheme: preferencesStorage.getAccentTheme(),
      reducedMotion: preferencesStorage.getReducedMotion(),
    },
    history,
    bestScores,
    dailyCompletions,
  };
}

export async function importLocalData(rawJson: string): Promise<{ ok: boolean; error?: string }> {
  try {
    const parsed = JSON.parse(rawJson) as Partial<ExportedUserData>;
    if (parsed.format !== 'gamestoplay-backup' || typeof parsed.schemaVersion !== 'number') {
      return { ok: false, error: 'Invalid GamesToPlay backup file format.' };
    }
    if (parsed.preferences) {
      if (parsed.preferences.theme === 'dark' || parsed.preferences.theme === 'light') {
        preferencesStorage.setTheme(parsed.preferences.theme);
      }
      if (typeof parsed.preferences.soundEnabled === 'boolean') {
        preferencesStorage.setSoundEnabled(parsed.preferences.soundEnabled);
      }
      if (Array.isArray(parsed.preferences.favourites)) {
        preferencesStorage.setFavourites(parsed.preferences.favourites.filter((x) => typeof x === 'string'));
      }
      if (Array.isArray(parsed.preferences.recentGames)) {
        preferencesStorage.setRecentGames(parsed.preferences.recentGames.filter((x) => typeof x === 'string'));
      }
      if (typeof parsed.preferences.nickname === 'string') {
        preferencesStorage.setNickname(parsed.preferences.nickname);
      }
      if (typeof parsed.preferences.avatarId === 'string') {
        preferencesStorage.setAvatarId(parsed.preferences.avatarId);
      }
      if (typeof parsed.preferences.accentTheme === 'string') {
        preferencesStorage.setAccentTheme(parsed.preferences.accentTheme);
      }
      if (typeof parsed.preferences.reducedMotion === 'boolean') {
        preferencesStorage.setReducedMotion(parsed.preferences.reducedMotion);
      }
    }
    if (Array.isArray(parsed.history)) {
      for (const h of parsed.history.slice(0, 500)) {
        if (h && typeof h.id === 'string' && typeof h.gameId === 'string') {
          await addSessionRecord(h);
        }
      }
    }
    if (Array.isArray(parsed.bestScores)) {
      for (const b of parsed.bestScores) {
        if (b && typeof b.key === 'string' && typeof b.gameId === 'string') {
          await savePersonalBest(b);
        }
      }
    }
    if (Array.isArray(parsed.dailyCompletions)) {
      for (const d of parsed.dailyCompletions) {
        if (d && typeof d.key === 'string' && typeof d.gameId === 'string') {
          await saveDailyCompletion(d);
        }
      }
    }
    return { ok: true };
  } catch {
    return { ok: false, error: 'Could not parse JSON backup file.' };
  }
}

export async function clearAllLocalData(): Promise<void> {
  memoryFallback.history = [];
  memoryFallback.bestScores.clear();
  memoryFallback.dailyCompletions.clear();
  memoryFallback.savedBoards.clear();

  try {
    Object.values(PREF_KEYS).forEach((k) => window.localStorage.removeItem(k));
  } catch {
    // ignore
  }

  const db = await openDB();
  if (!db) return;

  await Promise.all(
    ['history', 'bestScores', 'dailyCompletions', 'savedBoards'].map(
      (storeName) =>
        new Promise<void>((resolve) => {
          try {
            const tx = db.transaction(storeName, 'readwrite');
            tx.objectStore(storeName).clear();
            tx.oncomplete = () => resolve();
            tx.onerror = () => resolve();
          } catch {
            resolve();
          }
        })
    )
  );
}
