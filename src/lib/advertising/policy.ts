import type { CategoryDefinition } from '../../data/category-core';
import type { GameDefinition } from '../../data/game-registry';

/**
 * Categories where display/behavioral advertising is strictly suppressed to maintain
 * full COPPA / Google Publisher Policies child-directed compliance.
 */
export const CHILD_DIRECTED_CATEGORY_SLUGS = new Set<string>([
  'games-for-kids',
  'coloring-games',
  'drawing-games',
  'educational-games',
  'math-games',
  'family-games',
  'games-for-students',
]);

const CHILD_DIRECTED_TAGS = new Set<string>(['kids', 'classroom']);

/**
 * Returns true if a category/collection landing page is child-directed or classroom-oriented,
 * requiring full suppression of advertising initialization.
 */
export function isChildDirectedCategory(
  category: Pick<CategoryDefinition, 'slug' | 'group'> | string
): boolean {
  const slug = typeof category === 'string' ? category : category.slug;
  return CHILD_DIRECTED_CATEGORY_SLUGS.has(slug);
}

/**
 * Returns true if an individual game page is child-directed, creative coloring/drawing,
 * or classroom/K-12 math educational content, requiring full suppression of advertising.
 */
export function isChildDirectedGame(
  game: Pick<GameDefinition, 'category' | 'categorySlug' | 'tags'>
): boolean {
  if (CHILD_DIRECTED_CATEGORY_SLUGS.has(game.categorySlug)) return true;
  if (game.category === 'drawing' || game.category === 'math') return true;
  if (game.tags.some((t) => CHILD_DIRECTED_TAGS.has(t))) return true;
  return false;
}
