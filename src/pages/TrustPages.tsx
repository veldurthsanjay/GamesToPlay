import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Mail } from 'lucide-react';
import { ALL_LANDING_PAGES, OFFLINE_VERIFIED_GAME_IDS, PRIMARY_CATEGORIES, SITE_URL } from '../data/categories';
import { getGamesForLandingPage, PUBLISHED_GAMES } from '../data/game-registry';
import { useSeoMeta } from '../lib/seo/head';

const CONTACT_EMAIL =
  (import.meta.env.VITE_CONTACT_EMAIL as string | undefined) || 'hello@gamestoplay.online';

/* =========================================================================
 * 1. ABOUT PAGE (Consumer-Friendly, Entity-Clear & Factual)
 * ========================================================================= */
export const AboutPage: React.FC = () => {
  const aboutJsonLd = useMemo(
    () => ({
      '@type': 'AboutPage',
      name: 'About GamesToPlay',
      url: `${SITE_URL}/about`,
      description: `GamesToPlay (gamestoplay.online) is a free instant browser gaming platform offering ${PUBLISHED_GAMES.length} playable HTML5 games across ${ALL_LANDING_PAGES.length} curated collections with no downloads or registration.`,
      inLanguage: 'en',
      mainEntity: { '@id': `${SITE_URL}/#organization` },
      isPartOf: { '@id': `${SITE_URL}/#website` },
    }),
    []
  );

  useSeoMeta({
    title: 'About GamesToPlay - Free Instant Browser Games',
    description:
      'Learn about GamesToPlay: fast, free online typing, brain, casual, and word games with no downloads, no sign-ups, and privacy-first design.',
    canonicalPath: '/about',
    jsonLd: aboutJsonLd,
  });

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
        About GamesToPlay
      </h1>
      <p className="mt-3 text-base leading-relaxed text-[var(--text-secondary)]">
        GamesToPlay (<span className="font-mono text-sm">gamestoplay.online</span>) is a browser gaming platform built for quick, distraction-free play. Open any of our games and start immediately no accounts, no downloads, and no cluttered pop-ups.
      </p>

      <section className="mt-8 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
        <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
          Platform Facts at a Glance
        </h2>
        <dl className="mt-3 grid grid-cols-1 gap-x-6 gap-y-2.5 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs font-semibold text-[var(--text-muted)]">Official Website</dt>
            <dd className="font-mono text-[var(--text-primary)]">https://gamestoplay.online</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold text-[var(--text-muted)]">Playable Library</dt>
            <dd className="text-[var(--text-primary)]">
              Free browser games across {ALL_LANDING_PAGES.length} curated collections
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold text-[var(--text-muted)]">Cost &amp; Registration</dt>
            <dd className="text-[var(--text-primary)]">100% free · No downloads · No account required</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold text-[var(--text-muted)]">Supported Devices &amp; Controls</dt>
            <dd className="text-[var(--text-primary)]">Desktop, Chromebook, Tablet &amp; Mobile (Keyboard, Mouse, Touch)</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold text-[var(--text-muted)]">Offline Support</dt>
            <dd className="text-[var(--text-primary)]">
              {OFFLINE_VERIFIED_GAME_IDS.length} verified Service-Worker-cached games on{' '}
              <Link to="/offline-games" className="text-[var(--accent)] hover:underline">
                /offline-games
              </Link>
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold text-[var(--text-muted)]">Daily Challenges &amp; Stats</dt>
            <dd className="text-[var(--text-primary)]">
              Daily synchronized puzzles, streaks, personal bests &amp; local JSON progress backup
            </dd>
          </div>
        </dl>
      </section>

      <section className="mt-8 space-y-3">
        <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
          What Makes GamesToPlay Different
        </h2>
        <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-[var(--text-secondary)]">
          <li>
            <strong>Instant Play Anywhere:</strong> Every typing test, memory challenge, arcade classic, and word puzzle runs smoothly right in your browser on desktop, tablet, and mobile.
          </li>
          <li>
            <strong>Saved on Your Device:</strong> Your personal bests, play history, favourites, and daily streaks stay private on your device with simple{' '}
            <Link to="/settings" className="text-[var(--accent)] hover:underline">
              backup and restore progress
            </Link>{' '}
            controls.
          </li>
          <li>
            <strong>Accessible by Design:</strong> Games support keyboard and touch controls, dark and light themes, reduced-motion preferences, and clear visual cues that never rely on color alone.
          </li>
          <li>
            <strong>Honest &amp; Clutter-Free:</strong> We focus on playable quality rather than fake ratings, inflated player counts, or intrusive menus.
          </li>
        </ul>
      </section>

      <section className="mt-10 border-t border-[var(--border-subtle)] pt-7">
        <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
          Explore Our Categories
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {PRIMARY_CATEGORIES.map((cat) => {
            const count = getGamesForLandingPage(cat).length;
            return (
              <Link
                key={cat.id}
                to={`/${cat.slug}`}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 transition-colors hover:border-[var(--accent)]"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
                    {cat.name}
                  </h3>
                  <span className="font-mono text-xs tabular-nums text-[var(--accent)]">
                    {count} games
                  </span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {cat.intro}
                </p>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
};

/* =========================================================================
 * 2. CONTACT PAGE
 * ========================================================================= */
export const ContactPage: React.FC = () => {
  const contactJsonLd = useMemo(
    () => ({
      '@type': 'ContactPage',
      name: 'Contact GamesToPlay',
      url: `${SITE_URL}/contact`,
      description:
        'Contact GamesToPlay to report a game bug, accessibility barrier, or suggest a new browser game.',
      inLanguage: 'en',
      mainEntity: { '@id': `${SITE_URL}/#organization` },
      isPartOf: { '@id': `${SITE_URL}/#website` },
    }),
    []
  );

  useSeoMeta({
    title: 'Contact GamesToPlay - Bug Reports & Feedback',
    description:
      'Contact GamesToPlay to report a game bug, flag an accessibility barrier, share feedback, or suggest a new free HTML5 browser game for the catalog.',
    canonicalPath: '/contact',
    jsonLd: contactJsonLd,
  });

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
        Contact GamesToPlay
      </h1>
      <p className="mt-3 text-base leading-relaxed text-[var(--text-secondary)]">
        Found a bug in a game, noticed a keyboard or screen-reader issue, or have an idea for a new game? Reach out directly by email.
      </p>

      <div className="mt-6 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--bg-elevated)] text-[var(--accent)]">
            <Mail className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs text-[var(--text-muted)]">Direct Email</p>
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className="font-mono text-base font-semibold text-[var(--accent)] hover:underline"
            >
              {CONTACT_EMAIL}
            </a>
          </div>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-[var(--text-secondary)]">
          When reporting a bug, please include the game name, your browser and device type (desktop, tablet, or mobile), and the steps to reproduce the issue.
        </p>
      </div>
    </div>
  );
};

/* =========================================================================
 * 3. PRIVACY POLICY PAGE (Accurate Technical Disclosure Retained)
 * ========================================================================= */
export const PrivacyPage: React.FC = () => {
  useSeoMeta({
    title: 'Privacy Policy | GamesToPlay',
    description: 'Read the GamesToPlay privacy policy explaining browser storage, zero keystroke logging, and optional analytics/advertising disclosure.',
    canonicalPath: '/privacy',
  });

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
        Privacy Policy
      </h1>
      <p className="mt-2 font-mono text-xs text-[var(--text-muted)]">Last updated: November 27, 2026</p>

      <div className="mt-6 space-y-6 text-sm leading-relaxed text-[var(--text-secondary)]">
        <section>
          <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
            1. Device-Only Data Storage
          </h2>
          <p className="mt-2">
            GamesToPlay does not require user accounts or server-side profiles. Your game session history, personal best scores, daily challenge completions, saved boards, theme preference, sound setting, and favourite games are stored strictly inside your own browser using IndexedDB and localStorage. You can backup, restore, or permanently delete this data at any time in{' '}
            <Link to="/settings" className="text-[var(--accent)] hover:underline">
              Settings
            </Link>
            .
          </p>
        </section>

        <section>
          <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
            2. Zero Keystroke or Text Capture
          </h2>
          <p className="mt-2">
            Typing tests, coding typing challenges, keyboard tester events, and word game inputs are processed strictly in memory inside your browser tab. GamesToPlay never transmits individual keystrokes, typed text, or keyboard layouts to any server.
          </p>
        </section>

        <section>
          <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
            3. Optional Analytics &amp; Referral Attribution (Separate from Advertising)
          </h2>
          <p className="mt-2">
            Analytics tracking is disabled by default and is managed independently from advertising consent. Enabling optional analytics in Settings never authorizes or initializes advertising. When explicitly opted in on production builds, only aggregate, session-level events (such as landing pages, observable search or AI-assistant referral domains, game starts, game completions, and session duration) are sent with IP anonymization enabled and zero personal identifiers or typed input. Automated crawlers are excluded from analytics.
          </p>
        </section>

        <section>
          <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
            4. Advertising, Regional Consent (CMP) &amp; Child-Directed Protection
          </h2>
          <p className="mt-2">
            Display advertising (such as Google AdSense) is disabled by default until approved and configured. Where enabled in production, advertising requires separate advertising consent and integrates with a Google-certified Consent Management Platform (IAB TCF v2.2 / Google Funding Choices) in applicable regions (such as the EEA, UK, and Switzerland); advertising scripts do not initialize when required consent is unavailable. All advertising slots are placed well away from active gameplay areas, clearly labeled, hidden during fullscreen play, never initialized for automated crawlers, and completely suppressed on child-directed, family, drawing/coloring, math, and educational category and individual game pages.
          </p>
        </section>

        <section>
          <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
            5. Contact
          </h2>
          <p className="mt-2">
            For privacy questions, email{' '}
            <a href={`mailto:${CONTACT_EMAIL}`} className="text-[var(--accent)] hover:underline">
              {CONTACT_EMAIL}
            </a>
            .
          </p>
        </section>
      </div>
    </div>
  );
};

/* =========================================================================
 * 4. TERMS OF USE PAGE
 * ========================================================================= */
export const TermsPage: React.FC = () => {
  useSeoMeta({
    title: 'Terms of Use | GamesToPlay',
    description:
      'Read the GamesToPlay Terms of Use covering free browser gameplay, local device storage, intellectual property, and acceptable use on gamestoplay.online.',
    canonicalPath: '/terms',
  });

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
        Terms of Use
      </h1>
      <p className="mt-2 font-mono text-xs text-[var(--text-muted)]">Last updated: November 27, 2026</p>

      <div className="mt-6 space-y-6 text-sm leading-relaxed text-[var(--text-secondary)]">
        <section>
          <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
            1. Entertainment &amp; Practice Purpose
          </h2>
          <p className="mt-2">
            All games, typing speed tests, reflex benchmarks, and brain puzzles on GamesToPlay are provided free for personal entertainment and practice. Brain and memory games are casual puzzles and are not medical, diagnostic, or clinical cognitive tools.
          </p>
        </section>

        <section>
          <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
            2. Progress Saved on Your Device
          </h2>
          <p className="mt-2">
            GamesToPlay is provided “as is” without warranty of uninterrupted availability. Because scores and streaks are saved on your device, clearing browser site data will remove saved records unless you have created a progress backup in Settings.
          </p>
        </section>

        <section>
          <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
            3. Acceptable Use
          </h2>
          <p className="mt-2">
            You agree not to attempt to disrupt service availability, scrape pages aggressively, or redistribute site branding as your own.
          </p>
        </section>
      </div>
    </div>
  );
};

/* =========================================================================
 * 5. ACCESSIBILITY STATEMENT PAGE
 * ========================================================================= */
export const AccessibilityPage: React.FC = () => {
  useSeoMeta({
    title: 'Accessibility Statement | GamesToPlay',
    description:
      'Read the GamesToPlay Accessibility Statement covering keyboard navigation, WCAG color contrast, reduced-motion support, and non-color gameplay cues.',
    canonicalPath: '/accessibility',
  });

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
        Accessibility Statement
      </h1>
      <p className="mt-3 text-base leading-relaxed text-[var(--text-secondary)]">
        GamesToPlay aims to meet WCAG 2.1 AA accessibility standards across navigation, typography, and interactive gameplay.
      </p>

      <div className="mt-6 space-y-5 text-sm leading-relaxed text-[var(--text-secondary)]">
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong>Keyboard &amp; Touch Parity:</strong> Navigation, search (<kbd className="font-mono">Ctrl/Cmd+K</kbd>), and core games support full keyboard controls alongside accessible touch targets.
          </li>
          <li>
            <strong>Non-Color Visual Cues:</strong> Word Guessing, Typing Tests, Memory Cards, and Reaction Time pair color states with symbols, labels, or clear contrast differences so color is never the sole indicator.
          </li>
          <li>
            <strong>Dual Theme Contrast:</strong> Both Dark and Light themes are designed for crisp text contrast and visible focus indicators.
          </li>
          <li>
            <strong>Reduced Motion:</strong> Animations automatically respect the operating system <code className="font-mono text-xs">prefers-reduced-motion</code> setting.
          </li>
          <li>
            <strong>Audio Control:</strong> All sound effects can be muted globally from Settings or any game toolbar, and no game requires audio to play.
          </li>
        </ul>

        <p className="pt-2">
          If you encounter an accessibility barrier on any game or page, please email{' '}
          <a href={`mailto:${CONTACT_EMAIL}`} className="text-[var(--accent)] hover:underline">
            {CONTACT_EMAIL}
          </a>{' '}
          so we can address it promptly.
        </p>
      </div>
    </div>
  );
};
