import {
  CategoryDefinition,
  PRIMARY_CATEGORIES,
  PrimaryCategoryId,
} from './category-core';

/**
 * Curated, Non-Cannibalizing SEO Landing Page Registry (45 Indexable Canonical Hubs).
 *
 * Optimization principles enforced by build-time SEO audits:
 * - Zero duplicate or near-duplicate collections (max pairwise Jaccard < 0.55 across all indexable hubs).
 * - Zero thin category pages (every indexable hub contains >= 4 genuinely relevant playable games).
 * - Zero misleading seasonal doorway pages (non-seasonal holiday URLs 301-redirect to honest evergreen hubs).
 * - Offline Games strictly lists the 20 SW-precached, verified offline games.
 * - Every indexable page ships unique title, meta description, H1, editorial intro, gameplay tips,
 *   recommended starter picks, and natural FAQs for FAQPage structured data.
 */

export const OFFLINE_VERIFIED_GAME_IDS: readonly string[] = [
  '2048',
  'snake-game',
  'minesweeper',
  'tic-tac-toe',
  'connect-four',
  'memory-cards',
  'word-guessing',
  'word-scramble',
  'word-search',
  'hangman',
  'typing-speed-test',
  'mental-math',
  'number-memory',
  'visual-memory',
  'sequence-memory',
  'sudoku',
  'solitaire',
  'checkers',
  'nonogram',
  'water-sort',
] as const;

const PRIMARY_DISCOVERY_PAGES: CategoryDefinition[] = [
  {
    id: 'games',
    slug: 'games',
    name: 'All Games',
    shortName: 'All Games',
    group: 'primary',
    isPrimary: false,
    recommendedGameIds: ['typing-speed-test', '2048', 'sudoku', 'cricket-batting'],
    h1: 'All Free Online Browser Games',
    seoTitle: 'Free Online Games - Play Browser Games | GamesToPlay',
    metaDescription:
      'Browse free online browser games with no downloads or login. Filter by keyboard, touch, quick, daily, or 2-player modes and play instantly.',
    intro:
      'Explore the complete GamesToPlay library of instant browser games. Search by title or filter by controls, session length, and two-player support with zero downloads or sign-ups.',
    supportingContent:
      'Every title on GamesToPlay runs directly inside your browser with fast, lightweight performance. High scores, favourites, and daily streaks stay saved locally on your device without creating an account.',
    guidanceTips: [
      'Use the inline search box or press Ctrl+K anytime to jump directly to any playable game.',
      'Combine the Keyboard, Touch Friendly, Quick, Daily, or 2-Player filters to match your current device and mood.',
      'Click the heart icon on any tile to pin your favourite games for one-click access in the header.',
    ],
    faqs: [
      {
        question: 'Where can I play free online games without downloading or signing up?',
        answer:
          'GamesToPlay (gamestoplay.online) hosts free browser games that launch immediately with zero downloads, zero plugins, and zero account registration across desktop, Chromebook, tablet, and mobile browsers.',
      },
      {
        question: 'What games can I play without downloading anything?',
        answer:
          'You can play typing tests, Sudoku, 2048, Minesweeper, Klondike Solitaire, Checkers, Cricket Batting, Highway Racer, Tower Defense, Word Guessing, Water Sort, and 100+ additional games directly in your web browser.',
      },
      {
        question: 'Do GamesToPlay games work on Chromebooks, PCs, and phones?',
        answer:
          'Yes. Games run natively in modern Chromium, Safari, and Firefox browsers across desktop, Chromebook, tablet, and smartphone screens.',
      },
    ],
    relatedSlugs: ['popular-games', 'new-games', 'quick-games', 'daily-games', 'random-game'],
    indexable: true,
  },
  {
    id: 'popular-games',
    slug: 'popular-games',
    name: 'Popular & Best Games',
    shortName: 'Popular Games',
    group: 'primary',
    isPrimary: false,
    curatedGameIds: [
      '2048',
      'snake-game',
      'typing-speed-test',
      'sudoku',
      'solitaire',
      'minesweeper',
      'word-guessing',
      'cricket-batting',
      'highway-racer',
      'tower-defense',
      'checkers',
      'connect-four',
      'brick-breaker',
      'bubble-shooter',
      'space-shooter',
      'dino-dash-runner',
      'mental-math',
      'visual-memory',
      'reaction-time-test',
      'aim-trainer',
      'word-search',
      'nonogram',
      'water-sort',
      'sumo-tap-battle',
    ],
    recommendedGameIds: ['2048', 'sudoku', 'typing-speed-test', 'cricket-batting'],
    h1: 'Featured & Classic Free Online Games',
    seoTitle: 'Popular & Featured Online Games - Free Browser Classics | GamesToPlay',
    metaDescription:
      'Play 24 curated browser classics and flagship games: 2048, Snake, Typing Speed Test, Sudoku, Solitaire, Minesweeper, Cricket Batting, and Highway Racer.',
    intro:
      'Start with our curated showcase of 24 flagship browser games spanning iconic puzzles, speed tests, arcade classics, racing, sports, and strategy.',
    supportingContent:
      'Selected for crisp mechanics, instant replay value, and polished desktop and mobile controls, this Best & Popular hub represents the standout titles from every major genre on GamesToPlay.',
    guidanceTips: [
      'Try one game from three different genressuch as Sudoku, Highway Racer, and Word Guessingto unlock cross-genre achievements.',
      'Use the Fullscreen button inside any game toolbar for distraction-free play on laptops and desktops.',
      'Check My Statistics anytime to track your personal bests across your top picks.',
    ],
    faqs: [
      {
        question: 'What are the best browser games to play right now?',
        answer:
          'Standout free browser games on GamesToPlay include 2048, Sudoku, Typing Speed Test, Klondike Solitaire, Minesweeper, Snake, Word Guessing, Cricket Batting, Highway Racer, Tower Defense, Nonogram, Water Sort, and local 2-player Checkers.',
      },
      {
        question: 'How are games chosen for the Popular & Best collection?',
        answer:
          'We curate flagship titles across every major genrepuzzles, typing, arcade, sports, racing, board, and strategyprioritizing smooth controls and high replayability rather than fake ratings.',
      },
      {
        question: 'Can I save my favourite popular games?',
        answer:
          'Yes. Tap the heart icon on any game card or inside the game toolbar to save it to your local Favourites page.',
      },
    ],
    relatedSlugs: ['games', 'new-games', 'classic-games', 'fun-games'],
    indexable: true,
  },
  {
    id: 'new-games',
    slug: 'new-games',
    name: 'New Games',
    shortName: 'New Games',
    group: 'primary',
    isPrimary: false,
    curatedGameIds: [
      'super-over-cricket',
      'drift-circuit',
      'moto-stunt-bike',
      'free-kick-football',
      'hoop-arcade-dash',
      'dungeon-dash',
      'laser-defense',
      'treasure-hunter',
      'city-builder-mini',
      'lemonade-tycoon',
      'idle-factory',
      'mandala-coloring',
      'pixel-art-studio',
      'kaleidoscope-flow',
      'tetromino-drop',
      'gravity-flip-run',
      'quick-draw-duel',
      'dots-and-boxes',
    ],
    recommendedGameIds: ['drift-circuit', 'city-builder-mini', 'tetromino-drop'],
    h1: 'New Free Browser Games Latest Releases',
    seoTitle: 'New Online Games - Latest Free Releases | GamesToPlay',
    metaDescription:
      'Discover 18 newly released free browser games including Drift Circuit, Super Over Cricket, City Builder Mini, Pixel Art Studio, and Gravity Flip Run.',
    intro:
      'Explore our 18 newest additions across racing, sports, tycoon simulations, creative drawing studios, retro arcade throwbacks, and local 2-player duels.',
    supportingContent:
      'Every new release is engineered as a lightweight on-demand chunk with crisp dark and light mode support, zero login friction, and responsive keyboard, mouse, or touch controls.',
    guidanceTips: [
      'Try City Builder Mini, Lemonade Tycoon, or Idle Factory if you enjoy progressive management loops.',
      'Test local split-screen energy in Quick Draw Duel and Dots & Boxes with a friend.',
      'All new releases load independently on click so browsing remains fast on mobile data.',
    ],
    faqs: [
      {
        question: 'Do new games require a download or plugin?',
        answer:
          'No. Every newly released game runs directly in your browser with no plugins or extra software needed.',
      },
      {
        question: 'Where can I browse older classics alongside new games?',
        answer:
          'Visit All Games to search the entire game catalogue or Classic Games for timeless favorites like Snake, Minesweeper, and Solitaire.',
      },
    ],
    relatedSlugs: ['popular-games', 'games', 'racing-games', 'sports-games'],
    indexable: true,
  },
  {
    id: 'fun-games',
    slug: 'fun-games',
    name: 'Fun & Lighthearted Games',
    shortName: 'Fun Games',
    group: 'primary',
    isPrimary: false,
    curatedGameIds: [
      'fruit-slice',
      'balloon-pop',
      'whack-a-mole',
      'flappy-glider',
      'sumo-tap-battle',
      'quick-draw-duel',
      'moto-stunt-bike',
      'basketball-hoops',
      'penalty-shootout',
      'cricket-batting',
      'hangman',
      'word-scramble',
      'color-challenge',
      'bubble-wrap-pop',
      'dino-dash-runner',
      'simon-says-retro',
    ],
    recommendedGameIds: ['fruit-slice', 'sumo-tap-battle', 'flappy-glider'],
    h1: 'Fun & Playful Online Games to Play Right Now',
    seoTitle: 'Fun Games Online - Playful Free Mini-Games | GamesToPlay',
    metaDescription:
      'Jump into 16 upbeat, funny, and lighthearted browser games including Fruit Slice, Sumo Tap Battle, Whack-a-Mole, Flappy Glider, and Balloon Pop.',
    intro:
      'Bouncy physics, chaotic tap battles, rapid slicing, and cheerful mini-games built for immediate smilessolo or side-by-side with a friend.',
    supportingContent:
      'Rather than heavy strategy rules or long tutorials, every game in our Fun Games collection puts you straight into lively, comical, or high-energy rounds in a single click.',
    guidanceTips: [
      'Challenge a friend on the same keyboard or screen in Sumo Tap Battle and Quick Draw Duel for instant laughs.',
      'Use mouse swipes or touch drags in Fruit Slice to chain multi-fruit combos.',
      'Switch to Party Games when you want group trivia and turn-based crowd play.',
    ],
    faqs: [
      {
        question: 'What makes a game part of the Fun Games collection?',
        answer:
          'We hand-pick upbeat, lighthearted, and slightly chaotic mini-games with quick payoffslike Whack-a-Mole, Balloon Pop, Fruit Slice, and Sumo Tap Battle.',
      },
      {
        question: 'Can I play fun games with a friend?',
        answer:
          'YesSumo Tap Battle and Quick Draw Duel support local two-player play on one device, and you can find more in our 2-Player Games hub.',
      },
    ],
    relatedSlugs: ['party-games', 'arcade-games', 'games-when-bored', '2-player-games'],
    indexable: true,
  },
  {
    id: 'quick-games',
    slug: 'quick-games',
    name: 'Quick 1-Min & 5-Min Games',
    shortName: 'Quick Games',
    group: 'primary',
    isPrimary: false,
    curatedGameIds: [
      'reaction-time-test',
      'click-speed-test',
      'spacebar-counter',
      'key-reflex-sprint',
      'aim-trainer',
      'math-sprint',
      'mental-math',
      'typing-speed-test',
      'word-typer',
      'color-challenge',
      'super-over-cricket',
      'penalty-shootout',
      'hoop-arcade-dash',
      'drag-strip-sprint',
      'whack-a-mole',
      'balloon-pop',
      'quick-draw-duel',
      'high-low-cards',
      'flag-matcher',
      'prime-hunter',
    ],
    recommendedGameIds: ['reaction-time-test', 'math-sprint', 'super-over-cricket'],
    h1: 'Quick Online Games 1-Minute & 5-Minute Breaks',
    seoTitle: 'Quick Games Online - 1-Min & 5-Min Browser Play | GamesToPlay',
    metaDescription:
      'Play 20 crisp 1-minute and 5-minute browser games for fast breaks: Reaction Time, Click Speed, Math Sprint, Super Over Cricket, and Drag Strip Sprint.',
    intro:
      'Tight, timed browser rounds engineered for 60-second micro-breaks or 5-minute coffee pauseszero loading screens and instant one-click restarts.',
    supportingContent:
      'Every title here finishes a full, meaningful round in under two to five minutes with immediate score feedback, making it easy to play one quick match and get right back to your day.',
    guidanceTips: [
      'Have only 60 seconds? Launch Reaction Time Test, Click Speed Test, Math Sprint, or 1-Minute Typing Speed Test.',
      'Have 3 to 5 minutes? Play a Super Over Cricket innings, a Penalty Shootout, or Flag Matcher quiz.',
      'Use the Restart button inside the compact game bar to chain fast rematches without reloading the page.',
    ],
    faqs: [
      {
        question: 'What games can I play in five minutes or during an office break?',
        answer:
          'Ideal 1-to-5-minute office break games include 1-Minute Typing Speed Test, Reaction Time Test, Math Sprint, Super Over Cricket, Penalty Shootout, High-Low Cards, and Flag Matcherall playable silently with sound muted and zero login.',
      },
      {
        question: 'Which games can I finish in under 1 minute?',
        answer:
          'Reaction Time Test, Click Speed Test (5s/10s), Spacebar Counter, Drag Strip Sprint, Key Reflex Sprint, and 15s/30s Typing Speed modes all finish in under a minute.',
      },
      {
        question: 'Are quick games available without signing in?',
        answer:
          'Yesevery game opens immediately with zero registration and saves your fastest records locally.',
      },
    ],
    relatedSlugs: ['speed-games', 'games-when-bored', 'typing-games', 'random-game'],
    indexable: true,
  },
];

const GENRE_CATEGORY_PAGES: CategoryDefinition[] = [
  {
    id: 'speed-games',
    slug: 'speed-games',
    name: 'Speed, CPS & Reaction Games',
    shortName: 'Speed & Reflex',
    group: 'category',
    isPrimary: false,
    curatedGameIds: [
      'click-speed-test',
      'reaction-time-test',
      'spacebar-counter',
      'aim-trainer',
      'key-reflex-sprint',
      'drag-strip-sprint',
      'math-sprint',
      'quick-draw-duel',
      'color-challenge',
      'sumo-tap-battle',
    ],
    recommendedGameIds: ['reaction-time-test', 'click-speed-test', 'aim-trainer'],
    h1: 'Free Speed, CPS & Reaction Time Games',
    seoTitle: 'Speed & Reaction Games - CPS & Reflex Tests | GamesToPlay',
    metaDescription:
      'Benchmark millisecond reflexes, clicks per second (CPS), spacebar taps, aim tracking, and sprint timing with 10 free browser speed and reaction games.',
    intro:
      'Measure raw human reaction speed in milliseconds, test clicks per second (CPS), practice aim accuracy, and race split-second sprint timers.',
    supportingContent:
      'Built on high-resolution browser timers (`performance.now()`), our speed and reaction suite strips away lag so every click, tap, and key press gives an accurate personal benchmark.',
    guidanceTips: [
      'Average five rounds in Reaction Time Test to get a reliable baseline rather than judging a single lucky tap.',
      'Keep your wrist relaxed during 5-second and 10-second Click Speed Test rounds to maintain steady CPS.',
      'Try Aim Trainer before FPS sessions to warm up pointer precision.',
    ],
    faqs: [
      {
        question: 'What is a good average score on the Reaction Time Test?',
        answer:
          'Most desktop players average between 210ms and 270ms across five rounds; sub-200ms averages are strong on low-latency monitors.',
      },
      {
        question: 'Does Click Speed Test work on touchscreens?',
        answer:
          'YesClick Speed Test and Reaction Time Test respond cleanly to both mouse clicks and mobile taps.',
      },
    ],
    relatedSlugs: ['typing-games', 'quick-games', 'skill-games', 'arcade-games'],
    indexable: true,
  },
  {
    id: 'memory-games',
    slug: 'memory-games',
    name: 'Memory Games',
    shortName: 'Memory Games',
    group: 'category',
    isPrimary: false,
    curatedGameIds: [
      'visual-memory',
      'verbal-memory',
      'number-memory',
      'sequence-memory',
      'memory-cards',
      'simon-says-retro',
    ],
    recommendedGameIds: ['visual-memory', 'number-memory', 'verbal-memory'],
    h1: 'Free Online Memory Games & Recall Tests',
    seoTitle: 'Memory Games Online - Visual, Number & Card Recall | GamesToPlay',
    metaDescription:
      'Test visual, verbal, sequence, and digit-span recall with 6 free online memory games: Visual Memory, Number Memory, Verbal Memory, and Memory Cards.',
    intro:
      'Focused memory benchmarks spanning spatial tile patterns, multi-digit strings, growing word lists, musical light sequences, and classic card pairs.',
    supportingContent:
      'Every memory test starts approachable and automatically adds complexity with each cleared level, helping you measure and improve personal recall scores over time on your own device.',
    guidanceTips: [
      'In Number Memory, mentally split long digits into rhythmic groups of 3 or 4 (like phone numbers).',
      'In Visual Memory, trace geometric shapes formed by lit tiles instead of memorizing isolated squares.',
      'Pair Verbal Memory with Simon Says Retro to switch between word recognition and audio-visual sequence recall.',
    ],
    faqs: [
      {
        question: 'Which memory game is best for kids and families?',
        answer:
          'Memory Cards and Simon Says Retro are ideal for younger players and families, while Number Memory and Verbal Memory offer deeper solo scoring.',
      },
      {
        question: 'Are daily memory challenges available?',
        answer:
          'YesNumber Memory supports a synchronized daily challenge via Today’s Challenge.',
      },
    ],
    relatedSlugs: ['brain-games', 'puzzle-games', 'games-for-seniors', 'daily-games'],
    indexable: true,
  },
  {
    id: 'puzzle-games',
    slug: 'puzzle-games',
    name: 'Puzzle Games',
    shortName: 'Puzzle Games',
    group: 'category',
    isPrimary: false,
    curatedGameIds: [
      'block-puzzle',
      'maze-game',
      'sliding-puzzle',
      'lights-out',
      'nonogram',
      'tower-of-hanoi',
      'color-flood',
      'water-sort',
      'minesweeper',
      '2048',
      'sudoku',
      'color-link-dots',
      'tile-mahjong-pair',
      'gem-match-3',
    ],
    recommendedGameIds: ['water-sort', 'nonogram', 'block-puzzle', '2048'],
    h1: 'Free Online Puzzle Games Spatial, Grid & Tile Puzzles',
    seoTitle: 'Puzzle Games Online - Block, Maze, Water Sort & 2048 | GamesToPlay',
    metaDescription:
      'Solve 14 crisp browser puzzle games including Water Sort, Block Puzzle, Nonogram, Sudoku, Maze Game, Sliding Puzzle, Minesweeper, and 2048.',
    intro:
      'Thoughtful spatial, sorting, sliding, and grid-clearing puzzles crafted for clean untimed problem-solving on desktop and mobile.',
    supportingContent:
      'From liquid sorting tubes and polyomino placement to procedurally generated mazes and picture-grid nonograms, every puzzle game runs smoothly with undo or instant reset controls.',
    guidanceTips: [
      'In Block Puzzle, always keep an open 3×3 pocket so large square blocks never trap your board.',
      'In Water Sort, prioritize emptying one tube completely to unlock flexible color transfers.',
      'Use Nonogram’s mark-empty toggle to cross off impossible cells before committing filled squares.',
    ],
    faqs: [
      {
        question: 'Are GamesToPlay puzzle games timed?',
        answer:
          'Most puzzle gamesincluding Water Sort, Block Puzzle, Nonogram, Sliding Puzzle, and 2048let you think at your own pace with no stressful countdown timer.',
      },
      {
        question: 'Do puzzle games save progress on my device?',
        answer:
          'Yespersonal best scores, completion times, and session stats are stored locally in your browser.',
      },
    ],
    relatedSlugs: ['logic-games', 'merge-games', 'brain-games', 'offline-games'],
    indexable: true,
  },
  {
    id: 'logic-games',
    slug: 'logic-games',
    name: 'Logic & Deduction Games',
    shortName: 'Logic Games',
    group: 'category',
    isPrimary: false,
    curatedGameIds: [
      'logic-puzzles',
      'nonogram',
      'sudoku',
      'minesweeper',
      'lights-out',
      'tower-of-hanoi',
      'pattern-recognition',
      'equation-builder',
      'reversi',
      'gomoku',
    ],
    recommendedGameIds: ['logic-puzzles', 'nonogram', 'minesweeper'],
    h1: 'Free Online Logic & Deduction Games',
    seoTitle: 'Logic Games Online - Deduction, Nonogram & Minesweeper | GamesToPlay',
    metaDescription:
      'Sharpen pure deductive reasoning with 10 free online logic games: Logic Puzzles, Nonogram, Sudoku, Minesweeper, Lights Out, Tower of Hanoi, and Gomoku.',
    intro:
      'Pure deductive puzzles where every move follows from rules, clues, and methodical eliminationno luck or reflex twitching required.',
    supportingContent:
      'Whether you are toggling linked matrices in Lights Out, verifying recursive disc moves in Tower of Hanoi, or deducing safe cells in Minesweeper, every game rewards clear structured thinking.',
    guidanceTips: [
      'Look for forced moves firstrows with the largest clues in Nonogram or corner 1s in Minesweeper.',
      'In Tower of Hanoi, remember the alternating rhythm: move the smallest disc every other turn in one fixed direction.',
      'Play Daily Logic Puzzles and Daily Pattern Recognition to keep deductive habits sharp.',
    ],
    faqs: [
      {
        question: 'How is Logic Games different from Puzzle Games?',
        answer:
          'Logic Games focuses strictly on pure deductive reasoning, mathematical rules, and rule-based strategy boards, excluding matching or casual arcade puzzles.',
      },
      {
        question: 'Which logic game is the most challenging?',
        answer:
          'Expert Minesweeper, 10×10 Nonogram, Hard Sudoku, and 5-disc Tower of Hanoi offer the deepest deductive tests.',
      },
    ],
    relatedSlugs: ['puzzle-games', 'brain-games', 'hard-games', 'math-games'],
    indexable: true,
  },
  {
    id: 'arcade-games',
    slug: 'arcade-games',
    name: 'Arcade Games',
    shortName: 'Arcade Games',
    group: 'category',
    isPrimary: false,
    curatedGameIds: [
      'brick-breaker',
      'fruit-slice',
      'bubble-shooter',
      'whack-a-mole',
      'balloon-pop',
      'flappy-glider',
      'dino-dash-runner',
      'neon-jump-platform',
      'gravity-flip-run',
      'space-shooter',
      'laser-defense',
      'hoop-arcade-dash',
      'snake-game',
      'falling-words',
    ],
    recommendedGameIds: ['brick-breaker', 'fruit-slice', 'bubble-shooter'],
    h1: 'Free Online Arcade Games High-Score Action Classics',
    seoTitle: 'Arcade Games Online - Brick Breaker, Fruit Slice & More | GamesToPlay',
    metaDescription:
      'Chase high scores across 14 fast HTML5 Canvas arcade games including Brick Breaker, Fruit Slice, Bubble Shooter, Space Shooter, Snake, and Flappy Glider.',
    intro:
      'Fast, score-driven browser arcade games built around clean reflexes, escalating wave speed, and instant one-more-run restarts.',
    supportingContent:
      'Built with smooth rendering and responsive keyboard, mouse, or touch controls, our arcade hub brings classic coin-op energy straight to your browser tab.',
    guidanceTips: [
      'In Brick Breaker, aim for the top gap behind the bricks so the ball clears multiple rows automatically.',
      'In Tetromino Drop, keep your right-most lane open for long I-pieces to score four-line clears.',
      'Press Space or Pause anytime if you need to step away mid-run.',
    ],
    faqs: [
      {
        question: 'How are the arcade games built to run smoothly on everyday laptops?',
        answer:
          'Every canvas arcade game uses lightweight 2D rendering with `requestAnimationFrame` and delta-time clamping so gameplay adapts cleanly to your device refresh rate without heavy GPU load.',
      },
      {
        question: 'Can I play arcade games with keyboard arrows or WASD?',
        answer:
          'YesSnake, Tetromino Drop, Space Shooter, Asteroid Blaster, and runners all support Arrow keys and WASD alongside touch controls.',
      },
    ],
    relatedSlugs: ['retro-games', 'action-games', 'endless-runner-games', 'casual-games'],
    indexable: true,
  },
  {
    id: 'action-games',
    slug: 'action-games',
    name: 'Action, Shooting & Adventure Games',
    shortName: 'Action Games',
    group: 'category',
    isPrimary: false,
    curatedGameIds: [
      'space-shooter',
      'asteroid-blaster',
      'laser-defense',
      'archery-range',
      'space-invaders-retro',
      'aim-trainer',
      'dungeon-dash',
      'treasure-hunter',
      'maze-game',
      'gravity-flip-run',
      'neon-jump-platform',
    ],
    recommendedGameIds: ['space-shooter', 'dungeon-dash', 'archery-range'],
    h1: 'Free Online Action, Shooting & Dungeon Adventure Games',
    seoTitle: 'Action & Shooting Games Online - Free Web Combat | GamesToPlay',
    metaDescription:
      'Play 11 free browser action, shooting, and adventure games: Space Shooter, Asteroid Blaster, Laser Defense, Archery Range, Dungeon Dash, and Treasure Hunter.',
    intro:
      'Dodge incoming fire, defend orbital shields, aim wind-adjusted arrows, and explore procedural dungeons across 11 browser action and adventure games.',
    supportingContent:
      'Combining arcade shooters, precision archery, and top-down dungeon exploration into one unified hub, our Action Games lineup supports keyboard, mouse aiming, and responsive on-screen touch controls.',
    guidanceTips: [
      'Keep moving horizontally in Space Shooter and Space Invaders Retro rather than camping under enemy columns.',
      'Check the wind gauge before releasing arrows in Archery Range to nail outer-ring bullseyes.',
      'In Dungeon Dash, grab shield pickups before challenging crowded treasure rooms.',
    ],
    faqs: [
      {
        question: 'Are browser shooting and action games family-safe?',
        answer:
          'Yesall shooting and action games use clean arcade sci-fi, target-range, or retro pixel themes suitable for general audiences.',
      },
      {
        question: 'Which action games use mouse aiming?',
        answer:
          'Laser Defense, Archery Range, and Aim Trainer use direct pointer or tap targeting, while Space Shooter and Asteroid Blaster support keyboard and touch movement.',
      },
    ],
    relatedSlugs: ['arcade-games', 'endless-runner-games', 'strategy-games', 'skill-games'],
    indexable: true,
  },
  {
    id: 'racing-games',
    slug: 'racing-games',
    name: 'Racing, Car & Bike Games',
    shortName: 'Racing Games',
    group: 'category',
    isPrimary: false,
    curatedGameIds: [
      'highway-racer',
      'drift-circuit',
      'moto-stunt-bike',
      'traffic-dodge-bike',
      'parking-master',
      'drag-strip-sprint',
    ],
    recommendedGameIds: ['highway-racer', 'drift-circuit', 'moto-stunt-bike'],
    h1: 'Free Online Racing, Car & Bike Games',
    seoTitle: 'Racing, Car & Bike Games Online - Free Tracks | GamesToPlay',
    metaDescription:
      'Race cars and bikes directly in your browser: Highway Racer, Drift Circuit, Moto Stunt Bike, Traffic Dodge Bike, Parking Master, and Drag Strip Sprint.',
    intro:
      'Weave through multi-lane highway traffic, master drift corners, balance stunt motorcycles, nail tight parallel parking, and shift gears down the drag strip.',
    supportingContent:
      'Every car and bike game runs natively in your browser with lightweight 2D physics, instant restarts, and responsive keyboard or touch steeringzero gigabyte downloads required.',
    guidanceTips: [
      'In Highway Racer and Traffic Dodge Bike, look two car lengths ahead so lane swaps never trap you behind trucks.',
      'In Drag Strip Sprint, shift right as the tachometer enters the green zoneredlining costs valuable tenths.',
      'Use light throttle taps in Parking Master to align cleanly without clipping cones.',
    ],
    faqs: [
      {
        question: 'Do racing games include both car and motorcycle tracks?',
        answer:
          'Yesplay four car games (Highway Racer, Drift Circuit, Parking Master, Drag Strip Sprint) and two bike games (Moto Stunt Bike, Traffic Dodge Bike).',
      },
      {
        question: 'Can I steer racing games on mobile?',
        answer:
          'Yesevery racing and bike title includes responsive touch steering buttons alongside desktop Arrow and WASD support.',
      },
    ],
    relatedSlugs: ['sports-games', 'endless-runner-games', 'skill-games', 'arcade-games'],
    indexable: true,
  },
  {
    id: 'sports-games',
    slug: 'sports-games',
    name: 'Sports, Cricket, Football & Basketball Games',
    shortName: 'Sports Games',
    group: 'category',
    isPrimary: false,
    curatedGameIds: [
      'cricket-batting',
      'super-over-cricket',
      'penalty-shootout',
      'free-kick-football',
      'basketball-hoops',
      'hoop-arcade-dash',
      'table-tennis-rally',
    ],
    recommendedGameIds: ['cricket-batting', 'penalty-shootout', 'basketball-hoops'],
    h1: 'Free Online Sports Games Cricket, Football & Basketball',
    seoTitle: 'Sports Games Online - Cricket, Football & Hoops | GamesToPlay',
    metaDescription:
      'Play 7 free browser sports games: Cricket Batting, Super Over Cricket, Penalty Shootout, Free Kick Football, Basketball Hoops, and Table Tennis Rally.',
    intro:
      'Step to the crease for six-ball super overs, curl free kicks around defensive walls, sink consecutive basketball swishes, and trade fast table tennis rallies.',
    supportingContent:
      'Designed for tight, skill-rewarding 1-to-3 minute matches, our Sports Games hub brings cricket, football (soccer), basketball, and table tennis right into your browser with mouse, touch, and keyboard play.',
    guidanceTips: [
      'In Cricket Batting and Super Over Cricket, watch the pitch bounce marker to time lofted sixes cleanly.',
      'In Free Kick Football, apply spin curve around the defensive wall toward the far top corner.',
      'Chain swishes without touching the rim in Basketball Hoops to build hot-streak multipliers.',
    ],
    faqs: [
      {
        question: 'Which cricket games are playable on GamesToPlay?',
        answer:
          'You can play both Cricket Batting (2-over, 5-over, or Endless wicket survival) and Super Over Cricket (high-pressure 6-ball target chases).',
      },
      {
        question: 'Does any sports game support 2-player local matches?',
        answer:
          'YesTable Tennis Rally includes a local 2-player mode alongside solo rallies against AI.',
      },
    ],
    relatedSlugs: ['racing-games', 'skill-games', '2-player-games', 'popular-games'],
    indexable: true,
  },
  {
    id: 'card-games',
    slug: 'card-games',
    name: 'Card Games',
    shortName: 'Card Games',
    group: 'category',
    isPrimary: false,
    curatedGameIds: ['solitaire', 'blackjack', 'high-low-cards', 'memory-cards'],
    recommendedGameIds: ['solitaire', 'blackjack', 'high-low-cards'],
    h1: 'Free Online Card Games Solitaire, Blackjack & Classics',
    seoTitle: 'Card Games Online - Free Solitaire & Blackjack | GamesToPlay',
    metaDescription:
      'Play free browser card games with zero sign-up: Klondike Solitaire (Draw 1 & Draw 3), Blackjack 21 (virtual chips), High-Low Cards, and Memory Cards.',
    intro:
      'Crisp, readable browser decks featuring classic Klondike Solitaire, virtual-chip Blackjack 21, rapid High-Low streak guessing, and card-matching pairs.',
    supportingContent:
      'Every card game deals shuffled decks locally inside your browser with clear suit contrast, helpful move highlights, and zero real-money gambling or account pop-ups.',
    guidanceTips: [
      'In Solitaire, prioritize exposing face-down tableau cards over rushing low cards to the foundations.',
      'In Blackjack, always consider the dealer’s up-card before hitting on 12 through 16.',
      'Use High-Low Cards for a fast 60-second probability streak warmup.',
    ],
    faqs: [
      {
        question: 'Does Solitaire support both Draw 1 and Draw 3 modes?',
        answer:
          'YesKlondike Solitaire includes Draw 1 and Draw 3 modes along with move counting and local high-score tracking.',
      },
      {
        question: 'Does Blackjack use real money?',
        answer:
          'No. Blackjack uses purely local virtual chips for casual practice and entertainment only.',
      },
    ],
    relatedSlugs: ['board-games', 'classic-games', 'single-player-games', 'offline-games'],
    indexable: true,
  },
  {
    id: 'board-games',
    slug: 'board-games',
    name: 'Board Games',
    shortName: 'Board Games',
    group: 'category',
    isPrimary: false,
    curatedGameIds: [
      'checkers',
      'connect-four',
      'reversi',
      'gomoku',
      'mancala-classic',
      'dots-and-boxes',
      'battleship',
      'tile-mahjong-pair',
      'tower-of-hanoi',
    ],
    recommendedGameIds: ['checkers', 'connect-four', 'reversi', 'mancala-classic'],
    h1: 'Free Online Board Games vs AI or Local 2-Player',
    seoTitle: 'Board Games Online - Checkers, Reversi & Mancala | GamesToPlay',
    metaDescription:
      'Play 9 classic board games online against local AI or a friend on one device: Checkers, Connect Four, Reversi, Gomoku, Mancala, Battleship, and Mahjong.',
    intro:
      'Timeless tabletop strategy boards playable solo against multi-tier local AI opponents or pass-and-play with a friend on the same device.',
    supportingContent:
      'Unlike card decks, this collection focuses strictly on grid and pit tabletop classicscomplete with legal-move highlights, multi-jump capture chains, and clean win/draw tracking.',
    guidanceTips: [
      'In Reversi (Othello), guard the four corner squaresthey can never be flipped once captured.',
      'In Connect Four and Gomoku, control the center lanes to build simultaneous double-threat lines.',
      'In Mancala, count your stones carefully to land your final seed in your own store for a bonus turn.',
    ],
    faqs: [
      {
        question: 'Which board games can two people play together on one screen?',
        answer:
          'Checkers, Connect Four, Tic Tac Toe, Reversi, Gomoku, Mancala, and Dots & Boxes all include dedicated Local 2-Player pass-and-play modes.',
      },
      {
        question: 'Can I play board games solo against the computer?',
        answer:
          'Yesevery board game includes a local computer opponent with zero server wait time.',
      },
    ],
    relatedSlugs: ['2-player-games', 'strategy-games', 'card-games', 'family-games'],
    indexable: true,
  },
  {
    id: 'strategy-games',
    slug: 'strategy-games',
    name: 'Strategy & Simulation Games',
    shortName: 'Strategy Games',
    group: 'category',
    isPrimary: false,
    curatedGameIds: [
      'tower-defense',
      'battleship',
      'city-builder-mini',
      'lemonade-tycoon',
      'idle-factory',
      'checkers',
      'reversi',
      'gomoku',
      'minesweeper',
    ],
    recommendedGameIds: ['tower-defense', 'city-builder-mini', 'lemonade-tycoon'],
    h1: 'Free Online Strategy & Simulation Games',
    seoTitle: 'Strategy & Simulation Games - Tower Defense & Sims | GamesToPlay',
    metaDescription:
      'Plan defenses, grow virtual cities, run tycoon stands, and outthink AI in 9 free browser strategy and simulation games including Tower Defense and Battleship.',
    intro:
      'Build turret mazes, balance city zones, manage weather-driven lemonade pricing, upgrade automated factories, and outmaneuver sharp tactical AI.',
    supportingContent:
      'Bringing together tactical defense, fleet hunting, resource management simulations, and classic abstract strategy into one focused hub, every title rewards forward planning over button mashing.',
    guidanceTips: [
      'In Tower Defense, place slow or splash towers near path bends to maximize coverage across multiple waves.',
      'In Lemonade Tycoon, adjust cup prices and ice inventory daily based on the forecast.',
      'In City Builder Mini, balance residential, commercial, and park tiles to keep happiness high.',
    ],
    faqs: [
      {
        question: 'Do simulation games save progress automatically?',
        answer:
          'Your completed scores, personal records, and session history are stored locally on your device without needing an account.',
      },
      {
        question: 'Which strategy games are best for a 5-minute break?',
        answer:
          'Battleship, Reversi, and a 7-day Lemonade Tycoon run fit comfortably inside a short 5-minute session.',
      },
    ],
    relatedSlugs: ['board-games', 'logic-games', 'single-player-games', 'hard-games'],
    indexable: true,
  },
  {
    id: 'math-games',
    slug: 'math-games',
    name: 'Math & Arithmetic Games',
    shortName: 'Math Games',
    group: 'category',
    isPrimary: false,
    curatedGameIds: [
      'mental-math',
      'math-sprint',
      'fraction-match',
      'prime-hunter',
      'equation-builder',
      'times-tables-pro',
    ],
    recommendedGameIds: ['mental-math', 'math-sprint', 'times-tables-pro'],
    h1: 'Free Online Math & Mental Arithmetic Games',
    seoTitle: 'Math Games Online - Mental Math, Fractions & Primes | GamesToPlay',
    metaDescription:
      'Practice fast arithmetic, multiplication tables, fractions, prime numbers, and equation building with 6 free online math games for students and adults.',
    intro:
      'Sharpen rapid calculation, times-table fluency, equivalent fractions, prime factorization, and target-number equations in clean browser rounds.',
    supportingContent:
      'Each math game generates fresh problems locally with immediate visual accuracy feedbackmaking it equally useful for school practice, interview prep, or daily mental warmups.',
    guidanceTips: [
      'Start with Times Tables Pro or Fraction Match to build rock-solid fundamentals before trying 60-second Math Sprint.',
      'In Prime Hunter, eliminate even numbers and multiples of 3 and 5 first before checking higher factors.',
      'Play Mental Math’s Daily Challenge mode to compare your consistency day by day.',
    ],
    faqs: [
      {
        question: 'Are these math games suitable for school students?',
        answer:
          'YesTimes Tables Pro, Fraction Match, and Mental Math offer adjustable difficulty levels suited to elementary through high-school learners.',
      },
      {
        question: 'Can I enter math answers using a keyboard numpad?',
        answer:
          'YesMental Math, Math Sprint, and Times Tables Pro support rapid keyboard number input as well as clickable/tap buttons.',
      },
    ],
    relatedSlugs: ['educational-games', 'brain-games', 'games-for-kids', 'logic-games'],
    indexable: true,
  },
  {
    id: 'educational-games',
    slug: 'educational-games',
    name: 'Educational & Classroom Games',
    shortName: 'Educational',
    group: 'category',
    isPrimary: false,
    curatedGameIds: [
      'typing-practice',
      'spelling-challenge',
      'times-tables-pro',
      'fraction-match',
      'prime-hunter',
      'equation-builder',
      'world-capitals-quiz',
      'science-trivia',
      'flag-matcher',
      'history-timeline',
      'anagrams',
      'word-chain',
      'tower-of-hanoi',
      'coding-typing-test',
    ],
    recommendedGameIds: ['world-capitals-quiz', 'times-tables-pro', 'typing-practice'],
    h1: 'Free Educational, Student & Classroom Browser Games',
    seoTitle: 'Educational & Classroom Games - Math, Quiz & Typing | GamesToPlay',
    metaDescription:
      'Play 14 classroom-safe educational games with zero login: Geography Quizzes, Science Trivia, Math Drills, Spelling, Touch Typing, and Coding Syntax.',
    intro:
      'School-safe, account-free browser learning games spanning geography, science, history timelines, math fluency, English spelling, and touch typing.',
    supportingContent:
      'Designed to work cleanly on school Chromebooks, classroom tablets, and home laptops with zero chat rooms, zero personal data collection, and instant restartable practice rounds.',
    guidanceTips: [
      'Teachers can share direct game links for 5-minute bell-ringer warmups in World Capitals Quiz, Spelling Challenge, or Typing Practice.',
      'Students learning programming can practice clean syntax speed in Coding Typing Test.',
      'Switch between Math, Quiz, and Word titles to balance STEM and literacy skills.',
    ],
    faqs: [
      {
        question: 'Do students need accounts or emails to play classroom games?',
        answer:
          'No. GamesToPlay requires zero logins, zero student accounts, and stores scores only locally in the browser.',
      },
      {
        question: 'Do educational games work on school Chromebooks?',
        answer:
          'Yes, all 14 educational games are lightweight web apps built for smooth performance on Chromebooks and classroom tablets.',
      },
    ],
    relatedSlugs: ['math-games', 'quiz-games', 'typing-games', 'games-for-kids'],
    indexable: true,
  },
  {
    id: 'quiz-games',
    slug: 'quiz-games',
    name: 'Quiz & Trivia Games',
    shortName: 'Quiz & Trivia',
    group: 'category',
    isPrimary: false,
    curatedGameIds: [
      'world-capitals-quiz',
      'us-states-and-capitals-quiz',
      'science-trivia',
      'flag-matcher',
      'history-timeline',
      'general-knowledge-quiz',
    ],
    recommendedGameIds: ['world-capitals-quiz', 'flag-matcher', 'general-knowledge-quiz'],
    h1: 'Free Online Quiz & Trivia Games',
    seoTitle: 'Quiz & Trivia Games Online - Flags, Science & World | GamesToPlay',
    metaDescription:
      'Test your knowledge across 5 fast online trivia games: World Capitals Quiz, Flag Matcher, Science Trivia, History Timeline, and General Knowledge Quiz.',
    intro:
      'Challenge your geography, world flags, science facts, historical chronology, and general trivia knowledge with instant score summaries.',
    supportingContent:
      'Every trivia bank is bundled locally for zero-delay question transitions, clean answer explanations, and easy replayability solo or with friends taking turns.',
    guidanceTips: [
      'In Flag Matcher, study color bands and regional emblems to distinguish lookalike national flags quickly.',
      'In History Timeline, anchor each question around major century milestones to narrow down exact eras.',
      'Try General Knowledge Quiz as a quick group icebreaker on a shared screen.',
    ],
    faqs: [
      {
        question: 'Can I replay trivia quizzes to beat my score?',
        answer:
          'Yesevery quiz shuffles question sets locally and records your highest score and accuracy on your device.',
      },
      {
        question: 'Are quiz questions appropriate for students and families?',
        answer:
          'Yesall trivia decks cover clean, factual world geography, science, history, and general knowledge topics.',
      },
    ],
    relatedSlugs: ['educational-games', 'party-games', 'family-games', 'brain-games'],
    indexable: true,
  },
  {
    id: 'drawing-games',
    slug: 'drawing-games',
    name: 'Drawing & Coloring Games',
    shortName: 'Drawing & Art',
    group: 'category',
    isPrimary: false,
    curatedGameIds: [
      'pixel-art-studio',
      'free-sketch-pad',
      'mandala-coloring',
      'color-by-number',
      'zen-sand-garden',
      'kaleidoscope-flow',
    ],
    recommendedGameIds: ['pixel-art-studio', 'mandala-coloring', 'free-sketch-pad'],
    h1: 'Free Online Drawing, Pixel Art & Coloring Games',
    seoTitle: 'Drawing & Coloring Games Online - Pixel Art & Sketch | GamesToPlay',
    metaDescription:
      'Create pixel sprites, freehand sketches, symmetrical mandalas, color-by-number art, and kaleidoscope designs right in your browserno downloads.',
    intro:
      'Expressive browser art canvases for pixel sprite creation, freehand sketching, tap-to-fill mandala coloring, guided color-by-number, and symmetry drawing.',
    supportingContent:
      'Combining both freehand drawing and guided coloring into one creative studio hub, every canvas supports mouse, stylus, and finger touch with clean undo and export options.',
    guidanceTips: [
      'Start with a 16×16 grid in Pixel Art Studio for crisp retro icons before stepping up to 32×32 canvases.',
      'Use Kaleidoscope Flow’s symmetry mirrors to create intricate geometric artwork in seconds.',
      'Color by Number and Mandala Coloring work effortlessly with single taps on tablets and phones.',
    ],
    faqs: [
      {
        question: 'Can I draw and color on an iPad or touchscreen?',
        answer:
          'Yesevery drawing and coloring tool handles touch, stylus, and mouse pointers cleanly with zero page scrolling while drawing.',
      },
      {
        question: 'Do creative drawing games have timers or game-over screens?',
        answer:
          'Never. All drawing and coloring studios are open-ended and untimed so you can create at your own pace.',
      },
    ],
    relatedSlugs: ['relaxing-games', 'games-for-kids', 'easy-games', 'mouse-games'],
    indexable: true,
  },
  {
    id: 'relaxing-games',
    slug: 'relaxing-games',
    name: 'Relaxing & Stress-Relief Games',
    shortName: 'Relaxing',
    group: 'category',
    isPrimary: false,
    curatedGameIds: [
      'zen-sand-garden',
      'breathing-rhythm',
      'bubble-wrap-pop',
      'kaleidoscope-flow',
      'mandala-coloring',
      'color-by-number',
      'water-sort',
      'color-flood',
      'tile-mahjong-pair',
      'solitaire',
      'word-search',
      'free-sketch-pad',
    ],
    recommendedGameIds: ['zen-sand-garden', 'breathing-rhythm', 'bubble-wrap-pop'],
    h1: 'Free Relaxing & Stress-Relief Online Games',
    seoTitle: 'Relaxing & Stress-Relief Games Online - Calm Play | GamesToPlay',
    metaDescription:
      'Step away from busy tabs with 12 calm, untimed relaxing and stress-relief games: Zen Sand Garden, Breathing Rhythm, Bubble Wrap Pop, and Mandala Coloring.',
    intro:
      'Gentle interactive toys, paced breathing visuals, tactile bubble popping, and peaceful untimed puzzles designed to help you slow down and unwind.',
    supportingContent:
      'Zero countdown clocks, zero punishing fail states, and optional soft sound effectsthis unified Relaxing & Stress-Relief hub is built specifically for calm mental resets.',
    guidanceTips: [
      'Try Breathing Rhythm for two minutes of guided 4-4-4 box breathing when you need a quick mental reset.',
      'Rake patterns through Zen Sand Garden or pop endless rows in Bubble Wrap Pop with gentle audio cues.',
      'Mute or unmute sound anytime from the compact top bar depending on your workspace.',
    ],
    faqs: [
      {
        question: 'What are some relaxing browser games to unwind with?',
        answer:
          'Calming, untimed browser games on GamesToPlay include Zen Sand Garden, Breathing Rhythm, Bubble Wrap Pop, Kaleidoscope Flow, Mandala Coloring, Color by Number, Water Sort, Tile Mahjong Pair, and Klondike Solitaire.',
      },
      {
        question: 'Are any games in Relaxing Games timed?',
        answer:
          'Noall 12 games in this collection are untimed and low-pressure so you can play or pause freely.',
      },
      {
        question: 'Which relaxing games feel most tactile on mobile?',
        answer:
          'Zen Sand Garden, Bubble Wrap Pop, Kaleidoscope Flow, and Mandala Coloring are especially satisfying on touchscreens.',
      },
    ],
    relatedSlugs: ['drawing-games', 'easy-games', 'casual-games', 'games-for-seniors'],
    indexable: true,
  },
  {
    id: 'classic-games',
    slug: 'classic-games',
    name: 'Classic Games',
    shortName: 'Classic Games',
    group: 'category',
    isPrimary: false,
    curatedGameIds: [
      'snake-game',
      '2048',
      'minesweeper',
      'solitaire',
      'sudoku',
      'checkers',
      'connect-four',
      'tic-tac-toe',
      'hangman',
      'word-search',
      'mancala-classic',
      'battleship',
    ],
    recommendedGameIds: ['minesweeper', 'solitaire', 'snake-game', 'sudoku'],
    h1: 'Classic Free Online Games Everyone Knows',
    seoTitle: 'Classic Games Online - Solitaire, Snake & Minesweeper | GamesToPlay',
    metaDescription:
      'Play 12 timeless browser classics with clean modern controls: Solitaire, Minesweeper, Snake, 2048, Sudoku, Checkers, Connect Four, Hangman, and Battleship.',
    intro:
      'Twelve evergreen games that have stood the test of timerebuilt cleanly for modern browsers with fast restarts and zero clutter.',
    supportingContent:
      'From desktop legends like Minesweeper and Klondike Solitaire to timeless tabletop boards like Checkers, Mancala, and Battleship, every classic preserves authentic rules while adapting cleanly to phones and desktops.',
    guidanceTips: [
      'Minesweeper guarantees your very first click is mine-free and supports right-click flagging or mobile Flag mode.',
      'Solitaire, Sudoku, and 2048 are also part of our Offline-Verified collection for play anywhere.',
      'Looking for neon 1980s coin-op energy instead of timeless tabletop/desktop staples? Visit Retro Games.',
    ],
    faqs: [
      {
        question: 'How is Classic Games different from Retro Games?',
        answer:
          'Classic Games highlights evergreen tabletop, card, word, and desktop favorites (Solitaire, Minesweeper, Checkers, Sudoku), while Retro Games focuses on 80s/90s arcade cabinets like Pong, Space Invaders, and Tetromino Drop.',
      },
      {
        question: 'Do these classic games require Flash or plugins?',
        answer:
          'No, every classic game runs natively in your modern web browser.',
      },
    ],
    relatedSlugs: ['retro-games', 'board-games', 'card-games', 'popular-games'],
    indexable: true,
  },
  {
    id: 'retro-games',
    slug: 'retro-games',
    name: 'Retro Arcade Games',
    shortName: 'Retro Games',
    group: 'category',
    isPrimary: false,
    curatedGameIds: [
      'retro-pong',
      'tetromino-drop',
      'space-invaders-retro',
      'simon-says-retro',
      'snake-game',
      'brick-breaker',
      'asteroid-blaster',
      'dungeon-dash',
      'minesweeper',
      'mancala-classic',
    ],
    recommendedGameIds: ['retro-pong', 'tetromino-drop', 'space-invaders-retro'],
    h1: 'Free Online Retro Arcade & Pixel Games',
    seoTitle: 'Retro Games Online - Pong, Space Invaders & Blocks | GamesToPlay',
    metaDescription:
      'Relive 80s and 90s arcade style with 10 crisp retro browser games: Retro Pong, Tetromino Drop, Space Invaders Retro, Simon Says, Asteroid Blaster, and Snake.',
    intro:
      'High-contrast neon vectors, chiptune-inspired feedback, and pure arcade loops paying tribute to the golden age of 1970s–1990s coin-op classics.',
    supportingContent:
      'Each retro title strips away modern bloat in favor of crisp hitboxes, immediate keyboard responsiveness, and escalating waves that test pure timing and pattern memory.',
    guidanceTips: [
      'Play Retro Pong against AI or share W/S and Up/Down arrows with a friend for a two-player match.',
      'In Space Invaders Retro, clear outer columns first to slow down the alien formation’s descent.',
      'Use hard-drop controls in Tetromino Drop once you learn standard piece rotations.',
    ],
    faqs: [
      {
        question: 'Can I play Retro Pong with two players on one keyboard?',
        answer:
          'YesRetro Pong supports both solo vs AI and local 2-player W/S vs Up/Down controls.',
      },
      {
        question: 'Do retro games work on mobile phones?',
        answer:
          'Yesevery retro game includes responsive touch buttons or direct swipe controls for mobile play.',
      },
    ],
    relatedSlugs: ['arcade-games', 'classic-games', 'action-games', 'keyboard-games'],
    indexable: true,
  },
  {
    id: 'merge-games',
    slug: 'merge-games',
    name: 'Merge & Matching Puzzle Games',
    shortName: 'Merge & Match',
    group: 'category',
    isPrimary: false,
    curatedGameIds: [
      '2048',
      'number-merge-drop',
      'gem-match-3',
      'tile-mahjong-pair',
      'color-link-dots',
      'color-flood',
      'bubble-shooter',
      'memory-cards',
    ],
    recommendedGameIds: ['2048', 'number-merge-drop', 'gem-match-3'],
    h1: 'Free Online Merge & Tile-Matching Games',
    seoTitle: 'Merge & Matching Games Online - 2048, Match 3 & Tiles | GamesToPlay',
    metaDescription:
      'Combine numbers, swap sparkling gems, pair Mahjong tiles, and connect colors across 8 free browser merge and matching games including 2048 and Gem Match 3.',
    intro:
      'Satisfying chain reactionsslide and double number tiles, drop matching blocks, clear Mahjong pairs, connect color pipes, and pop clustered bubbles.',
    supportingContent:
      'By combining number-merging and tile-matching puzzles in one cohesive hub, you can jump effortlessly between strategic 2048 boards, gravity-based Number Merge Drop, and classic Match-3 cascades.',
    guidanceTips: [
      'In 2048, anchor your highest tile in one corner and avoid pressing the opposite direction unless forced.',
      'In Gem Match 3, make swaps near the bottom of the board to trigger larger gravity cascades.',
      'In Tile Mahjong Pair, clear stacked center tiles early so you never get stuck with buried duplicates.',
    ],
    faqs: [
      {
        question: 'What is the difference between 2048 and Number Merge Drop?',
        answer:
          '2048 slides the entire 4×4 grid in four directions, whereas Number Merge Drop lets you drop numbered blocks into vertical columns to trigger chain merges.',
      },
      {
        question: 'Are merge and matching games playable with one hand on mobile?',
        answer:
          'Yesevery game in this hub is designed for effortless single-hand tapping or swiping.',
      },
    ],
    relatedSlugs: ['puzzle-games', 'casual-games', 'mobile-games', 'relaxing-games'],
    indexable: true,
  },
  {
    id: 'endless-runner-games',
    slug: 'endless-runner-games',
    name: 'Endless Runner & Platform Games',
    shortName: 'Runners & Jump',
    group: 'category',
    isPrimary: false,
    curatedGameIds: [
      'dino-dash-runner',
      'neon-jump-platform',
      'flappy-glider',
      'gravity-flip-run',
      'highway-racer',
      'traffic-dodge-bike',
      'moto-stunt-bike',
    ],
    recommendedGameIds: ['dino-dash-runner', 'neon-jump-platform', 'gravity-flip-run'],
    h1: 'Free Endless Runner & Platform Jumping Games',
    seoTitle: 'Endless Runner & Platform Games - Jump & Dodge | GamesToPlay',
    metaDescription:
      'Jump obstacles, flip gravity, glide through gates, and dodge traffic in 7 free browser endless runner and platform games including Dino Dash and Neon Jump.',
    intro:
      'One-tap jumps, ceiling-to-floor gravity flips, rhythmic gliding, and endless distance chases where every extra second pushes the pace faster.',
    supportingContent:
      'Combining side-scrolling runners and precision platformers into one high-tempo hub, every game launches immediately and restarts in a single tap or Spacebar press.',
    guidanceTips: [
      'Keep your eyes slightly ahead of your runnerreacting to upcoming hazards early beats late panic jumps.',
      'In Gravity Flip Run, wait until you are fully clear of floor gaps before inverting to the ceiling.',
      'In Flappy Glider, use light rhythmic taps instead of double-tapping to hold a steady center altitude.',
    ],
    faqs: [
      {
        question: 'Which runner games work with just the Spacebar or one tap?',
        answer:
          'Dino Dash Runner, Flappy Glider, and Gravity Flip Run are all designed for crisp single-button Spacebar or single-tap mobile controls.',
      },
      {
        question: 'Do runner scores save automatically?',
        answer:
          'Yesyour longest distance and highest survival scores save locally on your device after each run.',
      },
    ],
    relatedSlugs: ['arcade-games', 'racing-games', 'action-games', 'mobile-games'],
    indexable: true,
  },
  {
    id: 'skill-games',
    slug: 'skill-games',
    name: 'Precision & Skill Games',
    shortName: 'Skill Games',
    group: 'category',
    isPrimary: false,
    curatedGameIds: [
      'aim-trainer',
      'archery-range',
      'parking-master',
      'drift-circuit',
      'cricket-batting',
      'penalty-shootout',
      'free-kick-football',
      'basketball-hoops',
      'table-tennis-rally',
      'brick-breaker',
      'tower-of-hanoi',
      'neon-jump-platform',
    ],
    recommendedGameIds: ['archery-range', 'drift-circuit', 'parking-master'],
    h1: 'Free Online Skill, Aim & Timing Games',
    seoTitle: 'Skill Games Online - Aim, Timing & Precision | GamesToPlay',
    metaDescription:
      'Test hand-eye coordination, shot timing, drifting control, and precision aim across 12 free browser skill games including Archery Range and Drift Circuit.',
    intro:
      'No randomnessjust pure timing, spatial precision, steering control, and repeatable mastery where practice directly raises your score.',
    supportingContent:
      'From wind-compensated archery targets and tight reverse parking to curved football free kicks and clean cricket timing, every game rewards calm control and mechanical consistency.',
    guidanceTips: [
      'In Drift Circuit, initiate turns slightly early before the apex so your rear slide aligns cleanly with the exit.',
      'In Archery Range and Basketball Hoops, establish a consistent release rhythm rather than rushing shots.',
      'Track your personal best improvements over multiple sessions on My Statistics.',
    ],
    faqs: [
      {
        question: 'What separates Skill Games from Speed Games?',
        answer:
          'Skill Games emphasize precision aiming, steering, trajectory control, and timing across sports, racing, and targets, while Speed Games focus on pure millisecond reflexes and rapid WPM/CPS output.',
      },
      {
        question: 'Are skill games playable with both mouse and touch?',
        answer:
          'Yesevery game in this hub supports desktop mouse/keyboard controls as well as calibrated touch controls.',
      },
    ],
    relatedSlugs: ['sports-games', 'racing-games', 'speed-games', 'hard-games'],
    indexable: true,
  },
];

const INTENT_AUDIENCE_DEVICE_PAGES: CategoryDefinition[] = [
  {
    id: 'games-when-bored',
    slug: 'games-when-bored',
    name: 'Games to Play When Bored',
    shortName: 'When Bored',
    group: 'intent',
    isPrimary: false,
    curatedGameIds: [
      '2048',
      'water-sort',
      'dino-dash-runner',
      'bubble-shooter',
      'fruit-slice',
      'cricket-batting',
      'highway-racer',
      'tower-defense',
      'word-guessing',
      'word-search',
      'block-puzzle',
      'gem-match-3',
      'solitaire',
      'minesweeper',
      'flappy-glider',
      'lemonade-tycoon',
      'idle-factory',
      'snake-game',
    ],
    recommendedGameIds: ['2048', 'water-sort', 'tower-defense', 'dino-dash-runner'],
    h1: 'Fun Browser Games to Play When Bored',
    seoTitle: 'Games to Play When Bored - 18 Free Time-Killers | GamesToPlay',
    metaDescription:
      'Beat boredom immediately with 18 addictive free browser games: 2048, Water Sort, Tower Defense, Highway Racer, Solitaire, Fruit Slice, and Idle Factory.',
    intro:
      'Eighteen absorbing, instant-start browser time-killers curated for those moments when you have spare minutes and want something genuinely engaging right away.',
    supportingContent:
      'Instead of dumping every benchmark utility on the site, this boredom-buster lineup mixes one-more-round puzzles, endless runners, idle builders, and classic arcade loops with zero setup.',
    guidanceTips: [
      'Want something absorbing for 10+ minutes? Try Tower Defense, Solitaire, Idle Factory, or Water Sort.',
      'Still undecided? Jump over to our Random Game Picker and let it deal a surprise game in one click.',
      'All progress stays saved locally so you can close the tab and pick back up later.',
    ],
    faqs: [
      {
        question: 'What games can I play when bored right now?',
        answer:
          'Quick, absorbing games to play when bored on GamesToPlay include 2048, Water Sort, Dino Dash Runner, Tower Defense, Highway Racer, Fruit Slice, Word Guessing, Klondike Solitaire, Idle Factory, and our one-click Random Game Picker.',
      },
      {
        question: 'What are the best browser games when you are bored at work or school?',
        answer:
          'Quiet, mouse-friendly games like 2048, Water Sort, Minesweeper, Word Guessing, and Solitaire are easy to pause and play silently with sound muted.',
      },
      {
        question: 'Do any of these time-pass games require registration?',
        answer:
          'Noevery title launches immediately with zero sign-up or download.',
      },
    ],
    relatedSlugs: ['quick-games', 'fun-games', 'random-game', 'popular-games'],
    indexable: true,
  },
  {
    id: 'single-player-games',
    slug: 'single-player-games',
    name: 'Single-Player Games',
    shortName: 'Single Player',
    group: 'intent',
    isPrimary: false,
    curatedGameIds: [
      'solitaire',
      'sudoku',
      'nonogram',
      'minesweeper',
      'tower-defense',
      'dungeon-dash',
      'treasure-hunter',
      'city-builder-mini',
      'lemonade-tycoon',
      'idle-factory',
      'highway-racer',
      'drift-circuit',
      'space-shooter',
      'asteroid-blaster',
      'water-sort',
      'block-puzzle',
      'maze-game',
      'tower-of-hanoi',
      'daily-word-puzzle',
      'tile-mahjong-pair',
    ],
    recommendedGameIds: ['solitaire', 'tower-defense', 'sudoku', 'dungeon-dash'],
    h1: 'Best Single-Player Browser Games Play Solo at Your Pace',
    seoTitle: 'Single-Player Games Online - Solo Puzzles & Sims | GamesToPlay',
    metaDescription:
      'Enjoy 20 dedicated solo browser games with zero matchmaking: Solitaire, Sudoku, Tower Defense, Dungeon Dash, City Builder Mini, Nonogram, and Drift Circuit.',
    intro:
      'Twenty self-contained solo experiencescampaigns, tycoon builders, deep logic grids, and endless arcade runs you can pause and play entirely on your own schedule.',
    supportingContent:
      'Unlike multiplayer lobbies or raw hardware speed testers, every game in our Single-Player showcase is curated for satisfying solo progression, personal record chasing, and uninterrupted focus.',
    guidanceTips: [
      'Try City Builder Mini, Lemonade Tycoon, or Tower Defense for multi-stage solo strategy sessions.',
      'Use Nonogram, Sudoku, and Solitaire for calm, thoughtful solo play with zero timers.',
      'Your personal bests across all solo games stay organized automatically under My Statistics.',
    ],
    faqs: [
      {
        question: 'Can I pause single-player games and return later?',
        answer:
          'Yesuntimed puzzles and strategy games wait indefinitely while you switch tabs, and arcade games support instant pausing.',
      },
      {
        question: 'Are any single-player games verified to work offline?',
        answer:
          'YesSolitaire, Sudoku, Nonogram, Minesweeper, Water Sort, and 15 other titles are pre-cached in our Offline Games hub.',
      },
    ],
    relatedSlugs: ['offline-games', 'strategy-games', 'puzzle-games', '2-player-games'],
    indexable: true,
  },
  {
    id: '2-player-games',
    slug: '2-player-games',
    name: '2-Player & Play With Friends Games',
    shortName: '2-Player Games',
    group: 'intent',
    isPrimary: false,
    curatedGameIds: [
      'sumo-tap-battle',
      'quick-draw-duel',
      'retro-pong',
      'table-tennis-rally',
      'connect-four',
      'checkers',
      'tic-tac-toe',
      'reversi',
      'gomoku',
      'mancala-classic',
      'dots-and-boxes',
    ],
    recommendedGameIds: ['sumo-tap-battle', 'connect-four', 'retro-pong', 'checkers'],
    h1: 'Free 2-Player Online Games Play With Friends on One Device',
    seoTitle: '2-Player Games Online - Play With Friends Free | GamesToPlay',
    metaDescription:
      'Challenge a friend on one keyboard or screen across 11 verified local 2-player games: Sumo Tap Battle, Retro Pong, Checkers, Connect Four, and Quick Draw.',
    intro:
      'Eleven genuine local two-player games built for sharing one keyboard, laptop, or tabletno invite codes, no accounts, and zero network lag.',
    supportingContent:
      'Switch between frantic simultaneous split-keyboard duels (Retro Pong, Sumo Tap Battle, Quick Draw Duel, Table Tennis) and thoughtful pass-and-play classics (Checkers, Reversi, Gomoku, Mancala, Dots & Boxes).',
    guidanceTips: [
      'For fast simultaneous action on one laptop, launch Retro Pong, Sumo Tap Battle, or Quick Draw Duel.',
      'For turn-based tablet or couch play, open Checkers, Connect Four, Dots & Boxes, or Mancala.',
      'Every listed game also supports solo play against AI when your friend steps away.',
    ],
    faqs: [
      {
        question: 'What games can two people play on one computer or with friends?',
        answer:
          'Two people can share one keyboard or screen across 11 verified local 2-player games on GamesToPlay: Sumo Tap Battle, Quick Draw Duel, Retro Pong, Table Tennis Rally, Connect Four, Checkers, Tic Tac Toe, Reversi, Gomoku, Mancala, and Dots & Boxes.',
      },
      {
        question: 'Do 2-player games work on the same keyboard?',
        answer:
          'Yessimultaneous arcade duels map Player 1 and Player 2 to opposite sides of the keyboard (such as W/S vs Up/Down or A vs L) and also provide split-screen touch buttons.',
      },
      {
        question: 'Do both players need accounts to play with friends?',
        answer:
          'Never. Just pick a game, select the 2-Player mode toggle, and start playing immediately on one device.',
      },
    ],
    relatedSlugs: ['party-games', 'board-games', 'family-games', 'fun-games'],
    indexable: true,
  },
  {
    id: 'offline-games',
    slug: 'offline-games',
    name: 'Offline-Verified Browser Games',
    shortName: 'Offline Games',
    group: 'intent',
    isPrimary: false,
    isOfflineHub: true,
    curatedGameIds: [...OFFLINE_VERIFIED_GAME_IDS],
    recommendedGameIds: ['2048', 'sudoku', 'solitaire', 'minesweeper'],
    h1: 'Offline-Verified Browser Games Pre-Cached for Play Without Wi-Fi',
    seoTitle: 'Offline Browser Games - 20 Verified No-Wi-Fi Games | GamesToPlay',
    metaDescription:
      'Play 20 verified offline browser games pre-cached by our lightweight Service Worker: 2048, Sudoku, Solitaire, Snake, Minesweeper, Checkers, and Word Search.',
    intro:
      'Only the 20 self-contained local-engine games whose code chunks are explicitly pre-cached by GamesToPlay’s Service Workertested to launch and save scores locally with Wi-Fi turned off.',
    supportingContent:
      'Unlike sites that falsely label every web page as offline-ready, this hub lists strictly the 20 verified zero-network games bundled into our production Service Worker precache manifest. Visit once while online so your browser stores the assets locally.',
    guidanceTips: [
      'Open GamesToPlay once while connected to Wi-Fi so your browser installs the offline cache automatically.',
      'All 20 games below execute 100% locally with zero external API calls, saving personal bests to IndexedDB on your device.',
      'Bookmark `/offline-games` on your laptop or phone home screen before flights or commutes.',
    ],
    faqs: [
      {
        question: 'What browser games can I play offline without Wi-Fi?',
        answer:
          'Once loaded once online, 20 GamesToPlay titles are pre-cached by our Service Worker for genuine offline play: 2048, Snake, Minesweeper, Tic Tac Toe, Connect Four, Memory Cards, Word Guessing, Word Scramble, Word Search, Hangman, Typing Speed Test, Mental Math, Number/Visual/Sequence Memory, Sudoku, Solitaire, Checkers, Nonogram, and Water Sort.',
      },
      {
        question: 'How do GamesToPlay offline games work without an internet connection?',
        answer:
          'When you visit in production, our lightweight Service Worker automatically pre-caches the HTML, CSS, and exact JS bundles for these 20 verified games so they open and play locally even when offline.',
      },
      {
        question: 'Will my high scores still save while I am offline?',
        answer:
          'Yesscores, history, and favourites save locally inside your browser’s IndexedDB and localStorage without needing a server.',
      },
    ],
    relatedSlugs: ['single-player-games', 'classic-games', 'puzzle-games', 'mobile-games'],
    indexable: true,
  },
  {
    id: 'easy-games',
    slug: 'easy-games',
    name: 'Easy Games',
    shortName: 'Easy Games',
    group: 'intent',
    isPrimary: false,
    curatedGameIds: [
      'tic-tac-toe',
      'memory-cards',
      'balloon-pop',
      'bubble-wrap-pop',
      'mandala-coloring',
      'color-by-number',
      'word-search',
      'hangman',
      'high-low-cards',
      'whack-a-mole',
      'zen-sand-garden',
      'breathing-rhythm',
      'kaleidoscope-flow',
      'sliding-puzzle',
      'color-link-dots',
    ],
    recommendedGameIds: ['memory-cards', 'balloon-pop', 'word-search'],
    h1: 'Easy Online Games Simple Rules & Gentle Pacing',
    seoTitle: 'Easy Games Online - Simple, Relaxed Browser Play | GamesToPlay',
    metaDescription:
      'Play 15 easy-to-learn browser games with zero steep learning curves: Memory Cards, Balloon Pop, Word Search, Mandala Coloring, Tic Tac Toe, and High-Low.',
    intro:
      'Approachable, friendly browser games with crystal-clear rules and low-pressure pacingready to enjoy in seconds by players of any experience level.',
    supportingContent:
      'Whether you are introducing a younger player to browser games or just want a stress-free mental break without complex hotkeys, every game here starts gently and plays cleanly with mouse or tap.',
    guidanceTips: [
      'Try Memory Cards, Word Search, or Tic Tac Toe (Easy AI) for forgiving, familiar rules.',
      'Explore Mandala Coloring and Color by Number for guided tap-to-fill creativity with zero wrong moves.',
      'Ready to turn up the heat later? Jump straight to our Hard Games collection.',
    ],
    faqs: [
      {
        question: 'Are easy games good for younger children and beginners?',
        answer:
          'Yesevery title in Easy Games uses simple single-click or tap interactions with clear visual feedback.',
      },
      {
        question: 'Can I increase difficulty later inside these games?',
        answer:
          'Many titles like Tic Tac Toe, Memory Cards, Sliding Puzzle, and Word Search include optional Easy, Medium, and Hard board sizes.',
      },
    ],
    relatedSlugs: ['relaxing-games', 'games-for-kids', 'casual-games', 'hard-games'],
    indexable: true,
  },
  {
    id: 'hard-games',
    slug: 'hard-games',
    name: 'Hard & Challenging Games',
    shortName: 'Hard Games',
    group: 'intent',
    isPrimary: false,
    curatedGameIds: [
      'nonogram',
      'sudoku',
      'minesweeper',
      'tower-of-hanoi',
      'coding-typing-test',
      'gravity-flip-run',
      'asteroid-blaster',
      'tower-defense',
      'aim-trainer',
      'drift-circuit',
      'parking-master',
      'super-over-cricket',
      'prime-hunter',
      'flappy-glider',
      'falling-words',
    ],
    recommendedGameIds: ['nonogram', 'minesweeper', 'tower-of-hanoi', 'gravity-flip-run'],
    h1: 'Hard & Challenging Online Games for Serious Players',
    seoTitle: 'Hard Games Online - Expert Logic & Skill Tests | GamesToPlay',
    metaDescription:
      'Push your limits across 15 tough browser games: Expert Minesweeper, Hard Sudoku, Nonogram, Tower of Hanoi, Coding Typing, Aim Trainer, and Gravity Flip Run.',
    intro:
      'Unforgiving puzzles, sharp AI board opponents, deep wave defense, and precision reflex runs curated for players who want a genuine test of skill.',
    supportingContent:
      'Every game in our Hard & Challenging collection features high skill ceilingsincluding Hard/Expert presets, optimal-move counters, and relentless endgame speed curves.',
    guidanceTips: [
      'Switch Minesweeper to Expert (16×22) or Sudoku to Hard for demanding deductive sessions.',
      'Try solving 5-disc Tower of Hanoi in the mathematical minimum of 31 moves.',
      'Track your breakthrough clears and unlock hard-tier achievements in My Statistics.',
    ],
    faqs: [
      {
        question: 'Which hard games test logic versus reflexes?',
        answer:
          'Nonogram, Hard Sudoku, Expert Minesweeper, Lights Out, and Gomoku test pure deduction, while Gravity Flip Run and Asteroid Blaster test split-second reflexes.',
      },
      {
        question: 'Are daily challenge modes available for hard games?',
        answer:
          'YesSudoku, Logic Puzzles, and Pattern Recognition all support synchronized daily challenges.',
      },
    ],
    relatedSlugs: ['logic-games', 'strategy-games', 'skill-games', 'daily-games'],
    indexable: true,
  },
  {
    id: 'party-games',
    slug: 'party-games',
    name: 'Party & Group Games',
    shortName: 'Party Games',
    group: 'seasonal',
    isPrimary: false,
    curatedGameIds: [
      'sumo-tap-battle',
      'quick-draw-duel',
      'balloon-pop',
      'whack-a-mole',
      'dots-and-boxes',
      'mancala-classic',
      'connect-four',
      'tic-tac-toe',
      'hangman',
      'word-chain',
      'general-knowledge-quiz',
      'flag-matcher',
      'world-capitals-quiz',
      'simon-says-retro',
    ],
    recommendedGameIds: ['sumo-tap-battle', 'quick-draw-duel', 'general-knowledge-quiz'],
    h1: 'Free Online Party, Birthday & Group Browser Games',
    seoTitle: 'Party Games Online - Group Trivia, Duels & Fun | GamesToPlay',
    metaDescription:
      'Host instant group fun on any laptop or tablet with 14 free party games: Sumo Tap Battle, Quick Draw Duel, Balloon Pop, Trivia Quizzes, and Dots & Boxes.',
    intro:
      'Lively pass-and-play duels, crowd-friendly trivia, and high-score tournament mini-games built for birthdays, game nights, and hangouts around one screen.',
    supportingContent:
      'No app downloads or room codes requiredpass a tablet around for Hangman and General Knowledge Quiz, or run a mini tournament bracket on Sumo Tap Battle and Quick Draw Duel.',
    guidanceTips: [
      'Run a 3-round birthday or party bracket alternating between Quick Draw Duel, Sumo Tap Battle, and Balloon Pop.',
      'Put General Knowledge Quiz or Flag Matcher on a living-room laptop for team-versus-team trivia.',
      'Use Dots & Boxes and Connect Four for lively head-to-head matchups between rounds.',
    ],
    faqs: [
      {
        question: 'How many people can play party games together?',
        answer:
          'Head-to-head duels support 2 players simultaneously on one device, while trivia quizzes, Hangman, and high-score arcade games work great for groups taking turns.',
      },
      {
        question: 'Do guests need to install anything?',
        answer:
          'Noeverything runs in one browser tab on a laptop, tablet, or TV browser.',
      },
    ],
    relatedSlugs: ['2-player-games', 'family-games', 'fun-games', 'quiz-games'],
    indexable: true,
  },
  {
    id: 'games-for-kids',
    slug: 'games-for-kids',
    name: 'Games for Kids',
    shortName: 'For Kids',
    group: 'audience',
    isPrimary: false,
    curatedGameIds: [
      'mandala-coloring',
      'color-by-number',
      'pixel-art-studio',
      'free-sketch-pad',
      'balloon-pop',
      'whack-a-mole',
      'memory-cards',
      'times-tables-pro',
      'math-sprint',
      'fraction-match',
      'word-search',
      'spelling-challenge',
      'dino-dash-runner',
      'connect-four',
      'tic-tac-toe',
      'bubble-wrap-pop',
    ],
    recommendedGameIds: ['color-by-number', 'pixel-art-studio', 'memory-cards'],
    h1: 'Safe Free Online Games for Kids',
    seoTitle: 'Games for Kids Online - Safe Coloring, Math & Fun | GamesToPlay',
    metaDescription:
      'Play 16 kid-safe free browser games with zero chat rooms or sign-ups: Coloring, Pixel Art, Memory Cards, Times Tables, Spelling, Balloon Pop, and Word Search.',
    intro:
      'Bright, creative, and educational browser games carefully selected for childrenwith zero chat rooms, zero user accounts, and zero in-app purchases.',
    supportingContent:
      'From tap-to-fill Color by Number and Pixel Art Studio to playful Times Tables Pro and Dino Dash Runner, kids can explore safely on family tablets, Chromebooks, or laptops.',
    guidanceTips: [
      'Start younger children with Balloon Pop, Color by Number, Mandala Coloring, and Memory Cards.',
      'Mix in Times Tables Pro, Fraction Match, and Spelling Challenge for short, encouraging learning breaks.',
      'All scores stay strictly on your local device with no public leaderboards or messaging.',
    ],
    faqs: [
      {
        question: 'What games can children play online safely without sign-ups?',
        answer:
          'Children can safely play 16 curated browser games on GamesToPlayincluding Color by Number, Mandala Coloring, Pixel Art Studio, Memory Cards, Times Tables Pro, Fraction Match, Spelling Challenge, Word Search, Balloon Pop, and Dino Dash Runnerwith zero chat rooms, zero accounts, and no behavioral ads on kids pages.',
      },
      {
        question: 'Are GamesToPlay kids games safe without chat or logins?',
        answer:
          'YesGamesToPlay has no accounts, no chat rooms, no user-generated uploads, and no in-app purchases.',
      },
      {
        question: 'Do these games work on iPads and Android tablets?',
        answer:
          'Yesall 16 games in Games for Kids feature clean touch targets designed for tablets and phones.',
      },
    ],
    relatedSlugs: ['family-games', 'educational-games', 'drawing-games', 'easy-games'],
    indexable: true,
  },
  {
    id: 'family-games',
    slug: 'family-games',
    name: 'Family Games',
    shortName: 'Family Games',
    group: 'audience',
    isPrimary: false,
    curatedGameIds: [
      'connect-four',
      'checkers',
      'mancala-classic',
      'dots-and-boxes',
      'battleship',
      'reversi',
      'world-capitals-quiz',
      'flag-matcher',
      'general-knowledge-quiz',
      'history-timeline',
      'word-search',
      'hangman',
      'tile-mahjong-pair',
      'solitaire',
    ],
    recommendedGameIds: ['connect-four', 'mancala-classic', 'world-capitals-quiz'],
    h1: 'Free Family-Friendly Browser Games for All Ages',
    seoTitle: 'Family Games Online - Wholesome Board & Trivia | GamesToPlay',
    metaDescription:
      'Enjoy 14 wholesome family browser games for kids, parents, and grandparents: Connect Four, Checkers, Mancala, Battleship, Word Search, and World Trivia.',
    intro:
      'Classic tabletop boards, shared-screen trivia, and approachable word and tile puzzles that kids, parents, and grandparents can enjoy together.',
    supportingContent:
      'Free of chat rooms, accounts, and cluttered menus, our Family Games hub focuses on multi-generational classics that spark friendly competition on a shared laptop or living-room tablet.',
    guidanceTips: [
      'Pair parents and kids in team trivia matches on World Capitals Quiz, Flag Matcher, and General Knowledge Quiz.',
      'Use Local 2-Player mode in Connect Four, Checkers, and Mancala for screen-sharing family game nights.',
      'Try Tile Mahjong Pair and Word Search for quiet, cooperative puzzle solving.',
    ],
    faqs: [
      {
        question: 'How is Family Games different from Games for Kids?',
        answer:
          'Family Games focuses on multi-generational board classics and trivia that adults enjoy equally alongside children, while Games for Kids highlights creative coloring, early math, and playful arcade taps.',
      },
      {
        question: 'Can we play family games together on one screen?',
        answer:
          'YesConnect Four, Checkers, Mancala, Reversi, and Dots & Boxes all support local pass-and-play on a single device.',
      },
    ],
    relatedSlugs: ['games-for-kids', 'party-games', 'board-games', 'games-for-seniors'],
    indexable: true,
  },
  {
    id: 'games-for-adults',
    slug: 'games-for-adults',
    name: 'Games for Adults',
    shortName: 'For Adults',
    group: 'audience',
    isPrimary: false,
    curatedGameIds: [
      'sudoku',
      'nonogram',
      'minesweeper',
      'solitaire',
      'blackjack',
      'gomoku',
      'reversi',
      'tower-defense',
      'city-builder-mini',
      'logic-puzzles',
      'pattern-recognition',
      'daily-word-puzzle',
      'word-guessing',
      'anagrams',
      'coding-typing-test',
      'typing-speed-test',
    ],
    recommendedGameIds: ['sudoku', 'daily-word-puzzle', 'solitaire', 'nonogram'],
    h1: 'Free Online Games for Adults Logic, Word, Card & Strategy',
    seoTitle: 'Games for Adults Online - Sudoku, Word & Strategy | GamesToPlay',
    metaDescription:
      'Unwind with 16 engaging browser games for adults: Daily Sudoku, Daily Word Puzzle, Nonogram, Solitaire, Blackjack, Gomoku, Minesweeper, and Typing Tests.',
    intro:
      'Smart, uncluttered daily word puzzles, deep logic grids, classic card decks, tactical strategy boards, and real WPM typing tools built for adult breaks.',
    supportingContent:
      'Zero childish visuals, zero intrusive pop-ups, and clean dark/light mode readability make this collection ideal for morning coffee routines, lunch breaks, and evening wind-downs.',
    guidanceTips: [
      'Build a 5-minute morning routine combining Daily Word Puzzle, Daily Sudoku, and a 60-second Typing Speed Test.',
      'Try Nonogram and Gomoku when you want deeper spatial strategy without audio or rapid clicking.',
      'Use Settings anytime to backup your streaks and personal bests across work and home browsers.',
    ],
    faqs: [
      {
        question: 'What are the best brain and break games for adults online?',
        answer:
          'Popular free browser games for adults include Daily Sudoku, Daily Word Puzzle, Nonogram, Minesweeper, Klondike Solitaire, Blackjack (virtual chips), Gomoku, Reversi, Tower Defense, Logic Puzzles, and Typing Speed Testall playable silently during coffee or office breaks.',
      },
      {
        question: 'Which games for adults can be played quietly during a work break?',
        answer:
          'Sudoku, Daily Word Puzzle, Nonogram, Solitaire, Minesweeper, and Anagrams all play completely silently with no rapid reflexes required.',
      },
      {
        question: 'Are there daily puzzles specifically popular with adult players?',
        answer:
          'YesDaily Sudoku, Daily Word Puzzle, Word Guessing, and Daily Logic Puzzles reset every 24 hours on Today’s Challenge.',
      },
    ],
    relatedSlugs: ['daily-games', 'brain-games', 'logic-games', 'card-games'],
    indexable: true,
  },
  {
    id: 'games-for-seniors',
    slug: 'games-for-seniors',
    name: 'Games for Seniors',
    shortName: 'For Seniors',
    group: 'audience',
    isPrimary: false,
    curatedGameIds: [
      'sudoku',
      'word-search',
      'solitaire',
      'tile-mahjong-pair',
      'memory-cards',
      'verbal-memory',
      'word-scramble',
      'anagrams',
      'checkers',
      'mancala-classic',
      'mandala-coloring',
      'color-by-number',
      'general-knowledge-quiz',
      'history-timeline',
    ],
    recommendedGameIds: ['solitaire', 'word-search', 'tile-mahjong-pair', 'sudoku'],
    h1: 'Free Online Games for Seniors Calm, Readable Mind & Classic Games',
    seoTitle: 'Games for Seniors Online - Solitaire, Word & Sudoku | GamesToPlay',
    metaDescription:
      'Enjoy 14 accessible, untimed browser games for seniors with crisp contrast and large targets: Solitaire, Word Search, Sudoku, Mahjong, Checkers, and Trivia.',
    intro:
      'Thoughtful, untimed word puzzles, classic Solitaire and Mahjong tiles, gentle memory games, and history trivia designed with high contrast and comfortable pacing.',
    supportingContent:
      'Every game in this collection avoids frantic twitch timing and tiny moving targets, supports high-contrast Light and Dark themes, and requires zero confusing sign-ups or subscriptions.',
    guidanceTips: [
      'Use the sun/moon toggle in the top bar to switch to high-contrast Light mode whenever you prefer darker text on a bright background.',
      'Press the Fullscreen button inside any game to enlarge tiles, cards, and letters cleanly.',
      'Enjoy daily Word Scramble and Sudoku rounds at your own pace with no timers.',
    ],
    faqs: [
      {
        question: 'Can I make the game board larger and easier to read?',
        answer:
          'Yesclick the Fullscreen icon on any game toolbar or use browser zoom (Ctrl/Cmd +) for larger tiles, cards, and letters.',
      },
      {
        question: 'Are senior games free without subscriptions?',
        answer:
          'Yesall games are completely free with no accounts, credit cards, or downloads.',
      },
    ],
    relatedSlugs: ['relaxing-games', 'classic-games', 'memory-games', 'word-games'],
    indexable: true,
  },
  {
    id: 'mobile-games',
    slug: 'mobile-games',
    name: 'Mobile & Tablet Browser Games',
    shortName: 'Mobile Games',
    group: 'device',
    isPrimary: false,
    curatedGameIds: [
      '2048',
      'water-sort',
      'flappy-glider',
      'dino-dash-runner',
      'balloon-pop',
      'fruit-slice',
      'whack-a-mole',
      'bubble-shooter',
      'color-flood',
      'gem-match-3',
      'number-merge-drop',
      'color-link-dots',
      'block-puzzle',
      'word-guessing',
      'word-search',
      'sudoku',
      'mandala-coloring',
      'color-by-number',
      'bubble-wrap-pop',
      'penalty-shootout',
    ],
    recommendedGameIds: ['2048', 'water-sort', 'fruit-slice', 'dino-dash-runner'],
    h1: 'Free Mobile & Tablet Browser Games Touch-First Play',
    seoTitle: 'Mobile & Tablet Games - Free Touch Browser Play | GamesToPlay',
    metaDescription:
      'Play 20 touch-first browser games built for smartphones and tablets with zero app store installs: 2048, Water Sort, Fruit Slice, Bubble Shooter, and Sudoku.',
    intro:
      'Twenty touchscreen-first games tuned for portrait thumbs, smooth swipes, and large tap targets on iOS, Android, and iPad browserszero app downloads.',
    supportingContent:
      'Instead of listing desktop keyboard tests on a mobile page, we curated strictly the games that feel native on touchscreenscomplete with swipe gestures, tap-to-pour puzzles, and instant restarts.',
    guidanceTips: [
      'Swipe anywhere on the board in 2048, Fruit Slice, and Word Search for effortless one-handed play.',
      'Add GamesToPlay to your home screen from Safari or Chrome for quick app-like access.',
      'Visit Offline Games on Wi-Fi first to cache 20 local games for flights or commutes.',
    ],
    faqs: [
      {
        question: 'Do mobile browser games require downloading an app?',
        answer:
          'Noall 20 touch-first games run directly inside mobile Chrome, Safari, or Firefox with zero storage bloat.',
      },
      {
        question: 'Do these games also work on iPads and Android tablets?',
        answer:
          'Yesevery title scales responsively across both portrait phone screens and wider tablet displays.',
      },
    ],
    relatedSlugs: ['offline-games', 'merge-games', 'casual-games', 'pc-games'],
    indexable: true,
  },
  {
    id: 'pc-games',
    slug: 'pc-games',
    name: 'PC & Laptop Browser Games',
    shortName: 'PC Games',
    group: 'device',
    isPrimary: false,
    curatedGameIds: [
      'typing-speed-test',
      'coding-typing-test',
      'number-typing-test',
      'typing-race',
      'keyboard-tester',
      'aim-trainer',
      'click-speed-test',
      'minesweeper',
      'tower-defense',
      'city-builder-mini',
      'battleship',
      'solitaire',
      'nonogram',
      'checkers',
      'gomoku',
      'space-shooter',
      'asteroid-blaster',
      'drift-circuit',
      'highway-racer',
      'falling-words',
    ],
    recommendedGameIds: ['typing-speed-test', 'aim-trainer', 'tower-defense', 'minesweeper'],
    h1: 'Free PC & Laptop Browser Games Built for Desktop Controls',
    seoTitle: 'PC & Laptop Browser Games - Keyboard & Mouse Play | GamesToPlay',
    metaDescription:
      'Play 20 desktop-optimized browser games for Windows, Mac, and Chromebooks: Typing Tests, Aim Trainer, Minesweeper, Tower Defense, Drift Circuit, and Solitaire.',
    intro:
      'Twenty browser games that shine brightest on a full desktop, laptop, or Chromebook screen with a physical keyboard, mouse, or trackpad.',
    supportingContent:
      'Highlighting widescreen canvas shooters, right-click Minesweeper chording, precision Aim Trainer, strategy builders, and mechanical keyboard WPM tests, this hub showcases true desktop browser play.',
    guidanceTips: [
      'Press the Fullscreen button inside any PC game to use your entire laptop or monitor display.',
      'In Minesweeper, right-click to flag mines and click satisfied numbers to chord-open safe neighbors rapidly.',
      'Press Ctrl+K anywhere on desktop to search and jump straight to another game without touching the mouse.',
    ],
    faqs: [
      {
        question: 'Do PC browser games run on Chromebooks and Macs?',
        answer:
          'Yesevery game runs inside standard Chrome, Edge, Safari, and Firefox browsers with zero installation or admin rights.',
      },
      {
        question: 'How is PC Games different from All Games?',
        answer:
          'PC Games curates strictly the 20 titles that feel best with a physical keyboard, precision mouse, or widescreen monitor, filtering out mobile-first tap toys.',
      },
    ],
    relatedSlugs: ['keyboard-games', 'mouse-games', 'strategy-games', 'mobile-games'],
    indexable: true,
  },
  {
    id: 'keyboard-games',
    slug: 'keyboard-games',
    name: 'Keyboard Games',
    shortName: 'Keyboard Games',
    group: 'device',
    isPrimary: false,
    curatedGameIds: [
      'typing-speed-test',
      'typing-practice',
      'typing-race',
      'coding-typing-test',
      'number-typing-test',
      'key-reflex-sprint',
      'keyboard-tester',
      'spacebar-counter',
      'word-typer',
      'falling-words',
      'snake-game',
      'tetromino-drop',
      'gravity-flip-run',
      'highway-racer',
      'space-shooter',
      'retro-pong',
    ],
    recommendedGameIds: ['typing-race', 'tetromino-drop', 'falling-words'],
    h1: 'Free Online Keyboard Games Typing, WASD & Arrow Classics',
    seoTitle: 'Keyboard Games Online - WASD, Arrows & WPM Play | GamesToPlay',
    metaDescription:
      'Keep both hands on the keys with 16 keyboard-driven browser games: Typing Race, Falling Words, Tetromino Drop, Snake, Space Shooter, and Keyboard Tester.',
    intro:
      'Sixteen crisp keyboard-first gamesfrom mechanical WPM speed races and falling-word typing to classic WASD/Arrow arcade steering and spacebar sprints.',
    supportingContent:
      'Zero trackpad awkwardness: every title in Keyboard Games supports instant keyboard navigation, low-latency key event handling, and smooth Arrow, WASD, or full-typing input.',
    guidanceTips: [
      'Use Keyboard Tester to verify key registration and N-key rollover on a new laptop or mechanical board.',
      'Snake, Tetromino Drop, and Highway Racer all support both Arrow keys and W/A/S/D out of the box.',
      'Use Falling Words and Word Typer to practice fast keyboard accuracy under arcade pressure.',
    ],
    faqs: [
      {
        question: 'Can I play keyboard games without using a mouse at all?',
        answer:
          'Yesonce a game is focused, typing games, Snake, Tetromino Drop, Gravity Flip Run, and Spacebar Counter are driven entirely by keyboard keys.',
      },
      {
        question: 'Does GamesToPlay log my keyboard presses?',
        answer:
          'Neverall key events are processed strictly in local browser memory and are never transmitted.',
      },
    ],
    relatedSlugs: ['typing-games', 'pc-games', 'retro-games', 'mouse-games'],
    indexable: true,
  },
  {
    id: 'mouse-games',
    slug: 'mouse-games',
    name: 'Mouse & Pointer Games',
    shortName: 'Mouse Games',
    group: 'device',
    isPrimary: false,
    curatedGameIds: [
      'aim-trainer',
      'click-speed-test',
      'minesweeper',
      'bubble-shooter',
      'fruit-slice',
      'whack-a-mole',
      'balloon-pop',
      'archery-range',
      'laser-defense',
      'tower-defense',
      'free-sketch-pad',
      'pixel-art-studio',
      'solitaire',
      'tile-mahjong-pair',
    ],
    recommendedGameIds: ['aim-trainer', 'bubble-shooter', 'laser-defense'],
    h1: 'Free Online Mouse Games Aim, Click & Drag Play',
    seoTitle: 'Mouse Games Online - Aim, Click Speed & Pointer Play | GamesToPlay',
    metaDescription:
      'Play 14 one-handed mouse browser games: Aim Trainer, Click Speed Test, Bubble Shooter, Laser Defense, Archery Range, Minesweeper, Solitaire, and Pixel Art.',
    intro:
      'Fourteen pointer-driven browser games you can play effortlessly with just a mouse or trackpadspanning precision aim training, tower placement, slicing, and card dragging.',
    supportingContent:
      'Ideal when you want relaxed one-handed desktop play or sharp cursor training, every game in Mouse Games is built around clean clicks, drags, and cursor trajectories with zero required keyboard shortcuts.',
    guidanceTips: [
      'Warm up cursor accuracy with 30 seconds of Aim Trainer or Click Speed Test before jumping into Laser Defense.',
      'In Bubble Shooter and Archery Range, use subtle cursor micro-adjustments to bank shots cleanly off walls.',
      'Enjoy Solitaire, Minesweeper, and Tile Mahjong Pair comfortably with one hand on the mouse.',
    ],
    faqs: [
      {
        question: 'Do mouse games work well on a laptop trackpad?',
        answer:
          'YesSolitaire, Tower Defense, Minesweeper, Pixel Art Studio, and Bubble Shooter play smoothly on trackpads, while Aim Trainer and CPS shine with an external mouse.',
      },
      {
        question: 'Are any keyboard keys required in Mouse Games?',
        answer:
          'Noall 14 games in this collection are 100% playable using only mouse clicks and pointer movement.',
      },
    ],
    relatedSlugs: ['pc-games', 'skill-games', 'drawing-games', 'keyboard-games'],
    indexable: true,
  },
];

export const ALL_LANDING_PAGES: CategoryDefinition[] = [
  ...PRIMARY_DISCOVERY_PAGES,
  ...PRIMARY_CATEGORIES,
  ...GENRE_CATEGORY_PAGES,
  ...INTENT_AUDIENCE_DEVICE_PAGES,
];

/**
 * Permanent 301 Consolidation & Legacy Redirect Map.
 *
 * Consolidates all duplicate, thin (< 4 games), overlapping synonym, and non-seasonal holiday
 * doorway URLs cleanly to their authoritative canonical hubspreserving link equity and
 * preventing thin/duplicate index bloat while ensuring zero broken URLs.
 */
export const CONSOLIDATED_REDIRECTS: Record<string, string> = {
  // Legacy v1 category slugs
  'all-games': '/games',
  'online-games': '/casual-games',
  'speed-tests': '/speed-games',
  'games-to-play-when-bored': '/games-when-bored',
  'daily-challenges': '/daily-games',

  // Consolidated duplicate mega-catalogues -> /games or /quick-games
  'free-games': '/games',
  'browser-games': '/games',
  'no-download-games': '/games',
  'no-login-games': '/games',
  'instant-games': '/quick-games',

  // Consolidated 100% duplicate intent & device pairs
  'best-games': '/popular-games',
  'stress-relief-games': '/relaxing-games',
  'games-with-friends': '/2-player-games',
  'funny-games': '/fun-games',
  'tablet-games': '/mobile-games',
  'touchscreen-games': '/mobile-games',
  'laptop-games': '/pc-games',
  'time-pass-games': '/games-when-bored',
  '1-minute-games': '/quick-games',
  '5-minute-games': '/quick-games',
  'challenge-games': '/hard-games',

  // Consolidated overlapping audience / educational doorways
  'classroom-games': '/educational-games',
  'games-for-students': '/educational-games',
  'preschool-games': '/games-for-kids',
  'family-friendly-games': '/family-games',
  'games-for-teens': '/action-games',

  // Consolidated thin (2-4 game) & heavily overlapping sub-categories
  'car-games': '/racing-games',
  'bike-games': '/racing-games',
  'cricket-games': '/sports-games',
  'football-games': '/sports-games',
  'basketball-games': '/sports-games',
  'coloring-games': '/drawing-games',
  'adventure-games': '/action-games',
  'shooting-games': '/action-games',
  'simulation-games': '/strategy-games',
  'matching-games': '/merge-games',
  'platform-games': '/endless-runner-games',
  'reaction-games': '/speed-games',
  'cool-games': '/arcade-games',

  // Consolidated non-seasonal calendar holiday pages (until genuinely seasonal games exist)
  'birthday-games': '/party-games',
  'holiday-games': '/family-games',
  'christmas-games': '/family-games',
  'diwali-games': '/family-games',
  'easter-games': '/games-for-kids',
  'halloween-games': '/action-games',
  'valentine-games': '/word-games',
  'new-year-games': '/daily-games',
};

export const DISCOVERY_CATEGORIES: CategoryDefinition[] = [
  ...ALL_LANDING_PAGES.filter((c) =>
    [
      'games',
      'popular-games',
      'puzzle-games',
      'arcade-games',
      'racing-games',
      'sports-games',
      'board-games',
      'card-games',
      'strategy-games',
      'math-games',
      'quiz-games',
      '2-player-games',
      'relaxing-games',
      'quick-games',
      'games-when-bored',
      'offline-games',
    ].includes(c.slug)
  ),
];

export function getCategoryBySlug(slug: string): CategoryDefinition | undefined {
  return ALL_LANDING_PAGES.find((c) => c.slug === slug);
}

export function getLandingPagesByGroup(group: CategoryDefinition['group']): CategoryDefinition[] {
  return ALL_LANDING_PAGES.filter((c) => c.group === group);
}

export function getIndexableLandingPages(): CategoryDefinition[] {
  return ALL_LANDING_PAGES.filter((c) => c.indexable !== false && !c.canonicalTarget);
}

export { PRIMARY_CATEGORIES };
export type { CategoryDefinition, PrimaryCategoryId };
