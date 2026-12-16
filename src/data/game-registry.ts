import {
  ALL_LANDING_PAGES,
  CategoryDefinition,
  CONSOLIDATED_REDIRECTS,
  getCategoryBySlug,
  OFFLINE_VERIFIED_GAME_IDS,
  PrimaryCategoryId,
  SITE_URL,
} from './categories';
import { EXPANSION_GAMES } from './games-expansion';

export type GameCategory = PrimaryCategoryId;
export type ScoreDirection = 'higher' | 'lower';

export interface GameFaq {
  question: string;
  answer: string;
}

export interface GameDefinition {
  id: string;
  slug: string;
  name: string;
  category: PrimaryCategoryId;
  categorySlug: string;
  categoryLabel: string;
  subcategories: string[];
  tags: string[];
  shortDescription: string;
  difficultyModes: string[];
  supportedControls: ('Keyboard' | 'Mouse' | 'Touch')[];
  supportedDevices: ('Desktop' | 'Tablet' | 'Mobile')[];
  keyboardRecommended?: boolean;
  featured: boolean;
  quickGame: boolean;
  dailyEligible: boolean;
  isNew?: boolean;
  localTwoPlayer?: boolean;
  offlineReady?: boolean;
  difficultyLevel?: 'easy' | 'medium' | 'hard';
  scoreUnit: string;
  scoreDirection: ScoreDirection;
  storageSchemaVersion: number;
  updatedAt: string;
  published: boolean;
  indexable: boolean;
  seo: {
    primaryKeyword: string;
    secondaryKeywords: string[];
    searchIntent: 'transactional-play' | 'utility-benchmark' | 'informational-play';
    title: string;
    metaDescription: string;
    h1: string;
    canonicalUrl: string;
    intro: string;
    howToPlay: string[];
    desktopControls: string;
    mobileControls: string;
    rulesAndScoring: string;
    tips: string[];
    faqs?: GameFaq[];
  };
  relatedGameIds: string[];
}

const CORE_GAME_REGISTRY: GameDefinition[] = [
  // =========================================================================
  // CATEGORY A: TYPING & SPEED CHALLENGES (8 LIVE GAMES)
  // =========================================================================
  {
    id: 'typing-speed-test',
    slug: 'typing-test',
    name: 'Typing Speed Test',
    category: 'typing',
    categorySlug: 'typing-games',
    categoryLabel: 'Typing & Speed',
    subcategories: ['typing', 'speed', 'quick'],
    tags: ['typing', 'wpm', 'speed', 'quick', 'bored'],
    shortDescription: 'Measure net WPM, raw speed, accuracy, and consistency across timed word, paragraph, punctuation, and number modes.',
    difficultyModes: ['15s', '30s', '60s', '120s', '180s', '300s', '600s'],
    supportedControls: ['Keyboard', 'Touch'],
    supportedDevices: ['Desktop', 'Tablet', 'Mobile'],
    keyboardRecommended: true,
    featured: true,
    quickGame: true,
    dailyEligible: true,
    scoreUnit: 'WPM',
    scoreDirection: 'higher',
    storageSchemaVersion: 1,
    updatedAt: '2026-11-26',
    published: true,
    indexable: true,
    seo: {
      primaryKeyword: 'typing speed test',
      secondaryKeywords: [
        'typing test',
        'wpm test',
        '1 minute typing test',
        'typing test 5 minutes',
        'typing test 10 minutes',
        'online typing test',
      ],
      searchIntent: 'utility-benchmark',
      title: 'Typing Speed Test (1, 5 & 10 Minute WPM Test) | GamesToPlay',
      metaDescription: 'Take a free 1 minute, 5 minute, or 10 minute typing test online. Measure net WPM, accuracy, and consistency across words, paragraphs, punctuation, and numbers.',
      h1: 'Typing Speed Test Online',
      canonicalUrl: `${SITE_URL}/games/typing-test`,
      intro: 'Benchmark your real typing speed with standard net WPM, raw WPM, characters per minute, accuracy, and a second-by-second performance graph.',
      howToPlay: [
        'Select a test duration (15s, 30s, 1 min, 2 min, 3 min, 5 min, or 10 min) and choose Word, Paragraph, Punctuation, or Numbers mode.',
        'Click the typing box or start pressing keys; the timer starts automatically on your first keystroke.',
        'Type each word cleanly and press Space to advance. Use Backspace to fix mistakes in the active word.',
        'Review your net WPM, raw WPM, accuracy, consistency, and speed chart when the timer finishes.',
      ],
      desktopControls: 'Type directly with your physical keyboard. Press Tab then Enter (or click Restart) to start a fresh test immediately.',
      mobileControls: 'Tap the text area to open your on-screen keyboard. Note: physical keyboards provide the most accurate WPM benchmarks.',
      rulesAndScoring: 'Net WPM uses the standard formula: (correct characters ÷ 5) ÷ elapsed minutes. Raw WPM includes all typed characters ÷ 5 per minute. Consistency measures how steady your per-second pace remained.',
      tips: [
        'Prioritize 96%+ accuracy first; backspacing errors costs more time than slowing down slightly.',
        'Look one word ahead of the active cursor so your fingers stay in rhythm.',
        'Use the 60-second mode for standard WPM comparisons and 15s/30s for burst warmups.',
      ],
    },
    relatedGameIds: ['number-typing-test', 'coding-typing-test', 'word-typer', 'keyboard-tester'],
  },
  {
    id: 'number-typing-test',
    slug: 'number-typing-test',
    name: 'Number Typing Test',
    category: 'typing',
    categorySlug: 'typing-games',
    categoryLabel: 'Typing & Speed',
    subcategories: ['typing', 'speed', 'quick'],
    tags: ['typing', 'numbers', 'data-entry', 'quick'],
    shortDescription: 'Practice 10-key numeric keypad entry with integer, decimal, and currency drills measured in KPH and CPM.',
    difficultyModes: ['Integer', 'Decimal', 'Mixed Data Entry'],
    supportedControls: ['Keyboard', 'Touch'],
    supportedDevices: ['Desktop', 'Tablet', 'Mobile'],
    keyboardRecommended: true,
    featured: false,
    quickGame: true,
    dailyEligible: false,
    scoreUnit: 'CPM',
    scoreDirection: 'higher',
    storageSchemaVersion: 1,
    updatedAt: '2026-11-26',
    published: true,
    indexable: true,
    seo: {
      primaryKeyword: 'number typing test',
      secondaryKeywords: ['10 key typing test', 'numeric keypad practice', 'data entry typing test'],
      searchIntent: 'utility-benchmark',
      title: 'Number Typing Test - 10-Key Numeric Speed Practice | GamesToPlay',
      metaDescription: 'Improve 10-key numeric keypad speed and data-entry accuracy. Practice integers, decimals, and timed sequences with live CPM and KPH metrics.',
      h1: 'Number Typing & 10-Key Test',
      canonicalUrl: `${SITE_URL}/games/number-typing-test`,
      intro: 'Train numeric keypad muscle memory and top-row number accuracy with timed integer, decimal, and formatted data-entry sequences.',
      howToPlay: [
        'Choose Integer, Decimal, or Mixed mode and pick a 30s, 60s, or 120s timer.',
        'Start typing the highlighted number sequence and press Space or Enter after each entry.',
        'Track your characters per minute (CPM), keystrokes per hour (KPH), and error rate.',
      ],
      desktopControls: 'Use your keyboard NumPad (with Num Lock enabled) or top number row. Press Space or Enter to submit each number.',
      mobileControls: 'Tap the numeric input field or use the on-screen 10-key pad included inside the game area.',
      rulesAndScoring: 'CPM measures correct numeric keystrokes per minute; KPH multiplies CPM by 60, matching standard office data-entry benchmarks.',
      tips: [
        'Anchor your middle finger on the 5 key (marked with a tactile bump on most numeric keypads).',
        'Use your thumb for 0 and Enter to keep hand movement minimal.',
      ],
    },
    relatedGameIds: ['typing-speed-test', 'coding-typing-test', 'mental-math', 'keyboard-tester'],
  },
  {
    id: 'coding-typing-test',
    slug: 'coding-typing-test',
    name: 'Coding Typing Test',
    category: 'typing',
    categorySlug: 'typing-games',
    categoryLabel: 'Typing & Speed',
    subcategories: ['typing', 'speed'],
    tags: ['typing', 'coding', 'programming', 'speed'],
    shortDescription: 'Practice real syntax across JavaScript, TypeScript, Python, Java, C#, HTML, CSS, and SQL snippets.',
    difficultyModes: ['JavaScript', 'TypeScript', 'Python', 'Java', 'C#', 'HTML', 'CSS', 'SQL'],
    supportedControls: ['Keyboard'],
    supportedDevices: ['Desktop', 'Tablet'],
    keyboardRecommended: true,
    featured: true,
    quickGame: false,
    dailyEligible: false,
    scoreUnit: 'WPM',
    scoreDirection: 'higher',
    storageSchemaVersion: 1,
    updatedAt: '2026-11-26',
    published: true,
    indexable: true,
    seo: {
      primaryKeyword: 'coding typing test',
      secondaryKeywords: [
        'coding typing speed test',
        'javascript typing practice',
        'programming typing practice',
        'javascript typing test',
        'python typing test',
      ],
      searchIntent: 'utility-benchmark',
      title: 'Coding Typing Test & Speed Practice - JS, Python, TS | GamesToPlay',
      metaDescription: 'Take a free coding typing speed test with JavaScript typing practice and real syntax in TypeScript, Python, Java, C#, HTML, CSS, and SQL.',
      h1: 'Coding Typing Test',
      canonicalUrl: `${SITE_URL}/games/coding-typing-test`,
      intro: 'Build fluency with brackets, semicolons, operators, and indentation by typing clean, original code snippets in eight popular languages.',
      howToPlay: [
        'Pick one of the eight supported languages from the selector bar.',
        'Begin typing the highlighted code snippet. Leading line indentation advances automatically when you press Enter.',
        'Finish the full snippet to record your net coding WPM, accuracy, and completion time.',
      ],
      desktopControls: 'Type directly with a physical keyboard. Press Enter at line breaks; leading spaces are auto-aligned so you can focus on real syntax.',
      mobileControls: 'Physical keyboard is strongly recommended for coding punctuation and symbol accuracy.',
      rulesAndScoring: 'Coding WPM divides correct code characters by 5 over elapsed minutes, tracking symbol accuracy separately from typos.',
      tips: [
        'Practice reaching curly braces, brackets, and parentheses without looking down.',
        'Switch between Python, SQL, and TypeScript to strengthen different symbol patterns.',
      ],
    },
    relatedGameIds: ['typing-speed-test', 'number-typing-test', 'keyboard-tester', 'word-typer'],
  },
  {
    id: 'click-speed-test',
    slug: 'click-speed-test',
    name: 'Click Speed Test',
    category: 'typing',
    categorySlug: 'typing-games',
    categoryLabel: 'Typing & Speed',
    subcategories: ['speed', 'arcade', 'quick'],
    tags: ['speed', 'cps', 'arcade', 'quick', 'bored'],
    shortDescription: 'Measure your clicks per second (CPS) across 1, 5, 10, 15, 30, and 60-second timed bursts.',
    difficultyModes: ['1s', '5s', '10s', '15s', '30s', '60s'],
    supportedControls: ['Mouse', 'Touch'],
    supportedDevices: ['Desktop', 'Tablet', 'Mobile'],
    featured: true,
    quickGame: true,
    dailyEligible: false,
    scoreUnit: 'CPS',
    scoreDirection: 'higher',
    storageSchemaVersion: 1,
    updatedAt: '2026-11-26',
    published: true,
    indexable: true,
    seo: {
      primaryKeyword: 'click speed test',
      secondaryKeywords: ['cps test', 'clicking speed test', 'clicks per second', '5 second cps test', 'mouse click test'],
      searchIntent: 'utility-benchmark',
      title: 'Click Speed Test (CPS Test) - Clicks Per Second | GamesToPlay',
      metaDescription: 'How fast can you click? Test your clicks per second (CPS) in 1s, 5s, 10s, 15s, 30s, and 60s modes with instant personal best tracking.',
      h1: 'Click Speed Test (CPS)',
      canonicalUrl: `${SITE_URL}/click-speed-test`,
      intro: 'Test how many clicks or taps per second you can sustain across short bursts or endurance rounds with millisecond-accurate timers.',
      howToPlay: [
        'Select your preferred duration (5 seconds is the most common benchmark).',
        'Click or tap inside the click pad to beginthe timer starts on your very first press.',
        'Keep clicking rapidly until time expires to view your final CPS and total clicks.',
      ],
      desktopControls: 'Click rapidly inside the target pad using your mouse button or trackpad.',
      mobileControls: 'Tap the click pad rapidly with one or alternating fingers.',
      rulesAndScoring: 'CPS equals total registered pointer presses divided by the selected test duration in seconds.',
      tips: [
        'Keep your wrist relaxedtensing your forearm slows down 10-second and 30-second runs.',
        'Try both 1-second burst and 10-second endurance modes to compare peak vs sustained speed.',
      ],
    },
    relatedGameIds: ['spacebar-counter', 'reaction-time-test', 'aim-trainer', 'typing-speed-test'],
  },
  {
    id: 'reaction-time-test',
    slug: 'reaction-time-test',
    name: 'Reaction Time Test',
    category: 'typing',
    categorySlug: 'typing-games',
    categoryLabel: 'Typing & Speed',
    subcategories: ['speed', 'quick'],
    tags: ['speed', 'reaction', 'reflex', 'quick', 'bored'],
    shortDescription: 'Measure visual reflex speed in milliseconds across 5 randomized rounds with early-click detection.',
    difficultyModes: ['5 Rounds Standard'],
    supportedControls: ['Mouse', 'Keyboard', 'Touch'],
    supportedDevices: ['Desktop', 'Tablet', 'Mobile'],
    featured: true,
    quickGame: true,
    dailyEligible: false,
    scoreUnit: 'ms',
    scoreDirection: 'lower',
    storageSchemaVersion: 1,
    updatedAt: '2026-11-26',
    published: true,
    indexable: true,
    seo: {
      primaryKeyword: 'reaction time test',
      secondaryKeywords: ['reflex test', 'reaction speed test', 'visual reaction test'],
      searchIntent: 'utility-benchmark',
      title: 'Reaction Time Test - Millisecond Reflex Benchmark | GamesToPlay',
      metaDescription: 'Measure your visual reaction time in milliseconds across 5 randomized rounds with early-click guard, average score, and personal best tracking.',
      h1: 'Reaction Time Test',
      canonicalUrl: `${SITE_URL}/reaction-time-test`,
      intro: 'Test how quickly you respond to a sudden visual cue using high-precision browser timing across five consecutive rounds.',
      howToPlay: [
        'Click the arena or press Space to arm the test.',
        'Wait patiently during the red "Wait..." stateclicking early triggers a false start.',
        'As soon as the panel switches to bright green "CLICK NOW", click or press Space as fast as possible.',
        'Complete all 5 rounds to record your average and best reaction times in milliseconds.',
      ],
      desktopControls: 'Click anywhere in the reaction panel or press the Spacebar.',
      mobileControls: 'Tap the reaction panel immediately when the visual signal turns green.',
      rulesAndScoring: 'Measured with window.performance.now(). Lower millisecond averages are better. Note that monitor refresh rate, Bluetooth mice, and mobile touch latency typically add 15–60ms to raw readings.',
      tips: [
        'Focus on the center of the panel rather than staring at the text.',
        'A wired mouse or physical Spacebar generally exhibits lower hardware input latency than touchscreens.',
      ],
    },
    relatedGameIds: ['aim-trainer', 'click-speed-test', 'color-challenge', 'spacebar-counter'],
  },
  {
    id: 'spacebar-counter',
    slug: 'spacebar-counter',
    name: 'Spacebar Counter',
    category: 'typing',
    categorySlug: 'typing-games',
    categoryLabel: 'Typing & Speed',
    subcategories: ['speed', 'quick'],
    tags: ['speed', 'spacebar', 'keyboard', 'quick'],
    shortDescription: 'Count how fast you can press the spacebar across 5s, 10s, 15s, 30s, and 60s timed challenges.',
    difficultyModes: ['5s', '10s', '15s', '30s', '60s'],
    supportedControls: ['Keyboard', 'Touch'],
    supportedDevices: ['Desktop', 'Tablet', 'Mobile'],
    featured: false,
    quickGame: true,
    dailyEligible: false,
    scoreUnit: 'hits/s',
    scoreDirection: 'higher',
    storageSchemaVersion: 1,
    updatedAt: '2026-11-26',
    published: true,
    indexable: true,
    seo: {
      primaryKeyword: 'spacebar counter',
      secondaryKeywords: ['spacebar click speed test', 'spacebar test', 'spacebar speed test', 'spacebar clicker'],
      searchIntent: 'utility-benchmark',
      title: 'Spacebar Counter & Click Speed Test (5s–60s) | GamesToPlay',
      metaDescription: 'Test your spacebar click speed in 5, 10, 15, 30, and 60-second challenges. Counts genuine distinct presses without key-repeat cheating.',
      h1: 'Spacebar Counter & Speed Test',
      canonicalUrl: `${SITE_URL}/games/spacebar-counter`,
      intro: 'Measure distinct spacebar presses per second with built-in key-repeat protection so holding down the key never inflates your score.',
      howToPlay: [
        'Choose your test duration (5s, 10s, 15s, 30s, or 60s).',
        'Press the Spacebar (or tap the on-screen Spacebar button on mobile) to start the countdown.',
        'Hit the spacebar as rapidly as possible until time runs out.',
      ],
      desktopControls: 'Press and release the Spacebar repeatedly. Held-key auto-repeat events are filtered out automatically.',
      mobileControls: 'Tap the large Spacebar touch pad directly on screen.',
      rulesAndScoring: 'Only distinct keyup/keydown press cycles are counted. Your score is recorded as presses per second (hits/s).',
      tips: [
        'Use alternating index fingers or your dominant thumb depending on your keyboard switch travel.',
        'Short-travel laptop keys often allow faster rebound than heavy mechanical switches.',
      ],
    },
    relatedGameIds: ['click-speed-test', 'keyboard-tester', 'reaction-time-test', 'typing-speed-test'],
  },
  {
    id: 'keyboard-tester',
    slug: 'keyboard-tester',
    name: 'Keyboard Tester',
    category: 'typing',
    categorySlug: 'typing-games',
    categoryLabel: 'Typing & Speed',
    subcategories: ['typing', 'speed'],
    tags: ['keyboard', 'typing', 'speed', 'utility'],
    shortDescription: 'Interactive full QWERTY keyboard layout tester with real-time key activation, modifier detection, and event log.',
    difficultyModes: ['ANSI Full Layout', 'Compact 65% View'],
    supportedControls: ['Keyboard'],
    supportedDevices: ['Desktop'],
    keyboardRecommended: true,
    featured: false,
    quickGame: true,
    dailyEligible: false,
    scoreUnit: 'keys',
    scoreDirection: 'higher',
    storageSchemaVersion: 1,
    updatedAt: '2026-11-26',
    published: true,
    indexable: true,
    seo: {
      primaryKeyword: 'keyboard tester',
      secondaryKeywords: ['online keyboard test', 'key press tester', 'keyboard rollover test'],
      searchIntent: 'utility-benchmark',
      title: 'Online Keyboard Tester - Check Every Key & Switch | GamesToPlay',
      metaDescription: 'Test every key on your keyboard online. Verify key registration, modifier keys, simultaneous key rollover, and key codes instantly.',
      h1: 'Interactive Keyboard Tester',
      canonicalUrl: `${SITE_URL}/keyboard-tester`,
      intro: 'Diagnose sticky switches, check N-key rollover, and inspect real-time keyboard events across an interactive visual keyboard layout.',
      howToPlay: [
        'Press any key on your physical keyboardthe matching key illuminates live while held and stays marked green once tested.',
        'Check simultaneous key presses to inspect multi-key rollover.',
        'Inspect the event readout for exact event.key, event.code, and modifier flags, or click Reset to clear tested keys.',
      ],
      desktopControls: 'Press any key on your physical keyboard. Common browser shortcuts like Tab and Space are prevented from scrolling while the tester is active.',
      mobileControls: 'Designed for physical desktop or external Bluetooth keyboards.',
      rulesAndScoring: 'Tracks total unique keys verified and peak simultaneous keys held. No keystrokes ever leave your browser.',
      tips: [
        'Press and hold 4–6 adjacent keys at once to check whether your keyboard supports anti-ghosting.',
        'Note that OS-reserved keys like PrintScreen or Windows/Command may be intercepted by your operating system.',
      ],
    },
    relatedGameIds: ['typing-speed-test', 'spacebar-counter', 'coding-typing-test', 'number-typing-test'],
  },
  {
    id: 'aim-trainer',
    slug: 'aim-trainer',
    name: 'Aim Trainer',
    category: 'typing',
    categorySlug: 'typing-games',
    categoryLabel: 'Typing & Speed',
    subcategories: ['speed', 'arcade', 'quick'],
    tags: ['speed', 'aim', 'arcade', 'quick', 'bored'],
    shortDescription: 'Hit 30 randomly positioned targets as quickly and accurately as possible across three target sizes.',
    difficultyModes: ['Easy (Large)', 'Medium (Standard)', 'Hard (Precision)'],
    supportedControls: ['Mouse', 'Touch'],
    supportedDevices: ['Desktop', 'Tablet', 'Mobile'],
    featured: false,
    quickGame: true,
    dailyEligible: false,
    scoreUnit: 'ms/target',
    scoreDirection: 'lower',
    storageSchemaVersion: 1,
    updatedAt: '2026-11-26',
    published: true,
    indexable: true,
    seo: {
      primaryKeyword: 'aim trainer',
      secondaryKeywords: ['aim trainer online', 'mouse aim test', 'target click trainer', 'browser aim trainer'],
      searchIntent: 'utility-benchmark',
      title: 'Aim Trainer Online - Target Speed & Accuracy Test | GamesToPlay',
      metaDescription: 'Train mouse flick speed and click precision online. Hit 30 randomized targets with average acquisition time (ms) and accuracy percentage.',
      h1: 'Browser Aim Trainer',
      canonicalUrl: `${SITE_URL}/aim-trainer`,
      intro: 'Sharpen cursor control, flick accuracy, and target acquisition speed inside a responsive precision arena.',
      howToPlay: [
        'Pick Easy, Medium, or Hard target size.',
        'Click the starting target to launch the 30-target sprint.',
        'Click each newly spawned target accuratelymissed clicks reduce your accuracy percentage.',
      ],
      desktopControls: 'Aim with your mouse or trackpad and left-click targets inside the arena.',
      mobileControls: 'Tap targets directly with your fingerworks well on tablets and smartphones.',
      rulesAndScoring: 'Primary score is average target acquisition time in milliseconds (lower is faster), paired with click accuracy percentage.',
      tips: [
        'Disable OS mouse acceleration if you want consistent flick muscle memory.',
        'Aim for 95%+ accuracy on Medium before moving up to Hard precision targets.',
      ],
    },
    relatedGameIds: ['reaction-time-test', 'click-speed-test', 'snake-game', 'color-challenge'],
  },

  // =========================================================================
  // CATEGORY B: BRAIN GAMES (6 LIVE GAMES)
  // =========================================================================
  {
    id: 'visual-memory',
    slug: 'visual-memory-test',
    name: 'Visual Memory',
    category: 'brain',
    categorySlug: 'brain-games',
    categoryLabel: 'Brain Games',
    subcategories: ['memory', 'brain', 'quick'],
    tags: ['brain', 'memory', 'visual', 'quick', 'bored'],
    shortDescription: 'Memorize highlighted tile patterns on expanding grids and reproduce them accurately with three lives.',
    difficultyModes: ['Progressive Endless'],
    supportedControls: ['Mouse', 'Touch'],
    supportedDevices: ['Desktop', 'Tablet', 'Mobile'],
    featured: true,
    quickGame: true,
    dailyEligible: false,
    scoreUnit: 'Level',
    scoreDirection: 'higher',
    storageSchemaVersion: 1,
    updatedAt: '2026-11-26',
    published: true,
    indexable: true,
    seo: {
      primaryKeyword: 'visual memory test',
      secondaryKeywords: ['visual memory game', 'pattern memory test', 'grid memory game'],
      searchIntent: 'transactional-play',
      title: 'Visual Memory Test - Grid Pattern Recall Game | GamesToPlay',
      metaDescription: 'Test your spatial recall in Visual Memory. Memorize illuminated tiles across expanding grids and reach your highest level free online.',
      h1: 'Visual Memory Test',
      canonicalUrl: `${SITE_URL}/visual-memory-test`,
      intro: 'Remember the pattern of glowing tiles flashed briefly on screen, then click every matching square as the board grows larger.',
      howToPlay: [
        'Click Start to reveal the first highlighted tile pattern for a brief moment.',
        'Once the tiles flip back, click or tap every square that was illuminated.',
        'Three wrong squares in a round cost one life; clear all target tiles to advance to the next level.',
      ],
      desktopControls: 'Click grid squares with your mouse or navigate with Tab and Enter.',
      mobileControls: 'Tap grid tiles directly with generous touch spacing.',
      rulesAndScoring: 'Every completed level increases the number of target tiles and gradually expands the grid from 3×3 up to 7×7. You start with 3 lives.',
      tips: [
        'Group adjacent highlighted squares into recognizable geometric shapes (L-shapes, corners, or clusters).',
        'Focus on the empty spaces when more than half of a row is illuminated.',
      ],
    },
    relatedGameIds: ['sequence-memory', 'number-memory', 'memory-cards', 'color-challenge'],
  },
  {
    id: 'number-memory',
    slug: 'number-memory-test',
    name: 'Number Memory',
    category: 'brain',
    categorySlug: 'brain-games',
    categoryLabel: 'Brain Games',
    subcategories: ['memory', 'brain', 'quick'],
    tags: ['brain', 'memory', 'numbers', 'quick'],
    shortDescription: 'Memorize increasingly long digit strings before the reveal timer expires and enter them accurately.',
    difficultyModes: ['Standard Digit Span', 'Daily Challenge'],
    supportedControls: ['Keyboard', 'Touch'],
    supportedDevices: ['Desktop', 'Tablet', 'Mobile'],
    featured: true,
    quickGame: true,
    dailyEligible: true,
    scoreUnit: 'Digits',
    scoreDirection: 'higher',
    storageSchemaVersion: 1,
    updatedAt: '2026-11-26',
    published: true,
    indexable: true,
    seo: {
      primaryKeyword: 'number memory test',
      secondaryKeywords: ['digit span test', 'remember numbers game', 'number recall test'],
      searchIntent: 'transactional-play',
      title: 'Number Memory Test - Digit Span Recall Game | GamesToPlay',
      metaDescription: 'How many digits can you remember? Play the free online Number Memory Test with progressive digit lengths and instant visual comparison.',
      h1: 'Number Memory Test',
      canonicalUrl: `${SITE_URL}/number-memory-test`,
      intro: 'Challenge your short-term numeric recall by memorizing digit strings that grow by one digit every round.',
      howToPlay: [
        'Press Start to display the current number while the countdown bar ticks down.',
        'Once hidden, type the exact sequence from memory and press Enter or Submit.',
        'If you miss a digit, the result screen highlights exactly where your entry diverged.',
      ],
      desktopControls: 'Type digits using your keyboard and press Enter to submit or continue to the next level.',
      mobileControls: 'Use your device numeric keypad or the built-in tap buttons.',
      rulesAndScoring: 'Level 1 starts with 1 digit and increases by 1 digit each round. Your score equals the highest digit length recalled without error.',
      tips: [
        'Chunk long numbers into groups of 3 or 4 digits (just like phone numbers).',
        'Say the grouped digits silently in rhythm before the timer ends.',
      ],
    },
    relatedGameIds: ['visual-memory', 'sequence-memory', 'mental-math', 'number-typing-test'],
  },
  {
    id: 'sequence-memory',
    slug: 'sequence-memory-test',
    name: 'Sequence Memory',
    category: 'brain',
    categorySlug: 'brain-games',
    categoryLabel: 'Brain Games',
    subcategories: ['memory', 'brain', 'quick'],
    tags: ['brain', 'memory', 'sequence', 'quick'],
    shortDescription: 'Watch a growing chain of illuminated pads and musical tones, then repeat the exact sequence.',
    difficultyModes: ['3×3 Standard Grid'],
    supportedControls: ['Mouse', 'Touch', 'Keyboard'],
    supportedDevices: ['Desktop', 'Tablet', 'Mobile'],
    featured: false,
    quickGame: true,
    dailyEligible: false,
    scoreUnit: 'Steps',
    scoreDirection: 'higher',
    storageSchemaVersion: 1,
    updatedAt: '2026-11-26',
    published: true,
    indexable: true,
    seo: {
      primaryKeyword: 'sequence memory test',
      secondaryKeywords: ['sequence memory game', 'pattern sequence test', 'memory sequence challenge'],
      searchIntent: 'transactional-play',
      title: 'Sequence Memory Test - Pattern & Tone Recall | GamesToPlay',
      metaDescription: 'Play Sequence Memory online. Watch and listen as the 3×3 pad sequence grows one step longer every round and test your recall limit.',
      h1: 'Sequence Memory Test',
      canonicalUrl: `${SITE_URL}/sequence-memory-test`,
      intro: 'Follow an ever-lengthening sequence of flashing tiles paired with distinct synthesized tones, then replay every step in exact order.',
      howToPlay: [
        'Press Start and watch the 3×3 board illuminate one pad after another.',
        'Wait for the "Your turn" indicator, then click or press the matching pads in exact order.',
        'Each cleared round appends one new step to the existing sequence.',
      ],
      desktopControls: 'Click pads with your mouse or press number keys 1–9 matching the 3×3 grid.',
      mobileControls: 'Tap each illuminated pad in sequence.',
      rulesAndScoring: 'One wrong tap ends the run. Your final score is the highest sequence length successfully repeated.',
      tips: [
        'Keep sound enabledeach of the 9 pads plays a distinct musical pitch to pair auditory and spatial memory.',
        'Trace the path mentally like connecting dots across the 3×3 square.',
      ],
    },
    relatedGameIds: ['visual-memory', 'number-memory', 'memory-cards', 'color-challenge'],
  },
  {
    id: 'mental-math',
    slug: 'mental-math',
    name: 'Mental Math',
    category: 'brain',
    categorySlug: 'brain-games',
    categoryLabel: 'Brain Games',
    subcategories: ['brain', 'quick'],
    tags: ['brain', 'math', 'quick', 'bored'],
    shortDescription: 'Solve rapid addition, subtraction, multiplication, division, and mixed arithmetic problems against a 60-second clock.',
    difficultyModes: ['Mixed', 'Addition', 'Subtraction', 'Multiplication', 'Division'],
    supportedControls: ['Keyboard', 'Touch'],
    supportedDevices: ['Desktop', 'Tablet', 'Mobile'],
    featured: true,
    quickGame: true,
    dailyEligible: true,
    scoreUnit: 'pts',
    scoreDirection: 'higher',
    storageSchemaVersion: 1,
    updatedAt: '2026-11-26',
    published: true,
    indexable: true,
    seo: {
      primaryKeyword: 'mental math',
      secondaryKeywords: ['mental math speed test', 'math speed test', 'mental arithmetic game', 'quick math game'],
      searchIntent: 'transactional-play',
      title: 'Mental Math Speed Game - Free Arithmetic Challenge | GamesToPlay',
      metaDescription: 'Sharpen quick arithmetic in 60-second Mental Math sprints. Practice addition, subtraction, multiplication, division, or adaptive mixed mode.',
      h1: 'Mental Math Speed Challenge',
      canonicalUrl: `${SITE_URL}/mental-math`,
      intro: 'Race the 60-second clock solving crisp arithmetic prompts that adapt smoothly as your streak grows.',
      howToPlay: [
        'Select Mixed operations or focus on Addition, Subtraction, Multiplication, or Division, plus Easy, Medium, or Hard scaling.',
        'Type the answercorrect answers advance automatically as soon as the digits match, with no need to press Enter.',
        'Build consecutive streaks to multiply points earned per solved equation.',
      ],
      desktopControls: 'Type digits on your keyboard or NumPad. Press Tab or Skip if you get stuck.',
      mobileControls: 'Tap the built-in numeric keypad directly below the equation.',
      rulesAndScoring: 'Each solved equation awards base points plus a streak bonus. Division problems always produce clean whole-number answers.',
      tips: [
        'Break two-digit multiplications into tens and ones (e.g., 14 × 7 = 70 + 28 = 98).',
        'Because correct answers submit automatically, keep your eyes on the next equation immediately.',
      ],
    },
    relatedGameIds: ['number-memory', 'number-typing-test', '2048', 'color-challenge'],
  },
  {
    id: 'memory-cards',
    slug: 'memory-cards',
    name: 'Memory Cards',
    category: 'brain',
    categorySlug: 'brain-games',
    categoryLabel: 'Brain Games',
    subcategories: ['memory', 'brain', 'puzzle'],
    tags: ['brain', 'memory', 'puzzle', 'bored'],
    shortDescription: 'Flip and match hidden symbol pairs across 4×3, 4×4, and 6×4 boards with multiple crisp vector themes.',
    difficultyModes: ['4×3 (12 Cards)', '4×4 (16 Cards)', '6×4 (24 Cards)'],
    supportedControls: ['Mouse', 'Touch', 'Keyboard'],
    supportedDevices: ['Desktop', 'Tablet', 'Mobile'],
    featured: false,
    quickGame: true,
    dailyEligible: false,
    scoreUnit: 'moves',
    scoreDirection: 'lower',
    storageSchemaVersion: 1,
    updatedAt: '2026-11-26',
    published: true,
    indexable: true,
    seo: {
      primaryKeyword: 'memory cards game',
      secondaryKeywords: ['memory card game online', 'matching cards game', 'concentration card game', 'flip card memory'],
      searchIntent: 'transactional-play',
      title: 'Memory Cards Game - Free Online Card Matching | GamesToPlay',
      metaDescription: 'Play classic Memory Cards online. Match geometric, nature, and icon pairs across 12, 16, or 24-card grids and beat your lowest move count.',
      h1: 'Memory Cards Matching Game',
      canonicalUrl: `${SITE_URL}/memory-cards`,
      intro: 'Flip two cards per turn, remember symbol positions, and clear the entire deck in as few moves and seconds as possible.',
      howToPlay: [
        'Select a board size (12, 16, or 24 cards) and choose an icon theme.',
        'Click or tap two face-down cards to reveal their symbols.',
        'Matching pairs stay revealed; mismatched cards flip back after a brief pause.',
      ],
      desktopControls: 'Click cards with your mouse or use Tab and Enter.',
      mobileControls: 'Tap cards directlylarge card targets adapt cleanly to narrow screens.',
      rulesAndScoring: 'Completing the board records your total moves and elapsed time. Fewer moves indicate sharper recall efficiency.',
      tips: [
        'Clear cards row by row at the start so you build a clean mental map instead of clicking randomly.',
        'Always finish a known pair immediately when you uncover its match.',
      ],
    },
    relatedGameIds: ['visual-memory', 'sequence-memory', 'number-memory', 'word-search'],
  },
  {
    id: 'color-challenge',
    slug: 'color-challenge',
    name: 'Color Challenge',
    category: 'brain',
    categorySlug: 'brain-games',
    categoryLabel: 'Brain Games',
    subcategories: ['brain', 'speed', 'quick'],
    tags: ['brain', 'color', 'stroop', 'quick'],
    shortDescription: 'Two visual focus modes: classic Stroop Word-vs-Ink conflict test and Odd-Color-Out shade discrimination.',
    difficultyModes: ['Stroop Ink Match', 'Odd Shade Grid'],
    supportedControls: ['Mouse', 'Keyboard', 'Touch'],
    supportedDevices: ['Desktop', 'Tablet', 'Mobile'],
    featured: false,
    quickGame: true,
    dailyEligible: false,
    scoreUnit: 'pts',
    scoreDirection: 'higher',
    storageSchemaVersion: 1,
    updatedAt: '2026-11-26',
    published: true,
    indexable: true,
    seo: {
      primaryKeyword: 'color challenge game',
      secondaryKeywords: ['color perception game', 'stroop test online', 'color perception test', 'color matching game'],
      searchIntent: 'transactional-play',
      title: 'Color Challenge & Stroop Test Online | GamesToPlay',
      metaDescription: 'Play the Stroop Ink-vs-Word attention challenge and Odd-Shade visual discrimination test free in your browser with instant scoring.',
      h1: 'Color Challenge & Stroop Test',
      canonicalUrl: `${SITE_URL}/color-challenge`,
      intro: 'Test selective attention by naming the ink color rather than the printed word, or spot subtle shade differences on a growing color grid.',
      howToPlay: [
        'In Stroop Ink Match, pick the button matching the INK COLOR of the displayed wordignore what the word spells.',
        'In Odd Shade Grid, spot and click the single square whose brightness or hue differs from the rest.',
        'Score as many accurate picks as possible in 45 seconds without breaking your streak.',
      ],
      desktopControls: 'Click color buttons or press keys 1–4 in Stroop mode; click the odd tile in Shade mode.',
      mobileControls: 'Tap the labeled color buttons or tap the odd tile on screen.',
      rulesAndScoring: 'Each correct answer adds points and increases your streak; wrong choices reset your streak and subtract 2 seconds. Note: Odd Shade relies on subtle color contrast and may not suit all color-vision profiles.',
      tips: [
        'In Stroop mode, slightly defocus from reading the letters and focus on the color block first.',
        'In Odd Shade mode, scan diagonally across the grid to let peripheral vision catch the contrast difference.',
      ],
    },
    relatedGameIds: ['reaction-time-test', 'visual-memory', 'mental-math', 'aim-trainer'],
  },

  // =========================================================================
  // CATEGORY C: ONLINE CASUAL GAMES (5 LIVE GAMES)
  // =========================================================================
  {
    id: '2048',
    slug: '2048',
    name: '2048',
    category: 'casual',
    categorySlug: 'online-games',
    categoryLabel: 'Casual Games',
    subcategories: ['casual', 'puzzle'],
    tags: ['casual', 'puzzle', '2048', 'bored'],
    shortDescription: 'Slide and merge matching number tiles toward 2048 and beyond with 4×4 or 5×5 boards, Undo, and auto-save.',
    difficultyModes: ['Classic 4×4', 'Expanded 5×5'],
    supportedControls: ['Keyboard', 'Touch'],
    supportedDevices: ['Desktop', 'Tablet', 'Mobile'],
    featured: true,
    quickGame: false,
    dailyEligible: false,
    scoreUnit: 'pts',
    scoreDirection: 'higher',
    storageSchemaVersion: 1,
    updatedAt: '2026-11-26',
    published: true,
    indexable: true,
    seo: {
      primaryKeyword: '2048 game',
      secondaryKeywords: ['play 2048 online', '2048 puzzle', 'number merge game'],
      searchIntent: 'transactional-play',
      title: 'Play 2048 Online Free - 4×4 & 5×5 With Undo | GamesToPlay',
      metaDescription: 'Play 2048 free in your browser with Classic 4×4 and 5×5 modes, one-step Undo, automatic board saving, swipe gestures, and keyboard controls.',
      h1: 'Play 2048 Online',
      canonicalUrl: `${SITE_URL}/2048`,
      intro: 'Slide numbered tiles across the grid to combine identical powers of two until you forge the 2048 tileor keep merging for a higher score.',
      howToPlay: [
        'Press Arrow keys, WASD, or swipe in any direction to slide every tile across the board.',
        'When two tiles with the same number collide, they merge into a single tile worth their sum.',
        'A new 2 or 4 tile spawns after every valid move. Keep merging before the board fills with no legal moves left.',
      ],
      desktopControls: 'Arrow keys or W/A/S/D to slide tiles. Press Z or click Undo to revert your previous move.',
      mobileControls: 'Swipe up, down, left, or right directly on the board, or use the compact directional controls.',
      rulesAndScoring: 'Every merge adds the new tile value to your score. Your current board saves automatically in your browser so you can resume later.',
      tips: [
        'Anchor your highest tile in one corner (such as bottom-left) and avoid sliding away from that edge.',
        'Build a descending chain along the edge beside your corner tile so merges cascade smoothly.',
      ],
    },
    relatedGameIds: ['minesweeper', 'snake-game', 'mental-math', 'connect-four'],
  },
  {
    id: 'snake-game',
    slug: 'snake-game',
    name: 'Snake',
    category: 'casual',
    categorySlug: 'online-games',
    categoryLabel: 'Casual Games',
    subcategories: ['casual', 'arcade'],
    tags: ['casual', 'arcade', 'snake', 'bored'],
    shortDescription: 'Classic grid Snake rendered on a sharp high-DPI canvas with speed levels, visual themes, and swipe/D-pad controls.',
    difficultyModes: ['Relaxed', 'Classic', 'Turbo'],
    supportedControls: ['Keyboard', 'Touch'],
    supportedDevices: ['Desktop', 'Tablet', 'Mobile'],
    featured: true,
    quickGame: true,
    dailyEligible: false,
    scoreUnit: 'pts',
    scoreDirection: 'higher',
    storageSchemaVersion: 1,
    updatedAt: '2026-11-26',
    published: true,
    indexable: true,
    seo: {
      primaryKeyword: 'snake game',
      secondaryKeywords: ['play snake online', 'classic snake game', 'snake arcade game'],
      searchIntent: 'transactional-play',
      title: 'Classic Snake Game Online - Free Browser Arcade | GamesToPlay',
      metaDescription: 'Play classic Snake free online with smooth canvas rendering, Relaxed/Classic/Turbo speeds, board themes, keyboard controls, and mobile touch D-pad.',
      h1: 'Classic Snake Game Online',
      canonicalUrl: `${SITE_URL}/snake-game`,
      intro: 'Steer the growing snake across the arena, collect energy apples, and survive as long as possible without hitting walls or your own tail.',
      howToPlay: [
        'Choose your speed (Relaxed, Classic, or Turbo) and optional wrap-around wall mode.',
        'Steer with Arrow keys, WASD, touch swipes, or the on-screen D-pad.',
        'Each apple increases your length and score. Press Space or Pause anytime to take a breather.',
      ],
      desktopControls: 'Arrow keys or W/A/S/D to steer. Spacebar pauses or resumes gameplay.',
      mobileControls: 'Swipe across the game board or tap the responsive on-screen D-pad.',
      rulesAndScoring: 'Each apple awards 10 points (15 points on Turbo). Input buffering prevents accidental self-collisions when pressing two directions rapidly.',
      tips: [
        'Use wide zig-zag sweeps across the grid once your snake grows long so you never box yourself in.',
        'Pause automatically engages if you switch browser tabs so you never lose a run unexpectedly.',
      ],
    },
    relatedGameIds: ['2048', 'minesweeper', 'aim-trainer', 'connect-four'],
  },
  {
    id: 'tic-tac-toe',
    slug: 'tic-tac-toe',
    name: 'Tic Tac Toe',
    category: 'casual',
    categorySlug: 'online-games',
    categoryLabel: 'Casual Games',
    subcategories: ['casual', 'board', 'quick'],
    tags: ['casual', 'board', 'quick', 'bored'],
    shortDescription: 'Play 3×3 or 4×4 Tic Tac Toe against Easy, Medium, or Unbeatable Minimax AIor pass-and-play locally with a friend.',
    difficultyModes: ['vs Computer (Easy)', 'vs Computer (Medium)', 'vs Computer (Unbeatable)', 'Local 2 Players'],
    supportedControls: ['Mouse', 'Touch', 'Keyboard'],
    supportedDevices: ['Desktop', 'Tablet', 'Mobile'],
    featured: false,
    quickGame: true,
    dailyEligible: false,
    scoreUnit: 'wins',
    scoreDirection: 'higher',
    storageSchemaVersion: 1,
    updatedAt: '2026-11-26',
    published: true,
    indexable: true,
    seo: {
      primaryKeyword: 'tic tac toe online',
      secondaryKeywords: ['tic tac toe vs computer', 'two player tic tac toe', 'noughts and crosses'],
      searchIntent: 'transactional-play',
      title: 'Tic Tac Toe Online - vs Computer AI or 2 Player | GamesToPlay',
      metaDescription: 'Play Tic Tac Toe free online against Easy, Medium, or Unbeatable AI, or challenge a friend in Local 2-Player mode on 3×3 and 4×4 grids.',
      h1: 'Tic Tac Toe Online',
      canonicalUrl: `${SITE_URL}/tic-tac-toe`,
      intro: 'Enjoy crisp classic 3×3 Noughts and Crosses or expanded 4×4 strategy against a transparent local AI opponent or a second player on the same device.',
      howToPlay: [
        'Pick Solo vs Computer (Easy, Medium, or Unbeatable) or Local 2-Player mode.',
        'Switch between Classic 3×3 (3 in a row) and Extended 4×4 (4 in a row).',
        'Click or tap any empty cell to place X or O; winning lines highlight immediately.',
      ],
      desktopControls: 'Click any open square or navigate with Tab and Enter.',
      mobileControls: 'Tap any open square directly on the board.',
      rulesAndScoring: 'Align 3 marks horizontally, vertically, or diagonally on 3×3 (or 4 in a row on 4×4). Session win/draw/loss tallies update automatically.',
      tips: [
        'On 3×3, claiming the center square gives you access to four winning lines at once.',
        'Against Unbeatable AI, optimal play always forces a drawwatch out for two-way corner forks.',
      ],
    },
    relatedGameIds: ['connect-four', 'minesweeper', '2048', 'snake-game'],
  },
  {
    id: 'minesweeper',
    slug: 'minesweeper',
    name: 'Minesweeper',
    category: 'casual',
    categorySlug: 'online-games',
    categoryLabel: 'Casual Games',
    subcategories: ['casual', 'puzzle'],
    tags: ['casual', 'puzzle', 'minesweeper', 'bored'],
    shortDescription: 'Classic logic mine-clearing with first-click safety guarantee, flood-fill reveal, chording, and mobile flag toggle.',
    difficultyModes: ['Beginner (9×9)', 'Intermediate (14×14)', 'Expert (16×22)'],
    supportedControls: ['Mouse', 'Touch'],
    supportedDevices: ['Desktop', 'Tablet', 'Mobile'],
    featured: true,
    quickGame: false,
    dailyEligible: false,
    scoreUnit: 'sec',
    scoreDirection: 'lower',
    storageSchemaVersion: 1,
    updatedAt: '2026-11-26',
    published: true,
    indexable: true,
    seo: {
      primaryKeyword: 'minesweeper online',
      secondaryKeywords: ['free minesweeper', 'classic minesweeper', 'play minesweeper'],
      searchIntent: 'transactional-play',
      title: 'Minesweeper Online - Classic Logic Puzzle | GamesToPlay',
      metaDescription: 'Play free classic Minesweeper in your browser with guaranteed first-click safety, three board sizes, flag mode for mobile, and completion timer.',
      h1: 'Classic Minesweeper Online',
      canonicalUrl: `${SITE_URL}/minesweeper`,
      intro: 'Deduce hidden mine positions using numbered adjacency clues and clear every safe tile in the fastest time possible.',
      howToPlay: [
        'Select Beginner, Intermediate, or Expert difficulty.',
        'Click any tile to startyour first click and its immediate neighbors are guaranteed mine-free.',
        'Each revealed number tells you how many mines touch that tile across all 8 surrounding squares.',
        'Right-click (or toggle Flag mode on mobile) to mark suspected mines.',
      ],
      desktopControls: 'Left-click to reveal a tile, right-click to place or remove a flag. Click a revealed number once its adjacent flags match to chord-open remaining safe neighbors.',
      mobileControls: 'Tap tiles to reveal, or tap the Reveal / Flag mode toggle above the board to place flags cleanly.',
      rulesAndScoring: 'Clear all non-mine squares to win. Your fastest completion time (in seconds) is saved locally per difficulty.',
      tips: [
        'Look for corner 1s touching a single unrevealed squarethat square must be a mine.',
        'Use number chording after flagging mines to speed through large open sections.',
      ],
    },
    relatedGameIds: ['2048', 'connect-four', 'tic-tac-toe', 'memory-cards'],
  },
  {
    id: 'connect-four',
    slug: 'connect-four',
    name: 'Connect Four',
    category: 'casual',
    categorySlug: 'online-games',
    categoryLabel: 'Casual Games',
    subcategories: ['casual', 'board'],
    tags: ['casual', 'board', 'strategy', 'bored'],
    shortDescription: 'Drop discs into the 7×6 vertical grid against Easy, Medium, or Hard AI or challenge a friend locally.',
    difficultyModes: ['vs AI (Easy)', 'vs AI (Medium)', 'vs AI (Hard)', 'Local 2 Players'],
    supportedControls: ['Mouse', 'Touch', 'Keyboard'],
    supportedDevices: ['Desktop', 'Tablet', 'Mobile'],
    featured: false,
    quickGame: true,
    dailyEligible: false,
    scoreUnit: 'wins',
    scoreDirection: 'higher',
    storageSchemaVersion: 1,
    updatedAt: '2026-11-26',
    published: true,
    indexable: true,
    seo: {
      primaryKeyword: 'connect four online',
      secondaryKeywords: ['connect 4 game', 'connect four vs computer', 'two player board games'],
      searchIntent: 'transactional-play',
      title: 'Connect Four Online - Play vs AI or 2 Player | GamesToPlay',
      metaDescription: 'Play Connect Four free online against Easy, Medium, or Hard computer AI, or pass-and-play with a friend. Includes winning sequence highlights.',
      h1: 'Connect Four Online',
      canonicalUrl: `${SITE_URL}/connect-four`,
      intro: 'Outmaneuver a local computer opponent or a friend by stacking discs in a 7-column vertical board to connect four in a row.',
      howToPlay: [
        'Choose vs AI (Easy, Medium, or Hard) or Local 2-Player mode.',
        'Click any column (or press keys 1–7) to drop your disc into the lowest open slot.',
        'Be the first player to connect four discs horizontally, vertically, or diagonally.',
      ],
      desktopControls: 'Click a column or press number keys 1–7 to drop a disc.',
      mobileControls: 'Tap any column on the board to drop your disc.',
      rulesAndScoring: 'Standard 7×6 Connect Four rules. Local AI calculates strategic blocks and center control on Hard mode.',
      tips: [
        'Control the middle column (Column 4)every horizontal and diagonal four-in-a-row passes through the center.',
        'Set up double threats on two rows simultaneously so your opponent cannot block both.',
      ],
    },
    relatedGameIds: ['tic-tac-toe', 'minesweeper', '2048', 'snake-game'],
  },

  // =========================================================================
  // CATEGORY D: WORD TYPER & WORD GAMES (5 LIVE GAMES)
  // =========================================================================
  {
    id: 'word-typer',
    slug: 'word-typer',
    name: 'Word Typer',
    category: 'word',
    categorySlug: 'word-games',
    categoryLabel: 'Word Games',
    subcategories: ['word', 'typing', 'arcade', 'quick'],
    tags: ['word', 'typing', 'arcade', 'quick', 'bored'],
    shortDescription: 'Type displayed words rapidly against a 60-second clock with progressive word length, combo multipliers, and accuracy tracking.',
    difficultyModes: ['Standard', 'Hard Vocabulary'],
    supportedControls: ['Keyboard', 'Touch'],
    supportedDevices: ['Desktop', 'Tablet', 'Mobile'],
    keyboardRecommended: true,
    featured: true,
    quickGame: true,
    dailyEligible: false,
    scoreUnit: 'pts',
    scoreDirection: 'higher',
    storageSchemaVersion: 1,
    updatedAt: '2026-11-26',
    published: true,
    indexable: true,
    seo: {
      primaryKeyword: 'word typer',
      secondaryKeywords: ['word typing game online', 'word typing game', 'fast word typing', 'speed word game'],
      searchIntent: 'transactional-play',
      title: 'Word Typer - Fast Word Typing Arcade Game | GamesToPlay',
      metaDescription: 'Play Word Typer online. Type progressively tougher words before time expires, build streak combos, and track accuracy and WPM.',
      h1: 'Word Typer Speed Game',
      canonicalUrl: `${SITE_URL}/word-typer`,
      intro: 'Combine quick reading with fast keyboard rhythmtype each highlighted word cleanly to fuel your combo multiplier before the clock runs out.',
      howToPlay: [
        'Select Standard or Hard vocabulary and click Start or begin typing directly.',
        'Type every letter of the active wordcompleting the word automatically loads the next one.',
        'Maintain error-free words to grow your combo multiplier up to 5×.',
      ],
      desktopControls: 'Type letters directly on your keyboard. No need to press Space or Enter between words.',
      mobileControls: 'Tap the text input box to type on your mobile keyboard.',
      rulesAndScoring: 'Words grow longer as your score climbs. Typing a wrong letter flashes feedback and resets your active combo streak.',
      tips: [
        'Glance at the "Next Up" preview word while finishing the last two letters of the active word.',
        'Protecting your 5× combo yields far more points than rushing through typos.',
      ],
    },
    relatedGameIds: ['typing-speed-test', 'word-scramble', 'word-guessing', 'coding-typing-test'],
  },
  {
    id: 'word-scramble',
    slug: 'word-scramble-game',
    name: 'Word Scramble',
    category: 'word',
    categorySlug: 'word-games',
    categoryLabel: 'Word Games',
    subcategories: ['word', 'puzzle', 'quick'],
    tags: ['word', 'puzzle', 'scramble', 'quick', 'bored'],
    shortDescription: 'Unscramble jumbled letters with hints, Easy/Medium/Hard lengths, Timed Sprint, Untimed Zen, and Daily Challenge modes.',
    difficultyModes: ['Easy (4-5 letters)', 'Medium (6-7 letters)', 'Hard (8+ letters)', 'Daily Challenge'],
    supportedControls: ['Keyboard', 'Mouse', 'Touch'],
    supportedDevices: ['Desktop', 'Tablet', 'Mobile'],
    featured: true,
    quickGame: true,
    dailyEligible: true,
    scoreUnit: 'pts',
    scoreDirection: 'higher',
    storageSchemaVersion: 1,
    updatedAt: '2026-11-26',
    published: true,
    indexable: true,
    seo: {
      primaryKeyword: 'word scramble game',
      secondaryKeywords: ['word scramble game online', 'unscramble words game', 'word jumble game', 'daily word scramble'],
      searchIntent: 'transactional-play',
      title: 'Word Scramble Game Online - Free Word Jumble | GamesToPlay',
      metaDescription: 'Play Word Scramble online free with no sign-up. Unscramble jumbled letters by tapping tiles or typing, with hints, Timed Sprint, Zen, and Daily modes.',
      h1: 'Word Scramble Game Online',
      canonicalUrl: `${SITE_URL}/games/word-scramble-game`,
      intro: 'Unravel jumbled letter tiles into real English words across timed sprints, relaxed practice, or a 5-word daily challenge.',
      howToPlay: [
        'Choose Timed 90s Sprint, Untimed Practice, or today’s 5-word Daily Challenge.',
        'Click scrambled letter tiles in order or type directly on your keyboard to form the hidden word.',
        'Use Shuffle to get a fresh visual look at the letters, or Reveal Hint to lock in the next correct letter.',
      ],
      desktopControls: 'Type letters directly on your keyboard, press Backspace to undo, Space to shuffle tiles, or Enter to submit.',
      mobileControls: 'Tap scrambled tiles to place them into the answer slots; tap placed tiles to send them back.',
      rulesAndScoring: 'Longer words and hint-free solves earn higher point bonuses. Daily Challenge refreshes every day so everyone plays the same 5 words.',
      tips: [
        'Look for common prefixes and suffixes first (UN-, RE-, -ING, -TION, -ABLE).',
        'Hit Shuffle whenever your eyes get stuck on a misleading letter order.',
      ],
    },
    relatedGameIds: ['word-guessing', 'word-search', 'hangman', 'word-typer'],
  },
  {
    id: 'word-search',
    slug: 'word-search',
    name: 'Word Search',
    category: 'word',
    categorySlug: 'word-games',
    categoryLabel: 'Word Games',
    subcategories: ['word', 'puzzle'],
    tags: ['word', 'puzzle', 'word-search', 'bored'],
    shortDescription: 'Procedurally generated themed word grids with drag or click-to-select controls and a 4-tier accessibility hint system.',
    difficultyModes: ['Animals', 'Space', 'Nature', 'Geography', 'Technology', 'Food'],
    supportedControls: ['Mouse', 'Touch'],
    supportedDevices: ['Desktop', 'Tablet', 'Mobile'],
    featured: true,
    quickGame: false,
    dailyEligible: false,
    scoreUnit: 'sec',
    scoreDirection: 'lower',
    storageSchemaVersion: 1,
    updatedAt: '2026-11-26',
    published: true,
    indexable: true,
    seo: {
      primaryKeyword: 'word search game',
      secondaryKeywords: ['word search online', 'free word search', 'hidden word puzzle'],
      searchIntent: 'transactional-play',
      title: 'Word Search Online - Free Themed Word Grids | GamesToPlay',
      metaDescription: 'Play free online Word Search with procedurally generated grids, 6 themes, crisp large-letter cells, touch selection, and a 4-tier hint system.',
      h1: 'Free Online Word Search',
      canonicalUrl: `${SITE_URL}/word-search`,
      intro: 'Scan freshly generated letter grids across six curated themes to highlight hidden horizontal, vertical, and diagonal words.',
      howToPlay: [
        'Pick a theme (Animals, Space, Nature, Geography, Technology, or Food) and grid size (10×10 or 12×12).',
        'Press and drag from the first letter to the last letter of a wordor click the start letter and then the end letter.',
        'Need help? Use the progressive Hint button to reveal a word’s orientation, row/column, or starting cell.',
      ],
      desktopControls: 'Click-and-drag across letters in a straight line, or click start cell then end cell.',
      mobileControls: 'Tap the first letter and tap the last letteror touch-drag smoothly across cells.',
      rulesAndScoring: 'Find every word in the list to complete the grid. Fastest completion times are recorded per grid size.',
      tips: [
        'Scan for uncommon letters in your target word (like Q, Z, X, K, or V) to locate it quickly.',
        'Click-start-then-click-end selection makes diagonal words effortless on touchscreens.',
      ],
    },
    relatedGameIds: ['word-scramble', 'word-guessing', 'hangman', 'memory-cards'],
  },
  {
    id: 'hangman',
    slug: 'hangman',
    name: 'Hangman',
    category: 'word',
    categorySlug: 'word-games',
    categoryLabel: 'Word Games',
    subcategories: ['word', 'puzzle', 'quick'],
    tags: ['word', 'puzzle', 'hangman', 'quick', 'bored'],
    shortDescription: 'Deduce hidden themed words letter by letter before six wrong guesses complete the illustrated figure.',
    difficultyModes: ['All Themes', 'Animals', 'Science', 'Countries', 'Food', 'Sports'],
    supportedControls: ['Keyboard', 'Mouse', 'Touch'],
    supportedDevices: ['Desktop', 'Tablet', 'Mobile'],
    featured: false,
    quickGame: true,
    dailyEligible: false,
    scoreUnit: 'streak',
    scoreDirection: 'higher',
    storageSchemaVersion: 1,
    updatedAt: '2026-11-26',
    published: true,
    indexable: true,
    seo: {
      primaryKeyword: 'hangman online',
      secondaryKeywords: ['hangman game', 'free hangman', 'word guessing hangman'],
      searchIntent: 'transactional-play',
      title: 'Hangman Game Online - Free Themed Word Puzzle | GamesToPlay',
      metaDescription: 'Play classic Hangman free online across Animals, Science, Countries, Food, and Sports categories with hints, keyboard controls, and streak tracking.',
      h1: 'Hangman Online',
      canonicalUrl: `${SITE_URL}/hangman`,
      intro: 'Uncover the secret word one letter at a time using category clues and smart vowel-consonant deduction before you run out of guesses.',
      howToPlay: [
        'Pick a category theme to start a round immediately.',
        'Press letter keys on your keyboard or tap the on-screen A–Z keys to guess letters.',
        'Correct letters fill every matching blank; you have 6 allowed misses per word.',
      ],
      desktopControls: 'Type A–Z directly on your physical keyboard or click on-screen letter buttons.',
      mobileControls: 'Tap letters on the responsive on-screen keyboard.',
      rulesAndScoring: 'Consecutive solved words build your win streak. Using the optional clue reveals a helpful hint without costing a life.',
      tips: [
        'Start with high-frequency letters such as E, A, R, T, O, I, N, and S.',
        'Watch for common endings like -ER, -ING, or -ED to narrow down remaining consonants.',
      ],
    },
    relatedGameIds: ['word-guessing', 'word-scramble', 'word-search', 'word-typer'],
  },
  {
    id: 'word-guessing',
    slug: 'word-guessing',
    name: 'Word Guessing',
    category: 'word',
    categorySlug: 'word-games',
    categoryLabel: 'Word Games',
    subcategories: ['word', 'puzzle', 'quick'],
    tags: ['word', 'puzzle', 'daily', 'quick', 'bored'],
    shortDescription: 'Deduce the hidden 4, 5, or 6-letter word in six attempts across Daily and Unlimited modes with accessible feedback.',
    difficultyModes: ['5-Letter Daily', '4-Letter Unlimited', '5-Letter Unlimited', '6-Letter Unlimited'],
    supportedControls: ['Keyboard', 'Mouse', 'Touch'],
    supportedDevices: ['Desktop', 'Tablet', 'Mobile'],
    featured: true,
    quickGame: true,
    dailyEligible: true,
    scoreUnit: 'streak',
    scoreDirection: 'higher',
    storageSchemaVersion: 1,
    updatedAt: '2026-11-26',
    published: true,
    indexable: true,
    seo: {
      primaryKeyword: 'word guessing game',
      secondaryKeywords: ['five letter word game', 'daily word puzzle', 'guess the word online'],
      searchIntent: 'transactional-play',
      title: 'Word Guessing Game - Daily 4, 5 & 6-Letter Puzzle | GamesToPlay',
      metaDescription: 'Play free daily and unlimited 4, 5, and 6-letter Word Guessing online. Includes color + symbol cues, keyboard controls, and shareable results.',
      h1: 'Daily & Unlimited Word Guessing',
      canonicalUrl: `${SITE_URL}/word-guessing`,
      intro: 'Crack the secret 4, 5, or 6-letter English word within six guesses using exact-spot and present-letter feedback clues.',
      howToPlay: [
        'Choose Daily 5-Letter (new puzzle every day) or Unlimited 4, 5, or 6-letter mode.',
        'Type a valid English word and press Enter to check each letter.',
        'Green (✓) means the letter is in the exact spot; Amber (~) means it appears elsewhere; Slate (×) means it is not in the word.',
      ],
      desktopControls: 'Type letters on your physical keyboard, Backspace to erase, and Enter to submit a guess.',
      mobileControls: 'Tap the built-in QWERTY keyboard with live clue coloring.',
      rulesAndScoring: 'Solve within 6 tries to extend your local win streak. Non-color symbols (✓, ~, ×) appear alongside tile colors for colorblind clarity.',
      tips: [
        'Open with a word containing 2–3 distinct vowels and common consonants (like CRANE, SLATE, or AUDIO).',
        'Remember that target words can occasionally contain repeated letters.',
      ],
    },
    relatedGameIds: ['word-scramble', 'hangman', 'word-search', 'word-typer'],
  },
];

const CORE_EXTRA_TAGS: Record<string, string[]> = {
  'typing-speed-test': ['1-minute', 'educational', 'students', 'classroom', 'adults', 'teens', 'daily', 'challenge'],
  'number-typing-test': ['1-minute', 'educational', 'students', 'adults', 'math'],
  'coding-typing-test': ['5-minute', 'educational', 'students', 'teens', 'adults', 'hard'],
  'click-speed-test': ['1-minute', 'skill', 'reaction', 'teens', 'fun'],
  'reaction-time-test': ['1-minute', 'reaction', 'skill', 'teens', 'fun', 'challenge'],
  'spacebar-counter': ['1-minute', 'reaction', 'fun', 'teens', 'kids'],
  'keyboard-tester': ['1-minute', 'skill', 'students', 'adults'],
  'aim-trainer': ['1-minute', 'shooting', 'skill', 'reaction', 'teens', 'cool'],
  'visual-memory': ['1-minute', 'adults', 'seniors', 'kids', 'challenge'],
  'number-memory': ['1-minute', 'daily', 'adults', 'seniors', 'math', 'challenge'],
  'sequence-memory': ['1-minute', 'adults', 'seniors', 'kids'],
  'mental-math': ['1-minute', 'math', 'educational', 'students', 'classroom', 'kids', 'daily'],
  'memory-cards': ['matching', 'classic', 'kids', 'preschool', 'family', 'seniors', 'holiday', 'christmas', 'easy'],
  'color-challenge': ['reaction', 'skill', 'kids', 'adults', '1-minute'],
  '2048': ['merge', 'classic', '5-minute', 'adults', 'teens', 'family', 'relaxing'],
  'snake-game': ['retro', 'classic', '5-minute', 'kids', 'teens', 'cool', 'fun'],
  'tic-tac-toe': ['board', 'classic', '2-player', 'family', 'kids', 'party', 'easy', '1-minute'],
  'minesweeper': ['logic', 'classic', 'hard', 'adults', '5-minute', 'halloween'],
  'connect-four': ['board', 'classic', 'strategy', '2-player', 'family', 'kids', 'party', 'valentine', 'holiday', 'christmas'],
  'word-typer': ['1-minute', 'speed', 'typing', 'students', 'teens'],
  'word-scramble': ['1-minute', 'daily', 'educational', 'students', 'family', 'party', 'adults'],
  'word-search': ['classic', '5-minute', 'kids', 'family', 'seniors', 'classroom', 'holiday', 'christmas', 'easter', 'easy'],
  'hangman': ['classic', 'party', 'family', 'kids', 'classroom', 'halloween', 'funny', 'easy'],
  'word-guessing': ['1-minute', 'daily', 'adults', 'seniors', 'valentine', 'challenge'],
};

const CORE_DIFFICULTY: Record<string, 'easy' | 'medium' | 'hard'> = {
  'coding-typing-test': 'hard',
  'minesweeper': 'hard',
  'aim-trainer': 'hard',
  'memory-cards': 'easy',
  'tic-tac-toe': 'easy',
  'hangman': 'easy',
  'word-search': 'easy',
  'click-speed-test': 'easy',
  'spacebar-counter': 'easy',
};

const OFFLINE_VERIFIED_SET = new Set<string>(OFFLINE_VERIFIED_GAME_IDS);

function resolveCanonicalCategory(slug: string, fallbackLabel: string): { slug: string; label: string } {
  const redirectTarget = CONSOLIDATED_REDIRECTS[slug];
  const canonicalSlug = redirectTarget ? redirectTarget.replace(/^\//, '') : slug;
  const cat = getCategoryBySlug(canonicalSlug);
  return {
    slug: canonicalSlug,
    label: cat ? cat.name : fallbackLabel,
  };
}

const NORMALIZED_CORE_GAMES: GameDefinition[] = CORE_GAME_REGISTRY.map((g) => {
  const extra = CORE_EXTRA_TAGS[g.id] || [];
  const mergedTags = Array.from(new Set([...g.tags, ...g.subcategories, ...extra]));
  const isTwoPlayer = g.id === 'tic-tac-toe' || g.id === 'connect-four';
  const resolved = resolveCanonicalCategory(g.categorySlug, g.categoryLabel);

  return {
    ...g,
    categorySlug: resolved.slug,
    categoryLabel: resolved.label,
    tags: mergedTags,
    subcategories: mergedTags,
    localTwoPlayer: isTwoPlayer,
    offlineReady: OFFLINE_VERIFIED_SET.has(g.id),
    difficultyLevel: CORE_DIFFICULTY[g.id] || 'medium',
    seo: {
      ...g.seo,
      canonicalUrl: `${SITE_URL}/games/${g.slug}`,
      faqs: g.seo.faqs || [
        {
          question: `Is ${g.name} free to play without an account?`,
          answer: `Yes${g.name} runs directly in your web browser with zero downloads, zero registration, and local high-score saving.`,
        },
        {
          question: `Can I play ${g.name} on both desktop and mobile?`,
          answer: `${g.name} supports ${g.supportedControls.join(', ')} controls and adapts cleanly across desktop, tablet, and mobile screens.`,
        },
      ],
    },
  };
});

const NORMALIZED_EXPANSION_GAMES: GameDefinition[] = EXPANSION_GAMES.map((g) => {
  const resolved = resolveCanonicalCategory(g.categorySlug, g.categoryLabel);
  return {
    ...g,
    categorySlug: resolved.slug,
    categoryLabel: resolved.label,
    offlineReady: OFFLINE_VERIFIED_SET.has(g.id),
  };
});

export const GAME_REGISTRY: GameDefinition[] = [
  ...NORMALIZED_CORE_GAMES,
  ...NORMALIZED_EXPANSION_GAMES,
];

export const PUBLISHED_GAMES = GAME_REGISTRY.filter((g) => g.published);

export function getGamePath(game: Pick<GameDefinition, 'slug'>): string {
  return `/games/${game.slug}`;
}

export function getGameBySlug(slug: string): GameDefinition | undefined {
  return GAME_REGISTRY.find((g) => g.slug === slug);
}

export function getGameById(id: string): GameDefinition | undefined {
  return GAME_REGISTRY.find((g) => g.id === id);
}

export function getGamesByCategory(category: PrimaryCategoryId): GameDefinition[] {
  return PUBLISHED_GAMES.filter((g) => g.category === category);
}

export function getGamesForLandingPage(category: CategoryDefinition): GameDefinition[] {
  if (category.curatedGameIds && category.curatedGameIds.length > 0) {
    const seen = new Set<string>();
    const curated: GameDefinition[] = [];
    for (const id of category.curatedGameIds) {
      if (seen.has(id)) continue;
      const g = getGameById(id);
      if (g && g.published) {
        seen.add(id);
        curated.push(g);
      }
    }
    return curated;
  }

  let pool = PUBLISHED_GAMES;

  if (category.featuredOnly) {
    pool = pool.filter((g) => g.featured);
  }
  if (category.newOnly) {
    pool = pool.filter((g) => g.isNew);
  }
  if (category.quickOnly) {
    pool = pool.filter((g) => g.quickGame);
  }
  if (category.dailyOnly) {
    pool = pool.filter((g) => g.dailyEligible);
  }
  if (category.twoPlayerOnly) {
    pool = pool.filter((g) => g.localTwoPlayer || g.tags.includes('2-player'));
  }
  if (category.offlineOnly) {
    pool = pool.filter((g) => g.offlineReady === true);
  }
  if (category.difficultyFilter) {
    pool = pool.filter(
      (g) => g.difficultyLevel === category.difficultyFilter || g.tags.includes(category.difficultyFilter!)
    );
  }
  if (category.controlFilter) {
    pool = pool.filter((g) => g.supportedControls.includes(category.controlFilter!));
  }
  if (category.deviceFilter) {
    pool = pool.filter((g) => g.supportedDevices.includes(category.deviceFilter!));
  }

  if (category.primaryFilter || category.primaryFilters || category.tagFilter || category.tagFilters) {
    const primarySet = new Set<PrimaryCategoryId>([
      ...(category.primaryFilter ? [category.primaryFilter] : []),
      ...(category.primaryFilters || []),
    ]);
    const tagSet = new Set<string>([
      ...(category.tagFilter ? [category.tagFilter] : []),
      ...(category.tagFilters || []),
    ]);

    pool = pool.filter((g) => {
      if (primarySet.size > 0 && primarySet.has(g.category)) return true;
      if (tagSet.size > 0) {
        for (const t of tagSet) {
          if (g.tags.includes(t) || g.subcategories.includes(t)) return true;
        }
      }
      return false;
    });
  }

  return pool;
}

/**
 * Returns up to `limit` canonical, indexable landing-page collections that genuinely contain
 * the given game (excluding the full `/games` catalogue and the game's primary `categorySlug`),
 * prioritized to provide diverse genre + intent/device contextual internal links.
 */
export function getRelevantLandingPagesForGame(
  game: GameDefinition,
  limit = 5
): CategoryDefinition[] {
  const matches: CategoryDefinition[] = [];
  for (const cat of ALL_LANDING_PAGES) {
    if (cat.indexable === false || cat.canonicalTarget) continue;
    if (cat.slug === 'games' || cat.slug === game.categorySlug) continue;
    const games = getGamesForLandingPage(cat);
    if (games.some((g) => g.id === game.id)) {
      matches.push(cat);
    }
  }

  // Prefer category/genre hubs first, then intent, audience, device, primary discovery
  const groupRank: Record<CategoryDefinition['group'], number> = {
    category: 1,
    intent: 2,
    audience: 3,
    device: 4,
    seasonal: 5,
    primary: 6,
  };

  matches.sort((a, b) => groupRank[a.group] - groupRank[b.group]);
  return matches.slice(0, limit);
}

export interface GameGeoSummary {
  estimatedDuration: string;
  playerModes: string[];
  playerCountMin: number;
  playerCountMax: number;
  difficultyLabel: string;
  ageSuitability: string;
}

/**
 * Derives factual, machine-readable gameplay metadata directly from each game's registry definition
 * so GameShell UI, VideoGame JSON-LD, and /games-catalog.json stay 100% synchronized.
 */
export function getGameMetadataSummary(game: GameDefinition): GameGeoSummary {
  const isTwoPlayer =
    Boolean(game.localTwoPlayer) ||
    game.tags.includes('2-player') ||
    game.difficultyModes.some((m) => m.toLowerCase().includes('2 player'));

  const playerModes = isTwoPlayer
    ? ['Single Player', 'Local 2-Player (Same Device)']
    : ['Single Player'];

  let estimatedDuration = '2–5 minutes';
  if (game.quickGame) {
    estimatedDuration = '1–2 minutes';
  } else if (game.category === 'strategy' || game.category === 'puzzle' || game.category === 'board') {
    estimatedDuration = '3–10 minutes';
  } else if (game.category === 'relaxing' || game.category === 'drawing') {
    estimatedDuration = 'Open-ended (untimed)';
  }

  const diff = game.difficultyLevel || 'medium';
  const difficultyLabel =
    diff === 'easy'
      ? 'Beginner-Friendly'
      : diff === 'hard'
        ? 'Challenging'
        : 'Adaptive (Beginner to Advanced)';

  let ageSuitability = 'All Ages (Family-Safe)';
  if (game.id === 'blackjack') {
    ageSuitability = 'Teens & Adults (Virtual Chips Only No Real Money)';
  } else if (game.id === 'coding-typing-test') {
    ageSuitability = 'Students, Teens & Adults';
  } else if (game.tags.includes('kids') || game.category === 'drawing' || game.category === 'math') {
    ageSuitability = 'Kids, Students & Families (All Ages)';
  }

  return {
    estimatedDuration,
    playerModes,
    playerCountMin: 1,
    playerCountMax: isTwoPlayer ? 2 : 1,
    difficultyLabel,
    ageSuitability,
  };
}

export function getRelatedGames(game: GameDefinition): GameDefinition[] {
  const direct = game.relatedGameIds
    .map((id) => getGameById(id))
    .filter((g): g is GameDefinition => Boolean(g && g.published && g.id !== game.id));

  if (direct.length >= 4) return direct.slice(0, 4);

  const fallback = PUBLISHED_GAMES.filter(
    (g) => g.id !== game.id && g.category === game.category && !direct.some((d) => d.id === g.id)
  );
  return [...direct, ...fallback].slice(0, 4);
}

