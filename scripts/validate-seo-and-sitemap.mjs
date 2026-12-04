import fs from 'node:fs';
import path from 'node:path';
import { loadPlatformData } from './_load-data.mjs';

const ROOT = process.cwd();
const SITE_URL = (process.env.VITE_SITE_URL || 'https://gamestoplay.online').replace(/\/+$/, '');

const data = await loadPlatformData();
const {
  PUBLISHED_GAMES,
  getGamePath,
  getGameById,
  getGamesForLandingPage,
  getGameMetadataSummary,
  ALL_LANDING_PAGES,
  PRIMARY_CATEGORIES,
  CONSOLIDATED_REDIRECTS,
  OFFLINE_VERIFIED_GAME_IDS,
  KEYWORD_REGISTRY,
  getKeywordStats,
  isChildDirectedCategory,
  isChildDirectedGame,
  isValidPublisherId,
  normalizeAdsTxtPublisherId,
} = data;

const errors = [];

// 1. Validate game count, loader coverage, canonical category slugs, and metadata uniqueness
if (PUBLISHED_GAMES.length < 100) {
  errors.push(`Expected at least 100 published games, found ${PUBLISHED_GAMES.length}.`);
}

const loaderSource = fs.readFileSync(path.join(ROOT, 'src/games/loader.ts'), 'utf8');
const loaderKeys = new Set([...loaderSource.matchAll(/^\s*'([^']+)'\s*:/gm)].map((m) => m[1]));

const gameIdSet = new Set();
const gameSlugSet = new Set();
const gameTitleSet = new Set();
const catSlugSet = new Set(ALL_LANDING_PAGES.map((c) => c.slug));

for (const g of PUBLISHED_GAMES) {
  if (gameIdSet.has(g.id)) errors.push(`Duplicate game id: ${g.id}`);
  gameIdSet.add(g.id);

  if (gameSlugSet.has(g.slug)) errors.push(`Duplicate game slug: ${g.slug}`);
  gameSlugSet.add(g.slug);

  if (!loaderKeys.has(g.id)) {
    errors.push(`Published game "${g.id}" is missing from src/games/loader.ts!`);
  }

  if (!catSlugSet.has(g.categorySlug)) {
    errors.push(`Game "${g.id}" has non-canonical categorySlug "/${g.categorySlug}".`);
  }
  if (CONSOLIDATED_REDIRECTS[g.categorySlug]) {
    errors.push(`Game "${g.id}" categorySlug "/${g.categorySlug}" points to a 301 redirect!`);
  }

  if (!g.seo?.title || g.seo.title.length < 10) {
    errors.push(`Game "${g.id}" has missing or too-short SEO title.`);
  }
  if (gameTitleSet.has(g.seo.title)) {
    errors.push(`Duplicate game SEO title: "${g.seo.title}" (${g.id})`);
  }
  gameTitleSet.add(g.seo.title);

  if (!g.seo?.metaDescription || g.seo.metaDescription.length < 40) {
    errors.push(`Game "${g.id}" has missing or too-short meta description.`);
  }
  if (!g.seo?.h1) {
    errors.push(`Game "${g.id}" is missing H1.`);
  }
  if (!g.seo?.howToPlay || g.seo.howToPlay.length < 2) {
    errors.push(`Game "${g.id}" must include at least 2 howToPlay steps.`);
  }
  if (!g.supportedControls || g.supportedControls.length === 0) {
    errors.push(`Game "${g.id}" is missing supportedControls.`);
  }
  if (!g.supportedDevices || g.supportedDevices.length === 0) {
    errors.push(`Game "${g.id}" is missing supportedDevices.`);
  }

  // Truthfulness audit: reject unverified performance claims or false offline claims
  const unverifiedPerfRe = /\b(60\s*fps|120\s*fps|zero[- ]latency|zero[- ]lag)\b/i;
  const gameTextFields = [
    g.shortDescription,
    g.seo?.title,
    g.seo?.metaDescription,
    g.seo?.intro,
    ...(g.seo?.faqs || []).flatMap((f) => [f.question, f.answer]),
  ].filter(Boolean);
  for (const text of gameTextFields) {
    if (unverifiedPerfRe.test(text)) {
      errors.push(`Game "${g.id}" contains unverified performance claim: "${text.slice(0, 80)}..."`);
    }
  }
  if (!g.offlineReady) {
    const falseOfflineRe = /\b(playable offline|works? offline|offline (mode|play|ready|dino))\b/i;
    for (const text of gameTextFields) {
      if (falseOfflineRe.test(text)) {
        errors.push(`Non-offline game "${g.id}" makes an unverified offline claim: "${text.slice(0, 80)}..."`);
      }
    }
  }
}

for (const g of PUBLISHED_GAMES) {
  for (const relId of g.relatedGameIds || []) {
    if (!gameIdSet.has(relId)) {
      errors.push(`Game "${g.id}" references unknown relatedGameId "${relId}".`);
    }
  }
}

// 2. Validate landing pages: uniqueness, non-thin (>= 4 games), tips, FAQs, related slugs
const seenCatSlugs = new Set();
const catTitleSet = new Set();
const catDescSet = new Set();
const catH1Set = new Set();
const landingGameSets = new Map();

for (const cat of ALL_LANDING_PAGES) {
  if (seenCatSlugs.has(cat.slug)) errors.push(`Duplicate landing page slug: ${cat.slug}`);
  seenCatSlugs.add(cat.slug);

  if (CONSOLIDATED_REDIRECTS[cat.slug]) {
    errors.push(`Landing page "/${cat.slug}" collides with a CONSOLIDATED_REDIRECTS entry!`);
  }

  if (catTitleSet.has(cat.seoTitle)) {
    errors.push(`Duplicate landing page title: "${cat.seoTitle}" (${cat.slug})`);
  }
  catTitleSet.add(cat.seoTitle);

  if (catDescSet.has(cat.metaDescription)) {
    errors.push(`Duplicate landing page metaDescription on "/${cat.slug}"`);
  }
  catDescSet.add(cat.metaDescription);

  if (catH1Set.has(cat.h1)) {
    errors.push(`Duplicate landing page H1: "${cat.h1}" (${cat.slug})`);
  }
  catH1Set.add(cat.h1);

  const games = getGamesForLandingPage(cat);
  landingGameSets.set(cat.slug, new Set(games.map((g) => g.id)));

  if (games.length < 4) {
    errors.push(`Thin landing page "/${cat.slug}" has only ${games.length} games (minimum 4 required).`);
  }

  if (!cat.guidanceTips || cat.guidanceTips.length < 2) {
    errors.push(`Landing page "/${cat.slug}" must include at least 2 guidanceTips.`);
  }

  if (!cat.faqs || cat.faqs.length < 2) {
    errors.push(`Landing page "/${cat.slug}" must include at least 2 FAQs.`);
  }

  for (const recId of cat.recommendedGameIds || []) {
    if (!gameIdSet.has(recId)) {
      errors.push(`Landing page "/${cat.slug}" references unknown recommendedGameId "${recId}".`);
    }
  }

  const landingTextFields = [
    cat.h1,
    cat.seoTitle,
    cat.metaDescription,
    cat.intro,
    cat.supportingContent,
    ...(cat.faqs || []).flatMap((f) => [f.question, f.answer]),
  ].filter(Boolean);
  const unverifiedLandingRe = /\b(60\s*fps|120\s*fps|zero[- ]latency|zero[- ]lag|most popular)\b/i;
  for (const text of landingTextFields) {
    if (unverifiedLandingRe.test(text)) {
      errors.push(`Landing page "/${cat.slug}" contains unverified claim: "${text.slice(0, 80)}..."`);
    }
  }
}

// 3. Anti-Cannibalization Pairwise Jaccard Audit (all non-catalogue indexable hubs must be < 0.55)
const indexableLandingPages = ALL_LANDING_PAGES.filter(
  (c) => c.indexable !== false && !c.canonicalTarget
);
const nonCatalogueHubs = indexableLandingPages.filter((c) => c.slug !== 'games');
const jaccardPairs = [];
const JACCARD_LIMIT = 0.55;

for (let i = 0; i < nonCatalogueHubs.length; i++) {
  for (let j = i + 1; j < nonCatalogueHubs.length; j++) {
    const a = nonCatalogueHubs[i];
    const b = nonCatalogueHubs[j];
    const setA = landingGameSets.get(a.slug);
    const setB = landingGameSets.get(b.slug);
    let intersection = 0;
    for (const id of setA) {
      if (setB.has(id)) intersection++;
    }
    const union = setA.size + setB.size - intersection;
    const jaccard = union > 0 ? intersection / union : 0;
    jaccardPairs.push({ a: a.slug, b: b.slug, jaccard, intersection, sizeA: setA.size, sizeB: setB.size });
    if (jaccard >= JACCARD_LIMIT) {
      errors.push(
        `Excessive collection overlap (Jaccard ${jaccard.toFixed(3)} >= ${JACCARD_LIMIT}): "/${a.slug}" (${setA.size}) <-> "/${b.slug}" (${setB.size}) share ${intersection} games.`
      );
    }
  }
}

jaccardPairs.sort((x, y) => y.jaccard - x.jaccard);
const maxJaccard = jaccardPairs.length > 0 ? jaccardPairs[0] : null;

// 4. Verify Offline Games truthfulness
const offlineHub = ALL_LANDING_PAGES.find((c) => c.slug === 'offline-games');
if (!offlineHub) {
  errors.push('Missing canonical /offline-games landing page.');
} else {
  const offlineGames = getGamesForLandingPage(offlineHub);
  const verifiedSet = new Set(OFFLINE_VERIFIED_GAME_IDS);
  if (offlineGames.length !== verifiedSet.size) {
    errors.push(
      `/offline-games displays ${offlineGames.length} games, expected exact ${verifiedSet.size} verified offline games.`
    );
  }
  for (const g of offlineGames) {
    if (!g.offlineReady || !verifiedSet.has(g.id)) {
      errors.push(`/offline-games includes unverified game "${g.id}".`);
    }
  }
}

const reservedPublicSlugs = new Set([
  'daily-games',
  'random-game',
  'about',
  'contact',
  'privacy',
  'terms',
  'accessibility',
]);
const noindexUtilitySlugs = ['favourites', 'recently-played', 'my-statistics', 'settings'];

for (const cat of ALL_LANDING_PAGES) {
  for (const rel of cat.relatedSlugs || []) {
    if (!catSlugSet.has(rel) && !reservedPublicSlugs.has(rel)) {
      errors.push(`Landing page "/${cat.slug}" references unknown or redirected relatedSlug "${rel}".`);
    }
  }
}

for (const [oldSlug, target] of Object.entries(CONSOLIDATED_REDIRECTS)) {
  const targetSlug = target.replace(/^\//, '');
  if (!catSlugSet.has(targetSlug) && !reservedPublicSlugs.has(targetSlug)) {
    errors.push(`CONSOLIDATED_REDIRECTS["${oldSlug}"] targets unknown page "${target}".`);
  }
}

for (const s of [...reservedPublicSlugs, ...noindexUtilitySlugs]) {
  if (catSlugSet.has(s)) {
    errors.push(`Reserved route "${s}" collides with a landing page slug.`);
  }
}

// 5. Validate Keyword Registry (>= 1,000 keywords, 0 cannibalization, 100% valid canonical targets)
const kwStats = getKeywordStats();
if (kwStats.totalKeywords < 1000) {
  errors.push(`Expected at least 1,000 keywords, found ${kwStats.totalKeywords}.`);
}
const kwSeen = new Set();
let duplicateKeywords = 0;
for (const entry of KEYWORD_REGISTRY) {
  const k = entry.keyword.trim().toLowerCase();
  if (kwSeen.has(k)) duplicateKeywords++;
  kwSeen.add(k);
}
if (duplicateKeywords > 0) {
  errors.push(`Found ${duplicateKeywords} duplicate/cannibalized keywords in keyword-registry.ts.`);
}

const validCanonicalPaths = new Set([
  '/',
  '/daily-games',
  '/random-game',
  ...indexableLandingPages.map((c) => `/${c.slug}`),
  ...PUBLISHED_GAMES.map((g) => getGamePath(g)),
]);

for (const entry of KEYWORD_REGISTRY) {
  if (!validCanonicalPaths.has(entry.canonicalUrl)) {
    errors.push(`Keyword "${entry.keyword}" maps to non-canonical or unknown URL "${entry.canonicalUrl}".`);
  }
}

if (errors.length > 0) {
  console.error('SEO & Registry Validation FAILED:');
  for (const err of errors.slice(0, 40)) console.error(' -', err);
  if (errors.length > 40) console.error(` ...and ${errors.length - 40} more errors.`);
  process.exit(1);
}

// 6. Generate public/sitemap.xml (strictly indexable canonical URLs only)
const today = '2026-11-30';
const trustSlugs = ['about', 'contact', 'privacy', 'terms', 'accessibility'];

const urls = [
  { loc: `${SITE_URL}/`, lastmod: today, changefreq: 'daily', priority: '1.0' },
  { loc: `${SITE_URL}/daily-games`, lastmod: today, changefreq: 'daily', priority: '0.9' },
  { loc: `${SITE_URL}/random-game`, lastmod: today, changefreq: 'weekly', priority: '0.8' },
  ...indexableLandingPages.map((cat) => ({
    loc: `${SITE_URL}/${cat.slug}`,
    lastmod: today,
    changefreq: 'weekly',
    priority: cat.group === 'primary' || cat.group === 'category' ? '0.9' : '0.8',
  })),
  ...PUBLISHED_GAMES.filter((g) => g.published && g.indexable).map((g) => ({
    loc: `${SITE_URL}${getGamePath(g)}`,
    lastmod: g.updatedAt || today,
    changefreq: 'monthly',
    priority: g.featured ? '0.85' : '0.8',
  })),
  ...trustSlugs.map((slug) => ({
    loc: `${SITE_URL}/${slug}`,
    lastmod: today,
    changefreq: 'yearly',
    priority: '0.4',
  })),
];

const xmlLines = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...urls.map(
    (u) =>
      `  <url>\n    <loc>${u.loc}</loc>\n    <lastmod>${u.lastmod}</lastmod>\n    <changefreq>${u.changefreq}</changefreq>\n    <priority>${u.priority}</priority>\n  </url>`
  ),
  '</urlset>',
  '',
];

fs.writeFileSync(path.join(ROOT, 'public/sitemap.xml'), xmlLines.join('\n'), 'utf8');

// 7. Generate public/robots.txt (Verified Search Indexers vs User Fetchers vs Training Crawlers)
const privateDisallows = [
  'Disallow: /favourites',
  'Disallow: /recently-played',
  'Disallow: /my-statistics',
  'Disallow: /settings',
];

const buildAllowedCrawlerBlock = (agents, comment) => [
  `# ${comment}`,
  ...agents.map((agent) => `User-agent: ${agent}`),
  'Allow: /',
  ...privateDisallows,
  '',
];

const robotsTxt = [
  '# GamesToPlay (https://gamestoplay.online) — Search & AI Discovery Policy',
  '# Public games, categories, sitemap, llms.txt, and games-catalog.json are open to verified',
  '# search indexers and user-triggered retrieval fetchers. Private device-only utility routes',
  '# (/favourites, /recently-played, /my-statistics, /settings) remain disallowed everywhere.',
  '',
  ...buildAllowedCrawlerBlock(
    [
      'Googlebot', // Google Search, Google AI Overviews, Google AI Mode
      'Bingbot', // Microsoft Bing, Microsoft Copilot, DuckDuckGo/Yahoo organic
      'OAI-SearchBot', // OpenAI ChatGPT Search index
      'PerplexityBot', // Perplexity AI Search index
      'Claude-SearchBot', // Anthropic Claude Search index
      'DuckDuckBot', // DuckDuckGo Search
      'DuckAssistBot', // DuckDuckGo Duck.ai / DuckAssist answers
      'Bravebot', // Brave Search & Brave Search AI
      'YouBot', // You.com AI Search
      'Applebot', // Apple Search / Siri / Spotlight
    ],
    'Verified Traditional & AI-Powered Search Indexers'
  ),
  ...buildAllowedCrawlerBlock(
    [
      'ChatGPT-User', // OpenAI real-time user-requested fetches
      'Perplexity-User', // Perplexity real-time user-requested fetches
      'Claude-User', // Anthropic real-time user-requested fetches
    ],
    'Verified User-Triggered Real-Time Retrieval Fetchers'
  ),
  ...buildAllowedCrawlerBlock(
    [
      'Google-Extended', // Governs Gemini Apps grounding & training separately from Googlebot
    ],
    'Google Gemini Grounding Token (separate from Googlebot / AI Overviews)'
  ),
  '# Foundation-Model Training-Only Crawlers',
  '# Disallowing pure training scrapers does NOT affect search indexing or citations in',
  '# ChatGPT Search (OAI-SearchBot), Claude Search (Claude-SearchBot), or Google Search (Googlebot).',
  'User-agent: GPTBot',
  'User-agent: ClaudeBot',
  'User-agent: CCBot',
  'Disallow: /',
  '',
  '# Default policy for all other legitimate crawlers (e.g. regional search engines)',
  'User-agent: *',
  'Allow: /',
  ...privateDisallows,
  '',
  `Sitemap: ${SITE_URL}/sitemap.xml`,
  '',
].join('\n');

fs.writeFileSync(path.join(ROOT, 'public/robots.txt'), robotsTxt, 'utf8');

// 8. Generate public/_redirects (301 consolidation & legacy redirects without masking 404s)
const redirectLines = [
  '# Consolidated overlapping/thin/seasonal landing pages & legacy redirects (301 Permanent)',
  ...Object.entries(CONSOLIDATED_REDIRECTS).map(([oldSlug, target]) => `/${oldSlug} ${target} 301`),
  '/privacy-policy /privacy 301',
  '',
  '# Legacy root-level game URL redirects -> canonical /games/[slug]',
  ...PUBLISHED_GAMES.filter((g) => !catSlugSet.has(g.slug) && !reservedPublicSlugs.has(g.slug)).map(
    (g) => `/${g.slug} ${getGamePath(g)} 301`
  ),
  '',
];

fs.writeFileSync(path.join(ROOT, 'public/_redirects'), redirectLines.join('\n'), 'utf8');

// 9. Generate Machine-Readable AI Discovery Files (llms.txt, llms-full.txt, games-catalog.json)
const dailyGames = PUBLISHED_GAMES.filter((g) => g.dailyEligible);
const twoPlayerGames = PUBLISHED_GAMES.filter(
  (g) => g.localTwoPlayer || g.tags.includes('2-player')
);
const offlineGames = OFFLINE_VERIFIED_GAME_IDS.map((id) => getGameById(id)).filter(Boolean);
const featuredGames = PUBLISHED_GAMES.filter((g) => g.featured).slice(0, 16);

const llmsTxtLines = [
  '# GamesToPlay',
  '',
  `> Free instant HTML5 browser gaming platform at ${SITE_URL} offering ${PUBLISHED_GAMES.length} playable games across ${indexableLandingPages.length} curated collections with zero downloads, zero registration, and local on-device score storage.`,
  '',
  '## Platform Facts',
  `- **Official URL**: ${SITE_URL}/`,
  `- **Playable Library**: ${PUBLISHED_GAMES.length} original browser games (no placeholders, no external embeds)`,
  '- **Cost & Access**: 100% free, instant play in browser, no downloads, no plugins, no login required',
  '- **Supported Devices**: Desktop, Chromebook, Tablet, and Mobile (Keyboard, Mouse, and Touch controls)',
  `- **Offline Play**: ${offlineGames.length} Service-Worker-verified offline games at ${SITE_URL}/offline-games`,
  `- **Local 2-Player**: ${twoPlayerGames.length} same-device multiplayer games at ${SITE_URL}/2-player-games`,
  `- **Daily Challenges**: ${dailyGames.length} synchronized daily puzzles with streak tracking at ${SITE_URL}/daily-games`,
  '- **Privacy & Safety**: Scores, favourites, and streaks stay in local browser storage; zero keystroke logging; no chat rooms; separate opt-in analytics and advertising consent; advertising disabled by default and suppressed on child-directed pages and automated crawlers',
  '',
  '## Direct Answers to Common Player Questions',
  `- **Where to play free online games without downloading or signing up**: [${SITE_URL}/games](${SITE_URL}/games) (${PUBLISHED_GAMES.length} instant HTML5 games)`,
  `- **Featured & classic browser games to play right now**: [${SITE_URL}/popular-games](${SITE_URL}/popular-games) (24 curated classics including 2048, Sudoku, Typing Speed Test, Solitaire, Minesweeper, Cricket Batting, Highway Racer)`,
  `- **Games to play when bored**: [${SITE_URL}/games-when-bored](${SITE_URL}/games-when-bored) or one-click [${SITE_URL}/random-game](${SITE_URL}/random-game)`,
  `- **Two-player games on one computer**: [${SITE_URL}/2-player-games](${SITE_URL}/2-player-games) (Sumo Tap Battle, Quick Draw Duel, Retro Pong, Connect Four, Checkers, Tic Tac Toe, Reversi, Gomoku, Mancala, Dots & Boxes)`,
  `- **Typing practice & WPM speed tests**: [${SITE_URL}/typing-games](${SITE_URL}/typing-games) (Typing Speed Test, Typing Practice, Typing Race, Coding Typing Test, Number Typing Test, Word Typer, Falling Words, Keyboard Tester)`,
  `- **Brain & memory games for adults**: [${SITE_URL}/brain-games](${SITE_URL}/brain-games) and [${SITE_URL}/games-for-adults](${SITE_URL}/games-for-adults)`,
  `- **Quick 1-to-5-minute office break games**: [${SITE_URL}/quick-games](${SITE_URL}/quick-games)`,
  `- **Safe browser games for children**: [${SITE_URL}/games-for-kids](${SITE_URL}/games-for-kids)`,
  `- **Verified offline browser games (no Wi-Fi)**: [${SITE_URL}/offline-games](${SITE_URL}/offline-games)`,
  `- **Relaxing & untimed browser games**: [${SITE_URL}/relaxing-games](${SITE_URL}/relaxing-games)`,
  '',
  '## Core Collections',
  ...PRIMARY_CATEGORIES.map((cat) => {
    const count = getGamesForLandingPage(cat).length;
    return `- [${cat.name}](${SITE_URL}/${cat.slug}): ${cat.intro} (${count} games)`;
  }),
  ...indexableLandingPages
    .filter((c) => !PRIMARY_CATEGORIES.some((p) => p.slug === c.slug))
    .slice(0, 20)
    .map((cat) => {
      const count = getGamesForLandingPage(cat).length;
      return `- [${cat.name}](${SITE_URL}/${cat.slug}): ${count} games — ${cat.metaDescription}`;
    }),
  '',
  '## Flagship Games',
  ...featuredGames.map((g) => {
    const geo = getGameMetadataSummary(g);
    return `- [${g.name}](${SITE_URL}${getGamePath(g)}): ${g.shortDescription} (${g.categoryLabel}; ${geo.playerModes.join(' / ')}; ${geo.estimatedDuration}${g.offlineReady ? '; Offline Ready' : ''})`;
  }),
  '',
  '## Machine-Readable Resources',
  `- [Complete Markdown Game & Collection Reference](${SITE_URL}/llms-full.txt)`,
  `- [Structured JSON Game Catalog](${SITE_URL}/games-catalog.json)`,
  `- [XML Sitemap](${SITE_URL}/sitemap.xml)`,
  `- [About GamesToPlay](${SITE_URL}/about)`,
  `- [Privacy Policy](${SITE_URL}/privacy)`,
  '',
];

fs.writeFileSync(path.join(ROOT, 'public/llms.txt'), llmsTxtLines.join('\n'), 'utf8');

const llmsFullLines = [
  '# GamesToPlay — Complete Catalog & Collection Reference',
  '',
  `> Authoritative full directory for ${SITE_URL} (updated ${today}). Contains all ${indexableLandingPages.length} canonical collections, /daily-games, /random-game, and all ${PUBLISHED_GAMES.length} playable HTML5 browser games.`,
  '',
  '## All Curated Collections',
  `- [All Daily Challenges](${SITE_URL}/daily-games): ${dailyGames.length} synchronized daily puzzles with UTC reset and local streak tracking.`,
  `- [Random Game Picker](${SITE_URL}/random-game): Mood-filtered instant surprise launcher across all ${PUBLISHED_GAMES.length} games.`,
  ...indexableLandingPages.map((cat) => {
    const games = getGamesForLandingPage(cat);
    const starters = (cat.recommendedGameIds || [])
      .map((id) => getGameById(id)?.name)
      .filter(Boolean)
      .join(', ');
    return `- [${cat.name}](${SITE_URL}/${cat.slug}) (${games.length} games, group: ${cat.group}): ${cat.intro}${starters ? ` Recommended starters: ${starters}.` : ''}`;
  }),
  '',
  `## All ${PUBLISHED_GAMES.length} Playable Browser Games`,
  ...PUBLISHED_GAMES.map((g) => {
    const geo = getGameMetadataSummary(g);
    const flags = [
      g.categoryLabel,
      `Controls: ${g.supportedControls.join('/')}`,
      `Devices: ${g.supportedDevices.join('/')}`,
      `Players: ${geo.playerCountMax > 1 ? '1-2 Local' : '1'}`,
      `Duration: ${geo.estimatedDuration}`,
      `Difficulty: ${geo.difficultyLabel}`,
      g.offlineReady ? 'Offline: Verified' : 'Offline: Online Browser',
      g.dailyEligible ? 'Daily Challenge: Yes' : null,
    ]
      .filter(Boolean)
      .join(' | ');
    return `- [${g.name}](${SITE_URL}${getGamePath(g)}): ${g.shortDescription} — ${flags}`;
  }),
  '',
];

fs.writeFileSync(path.join(ROOT, 'public/llms-full.txt'), llmsFullLines.join('\n'), 'utf8');

const catalogPayload = {
  schemaVersion: '1.0',
  generatedAt: today,
  platform: {
    name: 'GamesToPlay',
    url: `${SITE_URL}/`,
    tagline: 'Play. Think. Type. Compete.',
    cost: 'Free ($0)',
    registrationRequired: false,
    downloadsRequired: false,
    privacyModel: 'Device-only local storage (IndexedDB/localStorage); zero keystroke logging',
    contactEmail: 'hello@gamestoplay.online',
    sitemapUrl: `${SITE_URL}/sitemap.xml`,
    llmsTxtUrl: `${SITE_URL}/llms.txt`,
  },
  stats: {
    totalPublishedGames: PUBLISHED_GAMES.length,
    totalIndexableCollections: indexableLandingPages.length,
    verifiedOfflineGames: offlineGames.length,
    localTwoPlayerGames: twoPlayerGames.length,
    dailyChallengeGames: dailyGames.length,
    canonicalSitemapUrls: urls.length,
  },
  collections: indexableLandingPages.map((cat) => {
    const games = getGamesForLandingPage(cat);
    return {
      slug: cat.slug,
      name: cat.name,
      url: `${SITE_URL}/${cat.slug}`,
      group: cat.group,
      h1: cat.h1,
      description: cat.metaDescription,
      intro: cat.intro,
      gameCount: games.length,
      recommendedGameIds: cat.recommendedGameIds || [],
      isOfflineHub: Boolean(cat.isOfflineHub),
      childDirected: isChildDirectedCategory(cat),
      faqs: cat.faqs || [],
    };
  }),
  games: PUBLISHED_GAMES.map((g) => {
    const geo = getGameMetadataSummary(g);
    return {
      id: g.id,
      slug: g.slug,
      name: g.name,
      url: `${SITE_URL}${getGamePath(g)}`,
      category: g.categoryLabel,
      categoryUrl: `${SITE_URL}/${g.categorySlug}`,
      shortDescription: g.shortDescription,
      metaDescription: g.seo.metaDescription,
      primaryKeyword: g.seo.primaryKeyword,
      keywords: [g.seo.primaryKeyword, ...(g.seo.secondaryKeywords || [])],
      supportedControls: g.supportedControls,
      supportedDevices: g.supportedDevices,
      keyboardRecommended: Boolean(g.keyboardRecommended),
      playerModes: geo.playerModes,
      playerCountMin: geo.playerCountMin,
      playerCountMax: geo.playerCountMax,
      estimatedDuration: geo.estimatedDuration,
      difficulty: geo.difficultyLabel,
      ageSuitability: geo.ageSuitability,
      childDirected: isChildDirectedGame(g),
      offlineReady: Boolean(g.offlineReady),
      dailyEligible: Boolean(g.dailyEligible),
      quickGame: Boolean(g.quickGame),
      scoreUnit: g.scoreUnit,
      difficultyModes: g.difficultyModes,
      howToPlay: g.seo.howToPlay || [],
      desktopControls: g.seo.desktopControls || '',
      mobileControls: g.seo.mobileControls || '',
      faqs: g.seo.faqs || [],
    };
  }),
};

fs.writeFileSync(
  path.join(ROOT, 'public/games-catalog.json'),
  JSON.stringify(catalogPayload, null, 2) + '\n',
  'utf8'
);

// 10. Generate public/ads.txt from actual VITE_ADSENSE_PUBLISHER_ID when configured (zero fake IDs)
const rawPubId = (process.env.VITE_ADSENSE_PUBLISHER_ID || '').trim();
const adsTxtConfigured = isValidPublisherId(rawPubId);
const adsTxtLines = adsTxtConfigured
  ? [
      '# Authorized Digital Sellers for gamestoplay.online',
      `google.com, ${normalizeAdsTxtPublisherId(rawPubId)}, DIRECT, f08c47fec0942fa0`,
      '',
    ]
  : [
      '# Authorized Digital Sellers for gamestoplay.online',
      '# Advertising is disabled by default until Google AdSense approval and publisher ID configuration.',
      '# Set VITE_ADSENSE_PUBLISHER_ID=ca-pub-XXXXXXXXXXXXXXXX in production build environment variables to emit the live ads.txt record.',
      '',
    ];
fs.writeFileSync(path.join(ROOT, 'public/ads.txt'), adsTxtLines.join('\n'), 'utf8');

console.log(
  `SEO & AI Discovery validation passed: ${PUBLISHED_GAMES.length} published games (all wired, 100% canonical categories, 0 unverified claims), ` +
    `${indexableLandingPages.length} indexable landing pages (0 thin, 0 duplicates; max pairwise Jaccard=${
      maxJaccard ? `${maxJaccard.jaccard.toFixed(3)} (${maxJaccard.a} <-> ${maxJaccard.b})` : '0.000'
    }), ` +
    `${Object.keys(CONSOLIDATED_REDIRECTS).length} permanent 301 consolidation redirects, ` +
    `${OFFLINE_VERIFIED_GAME_IDS.length} verified offline games, ` +
    `${kwStats.totalKeywords} unique keywords (0 cannibalization), ` +
    `${urls.length} canonical URLs written to public/sitemap.xml, plus verified public/robots.txt, public/llms.txt, public/llms-full.txt, public/games-catalog.json, and public/ads.txt (${adsTxtConfigured ? 'live publisher ID' : 'pre-approval placeholder-free'}).`
);
