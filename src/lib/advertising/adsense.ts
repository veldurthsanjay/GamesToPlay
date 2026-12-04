import { isValidPublisherId, normalizeAdSenseClientId } from '../consent/manager';
import { isAutomatedCrawler } from '../analytics/tracker';

interface AdsByGoogleArray extends Array<unknown> {
  requestNonPersonalizedAds?: 0 | 1;
}

interface WindowWithAdSense extends Window {
  adsbygoogle?: AdsByGoogleArray;
}

let scriptLoadPromise: Promise<boolean> | null = null;
let loadedClientId: string | null = null;

/**
 * Dynamically initializes the official Google AdSense script ONCE after all compliance,
 * crawler, child-directed, and consent checks have explicitly passed.
 *
 * Sets `requestNonPersonalizedAds` BEFORE injecting `adsbygoogle.js` so Google never
 * serves personalized ads unless explicit personalization consent is granted.
 */
export function ensureAdSenseScriptLoaded(
  publisherId: string,
  personalized: boolean
): Promise<boolean> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.resolve(false);
  }
  if (import.meta.env.DEV || import.meta.env.VITE_ENABLE_ADS !== 'true') {
    return Promise.resolve(false);
  }
  if (isAutomatedCrawler()) {
    return Promise.resolve(false);
  }
  if (!isValidPublisherId(publisherId)) {
    return Promise.resolve(false);
  }

  const clientId = normalizeAdSenseClientId(publisherId);
  const w = window as WindowWithAdSense;
  const queue = (w.adsbygoogle = w.adsbygoogle || ([] as AdsByGoogleArray));
  queue.requestNonPersonalizedAds = personalized ? 0 : 1;

  if (scriptLoadPromise && loadedClientId === clientId) {
    return scriptLoadPromise;
  }

  const existing = document.getElementById('gtp-adsense-script') as HTMLScriptElement | null;
  if (existing) {
    loadedClientId = clientId;
    scriptLoadPromise = Promise.resolve(true);
    return scriptLoadPromise;
  }

  loadedClientId = clientId;
  scriptLoadPromise = new Promise<boolean>((resolve) => {
    try {
      const script = document.createElement('script');
      script.id = 'gtp-adsense-script';
      script.async = true;
      script.crossOrigin = 'anonymous';
      script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(clientId)}`;
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.head.appendChild(script);
    } catch {
      resolve(false);
    }
  });

  return scriptLoadPromise;
}

/**
 * Safely pushes a single ad slot initialization request without double-pushing an already
 * initialized `<ins class="adsbygoogle">` element.
 */
export function requestAdSlotRender(insElement: HTMLElement | null): boolean {
  if (!insElement || typeof window === 'undefined') return false;
  if (insElement.getAttribute('data-adsbygoogle-status') === 'done') return false;
  if (insElement.getAttribute('data-gtp-pushed') === '1') return false;

  try {
    const w = window as WindowWithAdSense;
    w.adsbygoogle = w.adsbygoogle || ([] as AdsByGoogleArray);
    insElement.setAttribute('data-gtp-pushed', '1');
    w.adsbygoogle.push({});
    return true;
  } catch {
    return false;
  }
}
