import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { usePlatform } from '../../context/PlatformContext';
import { preferencesStorage } from '../../lib/storage/db';
import { isAnalyticsEnabledByBuild, isAutomatedCrawler } from '../../lib/analytics/tracker';

export const AnalyticsConsentBanner: React.FC = () => {
  const { setAnalyticsConsent } = usePlatform();
  const [visible, setVisible] = useState<boolean>(() => {
    if (!isAnalyticsEnabledByBuild() || isAutomatedCrawler()) return false;
    return !preferencesStorage.hasAnalyticsConsentChoice();
  });

  if (!visible) return null;

  const handleChoice = (allow: boolean) => {
    setAnalyticsConsent(allow);
    setVisible(false);
  };

  return (
    <aside
      role="dialog"
      aria-label="Analytics consent"
      className="fixed inset-x-3 bottom-16 z-40 mx-auto max-w-2xl rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-4 shadow-xl md:bottom-4"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2.5 text-xs leading-relaxed text-[var(--text-secondary)]">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" aria-hidden="true" />
          <p>
            <strong className="font-semibold text-[var(--text-primary)]">Optional analytics:</strong>{' '}
            Help us improve GamesToPlay with anonymous usage stats. No keystrokes or personal data are collected.{' '}
            <Link to="/privacy" className="font-medium text-[var(--accent)] underline underline-offset-2">
              Privacy Policy
            </Link>
            .
          </p>
        </div>

        <div className="flex shrink-0 items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => handleChoice(false)}
            className="min-h-[36px] rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--accent)]"
          >
            Decline
          </button>
          <button
            type="button"
            onClick={() => handleChoice(true)}
            className="min-h-[36px] rounded-lg bg-[var(--accent)] px-3.5 py-1.5 text-xs font-semibold text-[var(--accent-fg)] transition-opacity hover:opacity-90"
          >
            Accept Analytics
          </button>
        </div>
      </div>
    </aside>
  );
};
