import fs from 'node:fs';
import path from 'node:path';

/**
 * Free IndexNow URL Submission CLI for GamesToPlay (₹0 cost).
 *
 * IndexNow notifies Bing, Microsoft Copilot, DuckDuckGo, Seznam, Naver, and Yandex
 * in real time when canonical URLs are published or updated (which also accelerates
 * discovery for AI assistants grounded on the Bing search index).
 *
 * Usage:
 *   1. Generate a 32-char hex/alphanumeric key and save it as `public/<KEY>.txt`
 *      containing ONLY `<KEY>`.
 *   2. Set `INDEXNOW_KEY=<KEY>` in your local shell or CI environment.
 *   3. Dry run (default): `npm run seo:indexnow`
 *   4. Live submission:   `npm run seo:indexnow -- --submit`
 */

const ROOT = process.cwd();
const SITE_URL = (process.env.VITE_SITE_URL || 'https://gamestoplay.online').replace(/\/+$/, '');
const KEY = (process.env.INDEXNOW_KEY || '').trim();
const DO_SUBMIT = process.argv.includes('--submit');
const ENDPOINT = 'https://api.indexnow.org/indexnow';

const sitemapPath = path.join(ROOT, 'public', 'sitemap.xml');
if (!fs.existsSync(sitemapPath)) {
  console.error('Missing public/sitemap.xml. Run `npm run build` first.');
  process.exit(1);
}

const xml = fs.readFileSync(sitemapPath, 'utf8');
const urlList = [...xml.matchAll(/<loc>(https?:\/\/[^<]+)<\/loc>/g)].map((m) => m[1].trim());

if (urlList.length === 0) {
  console.error('No <loc> URLs found in public/sitemap.xml.');
  process.exit(1);
}

const host = new URL(SITE_URL).host;

if (!KEY) {
  console.log('[IndexNow Dry-Run] INDEXNOW_KEY is not set.');
  console.log(`Found ${urlList.length} canonical URLs ready for ${host}.`);
  console.log('To submit live:');
  console.log('  1. Create public/<YOUR_KEY>.txt containing strictly <YOUR_KEY>');
  console.log('  2. Deploy so https://' + host + '/<YOUR_KEY>.txt returns 200 OK');
  console.log('  3. Run: INDEXNOW_KEY=<YOUR_KEY> npm run seo:indexnow -- --submit');
  process.exit(0);
}

if (!/^[a-zA-Z0-9-]{8,128}$/.test(KEY)) {
  console.error('Invalid INDEXNOW_KEY format. Expected 8-128 characters matching [a-zA-Z0-9-].');
  process.exit(1);
}

const keyFilePath = path.join(ROOT, 'public', `${KEY}.txt`);
if (!fs.existsSync(keyFilePath)) {
  console.error(`Key verification file missing: public/${KEY}.txt`);
  console.error(`Create public/${KEY}.txt containing only "${KEY}" and deploy before submitting.`);
  process.exit(1);
}

const keyFileContent = fs.readFileSync(keyFilePath, 'utf8').trim();
if (keyFileContent !== KEY) {
  console.error(`Mismatch: public/${KEY}.txt contents must equal INDEXNOW_KEY exactly.`);
  process.exit(1);
}

const payload = {
  host,
  key: KEY,
  keyLocation: `${SITE_URL}/${KEY}.txt`,
  urlList,
};

if (!DO_SUBMIT) {
  console.log('[IndexNow Dry-Run] Verification passed. Ready to submit payload:');
  console.log(`  Endpoint:    ${ENDPOINT}`);
  console.log(`  Host:        ${payload.host}`);
  console.log(`  KeyLocation: ${payload.keyLocation}`);
  console.log(`  URLs:        ${payload.urlList.length}`);
  console.log('Pass --submit to send this batch live.');
  process.exit(0);
}

const res = await fetch(ENDPOINT, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify(payload),
});

if (res.ok || res.status === 202) {
  console.log(`IndexNow submission accepted (HTTP ${res.status}): ${urlList.length} URLs submitted for ${host}.`);
} else {
  const body = await res.text().catch(() => '');
  console.error(`IndexNow submission failed (HTTP ${res.status}): ${body}`);
  process.exit(1);
}
