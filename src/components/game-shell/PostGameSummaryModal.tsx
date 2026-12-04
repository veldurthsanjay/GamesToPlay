import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  Check,
  Download,
  Heart,
  Link2,
  RotateCcw,
  Share2,
  Trophy,
  X,
} from 'lucide-react';
import { GameDefinition, getGamePath, getRelatedGames } from '../../data/game-registry';
import { CompletedSessionSummary, usePlatform } from '../../context/PlatformContext';
import {
  buildChallengeFriendUrl,
  buildShareCopy,
  buildTelegramShareUrl,
  buildWhatsAppShareUrl,
  copyLinkToClipboard,
  downloadScoreCardPng,
  shareScoreOrCopy,
} from '../../lib/sharing/score-card';
import { trackEvent } from '../../lib/analytics/tracker';

interface PostGameSummaryModalProps {
  game: GameDefinition;
  summary: CompletedSessionSummary;
  onPlayAgain: () => void;
  onClose: () => void;
}

/**
 * Standardized post-game completion modal shown after verified game completion.
 * Zero ads, zero misleading buttons displays score, personal best comparison,
 * anti-abuse XP breakdown, newly unlocked achievements, organic sharing options,
 * and instant Play Again / Next Game recommendations.
 */
export const PostGameSummaryModal: React.FC<PostGameSummaryModalProps> = ({
  game,
  summary,
  onPlayAgain,
  onClose,
}) => {
  const { isFavourite, toggleFavourite, nickname, progression, dailyMissions } = usePlatform();
  const [copiedLink, setCopiedLink] = useState(false);
  const [downloadedCard, setDownloadedCard] = useState(false);

  const fav = isFavourite(game.id);
  const nextGames = getRelatedGames(game).slice(0, 3);
  const completedMissionsCount = dailyMissions.filter((m) => m.completed).length;

  const shareOpts = {
    game,
    score: summary.score,
    unit: summary.unit,
    mode: summary.mode,
    isNewBest: summary.isNewBest,
    isDaily: summary.isDaily,
    nickname,
  };
  const { text: shareText, url: shareUrl } = buildShareCopy(shareOpts);
  const challengeUrl = buildChallengeFriendUrl(shareOpts);
  const whatsappHref = buildWhatsAppShareUrl(shareText, shareUrl);
  const telegramHref = buildTelegramShareUrl(shareText, shareUrl);

  const handleCopyChallenge = async () => {
    const ok = await copyLinkToClipboard(challengeUrl);
    if (ok) {
      setCopiedLink(true);
      trackEvent('score_shared', { game_id: game.id, mode: 'challenge-link' });
      setTimeout(() => setCopiedLink(false), 2200);
    }
  };

  const handleNativeShare = async () => {
    const res = await shareScoreOrCopy(shareOpts);
    if (res !== 'cancelled') {
      trackEvent('score_shared', { game_id: game.id, mode: res });
    }
  };

  const handleDownloadCard = () => {
    const ok = downloadScoreCardPng(shareOpts);
    if (ok) {
      setDownloadedCard(true);
      trackEvent('score_card_downloaded', { game_id: game.id, mode: summary.mode });
      setTimeout(() => setDownloadedCard(false), 2200);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#020617]/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="post-game-title"
    >
      <div className="animate-gtp-pop relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-5 shadow-2xl sm:p-6">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close round summary"
          className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>

        {/* Header */}
        <div className="pr-10">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
            {summary.isNewBest && (
              <span className="inline-flex items-center gap-1 rounded-md bg-[var(--accent)]/15 px-2 py-0.5 text-[var(--accent)]">
                <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
                New Personal Best
              </span>
            )}
            {summary.isDaily && (
              <span className="inline-flex items-center gap-1 rounded-md bg-[var(--status-success)]/15 px-2 py-0.5 text-[var(--status-success)]">
                Daily Complete
              </span>
            )}
            <span className="text-[var(--text-muted)]">{summary.mode}</span>
          </div>
          <h2 id="post-game-title" className="mt-1 font-display text-2xl font-bold text-[var(--text-primary)]">
            {game.name} Round Complete
          </h2>
        </div>

        {/* Primary Score Card */}
        <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] p-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Local Score
            </p>
            <p className="mt-0.5 font-mono text-2xl font-extrabold text-[var(--accent)] tabular-nums sm:text-3xl">
              {summary.score}{' '}
              <span className="text-sm font-semibold text-[var(--text-secondary)]">{summary.unit}</span>
            </p>
          </div>
          <div className="border-l border-[var(--border-subtle)] pl-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Session XP
            </p>
            <p className="mt-0.5 font-mono text-2xl font-extrabold text-[var(--text-primary)] tabular-nums sm:text-3xl">
              +{summary.reward.xpAwarded}{' '}
              <span className="text-xs font-semibold text-[var(--text-muted)]">
                (Lv.{progression.level})
              </span>
            </p>
          </div>
        </div>

        {/* XP Breakdown or Anti-Abuse Notice */}
        {summary.reward.breakdown.length > 0 ? (
          <div className="mt-3 flex flex-wrap gap-1.5 text-xs">
            {summary.reward.breakdown.map((item) => (
              <span
                key={item.label}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 text-[var(--text-secondary)]"
              >
                {item.label}: <strong className="font-mono text-[var(--accent)]">+{item.xp} XP</strong>
              </span>
            ))}
          </div>
        ) : summary.reward.suppressionReason ? (
          <p className="mt-2.5 text-xs text-[var(--text-muted)]">{summary.reward.suppressionReason}</p>
        ) : null}

        {/* Newly Unlocked Achievements */}
        {summary.newlyUnlockedAchievements.length > 0 && (
          <div className="mt-4 rounded-xl border border-[var(--accent)]/40 bg-[var(--accent)]/10 p-3">
            <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--accent)]">
              <Award className="h-4 w-4" aria-hidden="true" />
              Achievement Unlocked
            </p>
            <ul className="mt-1.5 space-y-1 text-sm text-[var(--text-primary)]">
              {summary.newlyUnlockedAchievements.map((ach) => (
                <li key={ach.id}>
                  <strong>{ach.title}</strong>{' '}
                  <span className="text-xs text-[var(--text-secondary)]">{ach.description}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Daily Missions Status */}
        <div className="mt-3 flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] px-3.5 py-2.5 text-xs">
          <span className="flex items-center gap-1.5 text-[var(--text-secondary)]">
            Daily Missions: <strong className="text-[var(--text-primary)]">{completedMissionsCount}/{dailyMissions.length}</strong>
          </span>
          <Link
            to="/daily-games"
            onClick={onClose}
            className="font-semibold text-[var(--accent)] hover:underline"
          >
            View Missions →
          </Link>
        </div>

        {/* Primary Action Buttons */}
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onPlayAgain}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-bold text-[var(--accent-fg)] transition-opacity hover:opacity-90"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Play Again
          </button>
          <button
            type="button"
            onClick={() => toggleFavourite(game.id)}
            className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-sm font-semibold transition-colors ${
              fav
                ? 'border-rose-500/40 bg-rose-500/15 text-rose-400'
                : 'border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:border-[var(--accent)]'
            }`}
          >
            <Heart className={`h-4 w-4 ${fav ? 'fill-current' : ''}`} aria-hidden="true" />
            {fav ? 'Saved' : 'Favourite'}
          </button>
        </div>

        {/* Organic Social & Friend Challenge Sharing */}
        <div className="mt-4 border-t border-[var(--border-subtle)] pt-4">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Challenge a Friend (Local Score Link)
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleCopyChallenge}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)]"
            >
              {copiedLink ? (
                <Check className="h-3.5 w-3.5 text-[var(--status-success)]" aria-hidden="true" />
              ) : (
                <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {copiedLink ? 'Link Copied' : 'Copy Challenge Link'}
            </button>

            <button
              type="button"
              onClick={handleDownloadCard}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)]"
            >
              {downloadedCard ? (
                <Check className="h-3.5 w-3.5 text-[var(--status-success)]" aria-hidden="true" />
              ) : (
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {downloadedCard ? 'PNG Saved' : 'Score Card PNG'}
            </button>

            <button
              type="button"
              onClick={handleNativeShare}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)]"
            >
              <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
              Share
            </button>

            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackEvent('score_shared', { game_id: game.id, mode: 'whatsapp' })}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)]"
            >
              WhatsApp
            </a>

            <a
              href={telegramHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackEvent('score_shared', { game_id: game.id, mode: 'telegram' })}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)]"
            >
              Telegram
            </a>
          </div>
        </div>

        {/* Next Recommended Games */}
        {nextGames.length > 0 && (
          <div className="mt-4 border-t border-[var(--border-subtle)] pt-4">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Try Another Game Next
            </p>
            <div className="grid grid-cols-3 gap-2">
              {nextGames.map((next) => (
                <Link
                  key={next.id}
                  to={getGamePath(next)}
                  onClick={() => {
                    trackEvent('recommendation_click', { game_id: next.id, mode: 'post-game' });
                    onClose();
                  }}
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-main)] p-2 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
                >
                  <span className="line-clamp-1">{next.name}</span>
                  <span className="mt-0.5 block text-[10px] font-normal text-[var(--text-muted)]">
                    {next.categoryLabel}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
