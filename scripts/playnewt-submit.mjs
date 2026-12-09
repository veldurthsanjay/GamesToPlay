import { readFileSync, writeFileSync, renameSync, appendFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { loadPlatformData } from './_load-data.mjs';

const historyPath = 'data/playnewt-submissions.json';
const site = 'https://gamestoplay.online';
const live = process.argv.includes('--live');
const limit = Number(process.env.PLAYNEWT_DAILY_LIMIT || '3');
if (!Number.isInteger(limit) || limit < 1 || limit > 3) throw Error('Daily limit must be 1–3.');
if (live && (process.env.PLAYNEWT_ENABLED !== 'true' || process.env.PLAYNEWT_PERSIST_GIT !== 'true')) {
  throw Error('Live execution requires the repository enable switch and persistent Git history.');
}

const { PUBLISHED_GAMES, getGamePath } = await loadPlatformData();
const journal = JSON.parse(readFileSync(historyPath, 'utf8'));
const registry = new Map(PUBLISHED_GAMES.map(game => [game.slug, game]));
const submitted = new Set(journal.history.filter(record => record.state !== 'rate-limited').map(record => record.slug));
const today = new Date().toISOString().slice(0, 10);
const attemptsToday = journal.history.filter(item => item.at.slice(0, 10) === today);
const remaining = attemptsToday.some(item => item.state === 'rate-limited') ? 0 : Math.max(0, limit - attemptsToday.length);
const candidates = journal.verified.filter(({ slug }) => !submitted.has(slug)).slice(0, remaining);
const notes = [];
const log = message => { notes.push(message); console.log(message); };

function save(message) {
  writeFileSync(historyPath + '.tmp', JSON.stringify(journal, null, 2) + '\n');
  renameSync(historyPath + '.tmp', historyPath);
  for (const args of [['add', '--', historyPath], ['commit', '-m', message], ['push', 'origin', 'HEAD']]) {
    execFileSync('git', args, { stdio: 'inherit' });
  }
}

try {
  log(`${live ? 'Live' : 'Dry run'}: ${registry.size} published games, ${candidates.length} new eligible candidates, ${remaining} local UTC quota slots.`);
  const slugs = new Set();
  const descriptions = new Set();
  for (const entry of journal.verified) {
    if (!registry.has(entry.slug) || slugs.has(entry.slug) || entry.note.trim().length < 40 || descriptions.has(entry.note.trim())) {
      throw Error('Each verified entry needs a distinct published game and a unique, specific description.');
    }
    slugs.add(entry.slug);
    descriptions.add(entry.note.trim());
  }
  for (const entry of candidates) {
    const game = registry.get(entry.slug);
    const payload = {
      url: site + getGamePath(game),
      name: game.name,
      relation: 'developer',
      note: entry.note + ' Please link to the original game without embedding.',
      allow_embed: false,
    };
    if (!live) { log(`Would submit ${game.name}: ${payload.url}`); continue; }

    // Reserve before sending so a crash or network timeout never triggers a blind retry.
    const record = { slug: entry.slug, at: new Date().toISOString(), state: 'attempt-unconfirmed' };
    journal.history.push(record);
    save(`chore(playnewt): reserve ${entry.slug}`);
    let response, result;
    try {
      response = await fetch('https://playnewt.com/api/submit', {
        method: 'POST', redirect: 'error', headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload), signal: AbortSignal.timeout(15000),
      });
      if (response.status !== 429) result = await response.json();
    } catch {
      log(`${game.name}: response unconfirmed; reconcile manually before retrying.`);
      process.exitCode = 1;
      break;
    }
    if (response.status === 429 || result?.error === 'limit') {
      record.state = 'rate-limited';
      save('chore(playnewt): record rate limit');
      log('PlayNewt rate limit reached. Stopped immediately.');
      break;
    }
    if (!response.ok || result?.ok !== true || !Number.isSafeInteger(result.id)) {
      log(`${game.name}: no confirmed receipt (HTTP ${response.status}); reconcile before retrying.`);
      process.exitCode = 1;
      break;
    }
    record.id = result.id;
    record.state = result.duplicate === true ? 'duplicate-existing' : 'pending';
    save(`chore(playnewt): record ${entry.slug} receipt`);
    log(`${game.name}: ${record.state}, submission #${record.id}.`);
  }
} finally {
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, notes.join('\n\n') + '\n');
}
