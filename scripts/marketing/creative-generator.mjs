import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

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

/**
 * Selects the next least-recently-used creative template for a platform
 * so creatives rotate across campaigns instead of repeating the same template.
 */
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
    this.tmpProfile = fs.mkdtempSync(path.join(os.tmpdir(), 'gtp-mkt-cdp-'));
    this.chrome = null;
    this.ws = null;
    this.nextId = 0;
    this.pending = new Map();
    this.lastDocStatus = null;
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
      } else if (msg.method === 'Network.responseReceived' && msg.params?.type === 'Document') {
        this.lastDocStatus = msg.params.response?.status ?? null;
      }
    });

    await this.send('Page.enable');
    await this.send('Runtime.enable');
    await this.send('Network.enable');
    await this.send('Emulation.setUserAgentOverride', {
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    });
  }

  send(method, params = {}) {
    const id = ++this.nextId;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async captureGenuineGameplayScreenshot(gameUrl) {
    this.lastDocStatus = null;
    await this.send('Emulation.setDeviceMetricsOverride', {
      width: 1280,
      height: 900,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await this.send('Page.navigate', { url: gameUrl });
    await sleep(2200);

    if (this.lastDocStatus !== null && this.lastDocStatus >= 400) {
      throw new Error(`Game URL returned HTTP ${this.lastDocStatus}: ${gameUrl}`);
    }

    // Dismiss consent banner if shown so screenshot cleanly captures the game stage
    await this.send('Runtime.evaluate', {
      expression: `(() => {
        const decline = Array.from(document.querySelectorAll('aside[aria-label="Analytics consent"] button')).find(b => /Decline/i.test(b.textContent));
        if (decline) decline.click();
      })()`,
    });
    await sleep(300);

    // Verify page loaded cleanly and an actual game-stage element is rendered
    const validation = await this.send('Runtime.evaluate', {
      expression: `(() => {
        if (document.readyState !== 'complete') return { ok: false, reason: 'document_not_complete' };
        if (/Game or Page Not Found|404/i.test(document.title || '') || document.body.innerText.includes('Game or Page Not Found')) {
          return { ok: false, reason: 'rendered_404_page' };
        }
        const stage = document.querySelector('#game-stage, [data-game-stage], main section');
        if (!stage) return { ok: false, reason: 'missing_game_stage_element' };
        stage.scrollIntoView({ block: 'center' });
        const r = stage.getBoundingClientRect();
        if (r.width < 200 || r.height < 150) {
          return { ok: false, reason: 'game_stage_too_small_' + Math.round(r.width) + 'x' + Math.round(r.height) };
        }
        return {
          ok: true,
          clip: {
            x: Math.max(0, Math.round(r.left)),
            y: Math.max(0, Math.round(r.top)),
            width: Math.min(1200, Math.round(r.width)),
            height: Math.min(720, Math.round(r.height)),
          },
        };
      })()`,
      returnByValue: true,
    });

    const val = validation?.result?.value;
    if (!val || !val.ok) {
      throw new Error(`Invalid gameplay capture for ${gameUrl}: ${val?.reason || 'unknown'}`);
    }

    await sleep(300);
    const shot = await this.send('Page.captureScreenshot', {
      format: 'png',
      clip: { ...val.clip, scale: 1 },
    });
    return Buffer.from(shot.data, 'base64');
  }

  async renderHtmlToPng(html, width, height) {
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
    await sleep(250);
    const shot = await this.send('Page.captureScreenshot', {
      format: 'png',
      clip: { x: 0, y: 0, width, height, scale: 1 },
    });
    return Buffer.from(shot.data, 'base64');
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

function buildCreativeHtml({ game, platform, content, screenshotBase64, template }) {
  const { width, height } = PLATFORM_DIMENSIONS[platform];
  const isLandscape = width > height;
  const ctaText = platform === 'instagram' ? 'Link in Bio · gamestoplay.online' : `${content.cta} · gamestoplay.online`;
  const badges = [game.categoryLabel, game.isTwoPlayer ? '2-Player' : null, 'No Sign-Up', 'Free']
    .filter(Boolean)
    .slice(0, 3);

  return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: ${width}px;
    height: ${height}px;
    overflow: hidden;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    background: radial-gradient(circle at 85% 15%, ${template.secondary}26 0%, transparent 45%),
                radial-gradient(circle at 15% 85%, ${template.accent}22 0%, transparent 45%),
                ${template.bg};
    color: #F8FAFC;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    padding: ${isLandscape ? '38px 46px' : '54px 52px'};
  }
  .brand-row { display: flex; align-items: center; justify-content: space-between; gap: 16px; }
  .brand-pill { display: inline-flex; align-items: center; gap: 12px; font-weight: 800; font-size: ${isLandscape ? '24px' : '28px'}; letter-spacing: -0.02em; }
  .logo-box { width: ${isLandscape ? '42px' : '48px'}; height: ${isLandscape ? '42px' : '48px'}; border-radius: 12px; background: #131C2E; border: 2px solid ${template.accent}; display: flex; align-items: center; justify-content: center; color: ${template.accent}; font-size: ${isLandscape ? '22px' : '24px'}; }
  .domain-tag { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: ${isLandscape ? '18px' : '20px'}; font-weight: 700; color: ${template.accent}; background: ${template.surface}; border: 1px solid ${template.accent}55; padding: 8px 16px; border-radius: 999px; }
  .main-grid { display: ${isLandscape ? 'grid' : 'flex'}; ${isLandscape ? 'grid-template-columns: 1.05fr 1fr; gap: 36px; align-items: center; flex: 1; margin: 18px 0;' : 'flex-direction: column; gap: 28px; flex: 1; justify-content: center;'} }
  .badges { display: flex; flex-wrap: wrap; gap: 10px; margin-bottom: ${isLandscape ? '14px' : '18px'}; }
  .badge { font-size: ${isLandscape ? '14px' : '18px'}; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; padding: 6px 14px; border-radius: 8px; background: ${template.surface}; border: 1px solid #334155; color: #CBD5E1; }
  .badge.primary { background: ${template.accent}22; border-color: ${template.accent}; color: ${template.accent}; }
  h1 { font-size: ${isLandscape ? '46px' : '62px'}; line-height: 1.08; font-weight: 800; letter-spacing: -0.03em; color: #FFFFFF; }
  .headline-sub { margin-top: ${isLandscape ? '14px' : '18px'}; font-size: ${isLandscape ? '21px' : '26px'}; line-height: 1.4; color: #CBD5E1; }
  .shot-frame { background: ${template.surface}; border: 2px solid #2D3F5E; border-radius: 22px; padding: ${isLandscape ? '12px' : '16px'}; box-shadow: 0 24px 48px rgba(0, 0, 0, 0.45); }
  .shot-frame img { width: 100%; height: ${isLandscape ? '320px' : height >= 1450 ? '560px' : '480px'}; object-fit: cover; object-position: center top; border-radius: 14px; display: block; background: #0B1120; }
  .cta-bar { display: flex; align-items: center; justify-content: space-between; gap: 16px; background: ${template.accent}; color: ${template.accentText}; border-radius: 16px; padding: ${isLandscape ? '14px 24px' : '20px 28px'}; font-weight: 800; font-size: ${isLandscape ? '22px' : '27px'}; }
</style>
</head>
<body>
  <div class="brand-row">
    <div class="brand-pill">
      <div class="logo-box">&#9654;</div>
      <span>GamesToPlay</span>
    </div>
    <div class="domain-tag">gamestoplay.online</div>
  </div>
  <div class="main-grid">
    <div class="copy-col">
      <div class="badges">
        ${badges.map((b, i) => `<span class="badge ${i === 0 ? 'primary' : ''}">${escapeHtml(b)}</span>`).join('')}
      </div>
      <h1>${escapeHtml(game.name)}</h1>
      <p class="headline-sub">${escapeHtml(content.headline)}</p>
    </div>
    <div class="shot-frame">
      <img src="data:image/png;base64,${screenshotBase64}" alt="${escapeHtml(game.name)} gameplay preview" />
    </div>
  </div>
  <div class="cta-bar">
    <span>${escapeHtml(ctaText)}</span>
    <span>&#8594;</span>
  </div>
</body>
</html>`;
}

/**
 * Generates promotional PNG creatives for the requested platform tasks using verified
 * genuine gameplay screenshots. Skips any game whose page or game stage fails validation.
 */
export async function generateCreatives({
  tasks,
  outputDir,
  captureBaseUrl = 'https://gamestoplay.online',
  historyEntries = [],
}) {
  fs.mkdirSync(outputDir, { recursive: true });
  const renderer = new HeadlessRenderer();
  await renderer.start();

  const screenshotCache = new Map();
  const failedCache = new Map();
  const creatives = [];
  const skippedCaptures = [];

  try {
    for (let i = 0; i < tasks.length; i++) {
      const { game, platform, content } = tasks[i];
      const targetUrl = `${captureBaseUrl.replace(/\/+$/, '')}${game.routePath}`;

      if (failedCache.has(game.id)) {
        skippedCaptures.push({ platform, gameId: game.id, reason: failedCache.get(game.id) });
        continue;
      }

      let shotBuf = screenshotCache.get(game.id);
      if (!shotBuf) {
        try {
          shotBuf = await renderer.captureGenuineGameplayScreenshot(targetUrl);
          screenshotCache.set(game.id, shotBuf);
        } catch (err) {
          const reason = err instanceof Error ? err.message : String(err);
          failedCache.set(game.id, reason);
          skippedCaptures.push({ platform, gameId: game.id, reason });
          continue;
        }
      }

      const template = selectRotatedTemplate({ platform, historyEntries, stepIndex: i });
      const html = buildCreativeHtml({
        game,
        platform,
        content,
        screenshotBase64: shotBuf.toString('base64'),
        template,
      });
      const { width, height } = PLATFORM_DIMENSIONS[platform];
      const pngBuffer = await renderer.renderHtmlToPng(html, width, height);

      const creativeId = `${content.campaignId}_${template.id}`;
      const filename = `${creativeId}.png`;
      const filePath = path.join(outputDir, filename);
      fs.writeFileSync(filePath, pngBuffer);

      creatives.push({
        platform,
        gameId: game.id,
        creativeId,
        templateId: template.id,
        filename,
        filePath,
        width,
        height,
        bytes: pngBuffer.length,
        buffer: pngBuffer,
      });
    }
  } finally {
    await renderer.stop();
  }

  return { creatives, skippedCaptures };
}
