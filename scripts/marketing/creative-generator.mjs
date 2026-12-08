import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { validateCreativeQa } from './creative-qa.mjs';

export const PLATFORM_DIMENSIONS = {
  instagram: { width: 1080, height: 1350, label: 'Instagram Portrait' },
  facebook: { width: 1200, height: 630, label: 'Facebook Landscape' },
  pinterest: { width: 1000, height: 1500, label: 'Pinterest Portrait' },
};

export const TEMPLATE_STYLES = [
  { id: 'neon-arcade', bg: '#0B1120', surface: '#131C2E', accent: '#A3E635', accentText: '#0B1120', secondary: '#38BDF8' },
  { id: 'daily-spotlight', bg: '#0F172A', surface: '#1E293B', accent: '#22C55E', accentText: '#052E16', secondary: '#FACC15' },
  { id: 'cyber-challenge', bg: '#111827', surface: '#1F2937', accent: '#38BDF8', accentText: '#082F49', secondary: '#A3E635' },
  { id: 'emerald-arena', bg: '#091916', surface: '#122B26', accent: '#34D399', accentText: '#022C22', secondary: '#A3E635' },
];

export function selectRotatedTemplate({ platform, historyEntries = [], stepIndex = 0 }) {
  const recentTemplates = historyEntries
    .filter((e) => e.platform === platform && typeof e.creativeId === 'string')
    .map((e) => {
      const matched = TEMPLATE_STYLES.find((t) => e.creativeId.endsWith(`_${t.id}`));
      return matched ? matched.id : null;
    })
    .filter(Boolean);

  if (recentTemplates.length === 0) {
    const baseOffset = platform === 'instagram' ? 0 : platform === 'facebook' ? 1 : 2;
    return TEMPLATE_STYLES[(baseOffset + stepIndex) % TEMPLATE_STYLES.length];
  }

  const lastUsedId = recentTemplates[recentTemplates.length - 1];
  const lastIdx = TEMPLATE_STYLES.findIndex((t) => t.id === lastUsedId);
  const nextIdx = (lastIdx + 1 + stepIndex) % TEMPLATE_STYLES.length;
  return TEMPLATE_STYLES[nextIdx];
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

export function findChromeBinary() {
  const candidates = [
    process.env.CHROME_PATH,
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  ].filter(Boolean);

  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }

  const localAppData = process.env.LOCALAPPDATA || '';
  const msPwDir = path.join(localAppData, 'ms-playwright');
  if (fs.existsSync(msPwDir)) {
    for (const d of fs.readdirSync(msPwDir)) {
      if (!d.startsWith('chromium-')) continue;
      for (const sub of ['chrome-win64/chrome.exe', 'chrome-win/chrome.exe', 'chrome-linux/chrome']) {
        const full = path.join(msPwDir, d, sub);
        if (fs.existsSync(full)) return full;
      }
    }
  }
  throw new Error('No Chrome/Chromium binary found for creative rendering');
}

async function waitForPort(url, timeoutMs = 15_000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {}
    await sleep(200);
  }
  throw new Error(`Timed out waiting for Chrome CDP at ${url}`);
}

class HeadlessRenderer {
  constructor(port = 9341) {
    this.port = port;
    this.tmpProfile = fs.mkdtempSync(path.join(os.tmpdir(), 'gtp-mkt-v2-'));
    this.chrome = null;
    this.ws = null;
    this.nextId = 0;
    this.pending = new Map();
  }

  async start() {
    const chromeExe = findChromeBinary();
    this.chrome = spawn(
      chromeExe,
      [
        '--headless=new',
        `--remote-debugging-port=${this.port}`,
        '--remote-debugging-address=127.0.0.1',
        `--user-data-dir=${this.tmpProfile}`,
        '--no-first-run',
        '--no-default-browser-check',
        '--disable-gpu',
        '--no-sandbox',
        '--disable-dev-shm-usage',
        'about:blank',
      ],
      { stdio: 'ignore' }
    );

    const cdpUrl = `http://127.0.0.1:${this.port}`;
    await waitForPort(`${cdpUrl}/json/list`);

    let target = null;
    for (let i = 0; i < 20 && !target; i++) {
      const list = await (await fetch(`${cdpUrl}/json/list`)).json();
      target = list.find((t) => t.type === 'page') || null;
      if (!target) await sleep(150);
    }
    if (!target) throw new Error('No CDP page target available');

    this.ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      this.ws.addEventListener('open', resolve, { once: true });
      this.ws.addEventListener('error', reject, { once: true });
    });
    this.ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      }
    });

    await this.send('Page.enable');
    await this.send('Runtime.enable');
  }

  send(method, params = {}) {
    const id = ++this.nextId;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async renderAndValidateHtml(html, width, height, gameName) {
    await this.send('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor: 1,
      mobile: false,
    });
    const { frameTree } = await this.send('Page.getFrameTree');
    await this.send('Page.setDocumentContent', {
      frameId: frameTree.frame.id,
      html,
    });
    await sleep(300);

    const domRes = await this.send('Runtime.evaluate', {
      expression: `(() => {
        const reasons = [];
        const bodyText = document.body.innerText || '';
        if (!bodyText.includes('GamesToPlay')) reasons.push('missing_brand_name');
        if (!bodyText.includes('gamestoplay.online')) reasons.push('missing_domain');
        if (!bodyText.toLowerCase().includes(${JSON.stringify(gameName.toLowerCase())})) reasons.push('missing_game_title');

        for (const sel of ['.headline', '.supporting', '.cta-bar']) {
          const el = document.querySelector(sel);
          if (!el) { reasons.push('missing_' + sel); continue; }
          if (el.scrollWidth > el.clientWidth + 4) reasons.push('horizontal_clip_' + sel);
          if (el.scrollHeight > el.clientHeight + 10) reasons.push('vertical_clip_' + sel);
          const rect = el.getBoundingClientRect();
          if (rect.bottom > ${height} + 2 || rect.right > ${width} + 2) {
            reasons.push('viewport_overflow_' + sel);
          }
        }

        const artImg = document.querySelector('.artwork-stage img');
        if (!artImg || !artImg.complete || artImg.naturalWidth < 256) {
          reasons.push('missing_or_unloaded_ai_artwork');
        }

        return { ok: reasons.length === 0, reasons };
      })()`,
      returnByValue: true,
    });

    const shot = await this.send('Page.captureScreenshot', {
      format: 'png',
      clip: { x: 0, y: 0, width, height, scale: 1 },
    });

    return {
      pngBuffer: Buffer.from(shot.data, 'base64'),
      domMetrics: domRes?.result?.value || { ok: false, reasons: ['dom_eval_failed'] },
    };
  }

  async stop() {
    try { this.ws?.close(); } catch {}
    try { this.chrome?.kill(); } catch {}
    try { fs.rmSync(this.tmpProfile, { recursive: true, force: true }); } catch {}
  }
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getConceptLabel(concept) {
  const map = {
    premium_gaming_ad: 'Featured Browser Game',
    brain_teaser_challenge: 'Brain Teaser Challenge',
    arcade_illustration: 'Arcade Classic',
    minimalist_poster: 'Instant Browser Play',
    competitive_challenge: 'Skill & Speed Challenge',
    daily_challenge: 'Daily Challenge',
    game_discovery: 'Discover Free Games',
    interactive_puzzle_post: 'Logic & Puzzle Pick',
  };
  return map[concept] || 'Free Browser Game';
}

function buildNativePlatformHtml({ game, platform, brief, artworkDataUri }) {
  const { width, height } = PLATFORM_DIMENSIONS[platform];
  const pal = brief.colorPalette;
  const conceptLabel = getConceptLabel(brief.marketingConcept);
  const ctaText = platform === 'instagram' ? `${brief.cta} · Link in Bio` : `${brief.cta}`;
  const badges = [conceptLabel, game.categoryLabel, 'Free · No Sign-Up'];

  if (platform === 'facebook') {
    return `<!doctype html>
<html>
<head><meta charset="utf-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: ${width}px; height: ${height}px; overflow: hidden;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    background: radial-gradient(circle at 88% 18%, ${pal.secondary}28 0%, transparent 48%),
                radial-gradient(circle at 12% 88%, ${pal.accent}22 0%, transparent 45%),
                ${pal.bg};
    color: #F8FAFC;
    display: flex; flex-direction: column; justify-content: space-between;
    padding: 34px 44px; position: relative;
  }
  .brand-row { display: flex; align-items: center; justify-content: space-between; }
  .brand-pill { display: flex; align-items: center; gap: 10px; font-weight: 800; font-size: 22px; letter-spacing: -0.02em; }
  .logo-box { width: 38px; height: 38px; border-radius: 10px; background: ${pal.surface}; border: 2px solid ${pal.accent}; display: flex; align-items: center; justify-content: center; color: ${pal.accent}; font-size: 18px; }
  .domain-tag { font-family: ui-monospace, Menlo, monospace; font-size: 17px; font-weight: 700; color: ${pal.accent}; background: ${pal.surface}; border: 1px solid ${pal.accent}55; padding: 7px 15px; border-radius: 999px; }
  .split { display: grid; grid-template-columns: 1.05fr 0.95fr; gap: 34px; align-items: center; flex: 1; margin: 18px 0; }
  .badges { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 14px; }
  .badge { font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; padding: 5px 11px; border-radius: 7px; background: ${pal.surface}; border: 1px solid #334155; color: #CBD5E1; }
  .badge.primary { background: ${pal.accent}22; border-color: ${pal.accent}; color: ${pal.accent}; }
  .game-kicker { font-size: 15px; font-weight: 700; color: ${pal.secondary}; text-transform: uppercase; letter-spacing: 0.08em; margin-bottom: 6px; }
  .headline { font-size: 38px; line-height: 1.2; font-weight: 800; letter-spacing: -0.025em; color: #FFFFFF; }
  .supporting { margin-top: 12px; font-size: 18px; line-height: 1.4; color: #CBD5E1; }
  .artwork-stage { background: ${pal.surface}; border: 2px solid ${pal.accent}44; border-radius: 22px; padding: 10px; height: 356px; box-shadow: 0 22px 46px rgba(0,0,0,0.45); overflow: hidden; }
  .artwork-stage img { width: 100%; height: 100%; object-fit: cover; border-radius: 14px; display: block; }
  .cta-bar { display: flex; align-items: center; justify-content: space-between; background: ${pal.accent}; color: ${pal.accentText}; border-radius: 14px; padding: 13px 24px; font-weight: 800; font-size: 20px; }
</style></head>
<body>
  <div class="brand-row">
    <div class="brand-pill"><div class="logo-box">&#9654;</div><span>GamesToPlay</span></div>
    <div class="domain-tag">gamestoplay.online</div>
  </div>
  <div class="split">
    <div>
      <div class="badges">${badges.slice(0, 2).map((b, i) => `<span class="badge ${i === 0 ? 'primary' : ''}">${escapeHtml(b)}</span>`).join('')}</div>
      <div class="game-kicker">${escapeHtml(game.name)}</div>
      <h1 class="headline">${escapeHtml(brief.headline)}</h1>
      <p class="supporting">${escapeHtml(brief.supportingText)}</p>
    </div>
    <div class="artwork-stage"><img src="${artworkDataUri}" alt="${escapeHtml(game.name)} promotional artwork" /></div>
  </div>
  <div class="cta-bar"><span>${escapeHtml(ctaText)}</span><span>gamestoplay.online &#8594;</span></div>
</body></html>`;
  }

  if (platform === 'pinterest') {
    return `<!doctype html>
<html>
<head><meta charset="utf-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: ${width}px; height: ${height}px; overflow: hidden;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    background: radial-gradient(circle at 50% 25%, ${pal.secondary}26 0%, transparent 52%),
                radial-gradient(circle at 20% 85%, ${pal.accent}20 0%, transparent 45%),
                ${pal.bg};
    color: #F8FAFC;
    display: flex; flex-direction: column; justify-content: space-between;
    padding: 52px 52px; position: relative;
  }
  .brand-row { display: flex; align-items: center; justify-content: space-between; }
  .brand-pill { display: flex; align-items: center; gap: 12px; font-weight: 800; font-size: 28px; }
  .logo-box { width: 48px; height: 48px; border-radius: 13px; background: ${pal.surface}; border: 2px solid ${pal.accent}; display: flex; align-items: center; justify-content: center; color: ${pal.accent}; font-size: 22px; }
  .domain-tag { font-family: ui-monospace, Menlo, monospace; font-size: 20px; font-weight: 700; color: ${pal.accent}; background: ${pal.surface}; border: 1px solid ${pal.accent}55; padding: 9px 18px; border-radius: 999px; }
  .center-stack { display: flex; flex-direction: column; gap: 22px; flex: 1; justify-content: center; margin: 20px 0; }
  .center-stack > * { flex-shrink: 0; }
  .badges { display: flex; flex-wrap: wrap; gap: 10px; }
  .badge { font-size: 16px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; padding: 7px 15px; border-radius: 9px; background: ${pal.surface}; border: 1px solid #334155; color: #CBD5E1; }
  .badge.primary { background: ${pal.accent}22; border-color: ${pal.accent}; color: ${pal.accent}; }
  .game-kicker { font-size: 21px; font-weight: 800; color: ${pal.secondary}; text-transform: uppercase; letter-spacing: 0.08em; }
  .headline { font-size: 52px; line-height: 1.2; font-weight: 800; letter-spacing: -0.03em; color: #FFFFFF; }
  .supporting { font-size: 24px; line-height: 1.42; color: #CBD5E1; }
  .artwork-stage { background: ${pal.surface}; border: 2px solid ${pal.accent}48; border-radius: 26px; padding: 12px; height: 530px; box-shadow: 0 28px 56px rgba(0,0,0,0.48); overflow: hidden; }
  .artwork-stage img { width: 100%; height: 100%; object-fit: cover; border-radius: 18px; display: block; }
  .cta-bar { display: flex; align-items: center; justify-content: space-between; background: ${pal.accent}; color: ${pal.accentText}; border-radius: 18px; padding: 22px 30px; font-weight: 800; font-size: 27px; }
</style></head>
<body>
  <div class="brand-row">
    <div class="brand-pill"><div class="logo-box">&#9654;</div><span>GamesToPlay</span></div>
    <div class="domain-tag">gamestoplay.online</div>
  </div>
  <div class="center-stack">
    <div class="badges">${badges.map((b, i) => `<span class="badge ${i === 0 ? 'primary' : ''}">${escapeHtml(b)}</span>`).join('')}</div>
    <div class="game-kicker">${escapeHtml(game.name)}</div>
    <h1 class="headline">${escapeHtml(brief.headline)}</h1>
    <div class="artwork-stage"><img src="${artworkDataUri}" alt="${escapeHtml(game.name)} promotional artwork" /></div>
    <p class="supporting">${escapeHtml(brief.supportingText)}</p>
  </div>
  <div class="cta-bar"><span>${escapeHtml(ctaText)}</span><span>&#8594;</span></div>
</body></html>`;
  }

  return `<!doctype html>
<html>
<head><meta charset="utf-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: ${width}px; height: ${height}px; overflow: hidden;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    background: radial-gradient(circle at 85% 15%, ${pal.secondary}28 0%, transparent 45%),
                radial-gradient(circle at 15% 85%, ${pal.accent}24 0%, transparent 45%),
                ${pal.bg};
    color: #F8FAFC;
    display: flex; flex-direction: column; justify-content: space-between;
    padding: 50px 52px; position: relative;
  }
  .brand-row { display: flex; align-items: center; justify-content: space-between; }
  .brand-pill { display: flex; align-items: center; gap: 12px; font-weight: 800; font-size: 28px; }
  .logo-box { width: 46px; height: 46px; border-radius: 12px; background: ${pal.surface}; border: 2px solid ${pal.accent}; display: flex; align-items: center; justify-content: center; color: ${pal.accent}; font-size: 22px; }
  .domain-tag { font-family: ui-monospace, Menlo, monospace; font-size: 20px; font-weight: 700; color: ${pal.accent}; background: ${pal.surface}; border: 1px solid ${pal.accent}55; padding: 8px 18px; border-radius: 999px; }
  .center-stack { display: flex; flex-direction: column; gap: 18px; flex: 1; justify-content: center; margin: 16px 0; }
  .center-stack > * { flex-shrink: 0; }
  .badges { display: flex; flex-wrap: wrap; gap: 10px; }
  .badge { font-size: 16px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; padding: 7px 14px; border-radius: 9px; background: ${pal.surface}; border: 1px solid #334155; color: #CBD5E1; }
  .badge.primary { background: ${pal.accent}22; border-color: ${pal.accent}; color: ${pal.accent}; }
  .game-kicker { font-size: 20px; font-weight: 800; color: ${pal.secondary}; text-transform: uppercase; letter-spacing: 0.08em; }
  .headline { font-size: 50px; line-height: 1.2; font-weight: 800; letter-spacing: -0.03em; color: #FFFFFF; }
  .supporting { font-size: 23px; line-height: 1.4; color: #CBD5E1; }
  .artwork-stage { background: ${pal.surface}; border: 2px solid ${pal.accent}48; border-radius: 26px; padding: 12px; height: 475px; box-shadow: 0 26px 52px rgba(0,0,0,0.48); overflow: hidden; }
  .artwork-stage img { width: 100%; height: 100%; object-fit: cover; border-radius: 18px; display: block; }
  .cta-bar { display: flex; align-items: center; justify-content: space-between; background: ${pal.accent}; color: ${pal.accentText}; border-radius: 18px; padding: 20px 28px; font-weight: 800; font-size: 26px; }
</style></head>
<body>
  <div class="brand-row">
    <div class="brand-pill"><div class="logo-box">&#9654;</div><span>GamesToPlay</span></div>
    <div class="domain-tag">gamestoplay.online</div>
  </div>
  <div class="center-stack">
    <div class="badges">${badges.map((b, i) => `<span class="badge ${i === 0 ? 'primary' : ''}">${escapeHtml(b)}</span>`).join('')}</div>
    <div class="game-kicker">${escapeHtml(game.name)}</div>
    <h1 class="headline">${escapeHtml(brief.headline)}</h1>
    <div class="artwork-stage"><img src="${artworkDataUri}" alt="${escapeHtml(game.name)} promotional artwork" /></div>
    <p class="supporting">${escapeHtml(brief.supportingText)}</p>
  </div>
  <div class="cta-bar"><span>${escapeHtml(ctaText)}</span><span>&#8594;</span></div>
</body></html>`;
}

/**
 * Generates final branded promotional PNGs using native Cloudflare Workers AI artwork,
 * validates via DOM/PNG QA + optional free multimodal vision review, and saves raw AI artwork.
 */
export async function generateCreatives({
  tasks,
  outputDir,
  cloudflareAiClient = null,
  openRouterClient = null,
  historyEntries = [],
}) {
  fs.mkdirSync(outputDir, { recursive: true });
  const rawDir = path.join(path.dirname(outputDir), 'raw-artwork');
  fs.mkdirSync(rawDir, { recursive: true });

  const renderer = new HeadlessRenderer();
  await renderer.start();

  const artworkCache = new Map();
  const failedArtwork = new Map();
  const creatives = [];
  const skippedCaptures = [];

  try {
    for (let i = 0; i < tasks.length; i++) {
      const { game, platform, content, brief } = tasks[i];

      if (failedArtwork.has(game.id)) {
        skippedCaptures.push({ platform, gameId: game.id, reason: failedArtwork.get(game.id) });
        continue;
      }

      let artwork = artworkCache.get(game.id);
      if (!artwork) {
        if (!cloudflareAiClient) {
          const reason = 'Cloudflare Workers AI client missing (raw screenshots & SVG fallbacks disabled)';
          failedArtwork.set(game.id, reason);
          skippedCaptures.push({ platform, gameId: game.id, reason });
          continue;
        }
        try {
          const cfRes = await cloudflareAiClient.generateArtwork({
            prompt: brief.imagePrompt,
            steps: 4,
          });
          const rawFilename = `${game.slug}_flux-1-schnell.${cfRes.ext}`;
          const rawPath = path.join(rawDir, rawFilename);
          fs.writeFileSync(rawPath, cfRes.buffer);

          artwork = {
            dataUri: `data:${cfRes.mime};base64,${cfRes.buffer.toString('base64')}`,
            model: cfRes.model,
            neuronsEstimated: cfRes.neuronsEstimated,
            rawPath: path.relative(process.cwd(), rawPath).replace(/\\/g, '/'),
            bytes: cfRes.bytes,
          };
          artworkCache.set(game.id, artwork);
        } catch (err) {
          const reason = err instanceof Error ? err.message : String(err);
          failedArtwork.set(game.id, reason);
          skippedCaptures.push({ platform, gameId: game.id, reason });
          continue;
        }
      }

      const template = selectRotatedTemplate({ platform, historyEntries, stepIndex: i });
      const html = buildNativePlatformHtml({
        game,
        platform,
        brief,
        artworkDataUri: artwork.dataUri,
      });
      const dims = PLATFORM_DIMENSIONS[platform];
      const { pngBuffer, domMetrics } = await renderer.renderAndValidateHtml(html, dims.width, dims.height, game.name);

      const creativeId = `${content.campaignId}_${brief.marketingConcept}_${template.id}`;
      const qa = validateCreativeQa({
        pngBuffer,
        expectedDimensions: dims,
        domMetrics,
        game,
        platform,
        brief,
        captionText: content.text,
        destinationUrl: content.destinationUrl,
        creativeId,
        historyEntries,
      });

      if (!qa.passed) {
        skippedCaptures.push({
          platform,
          gameId: game.id,
          creativeId,
          reason: `QA_REJECTED: ${qa.failures.join(', ')}`,
        });
        continue;
      }

      let visionReview = { reviewed: false, reason: 'not_configured' };
      if (openRouterClient && platform === 'instagram') {
        visionReview = await openRouterClient.reviewImageWithFreeVision({
          pngBuffer,
          gameName: game.name,
          headline: brief.headline,
        });
        if (visionReview.reviewed && visionReview.approved === false) {
          skippedCaptures.push({
            platform,
            gameId: game.id,
            creativeId,
            reason: `VISION_QA_REJECTED: ${(visionReview.issues || []).join('; ')}`,
          });
          continue;
        }
      }

      const filename = `${creativeId}.png`;
      const filePath = path.join(outputDir, filename);
      fs.writeFileSync(filePath, pngBuffer);

      creatives.push({
        platform,
        gameId: game.id,
        creativeId,
        templateId: template.id,
        concept: brief.marketingConcept,
        aiSource: brief.source,
        textModelUsed: brief.modelUsed,
        imageModelUsed: artwork.model,
        neuronsEstimated: artwork.neuronsEstimated,
        rawArtworkPath: artwork.rawPath,
        filename,
        filePath,
        width: dims.width,
        height: dims.height,
        bytes: pngBuffer.length,
        qa,
        visionReview,
        buffer: pngBuffer,
      });
    }
  } finally {
    await renderer.stop();
  }

  return { creatives, skippedCaptures };
}
