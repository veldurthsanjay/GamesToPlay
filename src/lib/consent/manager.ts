import { preferencesStorage } from '../storage/db';
import { isAutomatedCrawler } from '../analytics/tracker';

export type AdConsentMode = 'denied' | 'non_personalized' | 'personalized';

export interface TcfConsentSnapshot {
  cmpAvailable: boolean;
  cmpLoaded: boolean;
  gdprApplies: boolean | null;
  /** IAB TCF v2.2 Purpose 1 (Store and/or access information on a device) */
  purpose1Consent: boolean;
  /** IAB TCF v2.2 Purposes 3 & 4 (Create/select personalized ads) */
  personalizedAdsConsent: boolean;
}

export interface AdEligibilityInput {
  enableAds: boolean;
  publisherId: string;
  slotId?: string;
  isDev: boolean;
  isCrawler: boolean;
  childDirected: boolean;
  /** Included explicitly to verify analyticsConsent can NEVER unlock ads. */
  analyticsConsent?: boolean;
  adConsent: AdConsentMode;
  requireCmp: boolean;
  cmp: TcfConsentSnapshot;
}

export interface AdEligibilityDecision {
  allowed: boolean;
  personalized: boolean;
  reason:
    | 'allowed_personalized'
    | 'allowed_non_personalized'
    | 'ads_disabled_by_config'
    | 'invalid_publisher_or_slot'
    | 'dev_environment'
    | 'automated_crawler'
    | 'child_directed_page'
    | 'cmp_required_or_unavailable'
    | 'cmp_consent_denied'
    | 'ad_consent_denied';
}

export const PUBLISHER_ID_PATTERN = /^(?:ca-)?pub-\d{16}$/;

export function isValidPublisherId(id: string | undefined): boolean {
  return Boolean(id && PUBLISHER_ID_PATTERN.test(id.trim()));
}

export function normalizeAdSenseClientId(id: string): string {
  const trimmed = id.trim();
  return trimmed.startsWith('ca-') ? trimmed : `ca-${trimmed}`;
}

export function normalizeAdsTxtPublisherId(id: string): string {
  const trimmed = id.trim();
  return trimmed.startsWith('ca-') ? trimmed.slice(3) : trimmed;
}

/**
 * Pure, deterministic AdSense initialization guard.
 *
 * Compliance guarantees:
 * 1. Advertising stays disabled unless explicitly enabled with a valid publisher ID & slot ID.
 * 2. Automated search/AI crawlers NEVER initialize advertising.
 * 3. Child-directed categories and individual games NEVER initialize advertising.
 * 4. Local analytics consent is NEVER treated as advertising consent.
 * 5. In CMP-required mode (default), ads NEVER initialize unless a Google-certified TCF v2.2
 *    CMP has loaded and confirmed valid consent (or confirmed gdprApplies === false alongside
 *    explicit user advertising consent).
 */
export function evaluateAdEligibility(input: AdEligibilityInput): AdEligibilityDecision {
  if (!input.enableAds) {
    return { allowed: false, personalized: false, reason: 'ads_disabled_by_config' };
  }
  if (!isValidPublisherId(input.publisherId) || !input.slotId || !input.slotId.trim()) {
    return { allowed: false, personalized: false, reason: 'invalid_publisher_or_slot' };
  }
  if (input.isDev) {
    return { allowed: false, personalized: false, reason: 'dev_environment' };
  }
  if (input.isCrawler) {
    return { allowed: false, personalized: false, reason: 'automated_crawler' };
  }
  if (input.childDirected) {
    return { allowed: false, personalized: false, reason: 'child_directed_page' };
  }

  // Strictly ignore input.analyticsConsent analytics opt-in NEVER authorizes advertising.

  if (input.requireCmp) {
    if (!input.cmp.cmpAvailable || !input.cmp.cmpLoaded) {
      return { allowed: false, personalized: false, reason: 'cmp_required_or_unavailable' };
    }

    if (input.cmp.gdprApplies === true) {
      if (!input.cmp.purpose1Consent) {
        return { allowed: false, personalized: false, reason: 'cmp_consent_denied' };
      }
      if (input.cmp.personalizedAdsConsent && input.adConsent !== 'non_personalized') {
        return { allowed: true, personalized: true, reason: 'allowed_personalized' };
      }
      return { allowed: true, personalized: false, reason: 'allowed_non_personalized' };
    }

    // CMP confirmed user is outside GDPR/EEA/UK scope; still require explicit ad consent choice
    if (input.adConsent === 'denied') {
      return { allowed: false, personalized: false, reason: 'ad_consent_denied' };
    }
    return input.adConsent === 'personalized'
      ? { allowed: true, personalized: true, reason: 'allowed_personalized' }
      : { allowed: true, personalized: false, reason: 'allowed_non_personalized' };
  }

  // Non-CMP mode (explicitly opted out via VITE_REQUIRE_CMP_FOR_ADS=false) still requires
  // explicit advertising consent distinct from analytics consent.
  if (input.adConsent === 'denied') {
    return { allowed: false, personalized: false, reason: 'ad_consent_denied' };
  }
  return input.adConsent === 'personalized'
    ? { allowed: true, personalized: true, reason: 'allowed_personalized' }
    : { allowed: true, personalized: false, reason: 'allowed_non_personalized' };
}

/* =========================================================================
 * Runtime IAB TCF v2.2 / Google Funding Choices CMP Bridge
 * ========================================================================= */

interface TcfData {
  gdprApplies?: boolean;
  eventStatus?: string;
  purpose?: {
    consents?: Record<string, boolean>;
  };
}

type TcfApiFn = (
  command: string,
  version: number,
  callback: (data: TcfData | null, success: boolean) => void
) => void;

interface WindowWithCmp extends Window {
  __tcfapi?: TcfApiFn;
  googlefc?: {
    callbackQueue?: Array<() => void>;
    showRevocationMessage?: () => void;
  };
}

export const INITIAL_CMP_SNAPSHOT: TcfConsentSnapshot = {
  cmpAvailable: false,
  cmpLoaded: false,
  gdprApplies: null,
  purpose1Consent: false,
  personalizedAdsConsent: false,
};

let cmpScriptInjected = false;

/**
 * Optionally loads a configured Google-certified CMP script (such as Google Funding Choices /
 * AdSense Privacy & Messaging) strictly in production for human sessions when ads are enabled.
 */
export function initGoogleCmpIfConfigured(): void {
  if (typeof window === 'undefined' || cmpScriptInjected) return;
  if (import.meta.env.DEV) return;
  if (import.meta.env.VITE_ENABLE_ADS !== 'true') return;
  if (isAutomatedCrawler()) return;

  const cmpUrl = ((import.meta.env.VITE_CMP_SCRIPT_URL as string | undefined) || '').trim();
  if (!cmpUrl || !/^https:\/\/[a-zA-Z0-9.-]+\//.test(cmpUrl)) return;

  if (document.getElementById('gtp-google-cmp-script')) {
    cmpScriptInjected = true;
    return;
  }

  const script = document.createElement('script');
  script.id = 'gtp-google-cmp-script';
  script.async = true;
  script.src = cmpUrl;
  document.head.appendChild(script);
  cmpScriptInjected = true;
}

/**
 * Subscribes to live IAB TCF v2.2 consent updates from a Google-certified CMP when present.
 */
export function subscribeToCmpState(onChange: (snapshot: TcfConsentSnapshot) => void): () => void {
  if (typeof window === 'undefined') {
    onChange(INITIAL_CMP_SNAPSHOT);
    return () => {};
  }

  const w = window as WindowWithCmp;
  if (typeof w.__tcfapi !== 'function') {
    onChange(INITIAL_CMP_SNAPSHOT);
    return () => {};
  }

  let active = true;
  const handleTcData = (tcData: TcfData | null, success: boolean) => {
    if (!active || !success || !tcData) return;
    const ready =
      tcData.eventStatus === 'tcloaded' ||
      tcData.eventStatus === 'useractioncomplete' ||
      tcData.gdprApplies === false;
    const consents = tcData.purpose?.consents || {};
    const purpose1 = Boolean(consents['1']);
    const personalized = purpose1 && Boolean(consents['3']) && Boolean(consents['4']);

    onChange({
      cmpAvailable: true,
      cmpLoaded: ready,
      gdprApplies: typeof tcData.gdprApplies === 'boolean' ? tcData.gdprApplies : null,
      purpose1Consent: purpose1,
      personalizedAdsConsent: personalized,
    });
  };

  try {
    w.__tcfapi('addEventListener', 2, handleTcData);
  } catch {
    onChange(INITIAL_CMP_SNAPSHOT);
  }

  return () => {
    active = false;
  };
}

/**
 * Opens the Google-certified CMP revocation/preferences dialog when available.
 */
export function openCmpPrivacyDialog(): boolean {
  if (typeof window === 'undefined') return false;
  const w = window as WindowWithCmp;
  try {
    if (w.googlefc && typeof w.googlefc.showRevocationMessage === 'function') {
      w.googlefc.showRevocationMessage();
      return true;
    }
    if (typeof w.__tcfapi === 'function') {
      w.__tcfapi('displayConsentUi', 2, () => {});
      return true;
    }
  } catch {
    // CMP UI unavailable
  }
  return false;
}

export function getStoredAdConsent(): AdConsentMode {
  return preferencesStorage.getAdConsent();
}

export function setStoredAdConsent(mode: AdConsentMode): void {
  preferencesStorage.setAdConsent(mode);
}
