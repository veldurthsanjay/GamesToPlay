import fs from 'node:fs';
import path from 'node:path';
import { BufferClient } from './buffer-client.mjs';
import { loadMarketingHistory } from './state.mjs';

const STATE_DIR = path.resolve(process.env.MARKETING_STATE_DIR || '.marketing-state');
const OUTPUT_DIR = path.resolve(process.env.MARKETING_OUTPUT_DIR || 'artifacts/marketing');
const HISTORY_PATH = path.join(STATE_DIR, 'history.json');

async function main() {
  const history = loadMarketingHistory(HISTORY_PATH);
  const cutoffMs = Date.now() - 7 * 86_400_000;
  const weeklyEntries = history.entries.filter((e) => Date.parse(e.createdAt || 0) >= cutoffMs);

  const byPlatform = { instagram: 0, facebook: 0, pinterest: 0 };
  for (const e of weeklyEntries) {
    if (e.status === 'scheduled' || e.status === 'published') {
      byPlatform[e.platform] = (byPlatform[e.platform] || 0) + 1;
    }
  }

  let bufferSnapshot = [];
  const apiKey = process.env.BUFFER_API_KEY || '';
  if (apiKey.trim()) {
    try {
      const client = new BufferClient(apiKey);
      const orgs = await client.getOrganizations();
      if (orgs[0]) {
        const channels = await client.getChannels(orgs[0].id);
        for (const ch of channels) {
          const cap = await client.getQueueCapacity(orgs[0].id, ch.id);
          const sent = await client.getChannelPosts(orgs[0].id, ch.id, ['sent'], 15);
          bufferSnapshot.push({
            service: ch.service,
            name: ch.name,
            queued: cap.scheduledCount,
            remainingCapacity: cap.remaining,
            recentSentCount: sent.length,
          });
        }
      }
    } catch (err) {
      bufferSnapshot.push({ error: err instanceof Error ? err.message : String(err) });
    }
  }

  const lines = [
    '# GamesToPlay Weekly Organic Marketing Report',
    `Generated: ${new Date().toISOString()}`,
    '',
    '## 1. Publishing Summary (Last 7 Days — Local State)',
    `- Instagram scheduled/published: ${byPlatform.instagram}`,
    `- Facebook scheduled/published: ${byPlatform.facebook}`,
    `- Pinterest scheduled/published: ${byPlatform.pinterest}`,
    `- Total lifetime logged entries: ${history.entries.length}`,
    '',
    '## 2. Buffer Channel Queue & Sent Snapshot',
    ...(bufferSnapshot.length > 0
      ? bufferSnapshot.map((s) =>
          s.error
            ? `- Buffer API notice: ${s.error}`
            : `- **${s.service}** (${s.name}): ${s.queued} queued (${s.remainingCapacity} free-plan slots left), ${s.recentSentCount} recent sent posts`
        )
      : ['- Buffer API snapshot unavailable (BUFFER_API_KEY not provided in this run).']),
    '',
    '## 3. Website Visitor Attribution (GA4)',
    '- Social impressions/clicks are tracked inside Buffer/native platform insights.',
    '- Actual website visitors, `game_start`, `game_complete`, and returning players from these posts are tracked in Google Analytics 4 under `utm_medium=organic_social` and `utm_campaign=gamestoplay_organic`.',
    '- *Note: Automated workflow does not read private GA4 Data API metrics without explicit OAuth/Service Account credentials.*',
  ];

  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  const md = lines.join('\n');
  fs.writeFileSync(path.join(OUTPUT_DIR, 'weekly-report.md'), md, 'utf8');
  if (process.env.GITHUB_STEP_SUMMARY) {
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${md}\n`, 'utf8');
  }
  console.log(md);
}

main().catch((err) => {
  console.error('Weekly report failed:', err?.message || err);
  process.exit(1);
});
