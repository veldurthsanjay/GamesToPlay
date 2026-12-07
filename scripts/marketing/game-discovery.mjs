import fs from 'node:fs';
import path from 'node:path';
import { loadPlatformData } from '../_load-data.mjs';

const ROOT = process.cwd();
const SITE_URL = 'https://gamestoplay.online';

/**
 * Loads all published, playable games from the authoritative TypeScript registry,
 * cross-checked against public/games-catalog.json and public/sitemap.xml.
 */
export async function discoverPlayableGames() {
  const { PUBLISHED_GAMES, getGamePath } = await loadPlatformData();

  const sitemapPath = path.join(ROOT, 'public', 'sitemap.xml');
  const sitemapXml = fs.existsSync(sitemapPath) ? fs.readFileSync(sitemapPath, 'utf8') : '';
  const sitemapUrls = new Set(
    [...sitemapXml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim())
  );

  const catalogPath = path.join(ROOT, 'public', 'games-catalog.json');
  const catalogJson = fs.existsSync(catalogPath)
    ? JSON.parse(fs.readFileSync(catalogPath, 'utf8'))
    : { games: [] };
  const catalogById = new Map((catalogJson.games || []).map((g) => [g.id, g]));

  const verifiedGames = [];
  const skipped = [];

  for (const game of PUBLISHED_GAMES) {
    const routePath = getGamePath(game);
    const canonicalUrl = `${SITE_URL}${routePath}`;
    const inSitemap = sitemapUrls.size === 0 || sitemapUrls.has(canonicalUrl);
    if (!game.published || !inSitemap) {
      skipped.push({ id: game.id, reason: !game.published ? 'unpublished' : 'missing_from_sitemap' });
      continue;
    }

    const catEntry = catalogById.get(game.id);
    verifiedGames.push({
      id: game.id,
      slug: game.slug,
      name: game.name,
      category: game.category,
      categoryLabel: game.categoryLabel,
      routePath,
      canonicalUrl,
      shortDescription: game.shortDescription,
      metaDescription: game.seo?.metaDescription || catEntry?.description || game.shortDescription,
      h1: game.seo?.h1 || game.name,
      howToPlay: game.howToPlay || [],
      desktopControls: game.desktopControls || '',
      mobileControls: game.mobileControls || '',
      supportedControls: game.supportedControls || [],
      difficultyLevel: game.difficultyLevel || 'medium',
      scoreUnit: game.scoreUnit || 'pts',
      estimatedSessionMinutes: game.estimatedSessionMinutes || 2,
      isTwoPlayer: Boolean(game.isTwoPlayer),
      isDailyChallenge: Boolean(game.isDailyChallenge),
      isOfflineCapable: Boolean(game.isOfflineCapable),
      isFeatured: Boolean(game.isFeatured),
      childDirected: Boolean(game.childDirected),
    });
  }

  return {
    totalPublished: PUBLISHED_GAMES.length,
    verifiedCount: verifiedGames.length,
    skipped,
    games: verifiedGames,
  };
}

/**
 * Selects the next un-repeated game for a given platform & content theme,
 * rotating cleanly through all verified games before repeating.
 */
export function selectGameForCampaign({ games, platform, contentType, historyEntries, excludeGameIds = new Set() }) {
  const recentForPlatform = historyEntries
    .filter((e) => e.platform === platform && e.status !== 'failed')
    .map((e) => e.gameId);

  const gameById = new Map(games.map((g) => [g.id, g]));
  const recentCategories = new Set(
    recentForPlatform
      .slice(-4)
      .map((id) => gameById.get(id)?.category)
      .filter(Boolean)
  );

  const recentSet = new Set(recentForPlatform);
  let pool = games.filter((g) => !recentSet.has(g.id) && !excludeGameIds.has(g.id));

  // If every game has already been posted on this platform, start a fresh rotation cycle
  // excluding only the most recent 25% of posts and same-run exclusions.
  if (pool.length === 0) {
    const recentTail = new Set(recentForPlatform.slice(-Math.min(30, Math.floor(games.length / 3))));
    pool = games.filter((g) => !recentTail.has(g.id) && !excludeGameIds.has(g.id));
  }
  if (pool.length === 0) {
    pool = games.filter((g) => !excludeGameIds.has(g.id));
  }
  if (pool.length === 0) {
    pool = games;
  }

  // Prefer categories that were NOT used in the last 4 campaigns on this platform (avoids repeating typing games)
  const categoryBalancedPool = pool.filter((g) => !recentCategories.has(g.category));
  const rotationPool = categoryBalancedPool.length > 0 ? categoryBalancedPool : pool;

  const themed = rotationPool.filter((g) => {
    switch (contentType) {
      case 'typing_speed_challenge':
        return g.category === 'typing' || g.category === 'speed';
      case 'brain_challenge':
        return g.category === 'brain' || g.category === 'math' || g.category === 'quiz';
      case 'puzzle_challenge':
        return g.category === 'puzzle' || g.category === 'word';
      case 'two_player_games':
        return g.isTwoPlayer || g.category === 'twoplayer';
      case 'daily_challenges':
        return g.isDailyChallenge;
      case 'high_score_challenge':
        return g.category === 'casual' || g.category === 'racing' || g.category === 'sports' || g.category === 'speed';
      case 'weekend_gaming':
        return g.category === 'racing' || g.category === 'sports' || g.category === 'casual' || g.isTwoPlayer;
      default:
        return true;
    }
  });

  const candidates = themed.length > 0 ? themed : pool;
  // Deterministic daily rotation index based on UTC day-of-year + platform offset
  const now = new Date();
  const dayOfYear = Math.floor((now - new Date(Date.UTC(now.getUTCFullYear(), 0, 0))) / 86_400_000);
  const platformOffset = platform === 'instagram' ? 0 : platform === 'facebook' ? 17 : 37;
  return candidates[(dayOfYear + platformOffset) % candidates.length];
}
