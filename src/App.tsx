import React, { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation, useParams } from 'react-router-dom';
import { PlatformProvider } from './context/PlatformContext';
import { Header } from './components/layout/Header';
import { Footer } from './components/layout/Footer';
import { MobileBottomNav } from './components/layout/MobileBottomNav';
import { SearchModal } from './components/discovery/SearchModal';
import { AnalyticsConsentBanner } from './components/consent/AnalyticsConsentBanner';
import { trackPageView } from './lib/analytics/tracker';
import { ALL_LANDING_PAGES, LEGACY_CATEGORY_REDIRECTS } from './data/categories';
import { getGameBySlug, getGamePath } from './data/game-registry';
import { HomePage } from './pages/HomePage';
import { CategoryPage } from './pages/CategoryPage';
import { GamePage } from './pages/GamePage';
import { DailyChallengesPage } from './pages/DailyChallengesPage';
import { RandomGamePage } from './pages/RandomGamePage';
import {
  FavouritesPage,
  MyStatisticsPage,
  RecentlyPlayedPage,
  SettingsPage,
} from './pages/UserUtilityPages';
import {
  AboutPage,
  AccessibilityPage,
  ContactPage,
  PrivacyPage,
  TermsPage,
} from './pages/TrustPages';
import { NotFoundPage } from './pages/NotFoundPage';

const ScrollToTop: React.FC = () => {
  const { pathname, search } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    trackPageView(`${pathname}${search}`);
  }, [pathname, search]);
  return null;
};

/**
 * Preserves backwards compatibility for legacy root-level game URLs (e.g. /2048 -> /games/2048)
 * while cleanly rendering NotFoundPage for unknown slugs.
 */
const LegacyGameOrNotFound: React.FC = () => {
  const { legacySlug } = useParams<{ legacySlug: string }>();
  const location = useLocation();
  if (legacySlug) {
    const game = getGameBySlug(legacySlug);
    if (game && game.published) {
      return <Navigate to={`${getGamePath(game)}${location.search}`} replace />;
    }
  }
  return <NotFoundPage />;
};

const AppShell: React.FC = () => {
  const { pathname } = useLocation();
  const isGameRoute = pathname.startsWith('/games/');

  return (
    <div
      className={`flex min-h-screen flex-col bg-[var(--bg-main)] text-[var(--text-primary)] ${
        isGameRoute ? '' : 'pb-14 md:pb-0'
      }`}
    >
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-[var(--accent)] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-[var(--accent-fg)]"
      >
        Skip to main content
      </a>

      <Header />
      <SearchModal />

      <main id="main-content" className="flex-1">
        <Routes>
          <Route path="/" element={<HomePage />} />

          {/* Canonical Individual Game Pages (/games/[game-slug]) */}
          <Route path="/games/:gameSlug" element={<GamePage />} />

          {/* Dedicated Daily & Random Discovery Hubs */}
          <Route path="/daily-games" element={<DailyChallengesPage />} />
          <Route path="/random-game" element={<RandomGamePage />} />

          {/* All Primary, Category, Intent, Audience, Device & Seasonal Landing Pages */}
          {ALL_LANDING_PAGES.map((cat) => (
            <Route
              key={cat.id}
              path={`/${cat.slug}`}
              element={<CategoryPage category={cat} />}
            />
          ))}

          {/* Legacy Category Redirects */}
          {Object.entries(LEGACY_CATEGORY_REDIRECTS).map(([oldSlug, target]) => (
            <Route
              key={oldSlug}
              path={`/${oldSlug}`}
              element={<Navigate to={target} replace />}
            />
          ))}
          <Route path="/privacy-policy" element={<Navigate to="/privacy" replace />} />

          {/* User Utility Pages (noindex, nofollow) */}
          <Route path="/favourites" element={<FavouritesPage />} />
          <Route path="/recently-played" element={<RecentlyPlayedPage />} />
          <Route path="/my-statistics" element={<MyStatisticsPage />} />
          <Route path="/settings" element={<SettingsPage />} />

          {/* Trust & Legal Pages */}
          <Route path="/about" element={<AboutPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="/terms" element={<TermsPage />} />
          <Route path="/accessibility" element={<AccessibilityPage />} />

          {/* Legacy Root-Level Game URLs -> Canonical /games/[slug] Redirect, else 404 */}
          <Route path="/:legacySlug" element={<LegacyGameOrNotFound />} />

          {/* Fallback 404 */}
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>

      <Footer />
      <MobileBottomNav />
      <AnalyticsConsentBanner />
    </div>
  );
};

export function App() {
  return (
    <BrowserRouter>
      <PlatformProvider>
        <ScrollToTop />
        <AppShell />
      </PlatformProvider>
    </BrowserRouter>
  );
}

export default App;
