import fs from 'node:fs';
import path from 'node:path';
import { loadPlatformData } from './_load-data.mjs';

const ROOT = process.cwd();
const DIST = path.join(ROOT, 'dist');
const SITE_URL = (process.env.VITE_SITE_URL || 'https://gamestoplay.online').replace(/\/+$/, '');
const GSC_TOKEN = process.env.VITE_GOOGLE_SITE_VERIFICATION || '';
const BING_TOKEN = process.env.VITE_BING_SITE_VERIFICATION || '';

function escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildPageHtml(template, page) {
  const canonicalUrl =
    page.canonicalPath === '/' ? `${SITE_URL}/` : `${SITE_URL}${page.canonicalPath}`;
  const robots = page.noindex ? 'noindex, nofollow' : 'index, follow';

  let html = template;

  html = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${escHtml(page.title)}</title>`);
  html = html.replace(
    /<meta\s+name="description"[\s\S]*?\/>/,
    `<meta name="description" content="${escHtml(page.description)}" />`
  );
  html = html.replace(
    /<meta\s+name="robots"[\s\S]*?\/>/,
    `<meta name="robots" content="${robots}" />`
  );
  html = html.replace(
    /<link\s+rel="canonical"[\s\S]*?\/>/,
    `<link rel="canonical" href="${escHtml(canonicalUrl)}" />`
  );
  html = html.replace(
    /<meta\s+property="og:title"[\s\S]*?\/>/,
    `<meta property="og:title" content="${escHtml(page.title)}" />`
  );
  html = html.replace(
    /<meta\s+property="og:description"[\s\S]*?\/>/,
    `<meta property="og:description" content="${escHtml(page.description)}" />`
  );
  html = html.replace(
    /<meta\s+property="og:url"[\s\S]*?\/>/,
    `<meta property="og:url" content="${escHtml(canonicalUrl)}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:title"[\s\S]*?\/>/,
    `<meta name="twitter:title" content="${escHtml(page.title)}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:description"[\s\S]*?\/>/,
    `<meta name="twitter:description" content="${escHtml(page.description)}" />`
  );

  const extraHeadParts = [];
  if (GSC_TOKEN) {
    extraHeadParts.push(`<meta name="google-site-verification" content="${escHtml(GSC_TOKEN)}" />`);
  }
  if (BING_TOKEN) {
    extraHeadParts.push(`<meta name="msvalidate.01" content="${escHtml(BING_TOKEN)}" />`);
  }
  if (page.jsonLd) {
    const schemaPayload = Array.isArray(page.jsonLd)
      ? { '@context': 'https://schema.org', '@graph': page.jsonLd }
      : { '@context': 'https://schema.org', ...page.jsonLd };
    extraHeadParts.push(
      `<script type="application/ld+json" id="gtp-route-schema">${JSON.stringify(schemaPayload)}</script>`
    );
  }
  if (extraHeadParts.length > 0) {
    html = html.replace('</head>', `    ${extraHeadParts.join('\n    ')}\n  </head>`);
  }

  if (page.bodyHtml) {
    html = html.replace('<div id="root"></div>', `<div id="root">${page.bodyHtml}</div>`);
  }

  return html;
}

function writeRouteHtml(routePath, html) {
  if (routePath === '/') {
    fs.writeFileSync(path.join(DIST, 'index.html'), html, 'utf8');
    return;
  }
  if (routePath === '/404') {
    fs.writeFileSync(path.join(DIST, '404.html'), html, 'utf8');
    return;
  }
  const cleanRel = routePath.replace(/^\/+/, '');
  const dir = path.join(DIST, cleanRel);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), html, 'utf8');
}

const templatePath = path.join(DIST, 'index.html');
if (!fs.existsSync(templatePath)) {
  console.error('dist/index.html not found. Run vite build before prerender.');
  process.exit(1);
}

const template = fs.readFileSync(templatePath, 'utf8');
const {
  PUBLISHED_GAMES,
  getGameById,
  getGamePath,
  getGamesForLandingPage,
  getRelatedGames,
  getRelevantLandingPagesForGame,
  getGameMetadataSummary,
  ALL_LANDING_PAGES,
  PRIMARY_CATEGORIES,
  OFFLINE_VERIFIED_GAME_IDS,
} = await loadPlatformData();

const indexableLandingPages = ALL_LANDING_PAGES.filter(
  (c) => c.indexable !== false && !c.canonicalTarget
);

let count = 0;

// 1. Homepage (/) — 100% parity with HomePage.tsx (CollectionPage + ItemList + FAQPage)
{
  const featured = PUBLISHED_GAMES.filter((g) => g.featured).slice(0, 12);
  const homeFaqs = [
    {
      question: 'Where can I play free online games without downloading or signing up?',
      answer: `GamesToPlay (gamestoplay.online) offers ${PUBLISHED_GAMES.length} free HTML5 browser games that start instantly with no downloads, no installs, and no account registration required.`,
    },
    {
      question: 'What games can I play when bored or during a 5-minute break?',
      answer:
        'Try 2048, Snake, Typing Speed Test, Daily Sudoku, Word Guessing, Cricket Batting, Highway Racer, Fruit Slice, or Water Sort—all launch in one click on desktop, Chromebook, tablet, or mobile.',
    },
    {
      question: 'What games can two people play on one computer?',
      answer:
        'GamesToPlay includes local two-player browser games on one keyboard or screen such as Tic Tac Toe, Connect Four, Checkers, Dots & Boxes, Pong, Sumo Tap Battle, and Quick Draw Duel.',
    },
    {
      question: 'Can I play any GamesToPlay browser games offline without Wi-Fi?',
      answer:
        'Yes. Twenty classic puzzles, memory challenges, and board games—including Sudoku, 2048, Snake, Minesweeper, Solitaire, Word Guessing, and Typing Speed Test—are pre-cached by your browser Service Worker for offline play.',
    },
  ];

  const featuredList = {
    '@type': 'ItemList',
    name: 'Featured Online Browser Games on GamesToPlay',
    numberOfItems: featured.length,
    itemListElement: featured.map((g, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: g.name,
      url: `${SITE_URL}${getGamePath(g)}`,
    })),
  };

  const bodyHtml = `
    <main style="max-width:1280px;margin:0 auto;padding:24px;font-family:system-ui,sans-serif">
      <h1>Free Online Games to Play Now</h1>
      <p>Play ${PUBLISHED_GAMES.length} free instant browser games on GamesToPlay — no downloads or sign-up required.</p>
      <nav aria-label="Primary categories">
        ${PRIMARY_CATEGORIES.map((c) => `<a href="/${c.slug}">${escHtml(c.name)}</a>`).join(' · ')}
        · <a href="/games">All Games</a> · <a href="/daily-games">Daily Games</a> · <a href="/random-game">Random Game</a>
      </nav>
      <section>
        <h2>Featured Games</h2>
        <ul>${featured.map((g) => `<li><a href="${getGamePath(g)}">${escHtml(g.name)}</a> — ${escHtml(g.shortDescription)}</li>`).join('')}</ul>
      </section>
      <section>
        <h2>Explore Every Game Genre &amp; Collection</h2>
        <ul>${indexableLandingPages.map((c) => `<li><a href="/${c.slug}">${escHtml(c.name)}</a> — ${escHtml(c.metaDescription)}</li>`).join('')}</ul>
      </section>
      <section>
        <h2>Frequently Asked Questions</h2>
        <dl>${homeFaqs.map((f) => `<dt>${escHtml(f.question)}</dt><dd>${escHtml(f.answer)}</dd>`).join('')}</dl>
      </section>
    </main>
  `;
  const html = buildPageHtml(template, {
    title: 'Games to Play Online - 110+ Free Browser Games | GamesToPlay',
    description:
      'Play 110+ free online browser games instantly with no login or downloads. Enjoy typing tests, Sudoku, word puzzles, arcade, racing, and 2-player games.',
    canonicalPath: '/',
    jsonLd: [
      {
        '@type': 'CollectionPage',
        name: 'Free Online Games to Play Now — GamesToPlay',
        description:
          'Play 113 free online browser games instantly with no login or downloads across typing, brain, puzzle, arcade, word, racing, sports, card, board, and local 2-player genres.',
        url: `${SITE_URL}/`,
        inLanguage: 'en',
        isPartOf: { '@id': `${SITE_URL}/#website` },
        mainEntity: featuredList,
      },
      featuredList,
      {
        '@type': 'FAQPage',
        mainEntity: homeFaqs.map((faq) => ({
          '@type': 'Question',
          name: faq.question,
          acceptedAnswer: { '@type': 'Answer', text: faq.answer },
        })),
      },
    ],
    bodyHtml,
  });
  writeRouteHtml('/', html);
  count++;
}

// 2. Daily Games Hub (/daily-games)
{
  const dailyGames = PUBLISHED_GAMES.filter((g) => g.dailyEligible);
  const itemList = {
    '@type': 'ItemList',
    name: "Today's Daily Challenges on GamesToPlay",
    numberOfItems: dailyGames.length,
    itemListElement: dailyGames.map((g, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: g.name,
      url: `${SITE_URL}${getGamePath(g)}`,
    })),
  };
  const bodyHtml = `
    <main style="max-width:1280px;margin:0 auto;padding:24px;font-family:system-ui,sans-serif">
      <nav aria-label="Breadcrumb"><a href="/">Home</a> &rsaquo; Daily Games</nav>
      <h1>Today's Challenge</h1>
      <p>New synchronized daily challenges every day across Sudoku, Word Puzzle, Typing Speed, Mental Math, Number Memory, and Logic Puzzles. Completions and streaks are saved locally on your device.</p>
      <ul>${dailyGames.map((g) => `<li><a href="${getGamePath(g)}?daily=1">${escHtml(g.name)}</a> — ${escHtml(g.shortDescription)}</li>`).join('')}</ul>
    </main>
  `;
  const html = buildPageHtml(template, {
    title: "Today's Daily Games & Challenges - New Puzzles Every Day | GamesToPlay",
    description:
      'Play fresh daily games every day including Daily Sudoku, Word Guessing, Word Scramble, Typing Speed, Mental Math, Pattern Recognition, and Logic Puzzles.',
    canonicalPath: '/daily-games',
    jsonLd: [
      {
        '@type': 'CollectionPage',
        name: "Today's Daily Games & Challenges — GamesToPlay",
        description:
          'Play fresh synchronized daily puzzles every day including Daily Sudoku, Daily Word Puzzle, Word Guessing, Word Scramble, Typing Speed, Mental Math, Pattern Recognition, and Logic Puzzles.',
        url: `${SITE_URL}/daily-games`,
        inLanguage: 'en',
        isPartOf: { '@id': `${SITE_URL}/#website` },
        mainEntity: itemList,
      },
      itemList,
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
          { '@type': 'ListItem', position: 2, name: 'Daily Games', item: `${SITE_URL}/daily-games` },
        ],
      },
    ],
    bodyHtml,
  });
  writeRouteHtml('/daily-games', html);
  count++;
}

// 3. Random Game Picker (/random-game)
{
  const bodyHtml = `
    <main style="max-width:1280px;margin:0 auto;padding:24px;font-family:system-ui,sans-serif">
      <nav aria-label="Breadcrumb"><a href="/">Home</a> &rsaquo; Random Game</nav>
      <h1>Play a Random Browser Game</h1>
      <p>Filter by mood (Quick, 2-Player, Brain &amp; Puzzle, Arcade &amp; Action, Sports &amp; Racing, Word &amp; Typing, or Relaxing) and launch a surprise free online game instantly from ${PUBLISHED_GAMES.length} playable HTML5 games.</p>
      <p><a href="/games">Browse All ${PUBLISHED_GAMES.length} Games</a> · <a href="/games-when-bored">Games When Bored</a> · <a href="/quick-games">Quick Games</a></p>
    </main>
  `;
  const html = buildPageHtml(template, {
    title: 'Random Game Picker - Play a Surprise Free Browser Game | GamesToPlay',
    description:
      'Can not decide what to play? Filter by mood or time and launch a random free browser game instantly across puzzle, arcade, racing, sports, and word genres.',
    canonicalPath: '/random-game',
    jsonLd: [
      {
        '@type': 'WebApplication',
        name: 'GamesToPlay Random Game Picker',
        url: `${SITE_URL}/random-game`,
        description: `Filter by mood or launch a surprise free online browser game from ${PUBLISHED_GAMES.length} playable titles with zero downloads or registration.`,
        applicationCategory: 'GameApplication',
        operatingSystem: 'Any (Web Browser)',
        inLanguage: 'en',
        isAccessibleForFree: true,
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
        isPartOf: { '@id': `${SITE_URL}/#website` },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
          { '@type': 'ListItem', position: 2, name: 'Random Game', item: `${SITE_URL}/random-game` },
        ],
      },
    ],
    bodyHtml,
  });
  writeRouteHtml('/random-game', html);
  count++;
}

// 4. All Indexable Canonical Landing Pages (45 hubs; zero HTML emitted for 301-redirected slugs)
for (const cat of indexableLandingPages) {
  const games = getGamesForLandingPage(cat);
  const canonicalPath = `/${cat.slug}`;
  const starters = (cat.recommendedGameIds || [])
    .map((id) => getGameById(id))
    .filter(Boolean);

  const itemList = {
    '@type': 'ItemList',
    name: cat.h1,
    numberOfItems: games.length,
    itemListElement: games.map((g, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: g.name,
      url: `${SITE_URL}${getGamePath(g)}`,
    })),
  };

  const jsonLd = [
    {
      '@type': 'CollectionPage',
      name: cat.h1,
      description: cat.metaDescription,
      url: `${SITE_URL}${canonicalPath}`,
      inLanguage: 'en',
      isPartOf: { '@id': `${SITE_URL}/#website` },
      mainEntity: itemList,
    },
    itemList,
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
        { '@type': 'ListItem', position: 2, name: cat.name, item: `${SITE_URL}${canonicalPath}` },
      ],
    },
  ];
  if (cat.faqs && cat.faqs.length > 0) {
    jsonLd.push({
      '@type': 'FAQPage',
      mainEntity: cat.faqs.map((faq) => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: { '@type': 'Answer', text: faq.answer },
      })),
    });
  }

  const bodyHtml = `
    <main style="max-width:1280px;margin:0 auto;padding:24px;font-family:system-ui,sans-serif">
      <nav aria-label="Breadcrumb"><a href="/">Home</a> &rsaquo; ${escHtml(cat.name)}</nav>
      <h1>${escHtml(cat.h1)}</h1>
      <p>${escHtml(cat.intro)}</p>
      <p><strong>${games.length} free browser games</strong> · No downloads · No login required${cat.isOfflineHub ? ' · Verified Service Worker offline cache' : ''}</p>
      ${
        starters.length > 0
          ? `<p>Recommended starters: ${starters.map((s) => `<a href="${getGamePath(s)}">${escHtml(s.name)}</a>`).join(' · ')}</p>`
          : ''
      }
      <ul>${games.map((g) => `<li><a href="${getGamePath(g)}">${escHtml(g.name)}</a> — ${escHtml(g.shortDescription)}</li>`).join('')}</ul>
      <section>
        <h2>About ${escHtml(cat.name)}</h2>
        <p>${escHtml(cat.supportingContent)}</p>
        ${
          cat.guidanceTips && cat.guidanceTips.length > 0
            ? `<h3>Gameplay Tips</h3><ul>${cat.guidanceTips.map((t) => `<li>${escHtml(t)}</li>`).join('')}</ul>`
            : ''
        }
        ${
          cat.faqs && cat.faqs.length > 0
            ? `<h3>Frequently Asked Questions</h3><dl>${cat.faqs.map((f) => `<dt>${escHtml(f.question)}</dt><dd>${escHtml(f.answer)}</dd>`).join('')}</dl>`
            : ''
        }
      </section>
      <nav aria-label="Related categories">
        ${(cat.relatedSlugs || []).map((s) => `<a href="/${s}">${escHtml(s.replace(/-/g, ' '))}</a>`).join(' · ')}
      </nav>
    </main>
  `;

  const html = buildPageHtml(template, {
    title: cat.seoTitle,
    description: cat.metaDescription,
    canonicalPath,
    noindex: false,
    jsonLd,
    bodyHtml,
  });
  writeRouteHtml(canonicalPath, html);
  count++;
}

// 5. All 113 Individual Game Pages (/games/[slug]) — 100% parity with GamePage.tsx + GameShell.tsx
for (const game of PUBLISHED_GAMES) {
  const gamePath = getGamePath(game);
  const related = getRelatedGames(game);
  const collections = getRelevantLandingPagesForGame(game, 5);
  const geo = getGameMetadataSummary(game);

  const jsonLd = [
    {
      '@type': 'VideoGame',
      name: game.name,
      url: `${SITE_URL}${gamePath}`,
      description: game.seo.metaDescription,
      genre: game.categoryLabel,
      inLanguage: 'en',
      isAccessibleForFree: true,
      playMode: geo.playerCountMax > 1 ? ['SinglePlayer', 'MultiPlayer'] : 'SinglePlayer',
      numberOfPlayers: {
        '@type': 'QuantitativeValue',
        minValue: geo.playerCountMin,
        maxValue: geo.playerCountMax,
      },
      applicationCategory: 'Game',
      gamePlatform: ['Web Browser', ...game.supportedDevices],
      operatingSystem: 'Any (Web Browser)',
      keywords: [game.seo.primaryKeyword, ...(game.seo.secondaryKeywords || []).slice(0, 5)].join(', '),
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      publisher: {
        '@type': 'Organization',
        name: 'GamesToPlay',
        url: SITE_URL,
      },
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
        { '@type': 'ListItem', position: 2, name: game.categoryLabel, item: `${SITE_URL}/${game.categorySlug}` },
        { '@type': 'ListItem', position: 3, name: game.name, item: `${SITE_URL}${gamePath}` },
      ],
    },
  ];
  if (game.seo.faqs && game.seo.faqs.length > 0) {
    jsonLd.push({
      '@type': 'FAQPage',
      mainEntity: game.seo.faqs.map((f) => ({
        '@type': 'Question',
        name: f.question,
        acceptedAnswer: { '@type': 'Answer', text: f.answer },
      })),
    });
  }

  const bodyHtml = `
    <main style="max-width:1280px;margin:0 auto;padding:24px;font-family:system-ui,sans-serif">
      <nav aria-label="Breadcrumb"><a href="/">Home</a> &rsaquo; <a href="/${game.categorySlug}">${escHtml(game.categoryLabel)}</a> &rsaquo; ${escHtml(game.name)}</nav>
      <h1>${escHtml(game.seo.h1)}</h1>
      <p>${escHtml(game.seo.intro)}</p>
      <section>
        <h2>Game Details</h2>
        <dl>
          <dt>Category</dt><dd><a href="/${game.categorySlug}">${escHtml(game.categoryLabel)}</a></dd>
          <dt>Controls</dt><dd>${escHtml(game.supportedControls.join(' · '))}</dd>
          <dt>Devices</dt><dd>${escHtml(game.supportedDevices.join(' · '))}</dd>
          <dt>Players</dt><dd>${escHtml(geo.playerCountMax > 1 ? '1–2 Players (Local)' : '1 Player')}</dd>
          <dt>Duration</dt><dd>${escHtml(geo.estimatedDuration)}</dd>
          <dt>Difficulty</dt><dd>${escHtml(geo.difficultyLabel)}</dd>
          <dt>Offline</dt><dd>${game.offlineReady ? '<a href="/offline-games">Verified Offline</a>' : 'Online Browser'}</dd>
          <dt>Modes</dt><dd>${game.difficultyModes.length} available</dd>
          <dt>Score</dt><dd>${escHtml(game.scoreUnit)}</dd>
        </dl>
      </section>
      <section>
        <h2>How to Play ${escHtml(game.name)}</h2>
        <ol>${game.seo.howToPlay.map((step) => `<li>${escHtml(step)}</li>`).join('')}</ol>
        <p><strong>Desktop Controls:</strong> ${escHtml(game.seo.desktopControls)}</p>
        <p><strong>Mobile Controls:</strong> ${escHtml(game.seo.mobileControls)}</p>
        <p><strong>Rules &amp; Scoring:</strong> ${escHtml(game.seo.rulesAndScoring)}</p>
        ${
          game.seo.tips && game.seo.tips.length > 0
            ? `<h3>Tips &amp; Strategy</h3><ul>${game.seo.tips.map((t) => `<li>${escHtml(t)}</li>`).join('')}</ul>`
            : ''
        }
      </section>
      ${
        game.seo.faqs && game.seo.faqs.length > 0
          ? `<section><h2>Frequently Asked Questions</h2><dl>${game.seo.faqs.map((f) => `<dt>${escHtml(f.question)}</dt><dd>${escHtml(f.answer)}</dd>`).join('')}</dl></section>`
          : ''
      }
      <section>
        <h2>More Games Like This</h2>
        <ul>${related.map((r) => `<li><a href="${getGamePath(r)}">${escHtml(r.name)}</a></li>`).join('')}</ul>
      </section>
      <nav aria-label="Related collections">
        <a href="/${game.categorySlug}">${escHtml(game.categoryLabel)}</a>
        ${collections.map((c) => ` · <a href="/${c.slug}">${escHtml(c.shortName)}</a>`).join('')}
        ${game.dailyEligible ? ' · <a href="/daily-games">Daily Challenges</a>' : ''}
      </nav>
    </main>
  `;

  const html = buildPageHtml(template, {
    title: game.seo.title,
    description: game.seo.metaDescription,
    canonicalPath: gamePath,
    noindex: !game.indexable,
    jsonLd,
    bodyHtml,
  });
  writeRouteHtml(gamePath, html);
  count++;
}

// 6. Trust & Information Pages (with Entity-Rich Static HTML for /about and /contact)
const infoPages = [
  {
    path: '/about',
    title: 'About GamesToPlay - Free Instant Browser Games',
    description:
      'Learn about GamesToPlay: fast, free online typing, brain, casual, and word games with no downloads, no sign-ups, and privacy-first design.',
    jsonLd: {
      '@type': 'AboutPage',
      name: 'About GamesToPlay',
      url: `${SITE_URL}/about`,
      description: `GamesToPlay (gamestoplay.online) is a free instant browser gaming platform offering ${PUBLISHED_GAMES.length} playable HTML5 games across ${indexableLandingPages.length} curated collections with no downloads or registration.`,
      inLanguage: 'en',
      mainEntity: { '@id': `${SITE_URL}/#organization` },
      isPartOf: { '@id': `${SITE_URL}/#website` },
    },
    bodyHtml: `
      <main style="max-width:960px;margin:0 auto;padding:24px;font-family:system-ui,sans-serif">
        <h1>About GamesToPlay</h1>
        <p>GamesToPlay (gamestoplay.online) is a free browser gaming platform built for quick, distraction-free play across ${PUBLISHED_GAMES.length} playable HTML5 games—with no accounts, no downloads, and local on-device progress saving.</p>
        <section>
          <h2>Platform Facts at a Glance</h2>
          <dl>
            <dt>Official Website</dt><dd>${SITE_URL}</dd>
            <dt>Playable Library</dt><dd>${PUBLISHED_GAMES.length} free HTML5 games across ${indexableLandingPages.length} curated collections</dd>
            <dt>Cost &amp; Registration</dt><dd>100% free · No downloads · No account required</dd>
            <dt>Supported Devices &amp; Controls</dt><dd>Desktop, Chromebook, Tablet &amp; Mobile (Keyboard, Mouse, Touch)</dd>
            <dt>Offline Support</dt><dd>${OFFLINE_VERIFIED_GAME_IDS.length} verified Service-Worker-cached games on <a href="/offline-games">/offline-games</a></dd>
            <dt>Daily Challenges &amp; Stats</dt><dd>Daily synchronized puzzles, streaks, personal bests &amp; local JSON progress backup</dd>
          </dl>
        </section>
        <p><a href="/">Back to GamesToPlay</a> · <a href="/games">All Games</a> · <a href="/privacy">Privacy Policy</a></p>
      </main>
    `,
  },
  {
    path: '/contact',
    title: 'Contact GamesToPlay - Bug Reports & Feedback',
    description:
      'Contact GamesToPlay to report a game bug, flag an accessibility barrier, share feedback, or suggest a new free HTML5 browser game for the catalog.',
    jsonLd: {
      '@type': 'ContactPage',
      name: 'Contact GamesToPlay',
      url: `${SITE_URL}/contact`,
      description:
        'Contact GamesToPlay to report a game bug, accessibility barrier, or suggest a new browser game.',
      inLanguage: 'en',
      mainEntity: { '@id': `${SITE_URL}/#organization` },
      isPartOf: { '@id': `${SITE_URL}/#website` },
    },
    bodyHtml: `<main style="max-width:960px;margin:0 auto;padding:24px;font-family:system-ui,sans-serif"><h1>Contact GamesToPlay</h1><p>Email <a href="mailto:hello@gamestoplay.online">hello@gamestoplay.online</a> to report a bug, accessibility issue, or suggest a new browser game.</p><p><a href="/">Back to GamesToPlay</a></p></main>`,
  },
  {
    path: '/privacy',
    title: 'Privacy Policy | GamesToPlay',
    description:
      'Read the GamesToPlay privacy policy explaining browser storage, zero keystroke logging, and optional analytics/advertising disclosure.',
    bodyHtml: `<main style="max-width:960px;margin:0 auto;padding:24px;font-family:system-ui,sans-serif"><h1>Privacy Policy</h1><p>GamesToPlay stores scores, favourites, and streaks strictly on your device using IndexedDB and localStorage with zero keystroke logging, opt-in privacy-safe analytics, and child-directed ad suppression.</p><p><a href="/">Back to GamesToPlay</a></p></main>`,
  },
  {
    path: '/terms',
    title: 'Terms of Use | GamesToPlay',
    description:
      'Read the GamesToPlay Terms of Use covering free browser gameplay, local device storage, intellectual property, and acceptable use on gamestoplay.online.',
    bodyHtml: `<main style="max-width:960px;margin:0 auto;padding:24px;font-family:system-ui,sans-serif"><h1>Terms of Use</h1><p>Terms of use for playing free browser games on GamesToPlay.</p><p><a href="/">Back to GamesToPlay</a></p></main>`,
  },
  {
    path: '/accessibility',
    title: 'Accessibility Statement | GamesToPlay',
    description:
      'Read the GamesToPlay Accessibility Statement covering keyboard navigation, WCAG color contrast, reduced-motion support, and non-color gameplay cues.',
    bodyHtml: `<main style="max-width:960px;margin:0 auto;padding:24px;font-family:system-ui,sans-serif"><h1>Accessibility Statement</h1><p>GamesToPlay aims to meet WCAG 2.1 AA accessibility standards with keyboard and touch parity, non-color visual cues, dark/light contrast, and reduced-motion support.</p><p><a href="/">Back to GamesToPlay</a></p></main>`,
  },
];

for (const info of infoPages) {
  const html = buildPageHtml(template, {
    title: info.title,
    description: info.description,
    canonicalPath: info.path,
    jsonLd: info.jsonLd,
    bodyHtml: info.bodyHtml,
  });
  writeRouteHtml(info.path, html);
  count++;
}

// 6b. Client Utility Routes (Static entry pages with noindex so direct loads return 200)
const utilityPages = [
  {
    path: '/favourites',
    title: 'Your Favourites | GamesToPlay',
    description: 'View and launch your saved favourite browser games on GamesToPlay.',
    bodyHtml: `<main style="max-width:960px;margin:0 auto;padding:24px;font-family:system-ui,sans-serif"><h1>Your Favourites</h1><p>Your saved favourite games are stored locally on this device.</p><p><a href="/">Back to GamesToPlay</a> · <a href="/games">Browse All Games</a></p></main>`,
  },
  {
    path: '/recently-played',
    title: 'Recently Played | GamesToPlay',
    description: 'Jump back into browser games you recently played on GamesToPlay.',
    bodyHtml: `<main style="max-width:960px;margin:0 auto;padding:24px;font-family:system-ui,sans-serif"><h1>Recently Played</h1><p>Your recently played games history is stored locally on this device.</p><p><a href="/">Back to GamesToPlay</a> · <a href="/games">Browse All Games</a></p></main>`,
  },
  {
    path: '/my-statistics',
    title: 'My Play & Statistics | GamesToPlay',
    description: 'View your local gameplay stats, personal bests, streaks, and XP on GamesToPlay.',
    bodyHtml: `<main style="max-width:960px;margin:0 auto;padding:24px;font-family:system-ui,sans-serif"><h1>My Play &amp; Statistics</h1><p>Your gameplay statistics, XP, and personal bests are stored locally on this device.</p><p><a href="/">Back to GamesToPlay</a> · <a href="/games">Browse All Games</a></p></main>`,
  },
  {
    path: '/settings',
    title: 'Settings & Backup | GamesToPlay',
    description: 'Manage theme, sound preferences, and local progress backup on GamesToPlay.',
    bodyHtml: `<main style="max-width:960px;margin:0 auto;padding:24px;font-family:system-ui,sans-serif"><h1>Settings &amp; Backup</h1><p>Manage preferences and back up or restore your local gameplay progress.</p><p><a href="/">Back to GamesToPlay</a> · <a href="/games">Browse All Games</a></p></main>`,
  },
];

for (const util of utilityPages) {
  const html = buildPageHtml(template, {
    title: util.title,
    description: util.description,
    canonicalPath: util.path,
    noindex: true,
    bodyHtml: util.bodyHtml,
  });
  writeRouteHtml(util.path, html);
  count++;
}

// 7. True 404 Page (dist/404.html)
{
  const html = buildPageHtml(template, {
    title: 'Page Not Found | GamesToPlay',
    description: 'The requested page could not be found on GamesToPlay.',
    canonicalPath: '/404',
    noindex: true,
    bodyHtml: `<main style="max-width:720px;margin:48px auto;padding:24px;font-family:system-ui,sans-serif"><h1>Game or Page Not Found</h1><p>That link does not match an active game or category on GamesToPlay.</p><p><a href="/">Back to Home</a> · <a href="/games">Browse All Games</a></p></main>`,
  });
  writeRouteHtml('/404', html);
  count++;
}

// 8. Inject verified offline precache asset manifest into dist/sw.js
const swDistPath = path.join(DIST, 'sw.js');
if (fs.existsSync(swDistPath)) {
  const assetsDir = path.join(DIST, 'assets');
  const assetFiles = fs.existsSync(assetsDir) ? fs.readdirSync(assetsDir) : [];

  // Exclude lazy chunks belonging solely to non-offline games so precache stays compact & fast
  const excludedPrefixes = [
    'typingSpeedPack',
    'wordPack',
    'arcadePack',
    'racingPack',
    'sportsPack',
    'actionPack',
    'strategyPack',
    'mathPack',
    'quizPack',
    'creativeRelaxPack',
    'retroMergePack',
    'runnerTwoPlayerPack',
    'NumberTypingTest',
    'CodingTypingTest',
    'ClickSpeedTest',
    'ReactionTimeTest',
    'SpacebarCounter',
    'KeyboardTester',
    'AimTrainer',
    'ColorChallenge',
    'WordTyper',
  ];

  const precacheAssetUrls = assetFiles
    .filter((f) => /\.(?:js|css)$/i.test(f))
    .filter((f) => !excludedPrefixes.some((prefix) => f.startsWith(`${prefix}-`)))
    .map((f) => `/assets/${f}`);

  const offlineRouteUrls = OFFLINE_VERIFIED_GAME_IDS.map((id) => {
    const g = getGameById(id);
    return g ? getGamePath(g) : null;
  }).filter(Boolean);

  const manifestUrls = Array.from(
    new Set([
      '/',
      '/offline-games',
      '/manifest.json',
      '/favicon.svg',
      ...offlineRouteUrls,
      ...precacheAssetUrls,
    ])
  );

  let swSource = fs.readFileSync(swDistPath, 'utf8');
  swSource = swSource.replace(
    /\/\* __OFFLINE_PRECACHE_MANIFEST__ \*\/ \[[\s\S]*?\];/,
    `${JSON.stringify(manifestUrls, null, 2)};`
  );
  fs.writeFileSync(swDistPath, swSource, 'utf8');
  console.log(
    `Offline SW manifest injected into dist/sw.js: ${manifestUrls.length} URLs (${offlineRouteUrls.length} verified game routes + ${precacheAssetUrls.length} JS/CSS assets).`
  );
}

console.log(`Static HTML prerendering complete: wrote ${count} HTML entry files into dist/.`);
