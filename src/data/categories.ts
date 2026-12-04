export {
  SITE_URL,
  PRIMARY_CATEGORIES,
  type PrimaryCategoryId,
  type LandingPageGroup,
  type CategoryFaq,
  type CategoryDefinition,
} from './category-core';

export {
  ALL_LANDING_PAGES,
  ALL_LANDING_PAGES as ALL_CATEGORIES,
  DISCOVERY_CATEGORIES,
  CONSOLIDATED_REDIRECTS,
  CONSOLIDATED_REDIRECTS as LEGACY_CATEGORY_REDIRECTS,
  OFFLINE_VERIFIED_GAME_IDS,
  getCategoryBySlug,
  getLandingPagesByGroup,
  getIndexableLandingPages,
} from './landing-pages';
