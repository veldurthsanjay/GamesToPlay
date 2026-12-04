import path from 'node:path';
import { build } from 'esbuild';

const ROOT = process.cwd();
const SITE_URL = process.env.VITE_SITE_URL || 'https://gamestoplay.online';

/**
 * Bundles the TypeScript platform registries in memory via esbuild so Node build scripts
 * (SEO validation, sitemap generation, and static HTML prerendering) evaluate the exact
 * runtime TypeScript data without fragile regex parsing or image-loader errors.
 */
export async function loadPlatformData() {
  const result = await build({
    stdin: {
      contents: `
        export {
          GAME_REGISTRY,
          PUBLISHED_GAMES,
          getGamePath,
          getGameById,
          getGameBySlug,
          getGamesForLandingPage,
          getRelatedGames,
          getRelevantLandingPagesForGame,
          getGameMetadataSummary,
        } from './src/data/game-registry.ts';
        export {
          SITE_URL,
          PRIMARY_CATEGORIES,
          ALL_LANDING_PAGES,
          CONSOLIDATED_REDIRECTS,
          LEGACY_CATEGORY_REDIRECTS,
          OFFLINE_VERIFIED_GAME_IDS,
          getCategoryBySlug,
          getIndexableLandingPages,
        } from './src/data/categories.ts';
        export {
          KEYWORD_REGISTRY,
          getKeywordStats,
        } from './src/data/keyword-research/keyword-registry.ts';
        export {
          CHILD_DIRECTED_CATEGORY_SLUGS,
          isChildDirectedCategory,
          isChildDirectedGame,
        } from './src/lib/advertising/policy.ts';
        export {
          evaluateAdEligibility,
          isValidPublisherId,
          normalizeAdsTxtPublisherId,
        } from './src/lib/consent/manager.ts';
      `,
      resolveDir: ROOT,
      loader: 'ts',
    },
    bundle: true,
    write: false,
    format: 'esm',
    platform: 'node',
    define: {
      'import.meta.env.VITE_SITE_URL': JSON.stringify(SITE_URL),
      'import.meta.env': JSON.stringify({
        VITE_SITE_URL: SITE_URL,
        DEV: false,
        PROD: true,
        VITE_ENABLE_ADS: 'false',
        VITE_ENABLE_ANALYTICS: 'false',
        VITE_CMP_SCRIPT_URL: '',
        VITE_GA_MEASUREMENT_ID: '',
      }),
    },
    plugins: [
      {
        name: 'stub-static-assets',
        setup(b) {
          b.onResolve({ filter: /\.(webp|png|jpe?g|svg|avif|gif|css)$/i }, (args) => ({
            path: path.resolve(args.resolveDir, args.path),
            namespace: 'asset-stub',
          }));
          b.onLoad({ filter: /.*/, namespace: 'asset-stub' }, (args) => ({
            contents: `export default ${JSON.stringify('/' + path.relative(ROOT, args.path).replace(/\\/g, '/'))};`,
            loader: 'js',
          }));
        },
      },
    ],
  });

  const code = result.outputFiles[0].text;
  const dataUrl = `data:text/javascript;base64,${Buffer.from(code, 'utf8').toString('base64')}`;
  return import(dataUrl);
}
