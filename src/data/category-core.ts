import catTypingImg from '../assets/images/cat_typing_speed.webp';
import catBrainImg from '../assets/images/cat_brain_games.webp';
import catCasualImg from '../assets/images/cat_casual_arcade.webp';
import catWordImg from '../assets/images/cat_word_games.webp';

export type PrimaryCategoryId =
  | 'typing'
  | 'brain'
  | 'casual'
  | 'word'
  | 'puzzle'
  | 'board'
  | 'racing'
  | 'sports'
  | 'action'
  | 'strategy'
  | 'math'
  | 'quiz'
  | 'drawing'
  | 'relaxing'
  | 'retro'
  | 'merge'
  | 'runner'
  | 'twoplayer';

export type LandingPageGroup =
  | 'primary'
  | 'category'
  | 'intent'
  | 'audience'
  | 'device'
  | 'seasonal';

export interface CategoryFaq {
  question: string;
  answer: string;
}

export interface CategoryDefinition {
  id: string;
  slug: string;
  name: string;
  shortName: string;
  group: LandingPageGroup;
  isPrimary: boolean;
  /** Explicit curated roster for search-intent precision & anti-cannibalization */
  curatedGameIds?: string[];
  /** Optional 3-4 editor-picked starter games highlighted for the search intent */
  recommendedGameIds?: string[];
  /** Optional page-specific offline verification callout */
  isOfflineHub?: boolean;
  primaryFilter?: PrimaryCategoryId;
  primaryFilters?: PrimaryCategoryId[];
  tagFilter?: string;
  tagFilters?: string[];
  controlFilter?: 'Keyboard' | 'Mouse' | 'Touch';
  deviceFilter?: 'Desktop' | 'Tablet' | 'Mobile';
  quickOnly?: boolean;
  dailyOnly?: boolean;
  featuredOnly?: boolean;
  newOnly?: boolean;
  twoPlayerOnly?: boolean;
  offlineOnly?: boolean;
  difficultyFilter?: 'easy' | 'hard';
  h1: string;
  seoTitle: string;
  metaDescription: string;
  intro: string;
  supportingContent: string;
  guidanceTips: string[];
  faqs: CategoryFaq[];
  image?: string;
  imageAlt?: string;
  relatedSlugs: string[];
  indexable?: boolean;
  canonicalTarget?: string;
}

export const SITE_URL =
  (import.meta.env.VITE_SITE_URL as string | undefined) || 'https://gamestoplay.online';

export const PRIMARY_CATEGORIES: CategoryDefinition[] = [
  {
    id: 'typing',
    slug: 'typing-games',
    name: 'Typing Games & WPM Practice',
    shortName: 'Typing & WPM',
    group: 'category',
    isPrimary: true,
    curatedGameIds: [
      'typing-speed-test',
      'typing-practice',
      'typing-race',
      'coding-typing-test',
      'number-typing-test',
      'word-typer',
      'falling-words',
      'keyboard-tester',
    ],
    recommendedGameIds: ['typing-speed-test', 'typing-practice', 'typing-race'],
    h1: 'Free Online Typing Games & WPM Tests',
    seoTitle: 'Typing Games Online - Free WPM Test & Practice | GamesToPlay',
    metaDescription:
      'Build real keyboard speed and accuracy with free typing tests, touch-typing drills, WPM ghost races, coding syntax typing, and 10-key numeric practice.',
    intro:
      'Practice touch typing, benchmark live WPM accuracy, race pace bots, and test your physical keyboard with focused browser typing games.',
    supportingContent:
      'Unlike general reflex tests, this collection focuses strictly on keyboard typing fluency: timed English WPM tests (15s to 5 min), structured row drills, developer syntax across eight programming languages, numeric 10-key entry, and falling-word arcade typing.',
    guidanceTips: [
      'Keep accuracy at or above 96% before chasing higher WPMfrequent backspacing costs more time than a steady rhythm.',
      'Warm up with two 30-second rounds of Typing Practice, then record a 60-second benchmark in Typing Speed Test.',
      'Use Coding Typing Test to train brackets, semicolons, and camelCase muscle memory.',
    ],
    faqs: [
      {
        question: 'What games help me practice typing online?',
        answer:
          'GamesToPlay offers eight free typing games: Typing Speed Test (15s to 5-min WPM tests), Typing Practice (home-row and accuracy drills), Typing Race (live pace bots), Coding Typing Test (8 programming languages), Number Typing Test (10-key drills), Word Typer, Falling Words, and Keyboard Tester.',
      },
      {
        question: 'How is WPM calculated in GamesToPlay typing games?',
        answer:
          'Net Words Per Minute uses the standard 5 characters per word formula adjusted for uncorrected errors, computed locally with high-resolution browser timers.',
      },
      {
        question: 'Are my keystrokes recorded or uploaded?',
        answer:
          'Never. All typing games run 100% locally in your browser tab, and only your finished WPM scores are saved on your own device.',
      },
    ],
    image: catTypingImg,
    imageAlt: 'Overhead view of a matte dark slate mechanical keyboard with chartreuse accent keys',
    relatedSlugs: ['speed-games', 'word-games', 'keyboard-games', 'educational-games'],
    indexable: true,
  },
  {
    id: 'brain',
    slug: 'brain-games',
    name: 'Brain Training & Cognitive Games',
    shortName: 'Brain Games',
    group: 'category',
    isPrimary: true,
    curatedGameIds: [
      'sudoku',
      'visual-memory',
      'verbal-memory',
      'number-memory',
      'sequence-memory',
      'pattern-recognition',
      'logic-puzzles',
      'mental-math',
      'color-challenge',
      'memory-cards',
    ],
    recommendedGameIds: ['sudoku', 'visual-memory', 'pattern-recognition'],
    h1: 'Free Online Brain Games & Daily Mental Puzzles',
    seoTitle: 'Brain Games Online - Sudoku, Memory & Logic | GamesToPlay',
    metaDescription:
      'Challenge focus, recall, arithmetic, and deduction with free browser brain games including Daily Sudoku, Visual Memory, Verbal Memory, and Logic Puzzles.',
    intro:
      'Work out visual recall, numerical agility, pattern recognition, and deductive logic in distraction-free daily and endless browser rounds.',
    supportingContent:
      'Each brain game scales smoothly from beginner warmups to tough late-stage rounds while saving your personal bests locally. Several titles include synchronized daily rounds so you can keep a consistent mental routine.',
    guidanceTips: [
      'Group digits or tile positions into 3-to-4 item chunks to expand recall in Number Memory and Visual Memory.',
      'Alternate between a recall challenge, Mental Math, and a Logic Puzzle to exercise different mental habits.',
      'Play Daily Sudoku and Daily Pattern Recognition via Today’s Challenge to track streaks.',
    ],
    faqs: [
      {
        question: 'What are the best brain games for adults to play in a browser?',
        answer:
          'Top browser brain games for adults on GamesToPlay include Daily Sudoku, Visual Memory, Number Memory, Verbal Memory, Sequence Memory, Pattern Recognition, Logic Puzzles, and Mental Mathall playable free without an account.',
      },
      {
        question: 'Which brain games have daily challenges?',
        answer:
          'Sudoku, Number Memory, Mental Math, Pattern Recognition, and Logic Puzzles all support fresh synchronized daily rounds.',
      },
      {
        question: 'Do I need an account to track brain game high scores?',
        answer:
          'No account is required. Personal records and daily streaks stay saved locally on your device.',
      },
    ],
    image: catBrainImg,
    imageAlt: 'Isometric studio view of dark slate and brushed aluminum geometric puzzle cubes with lime accents',
    relatedSlugs: ['memory-games', 'logic-games', 'puzzle-games', 'math-games'],
    indexable: true,
  },
  {
    id: 'casual',
    slug: 'casual-games',
    name: 'Casual Browser Games',
    shortName: 'Casual Games',
    group: 'category',
    isPrimary: true,
    curatedGameIds: [
      '2048',
      'minesweeper',
      'water-sort',
      'block-puzzle',
      'bubble-shooter',
      'color-flood',
      'tile-mahjong-pair',
      'gem-match-3',
      'color-link-dots',
      'number-merge-drop',
      'high-low-cards',
      'tic-tac-toe',
      'connect-four',
      'balloon-pop',
      'whack-a-mole',
      'bubble-wrap-pop',
    ],
    recommendedGameIds: ['2048', 'water-sort', 'bubble-shooter'],
    h1: 'Free Casual Online Games Instant Pick-Up-and-Play',
    seoTitle: 'Casual Games Online - 2048, Water Sort & More | GamesToPlay',
    metaDescription:
      'Unwind with easy-to-learn casual browser games like 2048, Water Sort, Bubble Shooter, Block Puzzle, Tile Mahjong, and Minesweeperzero downloads.',
    intro:
      'Approachable, satisfying casual browser games you can understand in five seconds and enjoy at your own pace on desktop or mobile.',
    supportingContent:
      'Focused on low-friction tile sorting, gentle matching, and timeless single-screen boards, our casual collection avoids steep learning curves while keeping instant restarts and crisp touch or mouse controls.',
    guidanceTips: [
      'Start with Water Sort, Block Puzzle, or 2048 if you prefer thoughtful untimed casual play.',
      'Try Bubble Shooter or Whack-a-Mole when you want light arcade energy without complex controls.',
      'Bookmark your go-to casual picks with the heart icon for one-click access from the header.',
    ],
    faqs: [
      {
        question: 'How are casual games different from arcade games on GamesToPlay?',
        answer:
          'Casual games emphasize relaxed, intuitive rules and short low-stress loops, whereas our Arcade category focuses on fast reflex, action, and score-chasing classics.',
      },
      {
        question: 'Can I play these casual games on a phone?',
        answer:
          'Yesevery game in the Casual Games collection supports direct tap or swipe controls on mobile and tablet screens.',
      },
    ],
    image: catCasualImg,
    imageAlt: 'Top-down studio view of wooden numbered tiles, slate pieces, and machined game tokens on deep navy felt',
    relatedSlugs: ['arcade-games', 'merge-games', 'relaxing-games', 'quick-games'],
    indexable: true,
  },
  {
    id: 'word',
    slug: 'word-games',
    name: 'Word & Spelling Games',
    shortName: 'Word Games',
    group: 'category',
    isPrimary: true,
    curatedGameIds: [
      'daily-word-puzzle',
      'word-guessing',
      'word-scramble',
      'word-search',
      'anagrams',
      'spelling-challenge',
      'word-chain',
      'hangman',
      'word-typer',
      'falling-words',
    ],
    recommendedGameIds: ['daily-word-puzzle', 'word-guessing', 'word-search'],
    h1: 'Free Online Word, Spelling & Vocabulary Games',
    seoTitle: 'Word Games Online - Daily Word Puzzle & Scramble | GamesToPlay',
    metaDescription:
      'Play free word games online including Daily Word Puzzle, Word Guessing, Word Search, Word Scramble, Anagrams, Spelling Challenge, and Hangman.',
    intro:
      'Crack daily five-letter clues, unscramble jumbled letters, hunt hidden grids, chain vocabulary, and sharpen spelling right in your browser.',
    supportingContent:
      'Every word list, clue validator, and daily puzzle generator executes locally inside your browser for responsive feedback and clean physical or on-screen keyboard support.',
    guidanceTips: [
      'Open Word Guessing and Daily Word Puzzle with high-frequency letters such as R, S, T, L, N, A, and E.',
      'Look for common endings (-ING, -ED, -ER, -TION) first when solving Anagrams and Word Scramble.',
      'Use Word Search on mobile for relaxed swipe-and-drag vocabulary hunting.',
    ],
    faqs: [
      {
        question: 'Which word games reset every day?',
        answer:
          'Daily Word Puzzle, Word Guessing, and Word Scramble all offer fresh daily challenges synchronized every 24 hours.',
      },
      {
        question: 'Do word games work without a physical keyboard?',
        answer:
          'Yesall guessing, hangman, and word grid games include responsive on-screen keyboards or direct touch selection.',
      },
    ],
    image: catWordImg,
    imageAlt: 'Four matte charcoal, wood, and lime green letter tiles spelling PLAY on a dark slate desk',
    relatedSlugs: ['typing-games', 'brain-games', 'daily-games', 'educational-games'],
    indexable: true,
  },
];
