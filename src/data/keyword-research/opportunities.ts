export interface ResearchedOpportunityRecord {
  rank: number;
  keyword: string;
  targetCanonicalUrl: string;
  countries: {
    IN: number | null;
    US: number | null;
    GLOBAL: number | null;
  };
  organicKd: string;
  intent: string;
  dataProviders: string[];
  collectionDate: '2026-12-04';
  priority: string;
  confidence: string;
}

/**
 * Verified 49-keyword opportunity shortlist collected 2026-12-04.
 * Null values denote unavailable provider estimates (never fabricated).
 */
export const RESEARCHED_OPPORTUNITIES: ResearchedOpportunityRecord[] = [
  {
    "rank": 1,
    "keyword": "word scramble game",
    "targetCanonicalUrl": "/games/word-scramble-game",
    "countries": {
      "IN": 1600,
      "US": 8100,
      "GLOBAL": 14000
    },
    "organicKd": "US 28 (KWS Trends), Medium (Ahrefs)",
    "intent": "Play",
    "dataProviders": [
      "Planner",
      "KWS Scramble",
      "Ahrefs"
    ],
    "collectionDate": "2026-12-04",
    "priority": "Validate first",
    "confidence": "Moderate"
  },
  {
    "rank": 2,
    "keyword": "coding typing test",
    "targetCanonicalUrl": "/games/coding-typing-test",
    "countries": {
      "IN": 720,
      "US": 320,
      "GLOBAL": null
    },
    "organicKd": "India 21 (Semrush)",
    "intent": "Benchmark or practice",
    "dataProviders": [
      "Planner",
      "Semrush"
    ],
    "collectionDate": "2026-12-04",
    "priority": "Validate first",
    "confidence": "Moderate"
  },
  {
    "rank": 3,
    "keyword": "nonogram online",
    "targetCanonicalUrl": "/games/nonogram",
    "countries": {
      "IN": 880,
      "US": 6600,
      "GLOBAL": 9800
    },
    "organicKd": "US 39 (KWS Trends)",
    "intent": "Play",
    "dataProviders": [
      "Planner",
      "KWS Nonogram"
    ],
    "collectionDate": "2026-12-04",
    "priority": "Validate first",
    "confidence": "Moderate"
  },
  {
    "rank": 4,
    "keyword": "dots and boxes online",
    "targetCanonicalUrl": "/games/dots-and-boxes",
    "countries": {
      "IN": 880,
      "US": 1300,
      "GLOBAL": null
    },
    "organicKd": "Unknown",
    "intent": "Play",
    "dataProviders": [
      "Planner"
    ],
    "collectionDate": "2026-12-04",
    "priority": "Validate first",
    "confidence": "Moderate"
  },
  {
    "rank": 5,
    "keyword": "mancala game online",
    "targetCanonicalUrl": "/games/mancala-classic",
    "countries": {
      "IN": 390,
      "US": 5400,
      "GLOBAL": null
    },
    "organicKd": "Unknown",
    "intent": "Play",
    "dataProviders": [
      "Planner"
    ],
    "collectionDate": "2026-12-04",
    "priority": "Validate first",
    "confidence": "Moderate"
  },
  {
    "rank": 6,
    "keyword": "spacebar counter",
    "targetCanonicalUrl": "/games/spacebar-counter",
    "countries": {
      "IN": 880,
      "US": 8100,
      "GLOBAL": null
    },
    "organicKd": "Unknown",
    "intent": "Benchmark or practice",
    "dataProviders": [
      "Planner"
    ],
    "collectionDate": "2026-12-04",
    "priority": "Validate first",
    "confidence": "Moderate"
  },
  {
    "rank": 7,
    "keyword": "number typing test",
    "targetCanonicalUrl": "/games/number-typing-test",
    "countries": {
      "IN": 14800,
      "US": 1300,
      "GLOBAL": null
    },
    "organicKd": "India 50 (KWS Trends)",
    "intent": "Benchmark or practice",
    "dataProviders": [
      "Planner",
      "KWS Typing"
    ],
    "collectionDate": "2026-12-04",
    "priority": "Validate first",
    "confidence": "Moderate"
  },
  {
    "rank": 8,
    "keyword": "typing test 5 minutes",
    "targetCanonicalUrl": "/games/typing-test",
    "countries": {
      "IN": 27100,
      "US": 720,
      "GLOBAL": null
    },
    "organicKd": "India 26 (KWS Trends)",
    "intent": "Benchmark or practice",
    "dataProviders": [
      "Planner",
      "KWS Typing"
    ],
    "collectionDate": "2026-12-04",
    "priority": "Validate first",
    "confidence": "Moderate"
  },
  {
    "rank": 9,
    "keyword": "world capitals quiz",
    "targetCanonicalUrl": "/games/world-capitals-quiz",
    "countries": {
      "IN": 880,
      "US": 5400,
      "GLOBAL": null
    },
    "organicKd": "Unknown",
    "intent": "Play or learn",
    "dataProviders": [
      "Planner"
    ],
    "collectionDate": "2026-12-04",
    "priority": "Validate first",
    "confidence": "Moderate"
  },
  {
    "rank": 10,
    "keyword": "times tables game online",
    "targetCanonicalUrl": "/games/times-tables-pro",
    "countries": {
      "IN": 1300,
      "US": 49500,
      "GLOBAL": null
    },
    "organicKd": "Unknown",
    "intent": "Play or learn",
    "dataProviders": [
      "Planner"
    ],
    "collectionDate": "2026-12-04",
    "priority": "Validate first",
    "confidence": "Moderate"
  },
  {
    "rank": 11,
    "keyword": "clicking speed test",
    "targetCanonicalUrl": "/games/click-speed-test",
    "countries": {
      "IN": 14800,
      "US": 33100,
      "GLOBAL": null
    },
    "organicKd": "US 28 (KWS Trends)",
    "intent": "Benchmark or practice",
    "dataProviders": [
      "Planner",
      "KWS Click"
    ],
    "collectionDate": "2026-12-04",
    "priority": "Next",
    "confidence": "Moderate"
  },
  {
    "rank": 12,
    "keyword": "number memory test",
    "targetCanonicalUrl": "/games/number-memory-test",
    "countries": {
      "IN": 1600,
      "US": 720,
      "GLOBAL": null
    },
    "organicKd": "Unknown",
    "intent": "Benchmark or practice",
    "dataProviders": [
      "Planner"
    ],
    "collectionDate": "2026-12-04",
    "priority": "Next",
    "confidence": "Moderate for fit, low for ranking"
  },
  {
    "rank": 13,
    "keyword": "table tennis game online",
    "targetCanonicalUrl": "/games/table-tennis-rally",
    "countries": {
      "IN": 2900,
      "US": 4400,
      "GLOBAL": null
    },
    "organicKd": "Unknown",
    "intent": "Play, mixed format",
    "dataProviders": [
      "Planner"
    ],
    "collectionDate": "2026-12-04",
    "priority": "Next",
    "confidence": "Moderate for fit, low for ranking"
  },
  {
    "rank": 14,
    "keyword": "water sort puzzle online",
    "targetCanonicalUrl": "/games/water-sort",
    "countries": {
      "IN": 140,
      "US": 260,
      "GLOBAL": null
    },
    "organicKd": "Unknown",
    "intent": "Play",
    "dataProviders": [
      "Planner"
    ],
    "collectionDate": "2026-12-04",
    "priority": "Next",
    "confidence": "Moderate for fit, low for ranking"
  },
  {
    "rank": 15,
    "keyword": "gomoku online",
    "targetCanonicalUrl": "/games/gomoku",
    "countries": {
      "IN": 170,
      "US": 1000,
      "GLOBAL": null
    },
    "organicKd": "Unknown",
    "intent": "Play",
    "dataProviders": [
      "Planner"
    ],
    "collectionDate": "2026-12-04",
    "priority": "Next",
    "confidence": "Moderate for fit, low for ranking"
  },
  {
    "rank": 16,
    "keyword": "tower of hanoi online",
    "targetCanonicalUrl": "/games/tower-of-hanoi",
    "countries": {
      "IN": 480,
      "US": 590,
      "GLOBAL": null
    },
    "organicKd": "Unknown",
    "intent": "Play",
    "dataProviders": [
      "Planner"
    ],
    "collectionDate": "2026-12-04",
    "priority": "Next",
    "confidence": "Moderate for fit, low for ranking"
  },
  {
    "rank": 17,
    "keyword": "sliding puzzle online",
    "targetCanonicalUrl": "/games/sliding-puzzle",
    "countries": {
      "IN": 260,
      "US": 880,
      "GLOBAL": null
    },
    "organicKd": "Unknown",
    "intent": "Play",
    "dataProviders": [
      "Planner"
    ],
    "collectionDate": "2026-12-04",
    "priority": "Next",
    "confidence": "Moderate for fit, low for ranking"
  },
  {
    "rank": 18,
    "keyword": "word chain game online",
    "targetCanonicalUrl": "/games/word-chain",
    "countries": {
      "IN": 90,
      "US": 480,
      "GLOBAL": null
    },
    "organicKd": "Unknown",
    "intent": "Play",
    "dataProviders": [
      "Planner"
    ],
    "collectionDate": "2026-12-04",
    "priority": "Next",
    "confidence": "Moderate for fit, low for ranking"
  },
  {
    "rank": 19,
    "keyword": "falling words typing game",
    "targetCanonicalUrl": "/games/falling-words",
    "countries": {
      "IN": 90,
      "US": 110,
      "GLOBAL": null
    },
    "organicKd": "Unknown",
    "intent": "Play",
    "dataProviders": [
      "Planner"
    ],
    "collectionDate": "2026-12-04",
    "priority": "Next",
    "confidence": "Moderate for fit, low for ranking"
  },
  {
    "rank": 20,
    "keyword": "sequence memory test",
    "targetCanonicalUrl": "/games/sequence-memory-test",
    "countries": {
      "IN": 70,
      "US": 320,
      "GLOBAL": null
    },
    "organicKd": "Unknown",
    "intent": "Benchmark or practice",
    "dataProviders": [
      "Planner"
    ],
    "collectionDate": "2026-12-04",
    "priority": "Next",
    "confidence": "Moderate for fit, low for ranking"
  },
  {
    "rank": 21,
    "keyword": "visual memory test",
    "targetCanonicalUrl": "/games/visual-memory-test",
    "countries": {
      "IN": 390,
      "US": 720,
      "GLOBAL": null
    },
    "organicKd": "Unknown",
    "intent": "Benchmark or practice",
    "dataProviders": [
      "Planner"
    ],
    "collectionDate": "2026-12-04",
    "priority": "Next",
    "confidence": "Moderate for fit, low for ranking"
  },
  {
    "rank": 22,
    "keyword": "verbal memory test",
    "targetCanonicalUrl": "/games/verbal-memory",
    "countries": {
      "IN": 90,
      "US": 390,
      "GLOBAL": null
    },
    "organicKd": "Unknown",
    "intent": "Benchmark or practice",
    "dataProviders": [
      "Planner"
    ],
    "collectionDate": "2026-12-04",
    "priority": "Next",
    "confidence": "Moderate for fit, low for ranking"
  },
  {
    "rank": 23,
    "keyword": "word scramble game online",
    "targetCanonicalUrl": "/games/word-scramble-game",
    "countries": {
      "IN": 260,
      "US": 880,
      "GLOBAL": null
    },
    "organicKd": "US Medium (Ahrefs)",
    "intent": "Play",
    "dataProviders": [
      "Planner",
      "Ahrefs"
    ],
    "collectionDate": "2026-12-04",
    "priority": "Next",
    "confidence": "Moderate"
  },
  {
    "rank": 24,
    "keyword": "nonograms online",
    "targetCanonicalUrl": "/games/nonogram",
    "countries": {
      "IN": 880,
      "US": 6600,
      "GLOBAL": null
    },
    "organicKd": "Unknown",
    "intent": "Play",
    "dataProviders": [
      "Planner",
      "Semrush Katana"
    ],
    "collectionDate": "2026-12-04",
    "priority": "Next",
    "confidence": "Moderate"
  },
  {
    "rank": 25,
    "keyword": "typing test 10 minutes",
    "targetCanonicalUrl": "/games/typing-test",
    "countries": {
      "IN": 27100,
      "US": 260,
      "GLOBAL": null
    },
    "organicKd": "India 25 (KWS Trends)",
    "intent": "Benchmark or practice",
    "dataProviders": [
      "Planner",
      "KWS Typing"
    ],
    "collectionDate": "2026-12-04",
    "priority": "Next",
    "confidence": "Moderate"
  },
  {
    "rank": 26,
    "keyword": "coding typing speed test",
    "targetCanonicalUrl": "/games/coding-typing-test",
    "countries": {
      "IN": 140,
      "US": 30,
      "GLOBAL": null
    },
    "organicKd": "Unknown",
    "intent": "Benchmark or practice",
    "dataProviders": [
      "Planner",
      "WordStream"
    ],
    "collectionDate": "2026-12-04",
    "priority": "Next",
    "confidence": "Moderate"
  },
  {
    "rank": 27,
    "keyword": "javascript typing practice",
    "targetCanonicalUrl": "/games/coding-typing-test",
    "countries": {
      "IN": 20,
      "US": 10,
      "GLOBAL": null
    },
    "organicKd": "Unknown",
    "intent": "Benchmark or practice",
    "dataProviders": [
      "Planner",
      "WordStream"
    ],
    "collectionDate": "2026-12-04",
    "priority": "Next",
    "confidence": "Moderate"
  },
  {
    "rank": 28,
    "keyword": "1 minute typing test",
    "targetCanonicalUrl": "/games/typing-test",
    "countries": {
      "IN": 22200,
      "US": 8100,
      "GLOBAL": null
    },
    "organicKd": "India 32 (KWS Trends)",
    "intent": "Benchmark or practice",
    "dataProviders": [
      "Planner",
      "KWS Typing"
    ],
    "collectionDate": "2026-12-04",
    "priority": "Next",
    "confidence": "Moderate"
  },
  {
    "rank": 29,
    "keyword": "spacebar click speed test",
    "targetCanonicalUrl": "/games/spacebar-counter",
    "countries": {
      "IN": 30,
      "US": 390,
      "GLOBAL": null
    },
    "organicKd": "US 25 (KWS Trends)",
    "intent": "Benchmark or practice",
    "dataProviders": [
      "Planner",
      "KWS Click"
    ],
    "collectionDate": "2026-12-04",
    "priority": "Next",
    "confidence": "Moderate"
  },
  {
    "rank": 30,
    "keyword": "click speed test",
    "targetCanonicalUrl": "/games/click-speed-test",
    "countries": {
      "IN": 14800,
      "US": 33100,
      "GLOBAL": 97000
    },
    "organicKd": "US 36 (KWS Trends)",
    "intent": "Benchmark or practice",
    "dataProviders": [
      "Planner",
      "KWS Click"
    ],
    "collectionDate": "2026-12-04",
    "priority": "Watch",
    "confidence": "Moderate"
  },
  {
    "rank": 31,
    "keyword": "reaction time test",
    "targetCanonicalUrl": "/games/reaction-time-test",
    "countries": {
      "IN": 27100,
      "US": 135000,
      "GLOBAL": null
    },
    "organicKd": "Unknown",
    "intent": "Benchmark or practice",
    "dataProviders": [
      "Planner"
    ],
    "collectionDate": "2026-12-04",
    "priority": "Watch",
    "confidence": "Moderate for fit, low for ranking"
  },
  {
    "rank": 32,
    "keyword": "aim trainer online",
    "targetCanonicalUrl": "/games/aim-trainer",
    "countries": {
      "IN": 720,
      "US": 1000,
      "GLOBAL": null
    },
    "organicKd": "Unknown",
    "intent": "Benchmark or practice",
    "dataProviders": [
      "Planner"
    ],
    "collectionDate": "2026-12-04",
    "priority": "Watch",
    "confidence": "Moderate for fit, low for ranking"
  },
  {
    "rank": 33,
    "keyword": "mental math speed test",
    "targetCanonicalUrl": "/games/mental-math",
    "countries": {
      "IN": 50,
      "US": 30,
      "GLOBAL": null
    },
    "organicKd": "Unknown",
    "intent": "Benchmark or practice",
    "dataProviders": [
      "Planner"
    ],
    "collectionDate": "2026-12-04",
    "priority": "Watch",
    "confidence": "Moderate for fit, low for ranking"
  },
  {
    "rank": 34,
    "keyword": "memory card game online",
    "targetCanonicalUrl": "/games/memory-cards",
    "countries": {
      "IN": 140,
      "US": 260,
      "GLOBAL": null
    },
    "organicKd": "Unknown",
    "intent": "Play",
    "dataProviders": [
      "Planner"
    ],
    "collectionDate": "2026-12-04",
    "priority": "Watch",
    "confidence": "Moderate for fit, low for ranking"
  },
  {
    "rank": 35,
    "keyword": "color perception game",
    "targetCanonicalUrl": "/games/color-challenge",
    "countries": {
      "IN": 10,
      "US": 70,
      "GLOBAL": null
    },
    "organicKd": "Unknown",
    "intent": "Play, mixed format",
    "dataProviders": [
      "Planner"
    ],
    "collectionDate": "2026-12-04",
    "priority": "Watch",
    "confidence": "Low"
  },
  {
    "rank": 36,
    "keyword": "minesweeper online",
    "targetCanonicalUrl": "/games/minesweeper",
    "countries": {
      "IN": 12100,
      "US": 49500,
      "GLOBAL": null
    },
    "organicKd": "Unknown",
    "intent": "Play",
    "dataProviders": [
      "Planner"
    ],
    "collectionDate": "2026-12-04",
    "priority": "Watch",
    "confidence": "Moderate for fit, low for ranking"
  },
  {
    "rank": 37,
    "keyword": "word typing game online",
    "targetCanonicalUrl": "/games/word-typer",
    "countries": {
      "IN": 480,
      "US": 140,
      "GLOBAL": null
    },
    "organicKd": "Unknown",
    "intent": "Play",
    "dataProviders": [
      "Planner"
    ],
    "collectionDate": "2026-12-04",
    "priority": "Watch",
    "confidence": "Moderate for fit, low for ranking"
  },
  {
    "rank": 38,
    "keyword": "typing race online",
    "targetCanonicalUrl": "/games/typing-race",
    "countries": {
      "IN": 880,
      "US": 260,
      "GLOBAL": null
    },
    "organicKd": "Unknown",
    "intent": "Play, mixed format",
    "dataProviders": [
      "Planner"
    ],
    "collectionDate": "2026-12-04",
    "priority": "Watch",
    "confidence": "Low"
  },
  {
    "rank": 39,
    "keyword": "anagram game online",
    "targetCanonicalUrl": "/games/anagrams",
    "countries": {
      "IN": 110,
      "US": 260,
      "GLOBAL": null
    },
    "organicKd": "Unknown",
    "intent": "Play, mixed format",
    "dataProviders": [
      "Planner"
    ],
    "collectionDate": "2026-12-04",
    "priority": "Watch",
    "confidence": "Moderate for fit, low for ranking"
  },
  {
    "rank": 40,
    "keyword": "maze game online",
    "targetCanonicalUrl": "/games/maze-game",
    "countries": {
      "IN": 480,
      "US": 720,
      "GLOBAL": null
    },
    "organicKd": "Unknown",
    "intent": "Play",
    "dataProviders": [
      "Planner"
    ],
    "collectionDate": "2026-12-04",
    "priority": "Watch",
    "confidence": "Moderate for fit, low for ranking"
  },
  {
    "rank": 41,
    "keyword": "lights out puzzle online",
    "targetCanonicalUrl": "/games/lights-out",
    "countries": {
      "IN": 10,
      "US": 10,
      "GLOBAL": null
    },
    "organicKd": "Unknown",
    "intent": "Play",
    "dataProviders": [
      "Planner"
    ],
    "collectionDate": "2026-12-04",
    "priority": "Watch",
    "confidence": "Moderate for fit, low for ranking"
  },
  {
    "rank": 42,
    "keyword": "color flood game online",
    "targetCanonicalUrl": "/games/color-flood",
    "countries": {
      "IN": 10,
      "US": 10,
      "GLOBAL": null
    },
    "organicKd": "Unknown",
    "intent": "Play",
    "dataProviders": [
      "Planner"
    ],
    "collectionDate": "2026-12-04",
    "priority": "Watch",
    "confidence": "Moderate for fit, low for ranking"
  },
  {
    "rank": 43,
    "keyword": "cricket batting game online",
    "targetCanonicalUrl": "/games/cricket-batting",
    "countries": {
      "IN": 40,
      "US": 10,
      "GLOBAL": null
    },
    "organicKd": "Unknown",
    "intent": "Play",
    "dataProviders": [
      "Planner"
    ],
    "collectionDate": "2026-12-04",
    "priority": "Watch",
    "confidence": "Low"
  },
  {
    "rank": 44,
    "keyword": "super over cricket game online",
    "targetCanonicalUrl": "/games/super-over-cricket",
    "countries": {
      "IN": 10,
      "US": 0,
      "GLOBAL": null
    },
    "organicKd": "Unknown",
    "intent": "Play, mixed format",
    "dataProviders": [
      "Planner"
    ],
    "collectionDate": "2026-12-04",
    "priority": "Watch",
    "confidence": "Low"
  },
  {
    "rank": 45,
    "keyword": "penalty shootout game online",
    "targetCanonicalUrl": "/games/penalty-shootout",
    "countries": {
      "IN": 110,
      "US": 110,
      "GLOBAL": null
    },
    "organicKd": "Unknown",
    "intent": "Play",
    "dataProviders": [
      "Planner"
    ],
    "collectionDate": "2026-12-04",
    "priority": "Watch",
    "confidence": "Moderate for fit, low for ranking"
  },
  {
    "rank": 46,
    "keyword": "math sprint game",
    "targetCanonicalUrl": "/games/math-sprint",
    "countries": {
      "IN": 10,
      "US": 20,
      "GLOBAL": null
    },
    "organicKd": "Unknown",
    "intent": "Play",
    "dataProviders": [
      "Planner"
    ],
    "collectionDate": "2026-12-04",
    "priority": "Watch",
    "confidence": "Low"
  },
  {
    "rank": 47,
    "keyword": "fraction matching game",
    "targetCanonicalUrl": "/games/fraction-match",
    "countries": {
      "IN": 50,
      "US": 110,
      "GLOBAL": null
    },
    "organicKd": "Unknown",
    "intent": "Play or learn",
    "dataProviders": [
      "Planner"
    ],
    "collectionDate": "2026-12-04",
    "priority": "Watch",
    "confidence": "Moderate for fit, low for ranking"
  },
  {
    "rank": 48,
    "keyword": "flag matching game",
    "targetCanonicalUrl": "/games/flag-matcher",
    "countries": {
      "IN": 20,
      "US": 260,
      "GLOBAL": null
    },
    "organicKd": "Unknown",
    "intent": "Play or learn",
    "dataProviders": [
      "Planner"
    ],
    "collectionDate": "2026-12-04",
    "priority": "Watch",
    "confidence": "Moderate for fit, low for ranking"
  },
  {
    "rank": 49,
    "keyword": "bubble wrap popping game online",
    "targetCanonicalUrl": "/games/bubble-wrap-pop",
    "countries": {
      "IN": null,
      "US": null,
      "GLOBAL": null
    },
    "organicKd": "Unknown",
    "intent": "Play",
    "dataProviders": [
      "Planner"
    ],
    "collectionDate": "2026-12-04",
    "priority": "Watch",
    "confidence": "Low"
  }
];
