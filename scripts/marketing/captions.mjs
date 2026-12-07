import crypto from 'node:crypto';

export const CONTENT_TYPES = [
  'game_of_the_day',
  'high_score_challenge',
  'brain_challenge',
  'typing_speed_challenge',
  'puzzle_challenge',
  'weekend_gaming',
  'daily_challenges',
  'two_player_games',
  'seasonal_promotion',
];

/**
 * Selects the day's content theme deterministically without paid AI APIs.
 * Seasonal promotions are only chosen when genuinely relevant to the current calendar month.
 */
export function pickContentTypeForDate(date = new Date()) {
  const day = date.getUTCDay(); // 0=Sun..6=Sat
  const month = date.getUTCMonth() + 1; // 1..12
  const dom = date.getUTCDate();

  // Genuine seasonal relevance windows (e.g., New Year, Back to School, October Halloween/Autumn, December Holidays)
  if ((month === 12 && dom >= 15) || (month === 1 && dom <= 5) || (month === 9 && dom <= 10) || (month === 10 && dom >= 24)) {
    if (dom % 5 === 0) return 'seasonal_promotion';
  }

  switch (day) {
    case 1:
      return 'typing_speed_challenge';
    case 2:
      return 'brain_challenge';
    case 3:
      return 'puzzle_challenge';
    case 4:
      return 'daily_challenges';
    case 5:
      return 'two_player_games';
    case 6:
      return 'weekend_gaming';
    default:
      return 'game_of_the_day';
  }
}

export function buildUtmUrl(canonicalUrl, { platform, gameSlug, campaignId }) {
  const url = new URL(canonicalUrl);
  url.searchParams.set('utm_source', platform);
  url.searchParams.set('utm_medium', 'organic_social');
  url.searchParams.set('utm_campaign', 'gamestoplay_organic');
  url.searchParams.set('utm_content', campaignId || `${gameSlug}_${platform}`);
  return url.toString();
}

function getHeadlineAndHook(game, contentType, date = new Date()) {
  const month = date.getUTCMonth() + 1;
  const sessionNote = game.estimatedSessionMinutes <= 2 ? 'Quick 1-2 minute browser rounds.' : 'Jump straight in with zero downloads or sign-up.';

  switch (contentType) {
    case 'typing_speed_challenge':
      return {
        headline: `Test Your Speed in ${game.name}`,
        hook: `How fast and accurate are your keystrokes today? Practice real-time WPM and accuracy in ${game.name}.`,
        cta: 'Take the free browser challenge',
      };
    case 'brain_challenge':
      return {
        headline: `Daily Brain Workout: ${game.name}`,
        hook: `Sharpen focus, logic, and recall with ${game.name}. ${sessionNote}`,
        cta: 'Train your brain free in your browser',
      };
    case 'puzzle_challenge':
      return {
        headline: `Can You Solve ${game.name}?`,
        hook: `Put your pattern and strategy skills to the test in ${game.name}. ${game.shortDescription}`,
        cta: 'Solve it free online',
      };
    case 'daily_challenges':
      return {
        headline: `Today's Challenge: ${game.name}`,
        hook: `Fresh daily puzzle energy with ${game.name} — play directly in your browser with local progress tracking.`,
        cta: 'Play today’s challenge free',
      };
    case 'two_player_games':
      return {
        headline: `2-Player Matchup: ${game.name}`,
        hook: `Grab a friend on the same keyboard or screen for ${game.name}. No accounts, no installs — just instant head-to-head play.`,
        cta: 'Challenge a friend now',
      };
    case 'weekend_gaming':
      return {
        headline: `Weekend Pick: ${game.name}`,
        hook: `Unwind or chase a new personal best in ${game.name}. ${game.shortDescription}`,
        cta: 'Start playing free',
      };
    case 'high_score_challenge':
      return {
        headline: `Beat Your Best in ${game.name}`,
        hook: `Set a clean run and track your personal best in ${game.name} directly on your device.`,
        cta: 'Set your personal best',
      };
    case 'seasonal_promotion': {
      const seasonTag = month === 12 || month === 1 ? 'Winter Break' : month === 9 ? 'Study Break' : 'Autumn';
      return {
        headline: `${seasonTag} Browser Pick: ${game.name}`,
        hook: `Take a quick ${seasonNote.toLowerCase()} Play ${game.name} free in any desktop or mobile browser.`,
        cta: 'Play instant browser game',
      };
    }
    default:
      return {
        headline: `Game of the Day: ${game.name}`,
        hook: `${game.shortDescription} Play ${game.name} instantly with zero downloads or sign-ups.`,
        cta: 'Play free in browser',
      };
  }
}

function getHashtags(game, contentType, maxCount = 6) {
  const categoryTags = {
    typing: ['#TypingTest', '#TypingSpeed', '#KeyboardSkills'],
    speed: ['#ReactionTime', '#ClickSpeed', '#ReflexGame'],
    brain: ['#BrainGames', '#MemoryGame', '#MindTraining'],
    puzzle: ['#PuzzleGames', '#LogicPuzzles', '#BrainTeaser'],
    word: ['#WordGames', '#WordPuzzle', '#Vocabulary'],
    casual: ['#ArcadeGames', '#CasualGaming', '#BrowserGames'],
    racing: ['#RacingGames', '#ArcadeRacing', '#BrowserGames'],
    sports: ['#SportsGames', '#MiniGames', '#BrowserGames'],
    board: ['#BoardGames', '#StrategyGames', '#ClassicGames'],
    card: ['#CardGames', '#Solitaire', '#ClassicGames'],
    math: ['#MathGames', '#MentalMath', '#NumberPuzzle'],
    quiz: ['#TriviaGames', '#QuizTime', '#KnowledgeTest'],
    strategy: ['#StrategyGames', '#Tactics', '#BrowserGames'],
    relaxing: ['#CozyGames', '#RelaxingGames', '#CasualPlay'],
    twoplayer: ['#2PlayerGames', '#LocalMultiplayer', '#PartyGames'],
  };

  const base = [
    ...(categoryTags[game.category] || ['#BrowserGames', '#OnlineGames']),
    '#FreeOnlineGames',
    '#HTML5Games',
    '#GamesToPlay',
  ];

  if (contentType === 'two_player_games' && !base.includes('#2PlayerGames')) {
    base.unshift('#2PlayerGames');
  }
  return [...new Set(base)].slice(0, maxCount).join(' ');
}

export function selectPinterestBoard(boards, game) {
  if (!Array.isArray(boards) || boards.length === 0) return null;
  // 1. Prefer exact "Free Online Games" board
  const freeOnlineGames = boards.find((b) => (b.name || '').trim().toLowerCase() === 'free online games');
  if (freeOnlineGames) return freeOnlineGames;

  // 2. Otherwise reuse any suitable GamesToPlay / browser games board
  const brandOrGames = boards.find((b) => {
    const n = (b.name || '').toLowerCase();
    return n.includes('gamestoplay') || n.includes('games to play') || n.includes('browser games') || n.includes('online games');
  });
  if (brandOrGames) return brandOrGames;

  // 3. Otherwise category match or first available board
  const catLower = `${game?.category || ''} ${game?.categoryLabel || ''}`.toLowerCase();
  const matched = boards.find((b) => {
    const name = (b.name || '').toLowerCase();
    return (
      (game?.category && name.includes(game.category.toLowerCase())) ||
      (catLower.includes('puzzle') && name.includes('puzzle')) ||
      (catLower.includes('typing') && name.includes('typing')) ||
      name.includes('games')
    );
  });
  return matched || boards[0];
}

/**
 * Generates platform-specific captions, titles, UTM URLs, and SHA-256 captionHash.
 */
export function generateCampaignContent({ game, platform, contentType, date = new Date(), pinterestBoards = [] }) {
  const dateStamp = date.toISOString().slice(0, 10).replace(/-/g, '');
  const campaignId = `${game.slug}_${platform}_${dateStamp}`;
  const destinationUrl = buildUtmUrl(game.canonicalUrl, {
    platform,
    gameSlug: game.slug,
    campaignId,
  });

  const { headline, hook, cta } = getHeadlineAndHook(game, contentType, date);
  const controlsLine = game.supportedControls.length > 0 ? `Controls: ${game.supportedControls.slice(0, 3).join(' · ')}.` : '';

  let text = '';
  let pinTitle = '';
  let board = null;

  if (platform === 'instagram') {
    const tags = getHashtags(game, contentType, 7);
    text = [
      `${headline}`,
      '',
      hook,
      controlsLine,
      '',
      `${cta} at gamestoplay.online — tap the link in bio to play ${game.name} free with no downloads or sign-up.`,
      '',
      tags,
    ]
      .filter((line, idx, arr) => !(line === '' && arr[idx - 1] === ''))
      .join('\n');
  } else if (platform === 'facebook') {
    const tags = getHashtags(game, contentType, 4);
    text = [
      `${headline}`,
      '',
      hook,
      controlsLine,
      '',
      `${cta}: ${destinationUrl}`,
      '',
      tags,
    ]
      .filter((line, idx, arr) => !(line === '' && arr[idx - 1] === ''))
      .join('\n');
  } else {
    // Pinterest
    pinTitle = `${game.name} — Free Online ${game.categoryLabel} Game | GamesToPlay`.slice(0, 100);
    const tags = getHashtags(game, contentType, 5);
    text = [
      `${hook}`,
      `Category: ${game.categoryLabel}. ${controlsLine}`,
      `${cta} at GamesToPlay (no downloads, no sign-up).`,
      tags,
    ]
      .filter(Boolean)
      .join(' ')
      .slice(0, 495);
    board = selectPinterestBoard(pinterestBoards, game);
  }

  const captionHash = crypto.createHash('sha256').update(`${platform}::${game.id}::${text}`).digest('hex').slice(0, 16);

  return {
    campaignId,
    contentType,
    headline,
    cta,
    destinationUrl,
    text,
    pinTitle: pinTitle || undefined,
    boardServiceId: board?.serviceId || undefined,
    boardName: board?.name || undefined,
    captionHash,
  };
}
