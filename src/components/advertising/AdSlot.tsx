import React, { useEffect, useMemo, useRef, useState } from 'react';
import { isAutomatedCrawler } from '../../lib/analytics/tracker';
import { usePlatform } from '../../context/PlatformContext';
import {
  evaluateAdEligibility,
  normalizeAdSenseClientId,
} from '../../lib/consent/manager';
import { ensureAdSenseScriptLoaded, requestAdSlotRender } from '../../lib/advertising/adsense';

interface AdSlotProps {
  placement: 'home' | 'category' | 'game-below' | 'game-sidebar';
  /** Suppresses display/behavioral ads on child-directed categories & individual games. */
  childDirected?: boolean;
  /** Temporarily suppresses rendering (e.g. during fullscreen gameplay). */
  hidden?: boolean;
}

const ENABLE_ADS = import.meta.env.VITE_ENABLE_ADS === 'true';
const PUBLISHER_ID = ((import.meta.env.VITE_ADSENSE_PUBLISHER_ID as string | undefined) || '').trim();
const REQUIRE_CMP = import.meta.env.VITE_REQUIRE_CMP_FOR_ADS !== 'false';

const SLOT_MAP: Record<AdSlotProps['placement'], string | undefined> = {
  home: import.meta.env.VITE_ADSENSE_SLOT_HOME as string | undefined,
  category: import.meta.env.VITE_ADSENSE_SLOT_CATEGORY as string | undefined,
  'game-below': import.meta.env.VITE_ADSENSE_SLOT_GAME_BELOW as string | undefined,
  'game-sidebar': import.meta.env.VITE_ADSENSE_SLOT_GAME_SIDEBAR as string | undefined,
};

/**
 * Google AdSense Policy-Compliant Advertising Slot.
 * - Disabled by default until approval (`VITE_ENABLE_ADS=true`) & valid publisher/slot IDs.
 * - Strictly enforces separate advertising consent + Google-certified CMP readiness;
 *   local analytics consent NEVER unlocks advertising.
 * - Suppresses all ad script loading and rendering for automated search/AI crawlers.
 * - Suppresses all ad script loading and rendering on child-directed categories and games.
 * - Physically separated from active gameplay areas with clear "Advertisement" labeling
 *   to prevent accidental clicks.
 */
export const AdSlot: React.FC<AdSlotProps> = ({
  placement,
  childDirected = false,
  hidden = false,
}) => {
  const { adConsent, analyticsConsent, cmpState } = usePlatform();
  const [scriptReady, setScriptReady] = useState(false);
  const insRef = useRef<HTMLModElement>(null);
  const slotId = SLOT_MAP[placement]?.trim();

  const decision = useMemo(
    () =>
      evaluateAdEligibility({
        enableAds: ENABLE_ADS,
        publisherId: PUBLISHER_ID,
        slotId,
        isDev: import.meta.env.DEV,
        isCrawler: isAutomatedCrawler(),
        childDirected: childDirected || hidden,
        analyticsConsent,
        adConsent,
        requireCmp: REQUIRE_CMP,
        cmp: cmpState,
      }),
    [slotId, childDirected, hidden, analyticsConsent, adConsent, cmpState]
  );

  useEffect(() => {
    if (!decision.allowed) {
      setScriptReady(false);
      return;
    }

    let active = true;
    ensureAdSenseScriptLoaded(PUBLISHER_ID, decision.personalized).then((ok) => {
      if (active) setScriptReady(ok);
    });
    return () => {
      active = false;
    };
  }, [decision.allowed, decision.personalized]);

  useEffect(() => {
    if (!decision.allowed || !scriptReady) return;
    requestAdSlotRender(insRef.current);
  }, [decision.allowed, scriptReady, placement, slotId]);

  if (!decision.allowed || !slotId) {
    return null;
  }

  const clientId = normalizeAdSenseClientId(PUBLISHER_ID);
  const minHeightClass = placement === 'game-sidebar' ? 'min-h-[250px]' : 'min-h-[90px]';

  return (
    <aside
      aria-label="Advertisement"
      data-ad-placement={placement}
      data-ad-mode={decision.personalized ? 'personalized' : 'non-personalized'}
      className={`my-10 flex flex-col items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 ${minHeightClass}`}
    >
      <span className="mb-2 text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
        Advertisement
      </span>
      <ins
        ref={insRef}
        className="adsbygoogle block w-full"
        style={{ display: 'block' }}
        data-ad-client={clientId}
        data-ad-slot={slotId}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </aside>
  );
};
