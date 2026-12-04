import { PrimaryCategoryId } from './categories';

export interface RoadmapGameItem {
  number: number;
  name: string;
  slug: string;
  category: PrimaryCategoryId;
  stage: 'Stage 2' | 'Stage 3' | 'Stage 4';
  status: 'published';
}

/**
 * Full 40-game foundational roadmap all 40 titles are now live and published
 * alongside 73+ expansion games across 18 genres.
 */
export const CATALOGUE_ROADMAP: RoadmapGameItem[] = [
  // Category A: Typing & Speed Challenges (1-10)
  { number: 1, name: 'Typing Speed Test', slug: 'typing-test', category: 'typing', stage: 'Stage 2', status: 'published' },
  { number: 2, name: 'Number Typing Test', slug: 'number-typing-test', category: 'typing', stage: 'Stage 2', status: 'published' },
  { number: 3, name: 'Coding Typing Test', slug: 'coding-typing-test', category: 'typing', stage: 'Stage 3', status: 'published' },
  { number: 4, name: 'Typing Practice', slug: 'typing-practice', category: 'typing', stage: 'Stage 4', status: 'published' },
  { number: 5, name: 'Typing Race', slug: 'typing-race', category: 'typing', stage: 'Stage 4', status: 'published' },
  { number: 6, name: 'Click Speed Test', slug: 'click-speed-test', category: 'typing', stage: 'Stage 2', status: 'published' },
  { number: 7, name: 'Reaction Time Test', slug: 'reaction-time-test', category: 'typing', stage: 'Stage 2', status: 'published' },
  { number: 8, name: 'Spacebar Counter', slug: 'spacebar-counter', category: 'typing', stage: 'Stage 3', status: 'published' },
  { number: 9, name: 'Keyboard Tester', slug: 'keyboard-tester', category: 'typing', stage: 'Stage 3', status: 'published' },
  { number: 10, name: 'Aim Trainer', slug: 'aim-trainer', category: 'typing', stage: 'Stage 4', status: 'published' },

  // Category B: Brain Games (11-20)
  { number: 11, name: 'Visual Memory', slug: 'visual-memory-test', category: 'brain', stage: 'Stage 2', status: 'published' },
  { number: 12, name: 'Number Memory', slug: 'number-memory-test', category: 'brain', stage: 'Stage 2', status: 'published' },
  { number: 13, name: 'Sequence Memory', slug: 'sequence-memory-test', category: 'brain', stage: 'Stage 3', status: 'published' },
  { number: 14, name: 'Verbal Memory', slug: 'verbal-memory', category: 'brain', stage: 'Stage 4', status: 'published' },
  { number: 15, name: 'Memory Cards', slug: 'memory-cards', category: 'brain', stage: 'Stage 3', status: 'published' },
  { number: 16, name: 'Mental Math', slug: 'mental-math', category: 'brain', stage: 'Stage 3', status: 'published' },
  { number: 17, name: 'Sudoku', slug: 'sudoku', category: 'brain', stage: 'Stage 4', status: 'published' },
  { number: 18, name: 'Pattern Recognition', slug: 'pattern-recognition', category: 'brain', stage: 'Stage 4', status: 'published' },
  { number: 19, name: 'Color Challenge', slug: 'color-challenge', category: 'brain', stage: 'Stage 4', status: 'published' },
  { number: 20, name: 'Logic Puzzles', slug: 'logic-puzzles', category: 'brain', stage: 'Stage 4', status: 'published' },

  // Category C: Online Casual Games (21-30)
  { number: 21, name: 'Snake', slug: 'snake-game', category: 'casual', stage: 'Stage 2', status: 'published' },
  { number: 22, name: '2048', slug: '2048', category: 'merge', stage: 'Stage 2', status: 'published' },
  { number: 23, name: 'Tic Tac Toe', slug: 'tic-tac-toe', category: 'board', stage: 'Stage 3', status: 'published' },
  { number: 24, name: 'Minesweeper', slug: 'minesweeper', category: 'puzzle', stage: 'Stage 3', status: 'published' },
  { number: 25, name: 'Block Puzzle', slug: 'block-puzzle', category: 'puzzle', stage: 'Stage 4', status: 'published' },
  { number: 26, name: 'Bubble Shooter', slug: 'bubble-shooter', category: 'casual', stage: 'Stage 4', status: 'published' },
  { number: 27, name: 'Connect Four', slug: 'connect-four', category: 'board', stage: 'Stage 4', status: 'published' },
  { number: 28, name: 'Brick Breaker', slug: 'brick-breaker', category: 'casual', stage: 'Stage 4', status: 'published' },
  { number: 29, name: 'Checkers', slug: 'checkers', category: 'board', stage: 'Stage 4', status: 'published' },
  { number: 30, name: 'Maze Game', slug: 'maze-game', category: 'puzzle', stage: 'Stage 4', status: 'published' },

  // Category D: Word Typer & Word Games (31-40)
  { number: 31, name: 'Word Typer', slug: 'word-typer', category: 'word', stage: 'Stage 2', status: 'published' },
  { number: 32, name: 'Falling Words', slug: 'falling-words', category: 'word', stage: 'Stage 4', status: 'published' },
  { number: 33, name: 'Word Scramble', slug: 'word-scramble-game', category: 'word', stage: 'Stage 2', status: 'published' },
  { number: 34, name: 'Word Search', slug: 'word-search', category: 'word', stage: 'Stage 3', status: 'published' },
  { number: 35, name: 'Word Guessing', slug: 'word-guessing', category: 'word', stage: 'Stage 4', status: 'published' },
  { number: 36, name: 'Hangman', slug: 'hangman', category: 'word', stage: 'Stage 3', status: 'published' },
  { number: 37, name: 'Spelling Challenge', slug: 'spelling-challenge', category: 'word', stage: 'Stage 4', status: 'published' },
  { number: 38, name: 'Anagrams', slug: 'anagrams', category: 'word', stage: 'Stage 4', status: 'published' },
  { number: 39, name: 'Word Chain', slug: 'word-chain', category: 'word', stage: 'Stage 4', status: 'published' },
  { number: 40, name: 'Daily Word Puzzle', slug: 'daily-word-puzzle', category: 'word', stage: 'Stage 4', status: 'published' },
];
