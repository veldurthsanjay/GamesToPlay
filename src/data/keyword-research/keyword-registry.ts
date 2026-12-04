import { PUBLISHED_GAMES } from '../game-registry';
import { ALL_LANDING_PAGES, CONSOLIDATED_REDIRECTS } from '../landing-pages';

export type KeywordDimension =
  | 'priority-head'
  | 'single-word'
  | 'two-word'
  | 'three-word'
  | 'long-tail'
  | 'question'
  | 'game-name'
  | 'category'
  | 'user-intent'
  | 'device'
  | 'age-group'
  | 'difficulty'
  | 'seasonal'
  | 'educational'
  | 'daily-challenge'
  | 'regional-spelling';

export interface KeywordRecord {
  keyword: string;
  dimension: KeywordDimension;
  canonicalUrl: string;
  cluster: string;
  priority: 'P0' | 'P1' | 'P2';
  searchIntent: 'transactional-play' | 'category-discovery' | 'utility-benchmark' | 'informational';
  monthlyVolume: 'unknown';
  difficulty: 'unknown';
}

interface SeedGroup {
  cluster: string;
  canonicalUrl: string;
  dimension: KeywordDimension;
  priority: 'P0' | 'P1' | 'P2';
  searchIntent: KeywordRecord['searchIntent'];
  keywords: string[];
}

/**
 * Curated head, intent, question, device, age, difficulty, seasonal, educational,
 * daily challenge, and regional spelling keyword seeds.
 * Combined programmatically with all 113 published game canonical mappings and
 * all 70+ landing-page canonical mappings to form a de-duplicated 1,200+ keyword registry
 * with ZERO keyword cannibalization (every keyword maps to exactly one canonical URL).
 */
const CURATED_GROUPS: SeedGroup[] = [
  {
    cluster: 'Core Brand & Priority Head Terms',
    canonicalUrl: '/',
    dimension: 'priority-head',
    priority: 'P0',
    searchIntent: 'category-discovery',
    keywords: [
      'games',
      'game',
      'gaming',
      'play',
      'online games',
      'free games',
      'games to play',
      'play games',
      'free online games',
      'games to play online',
      'play free games online',
      'gamestoplay',
      'games to play now',
      'play online games free',
      'web games',
      'html5 games',
      'online gaming',
      'free web games',
      'play games online',
      'free games online',
    ],
  },
  {
    cluster: 'Single-Word Discovery Terms',
    canonicalUrl: '/games',
    dimension: 'single-word',
    priority: 'P0',
    searchIntent: 'category-discovery',
    keywords: [
      'arcade',
      'puzzles',
      'trivia',
      'quizzes',
      'minigames',
      'playtime',
      'gameplay',
      'flashgames',
      'webgames',
      'brainteasers',
      'wordplay',
      'crosswords',
      'solitairegame',
      'boardgames',
      'cardgames',
      'racinggames',
      'sportsgames',
      'mathgames',
      'typinggames',
      'classicgames',
    ],
  },
  {
    cluster: 'Browser & No-Download Intent',
    canonicalUrl: '/browser-games',
    dimension: 'user-intent',
    priority: 'P0',
    searchIntent: 'category-discovery',
    keywords: [
      'browser games',
      'free browser games',
      'best browser games',
      'online browser games',
      'play browser games',
      'instant browser games',
      'browser games online',
      'instant games',
      'instant online games',
      'one click games',
      'click and play games',
      'games in browser',
      'play in browser',
      'lightweight browser games',
      'chromebook browser games',
      'chrome browser games',
      'safari browser games',
      'edge browser games',
      'firefox browser games',
    ],
  },
  {
    cluster: 'No-Download & No-Login Intent',
    canonicalUrl: '/no-download-games',
    dimension: 'user-intent',
    priority: 'P0',
    searchIntent: 'category-discovery',
    keywords: [
      'no download games',
      'free games no download',
      'online games no download',
      'games without downloading',
      'no install games',
      'no login games',
      'games with no sign up',
      'no account games',
      'no registration games',
      'play without downloading',
      'free no download browser games',
      'no download no login games',
      'play games without account',
      'games that dont need downloading',
      'instant play no download',
    ],
  },
  {
    cluster: 'Boredom & Quick Break Intent',
    canonicalUrl: '/games-when-bored',
    dimension: 'user-intent',
    priority: 'P0',
    searchIntent: 'category-discovery',
    keywords: [
      'games to play when bored',
      'games when bored',
      'fun games when bored',
      'bored games online',
      'what to play when bored',
      'time pass games',
      'time pass games online',
      'time killer games',
      'short break games',
      'office break games',
      'study break games',
      'games to kill time',
      'quick bored games',
      'best games when bored online',
      'free games to play when bored',
    ],
  },
  {
    cluster: 'Natural Language Questions Discovery',
    canonicalUrl: '/games',
    dimension: 'question',
    priority: 'P1',
    searchIntent: 'informational',
    keywords: [
      'what games can i play online for free',
      'what are the best free browser games',
      'where can i play free games without downloading',
      'what are fun games to play on a laptop',
      'which online games require no login',
      'what free games work on school chromebooks',
      'what are good games to play in a web browser',
      'where to play classic games online free',
      'what are the best quick online games',
      'how to play games online without installing',
      'what free games can two people play on one keyboard',
      'which puzzle games work offline in a browser',
      'what are the best daily puzzle games online',
      'what typing games improve words per minute',
      'what are fun math games for students online',
      'which free cricket games can i play in browser',
      'what relaxing games help relieve stress online',
      'what free coloring games work on ipad browser',
      'how to check my typing speed online for free',
      'how to test my reaction time in milliseconds',
      'how to play sudoku online for free',
      'how to play solitaire in browser without ads',
      'what is a good click speed cps score',
      'what are the best 1 minute games to play at work',
      'what are safe free online games for kids',
      'what are good memory games for seniors online',
      'what car racing games work in chrome browser',
      'what are fun 2 player board games online',
      'how to practice multiplication tables online',
      'what are the best word games like daily puzzles',
    ],
  },
  {
    cluster: 'Regional & Spelling Variations (UK / US / IN / AU)',
    canonicalUrl: '/games',
    dimension: 'regional-spelling',
    priority: 'P1',
    searchIntent: 'category-discovery',
    keywords: [
      'colouring games online',
      'free colouring games',
      'colour challenge game',
      'colour flood puzzle',
      'colour matching games',
      'favourite online games',
      'maths games online',
      'free maths games',
      'mental maths test',
      'maths sprint game',
      'draughts game online',
      'play draughts free',
      'noughts and crosses online',
      'play noughts and crosses',
      'football penalty game uk',
      'soccer penalty shootout us',
      'cricket batting game india',
      'online timepass games india',
      'diwali rangoli colouring game',
      'typing practise online',
      'touch typing practise free',
      'free online games australia',
      'browser games canada',
      'free web games uk',
      'online brain teaser games',
      'word jumble solver game',
      'snap card memory game',
      'patience card game online',
      'klondike patience free',
      'ten key typing test',
    ],
  },
  {
    cluster: 'Device Compatibility Keywords',
    canonicalUrl: '/mobile-games',
    dimension: 'device',
    priority: 'P1',
    searchIntent: 'category-discovery',
    keywords: [
      'mobile browser games',
      'free phone games no download',
      'iphone browser games',
      'android browser games',
      'touchscreen browser games',
      'one handed mobile games',
      'portrait mode web games',
      'mobile games without app store',
      'tap games for phone',
      'swipe games online',
    ],
  },
  {
    cluster: 'PC, Laptop & Input Keywords',
    canonicalUrl: '/pc-games',
    dimension: 'device',
    priority: 'P1',
    searchIntent: 'category-discovery',
    keywords: [
      'pc browser games',
      'free pc games online no download',
      'laptop games no download',
      'mac browser games',
      'windows browser games',
      'low spec pc browser games',
      'fullscreen browser games',
      'desktop web games',
      'trackpad friendly games',
      'chromebook free games',
    ],
  },
  {
    cluster: 'Tablet & iPad Keywords',
    canonicalUrl: '/tablet-games',
    dimension: 'device',
    priority: 'P1',
    searchIntent: 'category-discovery',
    keywords: [
      'ipad browser games',
      'tablet games online free',
      'stylus drawing games',
      'two player ipad games',
      'tablet puzzle games',
      'android tablet web games',
      'touch table board games',
    ],
  },
  {
    cluster: 'Keyboard & Mouse Input Keywords',
    canonicalUrl: '/keyboard-games',
    dimension: 'device',
    priority: 'P1',
    searchIntent: 'category-discovery',
    keywords: [
      'keyboard games online',
      'arrow key games',
      'wasd browser games',
      'spacebar games',
      'typing keyboard games',
      'two player keyboard games',
      'no mouse needed games',
    ],
  },
  {
    cluster: 'Mouse Only Keywords',
    canonicalUrl: '/mouse-games',
    dimension: 'device',
    priority: 'P1',
    searchIntent: 'category-discovery',
    keywords: [
      'mouse only games',
      'one hand mouse games',
      'point and click browser games',
      'mouse accuracy games',
      'cursor skill games',
      'clicking browser games',
    ],
  },
  {
    cluster: 'Age Group Kids & Preschool',
    canonicalUrl: '/games-for-kids',
    dimension: 'age-group',
    priority: 'P1',
    searchIntent: 'category-discovery',
    keywords: [
      'safe games for kids online',
      'free kids games no ads popup',
      'learning games for kids',
      'fun games for children',
      'elementary school games',
      'kids puzzle games online',
      'kids arcade games free',
      'safe browser games for kids',
    ],
  },
  {
    cluster: 'Age Group Preschool',
    canonicalUrl: '/preschool-games',
    dimension: 'age-group',
    priority: 'P2',
    searchIntent: 'category-discovery',
    keywords: [
      'preschool games online free',
      'toddler tap games browser',
      'early learner coloring games',
      'kindergarten memory games',
      'simple shape color games',
    ],
  },
  {
    cluster: 'Age Group Teens & Students',
    canonicalUrl: '/games-for-students',
    dimension: 'educational',
    priority: 'P1',
    searchIntent: 'category-discovery',
    keywords: [
      'games for students online',
      'school break browser games',
      'study break brain games',
      'student typing practice',
      'middle school math games',
      'high school trivia games',
      'coding practice games for students',
      'geography games for students',
    ],
  },
  {
    cluster: 'Educational Classroom',
    canonicalUrl: '/classroom-games',
    dimension: 'educational',
    priority: 'P1',
    searchIntent: 'category-discovery',
    keywords: [
      'classroom warmup games online',
      'teacher whiteboard quiz games',
      'computer lab typing games',
      'no login classroom games',
      'math fluency classroom games',
      'spelling bee classroom game',
      'educational browser games free',
    ],
  },
  {
    cluster: 'Age Group Adults & Seniors',
    canonicalUrl: '/games-for-adults',
    dimension: 'age-group',
    priority: 'P1',
    searchIntent: 'category-discovery',
    keywords: [
      'free puzzle games for adults',
      'word games for adults online',
      'desk break games for adults',
      'smart browser games for adults',
      'relaxing games for adults',
      'strategy games for adults online',
    ],
  },
  {
    cluster: 'Age Group Seniors',
    canonicalUrl: '/games-for-seniors',
    dimension: 'age-group',
    priority: 'P1',
    searchIntent: 'category-discovery',
    keywords: [
      'free games for seniors online',
      'large text browser games',
      'memory games for seniors',
      'solitaire for seniors free',
      'word search for seniors online',
      'calm puzzle games for older adults',
      'classic card games for seniors',
    ],
  },
  {
    cluster: 'Age Group Teens',
    canonicalUrl: '/games-for-teens',
    dimension: 'age-group',
    priority: 'P1',
    searchIntent: 'category-discovery',
    keywords: [
      'cool games for teens online',
      'aim trainer for teens',
      'speed games for teenagers',
      'racing browser games teens',
      'two player games for teens',
      'arcade shooter games teens',
    ],
  },
  {
    cluster: 'Difficulty Tiers Easy & Hard',
    canonicalUrl: '/easy-games',
    dimension: 'difficulty',
    priority: 'P2',
    searchIntent: 'category-discovery',
    keywords: [
      'easy online games',
      'simple browser games',
      'beginner puzzle games',
      'casual easy games no timer',
      'relaxed easy web games',
      'easy games to play right now',
    ],
  },
  {
    cluster: 'Difficulty Tiers Hard & Challenge',
    canonicalUrl: '/hard-games',
    dimension: 'difficulty',
    priority: 'P2',
    searchIntent: 'category-discovery',
    keywords: [
      'hard online games',
      'difficult browser puzzles',
      'challenging logic games online',
      'expert minesweeper and sudoku',
      'hard skill games browser',
      'tough arcade games online',
    ],
  },
  {
    cluster: 'Daily Challenges Hub',
    canonicalUrl: '/daily-games',
    dimension: 'daily-challenge',
    priority: 'P0',
    searchIntent: 'transactional-play',
    keywords: [
      'daily games',
      'daily puzzle games',
      'daily online games',
      'daily challenges games',
      'new puzzle every day',
      'daily sudoku and word game',
      'daily typing challenge',
      'daily brain training games',
      'daily mental math challenge',
      'daily word puzzle free',
      'daily number memory test',
      'daily pattern recognition',
      'daily logic puzzle online',
      'daily streak browser games',
      'shareable daily game challenge',
    ],
  },
  {
    cluster: 'Random Game Discovery',
    canonicalUrl: '/random-game',
    dimension: 'user-intent',
    priority: 'P1',
    searchIntent: 'transactional-play',
    keywords: [
      'random game',
      'play a random game',
      'random online game generator',
      'pick a random game to play',
      'surprise browser game',
      'random mini game online',
      'spin random game wheel',
    ],
  },
  {
    cluster: 'Session Duration 1 Minute & 5 Minute',
    canonicalUrl: '/1-minute-games',
    dimension: 'long-tail',
    priority: 'P1',
    searchIntent: 'category-discovery',
    keywords: [
      '1 minute games online',
      '60 second browser games',
      'one minute typing and math games',
      'ultra quick mini games',
      '30 second reflex games',
      'fast coffee break web games',
    ],
  },
  {
    cluster: 'Session Duration 5 Minute',
    canonicalUrl: '/5-minute-games',
    dimension: 'long-tail',
    priority: 'P1',
    searchIntent: 'category-discovery',
    keywords: [
      '5 minute games online',
      'five minute browser games',
      'short puzzle games for breaks',
      'lunch break browser games',
      'five minute strategy games',
    ],
  },
  {
    cluster: 'Two-Player & Local Friends',
    canonicalUrl: '/2-player-games',
    dimension: 'user-intent',
    priority: 'P0',
    searchIntent: 'category-discovery',
    keywords: [
      '2 player games online',
      'two player games same keyboard',
      'local 2 player browser games',
      'pass and play web games',
      '2 player games on one computer',
      '2 player board games online free',
      'two player tablet games',
      'head to head browser games',
      '2 player pong and checkers',
    ],
  },
  {
    cluster: 'Offline & Local Storage Play',
    canonicalUrl: '/offline-games',
    dimension: 'user-intent',
    priority: 'P1',
    searchIntent: 'category-discovery',
    keywords: [
      'offline browser games',
      'games that work without wifi in browser',
      'offline minesweeper and snake',
      'offline sudoku and solitaire',
      'local html5 games no internet',
      'cached web games offline',
    ],
  },
  {
    cluster: 'Party & Group Game Night',
    canonicalUrl: '/party-games',
    dimension: 'seasonal',
    priority: 'P1',
    searchIntent: 'category-discovery',
    keywords: [
      'party games online browser',
      'game night web games free',
      'group trivia browser games',
      'living room laptop party games',
      'pass and play party games online',
      'fun party mini games in browser',
      'birthday game night browser games',
      'couch party games no download',
    ],
  },
  {
    cluster: 'Consolidated Evergreen Intents Browser, No Download & Free',
    canonicalUrl: '/games',
    dimension: 'user-intent',
    priority: 'P0',
    searchIntent: 'category-discovery',
    keywords: [
      'browser games online free',
      'no download games online',
      'no login games in browser',
      'instant games no install',
      'free web games catalogue',
      'all free browser games',
    ],
  },
  {
    cluster: 'Consolidated Evergreen Intents Best, Stress Relief & Friends',
    canonicalUrl: '/popular-games',
    dimension: 'user-intent',
    priority: 'P0',
    searchIntent: 'category-discovery',
    keywords: [
      'best free online games',
      'best browser games to play',
      'top rated web games',
      'most fun online games',
      'cool browser games online',
    ],
  },
  {
    cluster: 'Consolidated Sub-Genre Intents Stress Relief & Calming',
    canonicalUrl: '/relaxing-games',
    dimension: 'user-intent',
    priority: 'P1',
    searchIntent: 'category-discovery',
    keywords: [
      'stress relief games online',
      'calming browser games free',
      'anti stress web games',
      'anxiety relief games no download',
      'mindful casual browser games',
    ],
  },
  {
    cluster: 'Consolidated Sub-Genre Intents Games With Friends',
    canonicalUrl: '/2-player-games',
    dimension: 'user-intent',
    priority: 'P0',
    searchIntent: 'category-discovery',
    keywords: [
      'games with friends online free',
      'games to play with friends same device',
      'local multiplayer games with friends',
      '2 player games with friends no download',
    ],
  },
  {
    cluster: 'Consolidated Sub-Genre Intents Car, Bike, Cricket, Football & Basketball',
    canonicalUrl: '/sports-games',
    dimension: 'category',
    priority: 'P1',
    searchIntent: 'category-discovery',
    keywords: [
      'cricket games online free',
      'football penalty games browser',
      'basketball shooting games online',
      'free sports browser games',
    ],
  },
  {
    cluster: 'Consolidated Sub-Genre Intents Cars & Bikes',
    canonicalUrl: '/racing-games',
    dimension: 'category',
    priority: 'P1',
    searchIntent: 'category-discovery',
    keywords: [
      'car games online free',
      'bike racing games in browser',
      'free car driving web games',
      'motorbike stunt games online',
    ],
  },
  {
    cluster: 'Consolidated Device & Classroom Intents',
    canonicalUrl: '/mobile-games',
    dimension: 'device',
    priority: 'P1',
    searchIntent: 'category-discovery',
    keywords: [
      'tablet games online free',
      'ipad browser games no download',
      'touchscreen web games free',
      'phone and tablet browser games',
    ],
  },
  {
    cluster: 'AEO Conversational Queries Discovery & No Download',
    canonicalUrl: '/games',
    dimension: 'question',
    priority: 'P0',
    searchIntent: 'informational',
    keywords: [
      'where can i play free online games',
      'what games can i play without downloading',
      'what games can i play without signing up',
      'which website has free browser games with no login',
    ],
  },
  {
    cluster: 'AEO Conversational Queries Best & Boredom',
    canonicalUrl: '/popular-games',
    dimension: 'question',
    priority: 'P0',
    searchIntent: 'informational',
    keywords: [
      'what are the best browser games',
      'what are the best free online games to play now',
    ],
  },
  {
    cluster: 'AEO Conversational Queries Boredom',
    canonicalUrl: '/games-when-bored',
    dimension: 'question',
    priority: 'P0',
    searchIntent: 'informational',
    keywords: [
      'what games can i play when bored',
      'what fun browser games can i play when bored',
    ],
  },
  {
    cluster: 'AEO Conversational Queries Two-Player & Friends',
    canonicalUrl: '/2-player-games',
    dimension: 'question',
    priority: 'P0',
    searchIntent: 'informational',
    keywords: [
      'what games can two people play on one computer',
      'what games can i play with friends',
      'what browser games support two players on one keyboard',
    ],
  },
  {
    cluster: 'AEO Conversational Queries Brain, Typing & Breaks',
    canonicalUrl: '/brain-games',
    dimension: 'question',
    priority: 'P0',
    searchIntent: 'informational',
    keywords: [
      'what are the best brain games for adults',
      'what free daily brain puzzles can i play online',
    ],
  },
  {
    cluster: 'AEO Conversational Queries Typing Practice',
    canonicalUrl: '/typing-games',
    dimension: 'question',
    priority: 'P0',
    searchIntent: 'informational',
    keywords: [
      'what games help me practice typing',
      'what free browser games improve typing speed',
    ],
  },
  {
    cluster: 'AEO Conversational Queries Office Break & 5 Minutes',
    canonicalUrl: '/quick-games',
    dimension: 'question',
    priority: 'P0',
    searchIntent: 'informational',
    keywords: [
      'what games can i play during an office break',
      'what games can i play in five minutes',
      'what quick browser games take under 5 minutes',
    ],
  },
  {
    cluster: 'AEO Conversational Queries Kids, Offline & Relaxing',
    canonicalUrl: '/games-for-kids',
    dimension: 'question',
    priority: 'P1',
    searchIntent: 'informational',
    keywords: [
      'what games can children play online',
      'what safe free browser games are good for kids',
    ],
  },
  {
    cluster: 'AEO Conversational Queries Offline',
    canonicalUrl: '/offline-games',
    dimension: 'question',
    priority: 'P1',
    searchIntent: 'informational',
    keywords: [
      'what games can i play offline',
      'what browser games work without wifi',
    ],
  },
  {
    cluster: 'AEO Conversational Queries Relaxing',
    canonicalUrl: '/relaxing-games',
    dimension: 'question',
    priority: 'P1',
    searchIntent: 'informational',
    keywords: [
      'what are some relaxing browser games',
      'what calming free games can i play in a browser',
    ],
  },
];

function resolveCanonicalUrl(url: string): string {
  if (!url.startsWith('/')) return url;
  const slug = url.slice(1);
  if (CONSOLIDATED_REDIRECTS[slug]) {
    return CONSOLIDATED_REDIRECTS[slug];
  }
  return url;
}

function classifyWordCountDimension(kw: string, fallback: KeywordDimension): KeywordDimension {
  const words = kw.trim().split(/\s+/).length;
  if (fallback === 'priority-head' || fallback === 'question' || fallback === 'regional-spelling' || fallback === 'seasonal' || fallback === 'daily-challenge' || fallback === 'device' || fallback === 'age-group' || fallback === 'educational' || fallback === 'difficulty') {
    return fallback;
  }
  if (words === 1) return 'single-word';
  if (words === 2) return 'two-word';
  if (words === 3) return 'three-word';
  return 'long-tail';
}

function buildKeywordRegistry(): KeywordRecord[] {
  const seen = new Set<string>();
  const records: KeywordRecord[] = [];

  const add = (
    rawKw: string,
    dimension: KeywordDimension,
    rawCanonicalUrl: string,
    cluster: string,
    priority: 'P0' | 'P1' | 'P2',
    searchIntent: KeywordRecord['searchIntent']
  ) => {
    const keyword = rawKw.trim().toLowerCase().replace(/\s+/g, ' ');
    if (!keyword || seen.has(keyword)) return;
    seen.add(keyword);
    const canonicalUrl = resolveCanonicalUrl(rawCanonicalUrl);
    records.push({
      keyword,
      dimension: classifyWordCountDimension(keyword, dimension),
      canonicalUrl,
      cluster,
      priority,
      searchIntent,
      monthlyVolume: 'unknown',
      difficulty: 'unknown',
    });
  };

  // 1. Curated head, intent, question, device, age, regional, party, daily groups
  for (const g of CURATED_GROUPS) {
    for (const kw of g.keywords) {
      add(kw, g.dimension, g.canonicalUrl, g.cluster, g.priority, g.searchIntent);
    }
  }

  // 2. Every Landing Page (strictly mapped to its own canonical URL so zero cannibalization occurs)
  for (const page of ALL_LANDING_PAGES) {
    const canonical = page.canonicalTarget || `/${page.slug}`;
    const baseName = page.name.toLowerCase();
    const dim: KeywordDimension =
      page.group === 'device'
        ? 'device'
        : page.group === 'audience'
          ? 'age-group'
          : page.group === 'seasonal'
            ? 'seasonal'
            : page.group === 'intent'
              ? 'user-intent'
              : 'category';

    const variants = [
      baseName,
      `free ${baseName}`,
      `${baseName} online`,
      `play ${baseName}`,
      `free ${baseName} online`,
      `best ${baseName}`,
      `${baseName} no download`,
    ];

    for (const v of variants) {
      add(v, dim, canonical, page.name, page.isPrimary ? 'P0' : 'P1', 'category-discovery');
    }
  }

  // 3. Every Published Game (113 games × unique name, play, online, free, browser, secondary variants)
  for (const game of PUBLISHED_GAMES) {
    const canonical = `/games/${game.slug}`;
    const cleanName = game.name.toLowerCase();
    const intent: KeywordRecord['searchIntent'] =
      game.seo.searchIntent === 'utility-benchmark' ? 'utility-benchmark' : 'transactional-play';

    const gameVariants = [
      cleanName,
      game.seo.primaryKeyword,
      ...game.seo.secondaryKeywords,
      `play ${cleanName}`,
      `${cleanName} online`,
      `free ${cleanName}`,
      `${cleanName} browser game`,
      `${cleanName} no download`,
      `play ${cleanName} online free`,
    ];

    for (const v of gameVariants) {
      add(v, 'game-name', canonical, game.name, game.featured ? 'P0' : 'P1', intent);
    }
  }

  return records;
}

export const KEYWORD_REGISTRY: KeywordRecord[] = buildKeywordRegistry();

export function getKeywordStats() {
  const byDimension: Record<string, number> = {};
  const byCanonical: Record<string, number> = {};
  for (const r of KEYWORD_REGISTRY) {
    byDimension[r.dimension] = (byDimension[r.dimension] || 0) + 1;
    byCanonical[r.canonicalUrl] = (byCanonical[r.canonicalUrl] || 0) + 1;
  }
  return {
    totalKeywords: KEYWORD_REGISTRY.length,
    uniqueCanonicalTargets: Object.keys(byCanonical).length,
    byDimension,
  };
}
