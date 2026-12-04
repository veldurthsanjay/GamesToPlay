import type { GameCategory } from '../../data/game-registry';

export interface CategoryThemeToken {
  accent: string;
  accentSoft: string;
  bgFrom: string;
  bgTo: string;
  shortLabel: string;
}

export const CATEGORY_THEME_TOKENS: Record<GameCategory, CategoryThemeToken> = {
  typing: {
    accent: '#84CC16',
    accentSoft: 'rgba(132, 204, 22, 0.14)',
    bgFrom: '#0F1B2D',
    bgTo: '#16283E',
    shortLabel: 'Typing',
  },
  brain: {
    accent: '#8B5CF6',
    accentSoft: 'rgba(139, 92, 246, 0.15)',
    bgFrom: '#161432',
    bgTo: '#241C4C',
    shortLabel: 'Brain',
  },
  casual: {
    accent: '#F59E0B',
    accentSoft: 'rgba(245, 158, 11, 0.15)',
    bgFrom: '#1F1812',
    bgTo: '#312317',
    shortLabel: 'Arcade',
  },
  word: {
    accent: '#10B981',
    accentSoft: 'rgba(16, 185, 129, 0.15)',
    bgFrom: '#0D221E',
    bgTo: '#13352D',
    shortLabel: 'Word',
  },
  puzzle: {
    accent: '#38BDF8',
    accentSoft: 'rgba(56, 189, 248, 0.15)',
    bgFrom: '#0E1C2F',
    bgTo: '#152E4A',
    shortLabel: 'Puzzle',
  },
  board: {
    accent: '#34D399',
    accentSoft: 'rgba(52, 211, 153, 0.15)',
    bgFrom: '#0D231C',
    bgTo: '#16382C',
    shortLabel: 'Board',
  },
  racing: {
    accent: '#F43F5E',
    accentSoft: 'rgba(244, 63, 94, 0.16)',
    bgFrom: '#201119',
    bgTo: '#361826',
    shortLabel: 'Racing',
  },
  sports: {
    accent: '#22C55E',
    accentSoft: 'rgba(34, 197, 94, 0.15)',
    bgFrom: '#0C2418',
    bgTo: '#143B27',
    shortLabel: 'Sports',
  },
  action: {
    accent: '#FB7185',
    accentSoft: 'rgba(251, 113, 133, 0.16)',
    bgFrom: '#1B1124',
    bgTo: '#2F193B',
    shortLabel: 'Action',
  },
  strategy: {
    accent: '#60A5FA',
    accentSoft: 'rgba(96, 165, 250, 0.15)',
    bgFrom: '#101B2E',
    bgTo: '#1B2F4E',
    shortLabel: 'Strategy',
  },
  math: {
    accent: '#FBBF24',
    accentSoft: 'rgba(251, 191, 36, 0.15)',
    bgFrom: '#1C192E',
    bgTo: '#2B2645',
    shortLabel: 'Math',
  },
  quiz: {
    accent: '#A78BFA',
    accentSoft: 'rgba(167, 139, 250, 0.16)',
    bgFrom: '#181430',
    bgTo: '#281F4D',
    shortLabel: 'Trivia',
  },
  drawing: {
    accent: '#EC4899',
    accentSoft: 'rgba(236, 72, 153, 0.16)',
    bgFrom: '#221329',
    bgTo: '#381C40',
    shortLabel: 'Creative',
  },
  relaxing: {
    accent: '#2DD4BF',
    accentSoft: 'rgba(45, 212, 191, 0.15)',
    bgFrom: '#0D2124',
    bgTo: '#143439',
    shortLabel: 'Relaxing',
  },
  retro: {
    accent: '#F97316',
    accentSoft: 'rgba(249, 115, 22, 0.16)',
    bgFrom: '#1B1528',
    bgTo: '#2E203F',
    shortLabel: 'Retro',
  },
  merge: {
    accent: '#C084FC',
    accentSoft: 'rgba(192, 132, 252, 0.16)',
    bgFrom: '#1B142E',
    bgTo: '#2D1E4A',
    shortLabel: 'Merge',
  },
  runner: {
    accent: '#06B6D4',
    accentSoft: 'rgba(6, 182, 212, 0.16)',
    bgFrom: '#0E1E2B',
    bgTo: '#143247',
    shortLabel: 'Runner',
  },
  twoplayer: {
    accent: '#FB923C',
    accentSoft: 'rgba(251, 146, 60, 0.16)',
    bgFrom: '#231618',
    bgTo: '#3A2124',
    shortLabel: '2-Player',
  },
};

export function getCategoryTheme(category: GameCategory): CategoryThemeToken {
  return CATEGORY_THEME_TOKENS[category] || CATEGORY_THEME_TOKENS.casual;
}

export type CosmeticAccentId =
  | 'arcade-lime'
  | 'electric-cyan'
  | 'amber-trophy'
  | 'violet-nova'
  | 'crimson-pulse';

export interface CosmeticAccentTheme {
  id: CosmeticAccentId;
  name: string;
  unlockLevel: number;
  swatchDark: string;
  swatchLight: string;
  description: string;
}

export const COSMETIC_ACCENT_THEMES: CosmeticAccentTheme[] = [
  {
    id: 'arcade-lime',
    name: 'Arcade Lime',
    unlockLevel: 1,
    swatchDark: '#A3E635',
    swatchLight: '#4D7C0F',
    description: 'Signature GamesToPlay arena accent.',
  },
  {
    id: 'electric-cyan',
    name: 'Electric Cyan',
    unlockLevel: 2,
    swatchDark: '#38BDF8',
    swatchLight: '#0369A1',
    description: 'Unlocked at Level 2 through gameplay.',
  },
  {
    id: 'amber-trophy',
    name: 'Amber Trophy',
    unlockLevel: 4,
    swatchDark: '#FBBF24',
    swatchLight: '#B45309',
    description: 'Unlocked at Level 4 through gameplay.',
  },
  {
    id: 'violet-nova',
    name: 'Violet Nova',
    unlockLevel: 6,
    swatchDark: '#A78BFA',
    swatchLight: '#6D28D9',
    description: 'Unlocked at Level 6 through gameplay.',
  },
  {
    id: 'crimson-pulse',
    name: 'Crimson Pulse',
    unlockLevel: 8,
    swatchDark: '#FB7185',
    swatchLight: '#BE123C',
    description: 'Unlocked at Level 8 through gameplay.',
  },
];

export interface PlayerAvatarPreset {
  id: string;
  label: string;
  bg: string;
  fg: string;
  shape: 'bolt' | 'controller' | 'star' | 'knight' | 'rocket' | 'prism' | 'target' | 'crown';
}

export const PLAYER_AVATAR_PRESETS: PlayerAvatarPreset[] = [
  { id: 'bolt', label: 'Reflex Bolt', bg: '#1E293B', fg: '#A3E635', shape: 'bolt' },
  { id: 'controller', label: 'Arcade Pad', bg: '#1E1B4B', fg: '#38BDF8', shape: 'controller' },
  { id: 'star', label: 'Nova Star', bg: '#312E81', fg: '#FBBF24', shape: 'star' },
  { id: 'knight', label: 'Board Tactician', bg: '#064E3B', fg: '#34D399', shape: 'knight' },
  { id: 'rocket', label: 'Starfighter', bg: '#3B0764', fg: '#FB7185', shape: 'rocket' },
  { id: 'prism', label: 'Logic Prism', bg: '#164E63', fg: '#2DD4BF', shape: 'prism' },
  { id: 'target', label: 'Precision Aim', bg: '#4C0519', fg: '#FDA4AF', shape: 'target' },
  { id: 'crown', label: 'Daily Champion', bg: '#451A03', fg: '#FCD34D', shape: 'crown' },
];
