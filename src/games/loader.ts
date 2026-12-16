import React, { lazy } from 'react';

type LazyGame = React.LazyExoticComponent<React.ComponentType>;

const lazyNamed = <T extends Record<string, React.ComponentType>>(
  loader: () => Promise<T>,
  exportName: keyof T
): LazyGame =>
  lazy(() => loader().then((mod) => ({ default: mod[exportName] as React.ComponentType })));

/**
 * Centralized lazy-loaded registry for all 113 playable browser games.
 * Each game or compact genre pack is split into its own chunk so the homepage stays fast.
 */
export const GAME_COMPONENTS: Record<string, LazyGame> = {
  // === 24 Original Core Games ===
  'typing-speed-test': lazy(() => import('./typing/TypingSpeedTest')),
  'number-typing-test': lazy(() => import('./typing/NumberTypingTest')),
  'coding-typing-test': lazy(() => import('./typing/CodingTypingTest')),
  'click-speed-test': lazy(() => import('./speed/ClickSpeedTest')),
  'reaction-time-test': lazy(() => import('./speed/ReactionTimeTest')),
  'spacebar-counter': lazy(() => import('./speed/SpacebarCounter')),
  'keyboard-tester': lazy(() => import('./speed/KeyboardTester')),
  'aim-trainer': lazy(() => import('./speed/AimTrainer')),

  'visual-memory': lazy(() => import('./brain/VisualMemory')),
  'number-memory': lazy(() => import('./brain/NumberMemory')),
  'sequence-memory': lazy(() => import('./brain/SequenceMemory')),
  'mental-math': lazy(() => import('./brain/MentalMath')),
  'memory-cards': lazy(() => import('./brain/MemoryCards')),
  'color-challenge': lazy(() => import('./brain/ColorChallenge')),

  '2048': lazy(() => import('./casual/Game2048')),
  'snake-game': lazy(() => import('./casual/SnakeGame')),
  'tic-tac-toe': lazy(() => import('./casual/TicTacToe')),
  'minesweeper': lazy(() => import('./casual/Minesweeper')),
  'connect-four': lazy(() => import('./casual/ConnectFour')),

  'word-typer': lazy(() => import('./word/WordTyper')),
  'word-scramble': lazy(() => import('./word/WordScramble')),
  'word-search': lazy(() => import('./word/WordSearch')),
  'hangman': lazy(() => import('./word/Hangman')),
  'word-guessing': lazy(() => import('./word/WordGuessing')),

  // === Pack 1: Typing & Speed Expansion (3) ===
  'typing-practice': lazyNamed(() => import('./packs/typingSpeedPack'), 'TypingPractice'),
  'typing-race': lazyNamed(() => import('./packs/typingSpeedPack'), 'TypingRace'),
  'key-reflex-sprint': lazyNamed(() => import('./packs/typingSpeedPack'), 'KeyReflexSprint'),

  // === Pack 2: Brain & Memory Expansion (4) ===
  'verbal-memory': lazyNamed(() => import('./packs/brainPack'), 'VerbalMemory'),
  'sudoku': lazyNamed(() => import('./packs/brainPack'), 'Sudoku'),
  'pattern-recognition': lazyNamed(() => import('./packs/brainPack'), 'PatternRecognition'),
  'logic-puzzles': lazyNamed(() => import('./packs/brainPack'), 'LogicPuzzles'),

  // === Pack 3: Word & Spelling Expansion (5) ===
  'falling-words': lazyNamed(() => import('./packs/wordPack'), 'FallingWords'),
  'spelling-challenge': lazyNamed(() => import('./packs/wordPack'), 'SpellingChallenge'),
  'anagrams': lazyNamed(() => import('./packs/wordPack'), 'Anagrams'),
  'word-chain': lazyNamed(() => import('./packs/wordPack'), 'WordChain'),
  'daily-word-puzzle': lazyNamed(() => import('./packs/wordPack'), 'DailyWordPuzzle'),

  // === Pack 4: Puzzle & Logic Expansion (8) ===
  'block-puzzle': lazyNamed(() => import('./packs/puzzlePack'), 'BlockPuzzle'),
  'maze-game': lazyNamed(() => import('./packs/puzzlePack'), 'MazeGame'),
  'sliding-puzzle': lazyNamed(() => import('./packs/puzzlePack'), 'SlidingPuzzle'),
  'lights-out': lazyNamed(() => import('./packs/puzzlePack'), 'LightsOut'),
  'nonogram': lazyNamed(() => import('./packs/puzzlePack'), 'Nonogram'),
  'tower-of-hanoi': lazyNamed(() => import('./packs/puzzlePack'), 'TowerOfHanoi'),
  'color-flood': lazyNamed(() => import('./packs/puzzlePack'), 'ColorFlood'),
  'water-sort': lazyNamed(() => import('./packs/puzzlePack'), 'WaterSort'),

  // === Pack 5: Arcade Expansion (5) ===
  'bubble-shooter': lazyNamed(() => import('./packs/arcadePack'), 'BubbleShooter'),
  'brick-breaker': lazyNamed(() => import('./packs/arcadePack'), 'BrickBreaker'),
  'whack-a-mole': lazyNamed(() => import('./packs/arcadePack'), 'WhackAMole'),
  'balloon-pop': lazyNamed(() => import('./packs/arcadePack'), 'BalloonPop'),
  'fruit-slice': lazyNamed(() => import('./packs/arcadePack'), 'FruitSlice'),

  // === Pack 6: Card & Board Games (6) ===
  'checkers': lazyNamed(() => import('./packs/cardBoardPack'), 'Checkers'),
  'solitaire': lazyNamed(() => import('./packs/cardBoardPack'), 'Solitaire'),
  'blackjack': lazyNamed(() => import('./packs/cardBoardPack'), 'Blackjack'),
  'reversi': lazyNamed(() => import('./packs/cardBoardPack'), 'Reversi'),
  'gomoku': lazyNamed(() => import('./packs/cardBoardPack'), 'Gomoku'),
  'high-low-cards': lazyNamed(() => import('./packs/cardBoardPack'), 'HighLowCards'),

  // === Pack 7: Racing, Car & Bike (6) ===
  'highway-racer': lazyNamed(() => import('./packs/racingPack'), 'HighwayRacer'),
  'drift-circuit': lazyNamed(() => import('./packs/racingPack'), 'DriftCircuit'),
  'moto-stunt-bike': lazyNamed(() => import('./packs/racingPack'), 'MotoStuntBike'),
  'traffic-dodge-bike': lazyNamed(() => import('./packs/racingPack'), 'TrafficDodgeBike'),
  'parking-master': lazyNamed(() => import('./packs/racingPack'), 'ParkingMaster'),
  'drag-strip-sprint': lazyNamed(() => import('./packs/racingPack'), 'DragStripSprint'),

  // === Pack 8: Sports & Cricket (7) ===
  'cricket-batting': lazyNamed(() => import('./packs/sportsPack'), 'CricketBatting'),
  'super-over-cricket': lazyNamed(() => import('./packs/sportsPack'), 'SuperOverCricket'),
  'penalty-shootout': lazyNamed(() => import('./packs/sportsPack'), 'PenaltyShootout'),
  'free-kick-football': lazyNamed(() => import('./packs/sportsPack'), 'FreeKickFootball'),
  'basketball-hoops': lazyNamed(() => import('./packs/sportsPack'), 'BasketballHoops'),
  'hoop-arcade-dash': lazyNamed(() => import('./packs/sportsPack'), 'HoopArcadeDash'),
  'table-tennis-rally': lazyNamed(() => import('./packs/sportsPack'), 'TableTennisRally'),

  // === Pack 9: Action, Adventure & Shooting (6) ===
  'space-shooter': lazyNamed(() => import('./packs/actionPack'), 'SpaceShooter'),
  'asteroid-blaster': lazyNamed(() => import('./packs/actionPack'), 'AsteroidBlaster'),
  'dungeon-dash': lazyNamed(() => import('./packs/actionPack'), 'DungeonDash'),
  'archery-range': lazyNamed(() => import('./packs/actionPack'), 'ArcheryRange'),
  'laser-defense': lazyNamed(() => import('./packs/actionPack'), 'LaserDefense'),
  'treasure-hunter': lazyNamed(() => import('./packs/actionPack'), 'TreasureHunter'),

  // === Pack 10: Strategy & Simulation (5) ===
  'tower-defense': lazyNamed(() => import('./packs/strategyPack'), 'TowerDefense'),
  'battleship': lazyNamed(() => import('./packs/strategyPack'), 'Battleship'),
  'city-builder-mini': lazyNamed(() => import('./packs/strategyPack'), 'CityBuilderMini'),
  'lemonade-tycoon': lazyNamed(() => import('./packs/strategyPack'), 'LemonadeTycoon'),
  'idle-factory': lazyNamed(() => import('./packs/strategyPack'), 'IdleFactory'),

  // === Pack 11: Educational & Math (5) ===
  'math-sprint': lazyNamed(() => import('./packs/mathPack'), 'MathSprint'),
  'fraction-match': lazyNamed(() => import('./packs/mathPack'), 'FractionMatch'),
  'prime-hunter': lazyNamed(() => import('./packs/mathPack'), 'PrimeHunter'),
  'equation-builder': lazyNamed(() => import('./packs/mathPack'), 'EquationBuilder'),
  'times-tables-pro': lazyNamed(() => import('./packs/mathPack'), 'TimesTablesPro'),

  // === Pack 12: Quiz & Trivia (5) ===
  'world-capitals-quiz': lazyNamed(() => import('./packs/quizPack'), 'WorldCapitalsQuiz'),
  'us-states-and-capitals-quiz': lazy(() => import('./quiz/USStatesCapitalsQuiz')),
  'science-trivia': lazyNamed(() => import('./packs/quizPack'), 'ScienceTrivia'),
  'flag-matcher': lazyNamed(() => import('./packs/quizPack'), 'FlagMatcher'),
  'history-timeline': lazyNamed(() => import('./packs/quizPack'), 'HistoryTimeline'),
  'general-knowledge-quiz': lazyNamed(() => import('./packs/quizPack'), 'GeneralKnowledgeQuiz'),

  // === Pack 13: Drawing, Coloring & Relaxing (8) ===
  'pixel-art-studio': lazyNamed(() => import('./packs/creativeRelaxPack'), 'PixelArtStudio'),
  'free-sketch-pad': lazyNamed(() => import('./packs/creativeRelaxPack'), 'FreeSketchPad'),
  'mandala-coloring': lazyNamed(() => import('./packs/creativeRelaxPack'), 'MandalaColoring'),
  'color-by-number': lazyNamed(() => import('./packs/creativeRelaxPack'), 'ColorByNumber'),
  'zen-sand-garden': lazyNamed(() => import('./packs/creativeRelaxPack'), 'ZenSandGarden'),
  'bubble-wrap-pop': lazyNamed(() => import('./packs/creativeRelaxPack'), 'BubbleWrapPop'),
  'breathing-rhythm': lazyNamed(() => import('./packs/creativeRelaxPack'), 'BreathingRhythm'),
  'kaleidoscope-flow': lazyNamed(() => import('./packs/creativeRelaxPack'), 'KaleidoscopeFlow'),

  // === Pack 14: Classic, Retro & Merge/Matching (8) ===
  'retro-pong': lazyNamed(() => import('./packs/retroMergePack'), 'RetroPong'),
  'tetromino-drop': lazyNamed(() => import('./packs/retroMergePack'), 'TetrominoDrop'),
  'space-invaders-retro': lazyNamed(() => import('./packs/retroMergePack'), 'SpaceInvadersRetro'),
  'simon-says-retro': lazyNamed(() => import('./packs/retroMergePack'), 'SimonSaysRetro'),
  'gem-match-3': lazyNamed(() => import('./packs/retroMergePack'), 'GemMatch3'),
  'tile-mahjong-pair': lazyNamed(() => import('./packs/retroMergePack'), 'TileMahjongPair'),
  'number-merge-drop': lazyNamed(() => import('./packs/retroMergePack'), 'NumberMergeDrop'),
  'color-link-dots': lazyNamed(() => import('./packs/retroMergePack'), 'ColorLinkDots'),

  // === Pack 15: Endless Runner, Platform & 2-Player (8) ===
  'dino-dash-runner': lazyNamed(() => import('./packs/runnerTwoPlayerPack'), 'DinoDashRunner'),
  'neon-jump-platform': lazyNamed(() => import('./packs/runnerTwoPlayerPack'), 'NeonJumpPlatform'),
  'flappy-glider': lazyNamed(() => import('./packs/runnerTwoPlayerPack'), 'FlappyGlider'),
  'gravity-flip-run': lazyNamed(() => import('./packs/runnerTwoPlayerPack'), 'GravityFlipRun'),
  'sumo-tap-battle': lazyNamed(() => import('./packs/runnerTwoPlayerPack'), 'SumoTapBattle'),
  'quick-draw-duel': lazyNamed(() => import('./packs/runnerTwoPlayerPack'), 'QuickDrawDuel'),
  'dots-and-boxes': lazyNamed(() => import('./packs/runnerTwoPlayerPack'), 'DotsAndBoxes'),
  'mancala-classic': lazyNamed(() => import('./packs/runnerTwoPlayerPack'), 'MancalaClassic'),
};
