import React, { Component, ErrorInfo, ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Check,
  ChevronRight,
  Download,
  Heart,
  Keyboard,
  Link2,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Share2,
  Shuffle,
  Trophy,
  Volume2,
  VolumeX,
  WifiOff,
  X,
} from 'lucide-react';
import {
  GameDefinition,
  getGameMetadataSummary,
  getGamePath,
  getRelatedGames,
  getRelevantLandingPagesForGame,
  PUBLISHED_GAMES,
} from '../../data/game-registry';
import { usePlatform } from '../../context/PlatformContext';
import { GameCard } from '../game-cards/GameCard';
import { AdSlot } from '../advertising/AdSlot';
import { PostGameSummaryModal } from './PostGameSummaryModal';
import { getCategoryTheme } from '../../lib/design/theme-tokens';
import {
  buildChallengeFriendUrl,
  buildShareCopy,
  buildTelegramShareUrl,
  buildWhatsAppShareUrl,
  copyLinkToClipboard,
  downloadScoreCardPng,
  parseIncomingChallenge,
  shareScoreOrCopy,
} from '../../lib/sharing/score-card';
import { trackEvent } from '../../lib/analytics/tracker';
import { saveBoardState } from '../../lib/storage/db';
import { isChildDirectedGame } from '../../lib/advertising/policy';

interface ErrorBoundaryProps {
  gameName: string;
  children: ReactNode;
}
interface ErrorBoundaryState {
  hasError: boolean;
}

class GameErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Handled gracefully by fallback UI
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-[300px] flex-col items-center justify-center p-6 text-center">
          <p className="font-display text-lg font-semibold text-[var(--text-primary)]">
            {this.props.gameName} encountered an unexpected state.
          </p>
          <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
            Click below to reset the game cleanly.
          </p>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false })}
            className="mt-4 rounded-lg bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)]"
          >
            Reload Game
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

interface GameShellProps {
  game: GameDefinition;
  children: ReactNode;
}

export const GameShell: React.FC<GameShellProps> = ({ game, children }) => {
  const {
    isFavourite,
    toggleFavourite,
    soundEnabled,
    toggleSound,
    getBestScore,
    markGamePlayed,
    nickname,
    lastCompletedSession,
    dismissCompletedSession,
  } = usePlatform();
  const location = useLocation();
  const arenaRef = useRef<HTMLDivElement>(null);
  const shareMenuRef = useRef<HTMLDivElement>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [shareMenuOpen, setShareMenuOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [restartKey, setRestartKey] = useState(0);
  const [dismissedChallenge, setDismissedChallenge] = useState(false);
  const hasTrackedStartRef = useRef(false);

  const fav = isFavourite(game.id);
  const best = getBestScore(game.id);
  const catTheme = getCategoryTheme(game.category);
  const relatedGames = getRelatedGames(game);
  const relevantCollections = getRelevantLandingPagesForGame(game, 5);
  const geo = getGameMetadataSummary(game);
  const childDirectedGame = isChildDirectedGame(game);
  const incomingChallenge = useMemo(
    () => parseIncomingChallenge(location.search, game.scoreUnit),
    [location.search, game.scoreUnit]
  );

  const suppressAutoSummary =
    game.id === 'click-speed-test' || game.id === 'tic-tac-toe';

  const activeSummary =
    lastCompletedSession &&
    lastCompletedSession.gameId === game.id &&
    !suppressAutoSummary
      ? lastCompletedSession
      : null;

  const nextRandomGame =
    PUBLISHED_GAMES.filter((g) => g.id !== game.id)[
      Math.abs(game.id.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0)) %
        (PUBLISHED_GAMES.length - 1)
    ] || PUBLISHED_GAMES[0];

  useEffect(() => {
    markGamePlayed(game.id);
    setRestartKey(0);
    setIsPaused(false);
    setShareMenuOpen(false);
    setDismissedChallenge(false);
    dismissCompletedSession();
    hasTrackedStartRef.current = false;
    trackEvent('game_view', { game_id: game.id, category: game.category });
  }, [game.id, game.category, markGamePlayed, dismissCompletedSession]);

  useEffect(() => {
    if (incomingChallenge) {
      trackEvent('challenge_link_opened', { game_id: game.id });
    }
  }, [game.id, incomingChallenge]);

  useEffect(() => {
    if (!shareMenuOpen) return;
    const onOutsideClick = (e: MouseEvent) => {
      if (shareMenuRef.current && !shareMenuRef.current.contains(e.target as Node)) {
        setShareMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutsideClick);
    return () => document.removeEventListener('mousedown', onOutsideClick);
  }, [shareMenuOpen]);

  const handleStageInteraction = () => {
    if (hasTrackedStartRef.current) return;
    hasTrackedStartRef.current = true;
    trackEvent('game_start', { game_id: game.id, category: game.category });
  };

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement && arenaRef.current) {
        await arenaRef.current.requestFullscreen();
      } else if (document.fullscreenElement) {
        await document.exitFullscreen();
      }
    } catch {
      // Fullscreen may be restricted in some embedded frames
    }
  };

  const shareOpts = {
    game,
    score: best?.score,
    unit: best?.unit || game.scoreUnit,
    mode: best?.mode,
    nickname,
  };
  const { text: shareText, url: shareUrl } = buildShareCopy(shareOpts);
  const challengeUrl = buildChallengeFriendUrl(shareOpts);

  const handleCopyLink = async () => {
    const ok = await copyLinkToClipboard(challengeUrl);
    if (ok) {
      setCopied(true);
      trackEvent('score_shared', { game_id: game.id, mode: 'copy-link' });
      setTimeout(() => setCopied(false), 2000);
    }
    setShareMenuOpen(false);
  };

  const handleNativeShare = async () => {
    const res = await shareScoreOrCopy(shareOpts);
    if (res !== 'cancelled') {
      setCopied(true);
      trackEvent('score_shared', { game_id: game.id, mode: res });
      setTimeout(() => setCopied(false), 2000);
    }
    setShareMenuOpen(false);
  };

  const handleDownloadCard = () => {
    const ok = downloadScoreCardPng(shareOpts);
    if (ok) {
      trackEvent('score_card_downloaded', { game_id: game.id });
    }
    setShareMenuOpen(false);
  };

  const handleResetGame = async () => {
    await saveBoardState(game.id, 1, null);
    dismissCompletedSession();
    setIsPaused(false);
    setRestartKey((k) => k + 1);
    trackEvent('game_restart', { game_id: game.id, category: game.category });
  };

  return (
    <div className="mx-auto max-w-[1280px] px-3 py-3 sm:px-5 sm:py-4 lg:px-8">
      {/* Incoming Friend Challenge Banner (client-side local score challenge, never alters canonical) */}
      {incomingChallenge && !dismissedChallenge && (
        <div
          role="region"
          aria-label="Friend score challenge"
          className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--accent)]/50 bg-[var(--accent)]/10 px-3.5 py-2.5 text-xs sm:text-sm"
        >
          <div className="flex items-center gap-2 text-[var(--text-primary)]">
            <Trophy className="h-4 w-4 shrink-0 text-[var(--accent)]" aria-hidden="true" />
            <span>
              <strong>{incomingChallenge.from}</strong> challenged you to beat{' '}
              <strong className="font-mono text-[var(--accent)]">
                {incomingChallenge.score} {incomingChallenge.unit}
              </strong>{' '}
              <span className="text-[var(--text-muted)]">(self-reported local score)</span>
            </span>
          </div>
          <button
            type="button"
            onClick={() => setDismissedChallenge(true)}
            aria-label="Dismiss friend challenge banner"
            className="rounded-md p-1 text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* 1. Compact Header Row: Breadcrumb + H1 + Essential Utility Controls */}
      <div className="mb-3 flex flex-col justify-between gap-2.5 md:flex-row md:items-center">
        <div className="min-w-0">
          <nav
            aria-label="Breadcrumb"
            className="mb-1 flex flex-wrap items-center gap-1 text-xs text-[var(--text-muted)]"
          >
            <Link to="/" className="hover:text-[var(--text-primary)]">
              Home
            </Link>
            <ChevronRight className="h-3 w-3 shrink-0" aria-hidden="true" />
            <Link to={`/${game.categorySlug}`} className="hover:text-[var(--text-primary)]">
              {game.categoryLabel}
            </Link>
            <ChevronRight className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span className="truncate text-[var(--text-secondary)]" aria-current="page">
              {game.name}
            </span>
          </nav>

          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h1 className="font-display text-xl font-bold tracking-tight text-[var(--text-primary)] sm:text-2xl">
              {game.seo.h1}
            </h1>
            {best && (
              <span className="font-mono text-xs font-semibold tabular-nums text-[var(--accent)]">
                Best: {best.score} {best.unit}
              </span>
            )}
            {game.offlineReady && (
              <Link
                to="/offline-games"
                className="inline-flex items-center gap-1 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--accent)]"
                title="Pre-cached for offline play"
              >
                <WifiOff className="h-3 w-3" aria-hidden="true" />
                <span>Offline Ready</span>
              </Link>
            )}
          </div>
        </div>

        {/* Consistent Compact Controls: Pause, Restart, Sound, Favourite, Share, Fullscreen */}
        <div className="flex shrink-0 flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setIsPaused((p) => !p)}
            className={`flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 text-xs font-medium transition-colors ${
              isPaused
                ? 'border-[var(--accent)] bg-[var(--accent)]/15 text-[var(--accent)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
            }`}
            aria-pressed={isPaused}
            aria-label={isPaused ? `Resume ${game.name}` : `Pause ${game.name}`}
            title={isPaused ? 'Resume' : 'Pause'}
          >
            {isPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">{isPaused ? 'Resume' : 'Pause'}</span>
          </button>

          <button
            type="button"
            onClick={handleResetGame}
            className="flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
            aria-label={`Restart ${game.name}`}
            title="Restart game"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Restart</span>
          </button>

          <button
            type="button"
            onClick={toggleSound}
            className="flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
            aria-label={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
            title={soundEnabled ? 'Mute sound' : 'Unmute sound'}
          >
            {soundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">{soundEnabled ? 'Sound' : 'Muted'}</span>
          </button>

          <button
            type="button"
            onClick={() => toggleFavourite(game.id)}
            aria-pressed={fav}
            className={`flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 text-xs font-medium transition-colors ${
              fav
                ? 'border-[var(--status-error)]/40 bg-[var(--status-error)]/10 text-[var(--status-error)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
            }`}
            aria-label={fav ? `Remove ${game.name} from favourites` : `Add ${game.name} to favourites`}
          >
            <Heart className="h-3.5 w-3.5" fill={fav ? 'currentColor' : 'none'} />
            <span className="hidden sm:inline">{fav ? 'Saved' : 'Favourite'}</span>
          </button>

          {/* Enhanced Share & Challenge Menu */}
          <div className="relative" ref={shareMenuRef}>
            <button
              type="button"
              onClick={() => setShareMenuOpen((o) => !o)}
              aria-expanded={shareMenuOpen}
              className="flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
              aria-label={`Share ${game.name}`}
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 text-[var(--status-success)]" />
              ) : (
                <Share2 className="h-3.5 w-3.5" />
              )}
              <span className="hidden sm:inline">{copied ? 'Copied' : 'Share'}</span>
            </button>

            {shareMenuOpen && (
              <div
                role="menu"
                className="absolute right-0 top-11 z-30 w-56 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-1.5 shadow-xl"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={handleCopyLink}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
                >
                  <Link2 className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
                  {best ? 'Copy Challenge Link' : 'Copy Game Link'}
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={handleDownloadCard}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
                >
                  <Download className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
                  Download PNG Score Card
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={handleNativeShare}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
                >
                  <Share2 className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
                  Native Share / Copy Text
                </button>
                <div className="my-1 border-t border-[var(--border-subtle)]" />
                <a
                  href={buildWhatsAppShareUrl(shareText, shareUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  role="menuitem"
                  onClick={() => {
                    trackEvent('score_shared', { game_id: game.id, mode: 'whatsapp' });
                    setShareMenuOpen(false);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                >
                  Share on WhatsApp
                </a>
                <a
                  href={buildTelegramShareUrl(shareText, shareUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  role="menuitem"
                  onClick={() => {
                    trackEvent('score_shared', { game_id: game.id, mode: 'telegram' });
                    setShareMenuOpen(false);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                >
                  Share on Telegram
                </a>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={toggleFullscreen}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
          >
            {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {/* Mobile physical keyboard advisory where relevant */}
      {game.keyboardRecommended && (
        <div className="mb-3 flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-secondary)] md:hidden">
          <Keyboard className="h-4 w-4 shrink-0 text-[var(--accent)]" aria-hidden="true" />
          <span>Physical keyboards give the best speed accuracy, though mobile touch typing works below.</span>
        </div>
      )}

      {/* 2. Maximum-Space Playable Game Stage */}
      <section
        ref={arenaRef}
        aria-label={`${game.name} playable area`}
        onPointerDown={handleStageInteraction}
        onKeyDown={handleStageInteraction}
        className={`relative overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] ${
          isFullscreen ? 'flex min-h-screen flex-col justify-center p-4 sm:p-6' : 'p-3 sm:p-5'
        }`}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[3px]"
          style={{ backgroundColor: catTheme.accent }}
        />

        <GameErrorBoundary key={`${game.id}-${restartKey}`} gameName={game.name}>
          {children}
        </GameErrorBoundary>

        {/* Non-destructive Focus Pause Curtain */}
        {isPaused && (
          <div
            role="dialog"
            aria-label={`${game.name} paused`}
            className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#0B1120]/90 p-6 text-center backdrop-blur-md"
          >
            <p className="font-display text-2xl font-bold text-white">Game Paused</p>
            <p className="mt-1 text-sm text-slate-300">
              Take a breather resume right where you left off or start fresh.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2.5">
              <button
                type="button"
                onClick={() => setIsPaused(false)}
                className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-2.5 text-sm font-bold text-[var(--accent-fg)]"
              >
                <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                Resume Game
              </button>
              <button
                type="button"
                onClick={handleResetGame}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-600 bg-slate-800 px-4 py-2.5 text-sm font-semibold text-white hover:border-[var(--accent)]"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Restart
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Standardized Post-Game Completion Modal */}
      {activeSummary && (
        <PostGameSummaryModal
          game={game}
          summary={activeSummary}
          onPlayAgain={handleResetGame}
          onClose={dismissCompletedSession}
        />
      )}

      {/* 3. Compact Related Games Visual Strip (Buffer Separating Gameplay from Any Ad Slot) */}
      {relatedGames.length > 0 && (
        <section className="mt-8 border-t border-[var(--border-subtle)] pt-6">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
              More Games Like This
            </h2>
            <Link
              to={`/${game.categorySlug}`}
              className="text-xs font-semibold text-[var(--accent)] hover:underline sm:text-sm"
            >
              More {game.categoryLabel}
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-3 min-[320px]:grid-cols-2 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
            {relatedGames.map((rg) => (
              <GameCard key={rg.id} game={rg} />
            ))}
          </div>

          {relevantCollections.length > 0 && (
            <nav
              aria-label="Related collections"
              className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1.5 text-xs text-[var(--text-muted)]"
            >
              <span className="font-semibold text-[var(--text-secondary)]">Explore collections:</span>
              <Link
                to={`/${game.categorySlug}`}
                className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
              >
                {game.categoryLabel}
              </Link>
              {relevantCollections.map((col) => (
                <Link
                  key={col.slug}
                  to={`/${col.slug}`}
                  className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
                >
                  {col.shortName}
                </Link>
              ))}
              {game.dailyEligible && (
                <Link
                  to="/daily-games"
                  className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
                >
                  Daily Challenges
                </Link>
              )}
            </nav>
          )}
        </section>
      )}

      {/* Policy-Compliant Ad Slot Separated Well Below Active Gameplay & Related Strip */}
      <AdSlot placement="game-below" childDirected={childDirectedGame} hidden={isFullscreen} />

      {/* 4. Instructions, Rules & SEO Supporting Content Below Gameplay */}
      <div className="mt-8 grid grid-cols-1 gap-8 border-t border-[var(--border-subtle)] pt-7 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section>
            <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
              About {game.name}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
              {game.seo.intro}
            </p>
          </section>

          <section>
            <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
              How to Play
            </h2>
            <ol className="mt-2.5 list-decimal space-y-1.5 pl-5 text-sm leading-relaxed text-[var(--text-secondary)]">
              {game.seo.howToPlay.map((step, idx) => (
                <li key={idx}>{step}</li>
              ))}
            </ol>
          </section>

          <section className="grid grid-cols-1 gap-5 border-t border-[var(--border-subtle)] pt-5 sm:grid-cols-2">
            <div>
              <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
                Desktop Controls
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                {game.seo.desktopControls}
              </p>
            </div>
            <div>
              <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
                Mobile &amp; Touch Controls
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                {game.seo.mobileControls}
              </p>
            </div>
          </section>

          <section className="border-t border-[var(--border-subtle)] pt-5">
            <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
              Rules &amp; Scoring
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">
              {game.seo.rulesAndScoring}
            </p>
          </section>

          <section className="border-t border-[var(--border-subtle)] pt-5">
            <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
              Tips &amp; Strategy
            </h2>
            <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-[var(--text-secondary)]">
              {game.seo.tips.map((tip, idx) => (
                <li key={idx}>{tip}</li>
              ))}
            </ul>
          </section>

          {game.seo.faqs && game.seo.faqs.length > 0 && (
            <section className="border-t border-[var(--border-subtle)] pt-5">
              <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
                Frequently Asked Questions
              </h2>
              <dl className="mt-3 space-y-3">
                {game.seo.faqs.map((faq, idx) => (
                  <div
                    key={idx}
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5"
                  >
                    <dt className="text-sm font-semibold text-[var(--text-primary)]">{faq.question}</dt>
                    <dd className="mt-1 text-sm leading-relaxed text-[var(--text-secondary)]">
                      {faq.answer}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          )}
        </div>

        {/* Compact Side Details Panel */}
        <aside className="space-y-5">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
            <h2 className="font-display text-sm font-bold text-[var(--text-primary)]">
              Game Details
            </h2>
            <dl className="mt-3 space-y-2.5 text-sm">
              <div className="flex justify-between gap-2 border-b border-[var(--border-subtle)] pb-2">
                <dt className="text-[var(--text-muted)]">Category</dt>
                <dd className="font-medium text-[var(--text-primary)]">
                  <Link to={`/${game.categorySlug}`} className="hover:text-[var(--accent)]">
                    {game.categoryLabel}
                  </Link>
                </dd>
              </div>
              <div className="flex justify-between gap-2 border-b border-[var(--border-subtle)] pb-2">
                <dt className="text-[var(--text-muted)]">Controls</dt>
                <dd className="text-right text-[var(--text-primary)]">
                  {game.supportedControls.join(' · ')}
                </dd>
              </div>
              <div className="flex justify-between gap-2 border-b border-[var(--border-subtle)] pb-2">
                <dt className="text-[var(--text-muted)]">Devices</dt>
                <dd className="text-right text-[var(--text-primary)]">
                  {game.supportedDevices.join(' · ')}
                </dd>
              </div>
              <div className="flex justify-between gap-2 border-b border-[var(--border-subtle)] pb-2">
                <dt className="text-[var(--text-muted)]">Players</dt>
                <dd className="text-right text-[var(--text-primary)]">
                  {geo.playerCountMax > 1 ? '1–2 Players (Local)' : '1 Player'}
                </dd>
              </div>
              <div className="flex justify-between gap-2 border-b border-[var(--border-subtle)] pb-2">
                <dt className="text-[var(--text-muted)]">Duration</dt>
                <dd className="text-right text-[var(--text-primary)]">{geo.estimatedDuration}</dd>
              </div>
              <div className="flex justify-between gap-2 border-b border-[var(--border-subtle)] pb-2">
                <dt className="text-[var(--text-muted)]">Difficulty</dt>
                <dd className="text-right text-[var(--text-primary)]">{geo.difficultyLabel}</dd>
              </div>
              <div className="flex justify-between gap-2 border-b border-[var(--border-subtle)] pb-2">
                <dt className="text-[var(--text-muted)]">Offline</dt>
                <dd className="text-right text-[var(--text-primary)]">
                  {game.offlineReady ? (
                    <Link to="/offline-games" className="text-[var(--accent)] hover:underline">
                      Verified Offline
                    </Link>
                  ) : (
                    'Online Browser'
                  )}
                </dd>
              </div>
              <div className="flex justify-between gap-2 border-b border-[var(--border-subtle)] pb-2">
                <dt className="text-[var(--text-muted)]">Modes</dt>
                <dd className="text-right text-[var(--text-primary)]">
                  {game.difficultyModes.length} available
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[var(--text-muted)]">Score</dt>
                <dd className="font-mono text-[var(--text-primary)]">{game.scoreUnit}</dd>
              </div>
            </dl>

            <div className="mt-4 border-t border-[var(--border-subtle)] pt-4 space-y-2">
              <Link
                to={getGamePath(nextRandomGame)}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-[var(--bg-elevated)] px-3.5 py-2.5 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:text-[var(--accent)]"
              >
                <Shuffle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">Try Next: {nextRandomGame.name}</span>
              </Link>
              <Link
                to="/random-game"
                className="flex w-full items-center justify-center rounded-lg border border-[var(--border-subtle)] px-3.5 py-2 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
              >
                Surprise Me (Random Game)
              </Link>
            </div>
          </div>

          <AdSlot placement="game-sidebar" childDirected={childDirectedGame} hidden={isFullscreen} />
        </aside>
      </div>
    </div>
  );
};
