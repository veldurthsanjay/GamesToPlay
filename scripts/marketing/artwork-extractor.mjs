import path from 'node:path';
import { createRequire } from 'node:module';
import { build } from 'esbuild';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const ROOT = process.cwd();
const require = createRequire(import.meta.url);
let cachedComponent = null;

async function loadGameThumbnailComponent() {
  if (cachedComponent) return cachedComponent;

  const result = await build({
    entryPoints: [path.join(ROOT, 'src', 'components', 'game-cards', 'GameThumbnail.tsx')],
    bundle: true,
    write: false,
    format: 'cjs',
    platform: 'node',
    external: ['react', 'react-dom'],
    jsx: 'transform',
  });

  const code = result.outputFiles[0].text;
  const mod = { exports: {} };
  const fn = new Function('require', 'module', 'exports', code);
  fn(require, mod, mod.exports);
  cachedComponent = mod.exports.GameThumbnail;
  return cachedComponent;
}

/**
 * Extracts crisp, game-accurate vector SVG artwork directly from GameThumbnail.tsx
 * for any of the 113 published games.
 */
export async function renderGameVectorArtwork(gameId, name) {
  const GameThumbnail = await loadGameThumbnailComponent();
  const markup = renderToStaticMarkup(React.createElement(GameThumbnail, { gameId, name, className: 'gtp-vector-art' }));
  return markup.replace(/<svg\b/, '<svg preserveAspectRatio="xMidYMid meet" style="width:100%;height:100%;display:block"');
}
