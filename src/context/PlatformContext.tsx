import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  addSessionRecord,
  clearAllLocalData,
  DailyCompletionRecord,
  GameSessionRecord,
  getAllBestScores,
  getAllDailyCompletions,
  getAllHistory,
  getSavedBoardGameIds,
  PersonalBestRecord,
  preferencesStorage,
  saveDailyCompletion,
  savePersonalBest,
} from '../lib/storage/db';
import { setGlobalSoundEnabled } from '../lib/audio/sound';
import { calculateDailyStreak, getUtcDateKey } from '../lib/daily/seed';
import { evaluateAchievements, EvaluatedAchievement } from '../lib/achievements/engine';
import {
  evaluateDailyMissions,
  evaluatePlayerProgression,
  evaluateSessionReward,
  evaluateWeeklyMissions,
  MissionDefinition,
  PlayerProgressionSummary,
  SessionRewardOutcome,
} from '../lib/progression/engine';
import { CosmeticAccentId } from '../lib/design/theme-tokens';
import { getGameById } from '../data/game-registry';
import { initAnalyticsIfConsented, trackEvent } from '../lib/analytics/tracker';
import {
  AdConsentMode,
  INITIAL_CMP_SNAPSHOT,
  initGoogleCmpIfConfigured,
  openCmpPrivacyDialog,
  subscribeToCmpState,
  TcfConsentSnapshot,
} from '../lib/consent/manager';

export interface RecordGameResultInput {
  gameId: string;
  mode?: string;
  score: number;
  unit?: string;
  accuracy?: number;
  durationSec?: number;
  isDaily?: boolean;
}

export interface CompletedSessionSummary {
  id: string;
  gameId: string;
  mode: string;
  score: number;
  unit: string;
  isNewBest: boolean;
  isDaily: boolean;
  reward: SessionRewardOutcome;
  newlyUnlockedAchievements: EvaluatedAchievement[];
  completedAt: string;
}

interface ToastNotification {
  id: string;
  title: string;
  detail: string;
}

interface PlatformContextValue {
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  soundEnabled: boolean;
  toggleSound: () => void;
  favourites: string[];
  toggleFavourite: (gameId: string) => void;
  isFavourite: (gameId: string) => boolean;
  recentGames: string[];
  savedBoardGames: string[];
  markGamePlayed: (gameId: string) => void;
  history: GameSessionRecord[];
  bestScores: PersonalBestRecord[];
  dailyCompletions: DailyCompletionRecord[];
  dailyStreak: number;
  achievements: EvaluatedAchievement[];
  progression: PlayerProgressionSummary;
  dailyMissions: MissionDefinition[];
  weeklyMissions: MissionDefinition[];
  nickname: string;
  setNickname: (name: string) => void;
  avatarId: string;
  setAvatarId: (id: string) => void;
  accentTheme: CosmeticAccentId;
  setAccentTheme: (id: CosmeticAccentId) => void;
  reducedMotion: boolean;
  setReducedMotion: (enabled: boolean) => void;
  lastCompletedSession: CompletedSessionSummary | null;
  dismissCompletedSession: () => void;
  getBestScore: (gameId: string, mode?: string) => PersonalBestRecord | undefined;
  recordGameResult: (
    input: RecordGameResultInput
  ) => Promise<{ isNewBest: boolean; xpAwarded: number }>;
  isDailyCompletedToday: (gameId: string) => boolean;
  analyticsConsent: boolean;
  setAnalyticsConsent: (enabled: boolean) => void;
  adConsent: AdConsentMode;
  setAdConsent: (mode: AdConsentMode) => void;
  cmpState: TcfConsentSnapshot;
  openCmpDialog: () => boolean;
  refreshData: () => Promise<void>;
  resetAllData: () => Promise<void>;
  openSearch: () => void;
  isSearchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
}

const VALID_ACCENTS: CosmeticAccentId[] = [
  'arcade-lime',
  'electric-cyan',
  'amber-trophy',
  'violet-nova',
  'crimson-pulse',
];

function sanitizeAccent(raw: string): CosmeticAccentId {
  return (VALID_ACCENTS.includes(raw as CosmeticAccentId)
    ? raw
    : 'arcade-lime') as CosmeticAccentId;
}

const PlatformContext = createContext<PlatformContextValue | null>(null);

export const PlatformProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setTheme] = useState<'dark' | 'light'>(() => preferencesStorage.getTheme());
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => preferencesStorage.getSoundEnabled());
  const [favourites, setFavourites] = useState<string[]>(() => preferencesStorage.getFavourites());
  const [recentGames, setRecentGames] = useState<string[]>(() => preferencesStorage.getRecentGames());
  const [savedBoardGames, setSavedBoardGames] = useState<string[]>([]);
  const [nickname, setNicknameState] = useState<string>(() => preferencesStorage.getNickname());
  const [avatarId, setAvatarIdState] = useState<string>(() => preferencesStorage.getAvatarId());
  const [accentTheme, setAccentThemeState] = useState<CosmeticAccentId>(() =>
    sanitizeAccent(preferencesStorage.getAccentTheme())
  );
  const [reducedMotion, setReducedMotionState] = useState<boolean>(() =>
    preferencesStorage.getReducedMotion()
  );
  const [analyticsConsent, setAnalyticsConsentState] = useState<boolean>(() =>
    preferencesStorage.getAnalyticsConsent()
  );
  const [adConsent, setAdConsentState] = useState<AdConsentMode>(() =>
    preferencesStorage.getAdConsent()
  );
  const [cmpState, setCmpState] = useState<TcfConsentSnapshot>(INITIAL_CMP_SNAPSHOT);

  const [history, setHistory] = useState<GameSessionRecord[]>([]);
  const [bestScores, setBestScores] = useState<PersonalBestRecord[]>([]);
  const [dailyCompletions, setDailyCompletions] = useState<DailyCompletionRecord[]>([]);
  const [lastCompletedSession, setLastCompletedSession] = useState<CompletedSessionSummary | null>(
    null
  );
  const [toast, setToast] = useState<ToastNotification | null>(null);
  const [isSearchOpen, setSearchOpen] = useState(false);

  // Sync theme class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    preferencesStorage.setTheme(theme);
  }, [theme]);

  // Sync unlockable cosmetic accent attribute on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (accentTheme === 'arcade-lime') {
      root.removeAttribute('data-accent');
    } else {
      root.setAttribute('data-accent', accentTheme);
    }
    preferencesStorage.setAccentTheme(accentTheme);
  }, [accentTheme]);

  // Sync optional manual reduced-motion attribute on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (reducedMotion) {
      root.setAttribute('data-reduced-motion', 'true');
    } else {
      root.removeAttribute('data-reduced-motion');
    }
    preferencesStorage.setReducedMotion(reducedMotion);
  }, [reducedMotion]);

  // Sync sound engine
  useEffect(() => {
    setGlobalSoundEnabled(soundEnabled);
    preferencesStorage.setSoundEnabled(soundEnabled);
  }, [soundEnabled]);

  // Global keyboard shortcut for Search (Cmd/Ctrl + K)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const refreshData = useCallback(async () => {
    const [h, b, d, savedIds] = await Promise.all([
      getAllHistory(),
      getAllBestScores(),
      getAllDailyCompletions(),
      getSavedBoardGameIds(),
    ]);
    setHistory(h);
    setBestScores(b);
    setDailyCompletions(d);
    setSavedBoardGames(savedIds);
    setFavourites(preferencesStorage.getFavourites());
    setRecentGames(preferencesStorage.getRecentGames());
    setNicknameState(preferencesStorage.getNickname());
    setAvatarIdState(preferencesStorage.getAvatarId());
    setAccentThemeState(sanitizeAccent(preferencesStorage.getAccentTheme()));
    setReducedMotionState(preferencesStorage.getReducedMotion());
  }, []);

  useEffect(() => {
    refreshData();
    initAnalyticsIfConsented();
    initGoogleCmpIfConfigured();
    return subscribeToCmpState(setCmpState);
  }, [refreshData]);

  const showToast = useCallback((title: string, detail: string) => {
    const id = `${Date.now()}`;
    setToast({ id, title, detail });
    setTimeout(() => {
      setToast((current) => (current?.id === id ? null : current));
    }, 3400);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const toggleSound = useCallback(() => {
    setSoundEnabled((prev) => !prev);
  }, []);

  const setNickname = useCallback((name: string) => {
    const clean = name.trim().slice(0, 20);
    setNicknameState(clean);
    preferencesStorage.setNickname(clean);
  }, []);

  const setAvatarId = useCallback((id: string) => {
    setAvatarIdState(id);
    preferencesStorage.setAvatarId(id);
  }, []);

  const setAccentTheme = useCallback((id: CosmeticAccentId) => {
    setAccentThemeState(id);
    preferencesStorage.setAccentTheme(id);
  }, []);

  const setReducedMotion = useCallback((enabled: boolean) => {
    setReducedMotionState(enabled);
    preferencesStorage.setReducedMotion(enabled);
  }, []);

  const toggleFavourite = useCallback((gameId: string) => {
    setFavourites((prev) => {
      const exists = prev.includes(gameId);
      const next = exists ? prev.filter((id) => id !== gameId) : [gameId, ...prev];
      preferencesStorage.setFavourites(next);
      if (!exists) {
        trackEvent('favourite_added', { game_id: gameId });
      }
      return next;
    });
  }, []);

  const isFavourite = useCallback((gameId: string) => favourites.includes(gameId), [favourites]);

  const markGamePlayed = useCallback((gameId: string) => {
    setRecentGames((prev) => {
      const next = [gameId, ...prev.filter((id) => id !== gameId)].slice(0, 12);
      preferencesStorage.setRecentGames(next);
      return next;
    });
  }, []);

  const dismissCompletedSession = useCallback(() => {
    setLastCompletedSession(null);
  }, []);

  const getBestScore = useCallback(
    (gameId: string, mode?: string): PersonalBestRecord | undefined => {
      if (mode) {
        return bestScores.find((b) => b.key === `${gameId}::${mode}`);
      }
      const game = getGameById(gameId);
      const candidates = bestScores.filter((b) => b.gameId === gameId);
      if (candidates.length === 0) return undefined;
      return candidates.reduce((best, cur) => {
        if (game?.scoreDirection === 'lower') {
          return cur.score < best.score ? cur : best;
        }
        return cur.score > best.score ? cur : best;
      });
    },
    [bestScores]
  );

  const recordGameResult = useCallback(
    async (
      input: RecordGameResultInput
    ): Promise<{ isNewBest: boolean; xpAwarded: number }> => {
      const game = getGameById(input.gameId);
      const mode = input.mode || 'Standard';
      const unit = input.unit || game?.scoreUnit || 'pts';
      const nowIso = new Date().toISOString();
      const dateKey = getUtcDateKey();

      const session: GameSessionRecord = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        gameId: input.gameId,
        mode,
        score: input.score,
        unit,
        accuracy: input.accuracy,
        durationSec: input.durationSec,
        playedAt: nowIso,
        dateKey,
        isDaily: input.isDaily,
      };

      // Evaluate personal best before mutating state
      const key = `${input.gameId}::${mode}`;
      const existingBest = bestScores.find((b) => b.key === key);
      const lowerIsBetter = game?.scoreDirection === 'lower';
      const isNewBest =
        input.score > 0 &&
        (!existingBest ||
          (lowerIsBetter ? input.score < existingBest.score : input.score > existingBest.score));

      // Anti-abuse session XP reward evaluation
      const reward = evaluateSessionReward({
        gameId: input.gameId,
        score: input.score,
        isNewBest,
        isDaily: input.isDaily,
        existingHistory: history,
        existingDailyCompletions: dailyCompletions,
        dateKey,
      });

      const prevAchievements = evaluateAchievements({
        history,
        bestScores,
        dailyCompletions,
      });
      const prevUnlockedIds = new Set(prevAchievements.filter((a) => a.unlocked).map((a) => a.id));

      await addSessionRecord(session);
      const nextHistory = [session, ...history];
      setHistory(nextHistory);
      markGamePlayed(input.gameId);

      let nextBestScores = bestScores;
      if (isNewBest) {
        const bestRec: PersonalBestRecord = {
          key,
          gameId: input.gameId,
          mode,
          score: input.score,
          unit,
          updatedAt: nowIso,
        };
        await savePersonalBest(bestRec);
        nextBestScores = [bestRec, ...bestScores.filter((b) => b.key !== key)];
        setBestScores(nextBestScores);
      }

      let nextDailyCompletions = dailyCompletions;
      if (input.isDaily) {
        const dailyKey = `${dateKey}::${input.gameId}`;
        const dailyRec: DailyCompletionRecord = {
          key: dailyKey,
          dateKey,
          gameId: input.gameId,
          score: input.score,
          unit,
          completedAt: nowIso,
        };
        await saveDailyCompletion(dailyRec);
        nextDailyCompletions = [dailyRec, ...dailyCompletions.filter((d) => d.key !== dailyKey)];
        setDailyCompletions(nextDailyCompletions);
        trackEvent('daily_challenge_complete', {
          game_id: input.gameId,
          category: game?.category,
          mode,
          duration_sec: input.durationSec,
          meaningful_gameplay: true,
        });
      } else {
        trackEvent('game_complete', {
          game_id: input.gameId,
          category: game?.category,
          mode,
          duration_sec: input.durationSec,
          meaningful_gameplay: true,
        });
      }

      // Detect newly unlocked achievements
      const nextAchievements = evaluateAchievements({
        history: nextHistory,
        bestScores: nextBestScores,
        dailyCompletions: nextDailyCompletions,
      });
      const newlyUnlocked = nextAchievements.filter(
        (a) => a.unlocked && !prevUnlockedIds.has(a.id)
      );

      if (newlyUnlocked.length > 0) {
        newlyUnlocked.forEach((a) => {
          trackEvent('achievement_unlocked', { game_id: input.gameId, mode: a.id });
        });
        showToast('Achievement Unlocked', newlyUnlocked[0].title);
      } else if (isNewBest) {
        showToast(
          'New Personal Best',
          `${game?.name ?? input.gameId}: ${input.score} ${unit} (${mode})`
        );
      }

      // Refresh saved board list asynchronously
      getSavedBoardGameIds()
        .then(setSavedBoardGames)
        .catch(() => {});

      setLastCompletedSession({
        id: session.id,
        gameId: input.gameId,
        mode,
        score: input.score,
        unit,
        isNewBest,
        isDaily: Boolean(input.isDaily),
        reward,
        newlyUnlockedAchievements: newlyUnlocked,
        completedAt: nowIso,
      });

      return { isNewBest, xpAwarded: reward.xpAwarded };
    },
    [bestScores, dailyCompletions, history, markGamePlayed, showToast]
  );

  const isDailyCompletedToday = useCallback(
    (gameId: string) => {
      const todayKey = `${getUtcDateKey()}::${gameId}`;
      return dailyCompletions.some((d) => d.key === todayKey);
    },
    [dailyCompletions]
  );

  const dailyStreak = useMemo(
    () => calculateDailyStreak(dailyCompletions.map((d) => d.dateKey)),
    [dailyCompletions]
  );

  const achievements = useMemo(
    () => evaluateAchievements({ history, bestScores, dailyCompletions }),
    [history, bestScores, dailyCompletions]
  );

  const progression = useMemo(
    () => evaluatePlayerProgression({ history, bestScores, dailyCompletions }),
    [history, bestScores, dailyCompletions]
  );

  const dailyMissions = useMemo(
    () => evaluateDailyMissions(history, bestScores),
    [history, bestScores]
  );

  const weeklyMissions = useMemo(
    () => evaluateWeeklyMissions(history, dailyCompletions),
    [history, dailyCompletions]
  );

  const setAnalyticsConsent = useCallback((enabled: boolean) => {
    setAnalyticsConsentState(enabled);
    preferencesStorage.setAnalyticsConsent(enabled);
    if (enabled) initAnalyticsIfConsented();
  }, []);

  const setAdConsent = useCallback((mode: AdConsentMode) => {
    setAdConsentState(mode);
    preferencesStorage.setAdConsent(mode);
  }, []);

  const openCmpDialog = useCallback(() => openCmpPrivacyDialog(), []);

  const resetAllData = useCallback(async () => {
    await clearAllLocalData();
    setHistory([]);
    setBestScores([]);
    setDailyCompletions([]);
    setSavedBoardGames([]);
    setFavourites([]);
    setRecentGames([]);
    setNicknameState('');
    setAvatarIdState('bolt');
    setAccentThemeState('arcade-lime');
    setReducedMotionState(false);
    setLastCompletedSession(null);
    setAnalyticsConsentState(false);
    setAdConsentState('denied');
    showToast('Local Data Cleared', 'All scores, history, and preferences were removed from this browser.');
  }, [showToast]);

  const value = useMemo<PlatformContextValue>(
    () => ({
      theme,
      toggleTheme,
      soundEnabled,
      toggleSound,
      favourites,
      toggleFavourite,
      isFavourite,
      recentGames,
      savedBoardGames,
      markGamePlayed,
      history,
      bestScores,
      dailyCompletions,
      dailyStreak,
      achievements,
      progression,
      dailyMissions,
      weeklyMissions,
      nickname,
      setNickname,
      avatarId,
      setAvatarId,
      accentTheme,
      setAccentTheme,
      reducedMotion,
      setReducedMotion,
      lastCompletedSession,
      dismissCompletedSession,
      getBestScore,
      recordGameResult,
      isDailyCompletedToday,
      analyticsConsent,
      setAnalyticsConsent,
      adConsent,
      setAdConsent,
      cmpState,
      openCmpDialog,
      refreshData,
      resetAllData,
      openSearch: () => setSearchOpen(true),
      isSearchOpen,
      setSearchOpen,
    }),
    [
      theme,
      toggleTheme,
      soundEnabled,
      toggleSound,
      favourites,
      toggleFavourite,
      isFavourite,
      recentGames,
      savedBoardGames,
      markGamePlayed,
      history,
      bestScores,
      dailyCompletions,
      dailyStreak,
      achievements,
      progression,
      dailyMissions,
      weeklyMissions,
      nickname,
      setNickname,
      avatarId,
      setAvatarId,
      accentTheme,
      setAccentTheme,
      reducedMotion,
      setReducedMotion,
      lastCompletedSession,
      dismissCompletedSession,
      getBestScore,
      recordGameResult,
      isDailyCompletedToday,
      analyticsConsent,
      setAnalyticsConsent,
      adConsent,
      setAdConsent,
      cmpState,
      openCmpDialog,
      refreshData,
      resetAllData,
      isSearchOpen,
    ]
  );

  return (
    <PlatformContext.Provider value={value}>
      {children}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-16 right-4 z-50 max-w-sm rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-3 shadow-xl animate-gtp-pop md:bottom-5 md:right-5"
        >
          <p className="text-sm font-semibold text-[var(--accent)]">{toast.title}</p>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{toast.detail}</p>
        </div>
      )}
    </PlatformContext.Provider>
  );
};

export function usePlatform(): PlatformContextValue {
  const ctx = useContext(PlatformContext);
  if (!ctx) throw new Error('usePlatform must be used within PlatformProvider');
  return ctx;
}
