import { GameDefinition, getGamePath } from '../../data/game-registry';
import { SITE_URL } from '../../data/categories';
import { getCategoryTheme } from '../design/theme-tokens';

export interface ScoreShareOptions {
  game: GameDefinition;
  score?: number;
  unit?: string;
  mode?: string;
  isNewBest?: boolean;
  isDaily?: boolean;
  nickname?: string;
}

export interface IncomingChallenge {
  score: number;
  unit: string;
  from: string;
  mode?: string;
}

/**
 * Builds canonical shareable URLs. Challenge parameters are read client-side only
 * and never modify canonical tags or indexable URLs.
 */
export function buildCanonicalGameUrl(game: GameDefinition): string {
  return `${SITE_URL}${getGamePath(game)}`;
}

export function buildChallengeFriendUrl(opts: ScoreShareOptions): string {
  const base = buildCanonicalGameUrl(opts.game);
  if (typeof opts.score !== 'number' || !Number.isFinite(opts.score) || opts.score <= 0) {
    return base;
  }
  const params = new URLSearchParams();
  params.set('challengeScore', String(Math.round(opts.score * 100) / 100));
  if (opts.unit) params.set('unit', opts.unit.slice(0, 12));
  if (opts.nickname && opts.nickname.trim()) {
    params.set('from', opts.nickname.trim().slice(0, 20));
  }
  if (opts.isDaily) params.set('daily', '1');
  return `${base}?${params.toString()}`;
}

/**
 * Safely parses an incoming friend challenge from URL query string.
 * Clearly treated as a self-reported local score challenge.
 */
export function parseIncomingChallenge(search: string, defaultUnit: string): IncomingChallenge | null {
  try {
    const params = new URLSearchParams(search);
    const rawScore = params.get('challengeScore');
    if (!rawScore) return null;
    const score = Number(rawScore);
    if (!Number.isFinite(score) || score <= 0 || score > 10_000_000) return null;
    const rawUnit = (params.get('unit') || defaultUnit).replace(/[^a-zA-Z0-9%/ -]/g, '').slice(0, 12);
    const rawFrom = (params.get('from') || 'A friend').replace(/[^a-zA-Z0-9 _.-]/g, '').slice(0, 20);
    return {
      score,
      unit: rawUnit || defaultUnit,
      from: rawFrom || 'A friend',
    };
  } catch {
    return null;
  }
}

export function buildShareCopy(opts: ScoreShareOptions): { text: string; url: string } {
  const url =
    typeof opts.score === 'number' && opts.score > 0
      ? buildChallengeFriendUrl(opts)
      : buildCanonicalGameUrl(opts.game);
  const unit = opts.unit || opts.game.scoreUnit;

  if (typeof opts.score === 'number' && opts.score > 0) {
    const dailyPrefix = opts.isDaily ? "Today's Daily Challenge " : '';
    const text = `${dailyPrefix}I scored ${opts.score} ${unit} in ${opts.game.name} on GamesToPlay (local score). Can you beat it?`;
    return { text, url };
  }

  return {
    text: `Play ${opts.game.name} free right in your browser on GamesToPlay no downloads or sign-up!`,
    url,
  };
}

export function buildWhatsAppShareUrl(text: string, url: string): string {
  return `https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`;
}

export function buildTelegramShareUrl(text: string, url: string): string {
  return `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`;
}

export async function shareScoreOrCopy(opts: ScoreShareOptions): Promise<'shared' | 'copied' | 'cancelled'> {
  const { text, url } = buildShareCopy(opts);
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      await navigator.share({ title: `${opts.game.name} GamesToPlay`, text, url });
      return 'shared';
    }
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      await navigator.clipboard.writeText(`${text} ${url}`);
      return 'copied';
    }
  } catch {
    return 'cancelled';
  }
  return 'cancelled';
}

export async function copyLinkToClipboard(url: string): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      await navigator.clipboard.writeText(url);
      return true;
    }
  } catch {
    // ignore
  }
  return false;
}

/**
 * Generates and downloads a crisp 1200×630 PNG score card entirely client-side
 * using HTML5 Canvas zero backend, zero paid image APIs.
 * Clearly marks the score as a local browser score.
 */
export function downloadScoreCardPng(opts: ScoreShareOptions): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 630;
    const ctx = canvas.getContext('2d');
    if (!ctx) return false;

    const theme = getCategoryTheme(opts.game.category);

    // Rich dark backdrop with category radial accent
    const bgGrad = ctx.createLinearGradient(0, 0, 1200, 630);
    bgGrad.addColorStop(0, '#0B1120');
    bgGrad.addColorStop(1, theme.bgTo);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 1200, 630);

    const glow = ctx.createRadialGradient(960, 130, 20, 960, 130, 420);
    glow.addColorStop(0, theme.accent + '44');
    glow.addColorStop(1, 'transparent');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 1200, 630);

    // Inner card frame
    ctx.fillStyle = 'rgba(21, 30, 47, 0.86)';
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(64, 58, 1072, 514, 28);
    ctx.fill();
    ctx.stroke();

    // Top brand header
    ctx.fillStyle = theme.accent;
    ctx.font = '700 26px system-ui, -apple-system, sans-serif';
    ctx.fillText('GamesToPlay.online', 112, 124);

    ctx.fillStyle = '#94A3B8';
    ctx.font = '500 22px system-ui, -apple-system, sans-serif';
    const tagText = opts.isDaily ? 'Daily Challenge · Local Score Card' : `${opts.game.categoryLabel} · Local Score Card`;
    ctx.fillText(tagText, 112, 160);

    // Game title
    ctx.fillStyle = '#F8FAFC';
    ctx.font = '800 58px system-ui, -apple-system, sans-serif';
    ctx.fillText(opts.game.name, 112, 248, 960);

    // Score block
    const unit = opts.unit || opts.game.scoreUnit;
    const scoreStr = typeof opts.score === 'number' ? `${opts.score} ${unit}` : 'Ready to Play';
    ctx.fillStyle = theme.accent;
    ctx.font = '800 92px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(scoreStr, 112, 376, 960);

    // Subtitle / personal best / player nickname
    const playerLabel = opts.nickname?.trim() ? `Player: ${opts.nickname.trim()}` : 'Local Browser Score';
    const metaParts = [
      playerLabel,
      opts.mode ? `Mode: ${opts.mode}` : null,
      opts.isNewBest ? 'New Personal Best' : null,
    ].filter(Boolean);
    ctx.fillStyle = '#CBD5E1';
    ctx.font = '600 26px system-ui, -apple-system, sans-serif';
    ctx.fillText(metaParts.join('  ·  '), 112, 444, 960);

    // Bottom CTA footer
    ctx.fillStyle = '#94A3B8';
    ctx.font = '500 22px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(buildCanonicalGameUrl(opts.game), 112, 524, 960);

    const link = document.createElement('a');
    link.download = `gamestoplay-${opts.game.slug}-score.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    return true;
  } catch {
    return false;
  }
}
