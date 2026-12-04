import { DailyCompletionRecord, GameSessionRecord, PersonalBestRecord } from '../storage/db';
import { calculateDailyStreak } from '../daily/seed';

export interface AchievementDefinition {
  id: string;
  title: string;
  description: string;
  category: 'Milestone' | 'Typing' | 'Brain' | 'Casual' | 'Word' | 'Action & Sports';
  check: (ctx: AchievementContext) => boolean;
}

export interface AchievementContext {
  history: GameSessionRecord[];
  bestScores: PersonalBestRecord[];
  dailyCompletions: DailyCompletionRecord[];
}

export interface EvaluatedAchievement extends AchievementDefinition {
  unlocked: boolean;
}

export const ACHIEVEMENTS: AchievementDefinition[] = [
  {
    id: 'first-round',
    title: 'First Round Complete',
    description: 'Finish your first game session on GamesToPlay.',
    category: 'Milestone',
    check: ({ history }) => history.length >= 1,
  },
  {
    id: 'explorer-5',
    title: 'Catalogue Explorer',
    description: 'Complete rounds in 5 different games.',
    category: 'Milestone',
    check: ({ history }) => new Set(history.map((h) => h.gameId)).size >= 5,
  },
  {
    id: 'explorer-15',
    title: 'Genre Voyager',
    description: 'Complete rounds in 15 different games across the platform.',
    category: 'Milestone',
    check: ({ history }) => new Set(history.map((h) => h.gameId)).size >= 15,
  },
  {
    id: 'explorer-30',
    title: 'Master Collector',
    description: 'Complete rounds in 30 different browser games.',
    category: 'Milestone',
    check: ({ history }) => new Set(history.map((h) => h.gameId)).size >= 30,
  },
  {
    id: 'dedicated-15',
    title: 'Regular Challenger',
    description: 'Complete 15 total game sessions on your device.',
    category: 'Milestone',
    check: ({ history }) => history.length >= 15,
  },
  {
    id: 'daily-streak-3',
    title: 'Three-Day Rhythm',
    description: 'Complete daily challenges 3 days in a row.',
    category: 'Milestone',
    check: ({ dailyCompletions }) =>
      calculateDailyStreak(dailyCompletions.map((d) => d.dateKey)) >= 3,
  },
  {
    id: 'daily-streak-7',
    title: 'Weekly Streak Champion',
    description: 'Maintain a 7-day daily challenge streak.',
    category: 'Milestone',
    check: ({ dailyCompletions }) =>
      calculateDailyStreak(dailyCompletions.map((d) => d.dateKey)) >= 7,
  },
  {
    id: 'typing-60',
    title: '60+ WPM Typist',
    description: 'Reach at least 60 net WPM on the Typing Speed Test.',
    category: 'Typing',
    check: ({ bestScores }) =>
      bestScores.some((b) => b.gameId === 'typing-speed-test' && b.score >= 60),
  },
  {
    id: 'reflex-250',
    title: 'Quick Reflex',
    description: 'Average under 250ms across 5 rounds of Reaction Time Test.',
    category: 'Typing',
    check: ({ bestScores }) =>
      bestScores.some((b) => b.gameId === 'reaction-time-test' && b.score > 0 && b.score <= 250),
  },
  {
    id: 'cps-8',
    title: 'Rapid Clicker',
    description: 'Score 8.0 CPS or higher on Click Speed Test.',
    category: 'Typing',
    check: ({ bestScores }) =>
      bestScores.some((b) => b.gameId === 'click-speed-test' && b.score >= 8),
  },
  {
    id: 'memory-level-7',
    title: 'Sharp Recall',
    description: 'Reach Level 7+ in Visual Memory or 7+ digits in Number Memory.',
    category: 'Brain',
    check: ({ bestScores }) =>
      bestScores.some(
        (b) => (b.gameId === 'visual-memory' || b.gameId === 'number-memory') && b.score >= 7
      ),
  },
  {
    id: 'sudoku-solver',
    title: 'Sudoku Solver',
    description: 'Complete a full 9×9 Sudoku puzzle.',
    category: 'Brain',
    check: ({ history }) => history.some((h) => h.gameId === 'sudoku'),
  },
  {
    id: 'math-150',
    title: 'Mental Calculator',
    description: 'Score 150 points or more in Mental Math.',
    category: 'Brain',
    check: ({ bestScores }) =>
      bestScores.some((b) => b.gameId === 'mental-math' && b.score >= 150),
  },
  {
    id: 'casual-2048',
    title: 'Tile Strategist',
    description: 'Score 2,000+ points in a single 2048 session.',
    category: 'Casual',
    check: ({ bestScores }) => bestScores.some((b) => b.gameId === '2048' && b.score >= 2000),
  },
  {
    id: 'casual-snake',
    title: 'Arcade Survivor',
    description: 'Score 100+ points in Classic Snake.',
    category: 'Casual',
    check: ({ bestScores }) => bestScores.some((b) => b.gameId === 'snake-game' && b.score >= 100),
  },
  {
    id: 'word-master',
    title: 'Word Solver',
    description: 'Complete a Word Guessing, Daily Word Puzzle, Word Search, or Word Scramble round.',
    category: 'Word',
    check: ({ history }) =>
      history.some((h) =>
        [
          'word-guessing',
          'daily-word-puzzle',
          'word-search',
          'word-scramble',
          'word-typer',
          'anagrams',
          'hangman',
        ].includes(h.gameId)
      ),
  },
  {
    id: 'sports-racing-ace',
    title: 'Track & Pitch Ace',
    description: 'Finish a match in any Racing or Sports game (Cricket, Football, Basketball, or Racer).',
    category: 'Action & Sports',
    check: ({ history }) =>
      history.some((h) =>
        [
          'highway-racer',
          'drift-circuit',
          'moto-stunt-bike',
          'cricket-batting',
          'super-over-cricket',
          'penalty-shootout',
          'basketball-hoops',
        ].includes(h.gameId)
      ),
  },
  {
    id: 'two-player-duelist',
    title: 'Local Duelist',
    description: 'Complete a round in any local two-player game with a friend or AI.',
    category: 'Action & Sports',
    check: ({ history }) =>
      history.some((h) =>
        [
          'sumo-tap-battle',
          'quick-draw-duel',
          'dots-and-boxes',
          'mancala-classic',
          'checkers',
          'reversi',
          'gomoku',
          'retro-pong',
        ].includes(h.gameId)
      ),
  },
  {
    id: 'personal-best-hunter',
    title: 'Record Breaker',
    description: 'Set personal best records across 5 different games.',
    category: 'Milestone',
    check: ({ bestScores }) => new Set(bestScores.map((b) => b.gameId)).size >= 5,
  },
  {
    id: 'weekend-warrior',
    title: 'Weekend Warrior',
    description: 'Complete at least 3 game sessions on a Saturday or Sunday.',
    category: 'Milestone',
    check: ({ history }) =>
      history.filter((h) => {
        const day = new Date(h.playedAt).getUTCDay();
        return day === 0 || day === 6;
      }).length >= 3,
  },
  {
    id: 'daily-player-first',
    title: 'Daily Player',
    description: 'Complete your first Daily Challenge round.',
    category: 'Milestone',
    check: ({ dailyCompletions }) => dailyCompletions.length >= 1,
  },
  {
    id: 'puzzle-master-3',
    title: 'Puzzle Master',
    description: 'Complete rounds in 3 different puzzle or logic games.',
    category: 'Brain',
    check: ({ history }) => {
      const puzzleIds = new Set([
        'sudoku',
        'minesweeper',
        'nonogram',
        'sliding-puzzle',
        'lights-out',
        '2048',
        'chess-puzzles',
        'tower-of-hanoi',
        'water-sort',
        'pipe-connect',
        'jigsaw-puzzle',
        'kakuro-grid',
        'peg-solitaire',
        'tangram-puzzle',
      ]);
      return new Set(history.filter((h) => puzzleIds.has(h.gameId)).map((h) => h.gameId)).size >= 3;
    },
  },
  {
    id: 'arcade-explorer-3',
    title: 'Arcade Explorer',
    description: 'Complete rounds in 3 different arcade, reflex, or action games.',
    category: 'Action & Sports',
    check: ({ history }) => {
      const arcadeIds = new Set([
        'snake-game',
        'brick-breaker',
        'block-stacker',
        'flappy-dodge',
        'space-invaders',
        'asteroid-blaster',
        'neon-runner',
        'endless-runner',
        'reaction-time-test',
        'click-speed-test',
        'aim-trainer',
        'whack-a-mole',
        'dino-jump',
      ]);
      return new Set(history.filter((h) => arcadeIds.has(h.gameId)).map((h) => h.gameId)).size >= 3;
    },
  },
];

export function evaluateAchievements(ctx: AchievementContext): EvaluatedAchievement[] {
  return ACHIEVEMENTS.map((def) => ({
    ...def,
    unlocked: def.check(ctx),
  }));
}
