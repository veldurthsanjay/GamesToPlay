import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Calendar, Gamepad2, Home, Trophy } from 'lucide-react';

/**
 * Compact mobile bottom navigation bar (4 tabs, 48px+ touch targets).
 * Strictly hidden on desktop (md:hidden) and on /games/* routes so it never crowds
 * touch canvases or causes accidental taps during gameplay.
 */
export const MobileBottomNav: React.FC = () => {
  const { pathname } = useLocation();

  if (pathname.startsWith('/games/')) {
    return null;
  }

  const tabs = [
    {
      label: 'Home',
      to: '/',
      icon: Home,
      active: pathname === '/',
    },
    {
      label: 'Games',
      to: '/games',
      icon: Gamepad2,
      active:
        pathname === '/games' ||
        pathname === '/all-games' ||
        pathname === '/random-game' ||
        (pathname.endsWith('-games') && pathname !== '/daily-games'),
    },
    {
      label: 'Daily',
      to: '/daily-games',
      icon: Calendar,
      active: pathname === '/daily-games',
    },
    {
      label: 'My Play',
      to: '/my-statistics',
      icon: Trophy,
      active:
        pathname === '/my-statistics' ||
        pathname === '/favourites' ||
        pathname === '/recently-played' ||
        pathname === '/settings',
    },
  ];

  return (
    <nav
      aria-label="Mobile quick navigation"
      className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 backdrop-blur-md md:hidden"
    >
      <div className="mx-auto grid h-14 max-w-lg grid-cols-4">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <Link
              key={tab.to}
              to={tab.to}
              className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
                tab.active
                  ? 'text-[var(--accent)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
              aria-current={tab.active ? 'page' : undefined}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              <span className="leading-none">{tab.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
};
