import { preferencesStorage } from '../storage/db';

export type AnalyticsEventName =
  | 'ai_referral_session'
  | 'game_view'
  | 'game_start'
  | 'game_complete'
  | 'game_restart'
  | 'score_shared'
  | 'favourite_added'
  | 'game_search'
  | 'category_view'
  | 'daily_challenge_start'
  | 'daily_challenge_complete'
  | 'random_game_launch'
  | 'session_summary'
  | 'achievement_unlocked'
  | 'recommendation_click'
  | 'mood_discovery_used'
  | 'challenge_link_opened'
  | 'score_card_downloaded';

export type AiReferralSource =
  | 'chatgpt'
  | 'perplexity'
  | 'gemini'
  | 'copilot'
  | 'claude'
  | 'grok'
  | 'deepseek'
  | 'you'
  | 'duckai'
  | 'brave_search'
  | 'phind'
  | 'kagi'
  | 'poe'
  | 'meta_ai'
  | 'other_ai'
  | 'none';

export interface SessionAttribution {
  referrerHost: string;
  aiSource: AiReferralSource;
  isAiReferral: boolean;
  landingPage: string;
  returningVisitor: boolean;
}

export interface AnalyticsPayload {
  game_id?: string;
  category?: string;
  mode?: string;
  query_length?: number;
  duration_sec?: number;
  returning_visitor?: boolean;
  referrer_host?: string;
  ai_source?: AiReferralSource;
  is_ai_referral?: boolean;
  landing_page?: string;
  games_started?: number;
  games_completed?: number;
  meaningful_gameplay?: boolean;
  estimated_value?: number;
}

const ENABLE_ANALYTICS = import.meta.env.VITE_ENABLE_ANALYTICS === 'true';
const GA_ID = (import.meta.env.VITE_GA_MEASUREMENT_ID as string | undefined) || '';
const RETURN_VISITOR_KEY = 'gtp_returning_visitor_v1';
const SESSION_ATTR_KEY = 'gtp_session_attribution_v1';

const CRAWLER_UA_PATTERN =
  /bot|crawl|spider|slurp|oai-searchbot|chatgpt-user|gptbot|perplexitybot|perplexity-user|claude-searchbot|claude-user|claudebot|duckduckbot|duckassistbot|bingbot|bingpreview|googlebot|mediapartners-google|adsbot-google|applebot|bravebot|youbot|grokbot|xai-grok|deepseekbot|headlesschrome|lighthouse|pagespeed/i;

const AI_HOST_MAP: { pattern: RegExp; source: AiReferralSource }[] = [
  { pattern: /(^|\.)chatgpt\.com$|(^|\.)chat\.openai\.com$/i, source: 'chatgpt' },
  { pattern: /(^|\.)perplexity\.ai$/i, source: 'perplexity' },
  { pattern: /(^|\.)gemini\.google\.com$|(^|\.)bard\.google\.com$/i, source: 'gemini' },
  { pattern: /(^|\.)copilot\.microsoft\.com$|(^|\.)edgeservices\.bing\.com$/i, source: 'copilot' },
  { pattern: /(^|\.)claude\.ai$/i, source: 'claude' },
  { pattern: /(^|\.)grok\.com$|(^|\.)x\.ai$/i, source: 'grok' },
  { pattern: /(^|\.)deepseek\.com$/i, source: 'deepseek' },
  { pattern: /(^|\.)you\.com$/i, source: 'you' },
  { pattern: /(^|\.)duck\.ai$/i, source: 'duckai' },
  { pattern: /(^|\.)search\.brave\.com$/i, source: 'brave_search' },
  { pattern: /(^|\.)phind\.com$/i, source: 'phind' },
  { pattern: /(^|\.)kagi\.com$/i, source: 'kagi' },
  { pattern: /(^|\.)poe\.com$/i, source: 'poe' },
  { pattern: /(^|\.)meta\.ai$/i, source: 'meta_ai' },
];

let initialized = false;
let sessionStartMs = Date.now();
let sessionGamesStarted = 0;
let sessionGamesCompleted = 0;
let cachedAttribution: SessionAttribution | null = null;
let lastTrackedPagePath = '';

/**
 * Detects automated search/AI crawlers and headless audit agents so neither analytics
 * nor advertising impressions are ever inflated by automated traffic.
 */
export function isAutomatedCrawler(): boolean {
  if (typeof navigator === 'undefined') return true;
  if (navigator.webdriver === true) return true;
  const ua = navigator.userAgent || '';
  return CRAWLER_UA_PATTERN.test(ua);
}

export function classifyAiReferral(referrerUrl: string, searchParamsStr = ''): {
  referrerHost: string;
  aiSource: AiReferralSource;
  isAiReferral: boolean;
} {
  let referrerHost = 'direct';
  try {
    if (referrerUrl) {
      const parsed = new URL(referrerUrl);
      referrerHost = parsed.hostname.toLowerCase() || 'direct';
    }
  } catch {
    referrerHost = 'direct';
  }

  for (const entry of AI_HOST_MAP) {
    if (entry.pattern.test(referrerHost)) {
      return { referrerHost, aiSource: entry.source, isAiReferral: true };
    }
  }

  // Fallback: detect standard utm_source tags appended by AI assistants (e.g. utm_source=chatgpt.com)
  try {
    const params = new URLSearchParams(searchParamsStr);
    const utmSource = (params.get('utm_source') || '').trim().toLowerCase();
    if (utmSource) {
      for (const entry of AI_HOST_MAP) {
        if (entry.pattern.test(utmSource)) {
          return {
            referrerHost: referrerHost === 'direct' ? utmSource : referrerHost,
            aiSource: entry.source,
            isAiReferral: true,
          };
        }
      }
      if (utmSource === 'chatgpt') return { referrerHost: 'chatgpt.com', aiSource: 'chatgpt', isAiReferral: true };
      if (utmSource === 'perplexity') return { referrerHost: 'perplexity.ai', aiSource: 'perplexity', isAiReferral: true };
      if (utmSource === 'claude') return { referrerHost: 'claude.ai', aiSource: 'claude', isAiReferral: true };
      if (utmSource === 'gemini') return { referrerHost: 'gemini.google.com', aiSource: 'gemini', isAiReferral: true };
      if (utmSource === 'copilot') return { referrerHost: 'copilot.microsoft.com', aiSource: 'copilot', isAiReferral: true };
      if (utmSource === 'grok') return { referrerHost: 'grok.com', aiSource: 'grok', isAiReferral: true };
      if (utmSource === 'deepseek') return { referrerHost: 'deepseek.com', aiSource: 'deepseek', isAiReferral: true };
      if (utmSource === 'you') return { referrerHost: 'you.com', aiSource: 'you', isAiReferral: true };
    }
  } catch {
    // Ignore malformed query string
  }

  return { referrerHost, aiSource: 'none', isAiReferral: false };
}

function checkReturningVisitor(): boolean {
  try {
    const seen = localStorage.getItem(RETURN_VISITOR_KEY) === '1';
    if (!seen) localStorage.setItem(RETURN_VISITOR_KEY, '1');
    return seen;
  } catch {
    return false;
  }
}

export function getSessionAttribution(): SessionAttribution {
  if (cachedAttribution) return cachedAttribution;

  try {
    const stored = sessionStorage.getItem(SESSION_ATTR_KEY);
    if (stored) {
      cachedAttribution = JSON.parse(stored) as SessionAttribution;
      return cachedAttribution;
    }
  } catch {
    // sessionStorage unavailable
  }

  const refInfo = classifyAiReferral(
    typeof document !== 'undefined' ? document.referrer : '',
    typeof window !== 'undefined' ? window.location.search : ''
  );

  cachedAttribution = {
    ...refInfo,
    landingPage: typeof window !== 'undefined' ? window.location.pathname || '/' : '/',
    returningVisitor: checkReturningVisitor(),
  };

  try {
    sessionStorage.setItem(SESSION_ATTR_KEY, JSON.stringify(cachedAttribution));
  } catch {
    // Ignore storage quota errors
  }

  return cachedAttribution;
}

export function initAnalyticsIfConsented(): void {
  if (initialized || !ENABLE_ANALYTICS || !GA_ID || import.meta.env.DEV) return;
  if (isAutomatedCrawler()) return;
  if (!preferencesStorage.getAnalyticsConsent()) return;

  try {
    sessionStartMs = Date.now();
    const attr = getSessionAttribution();

    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_ID)}`;
    document.head.appendChild(script);

    const w = window as unknown as {
      dataLayer?: unknown[];
      gtag?: (...args: unknown[]) => void;
    };
    w.dataLayer = w.dataLayer || [];
    w.gtag = function gtag() {
      // gtag.js requires genuine Arguments objects in dataLayer, not plain Arrays
      // eslint-disable-next-line prefer-rest-params
      w.dataLayer?.push(arguments);
    };
    w.gtag('js', new Date());
    w.gtag('config', GA_ID, {
      send_page_view: false,
      anonymize_ip: true,
      returning_visitor: attr.returningVisitor,
      referrer_host: attr.referrerHost,
      ai_source: attr.aiSource,
      is_ai_referral: attr.isAiReferral,
      landing_page: attr.landingPage,
    });

    if (attr.isAiReferral) {
      w.gtag('event', 'ai_referral_session', {
        ai_source: attr.aiSource,
        referrer_host: attr.referrerHost,
        landing_page: attr.landingPage,
        returning_visitor: attr.returningVisitor,
      });
    }

    initialized = true;
    trackPageView(`${window.location.pathname}${window.location.search}`);

    const emitSessionSummary = () => {
      const durationSec = Math.max(1, Math.round((Date.now() - sessionStartMs) / 1000));
      trackEvent('session_summary', {
        duration_sec: durationSec,
        games_started: sessionGamesStarted,
        games_completed: sessionGamesCompleted,
        meaningful_gameplay: sessionGamesCompleted > 0 || durationSec >= 30,
      });
    };
    window.addEventListener('pagehide', emitSessionSummary, { once: true });
  } catch {
    // Fail silently if blocked by browser privacy tools
  }
}

export function isAnalyticsEnabledByBuild(): boolean {
  return ENABLE_ANALYTICS && Boolean(GA_ID) && !import.meta.env.DEV;
}

export function trackPageView(pagePath: string): void {
  if (!ENABLE_ANALYTICS || !GA_ID || import.meta.env.DEV) return;
  if (isAutomatedCrawler()) return;
  if (!preferencesStorage.getAnalyticsConsent()) return;

  if (!initialized) {
    initAnalyticsIfConsented();
    return;
  }

  const normalized = pagePath || '/';
  if (normalized === lastTrackedPagePath) return;
  lastTrackedPagePath = normalized;

  const w = window as unknown as { gtag?: (...args: unknown[]) => void };
  if (typeof w.gtag === 'function') {
    const attr = getSessionAttribution();
    w.gtag('event', 'page_view', {
      page_path: normalized,
      page_location: window.location.href,
      page_title: document.title,
      ai_source: attr.aiSource,
      is_ai_referral: attr.isAiReferral,
      referrer_host: attr.referrerHost,
      landing_page: attr.landingPage,
      returning_visitor: attr.returningVisitor,
    });
  }
}

/**
 * Privacy-conscious session-level event dispatcher with automatic AI referral attribution.
 * Never logs raw keystrokes, typed text, or personally identifiable information.
 * Never fires for automated search/AI crawlers.
 */
export function trackEvent(eventName: AnalyticsEventName, payload: AnalyticsPayload = {}): void {
  if (eventName === 'game_start' || eventName === 'daily_challenge_start') {
    sessionGamesStarted += 1;
  } else if (eventName === 'game_complete' || eventName === 'daily_challenge_complete') {
    sessionGamesCompleted += 1;
  }

  if (!ENABLE_ANALYTICS || !GA_ID || import.meta.env.DEV) {
    return;
  }
  if (isAutomatedCrawler()) {
    return;
  }
  if (!preferencesStorage.getAnalyticsConsent()) {
    return;
  }

  const attr = getSessionAttribution();
  const enrichedPayload: AnalyticsPayload = {
    ai_source: attr.aiSource,
    is_ai_referral: attr.isAiReferral,
    referrer_host: attr.referrerHost,
    landing_page: attr.landingPage,
    returning_visitor: attr.returningVisitor,
    ...payload,
  };

  const w = window as unknown as { gtag?: (...args: unknown[]) => void };
  if (typeof w.gtag === 'function') {
    w.gtag('event', eventName, enrichedPayload);
  }
}
