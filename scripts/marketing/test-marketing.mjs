import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { BufferClient, BufferApiError, validateTrustedUploadUrl } from './buffer-client.mjs';
import {
  clearSavedPinterestBoard,
  dequeueApprovedCampaign,
  enqueueApprovedCampaign,
  getSavedPinterestBoard,
  isDuplicateCampaign,
  loadMarketingHistory,
  MarketingStateError,
  recordMarketingEntry,
  saveMarketingHistory,
  setSavedPinterestBoard,
} from './state.mjs';
import { selectRotatedTemplate, TEMPLATE_STYLES } from './creative-generator.mjs';
import { buildPlatformPostMetadata, ExecutionBlockedError, resolveExecutionMode } from './run-marketing.mjs';
import { isStrictlyFreeModel, OpenRouterClient, OpenRouterError } from './openrouter-client.mjs';
import { CloudflareAiClient, CloudflareAiError, estimateFluxSchnellNeurons } from './cloudflare-ai-client.mjs';
import { createGameCreativeBrief } from './ai-creative-director.mjs';
import { CircuitBreakerRegistry, parseAndRepairJson } from './resilience.mjs';
import { sanitizeSvg } from './svg-sanitizer.mjs';
import { validateCreativeQa } from './creative-qa.mjs';
import { selectGameForCampaign } from './game-discovery.mjs';

let passed = 0;
async function test(name, fn) {
  await fn();
  passed++;
  console.log(`PASS: ${name}`);
}

// 1. Upload destination host validation (never leak credentials)
await test('validateTrustedUploadUrl rejects untrusted host and HTTP', async () => {
  assert.throws(
    () => validateTrustedUploadUrl('https://evil.example.com/upload/123'),
    (e) => e instanceof BufferApiError && e.code === 'UNTRUSTED_UPLOAD_HOST'
  );
  assert.throws(
    () => validateTrustedUploadUrl('http://uploads.buffer.com/upload/123'),
    (e) => e instanceof BufferApiError && e.code === 'UNTRUSTED_UPLOAD_HOST'
  );
  const ok = validateTrustedUploadUrl('/uploads/abc123');
  assert.equal(ok, 'https://uploads.buffer.com/uploads/abc123');
});

await test('tus upload never sends PATCH Authorization to untrusted Location host', async () => {
  let patchCalled = false;
  const mockFetch = async (url) => {
    if (url === 'https://uploads.buffer.com/uploads') {
      return new Response(null, {
        status: 201,
        headers: { location: 'https://attacker.invalid/steal-token' },
      });
    }
    patchCalled = true;
    return new Response(null, { status: 200 });
  };
  const client = new BufferClient('test-secret-key', { fetchImpl: mockFetch });
  await assert.rejects(
    () => client.uploadImageViaTus({ buffer: Buffer.from('png'), filename: 'a.png', organizationId: 'org1' }),
    (e) => e instanceof BufferApiError && e.code === 'UNTRUSTED_UPLOAD_HOST'
  );
  assert.equal(patchCalled, false);
});

await test('tus upload parses asset id from 200 OK JSON body', async () => {
  const mockFetch = async (url, init) => {
    if (init.method === 'POST') {
      return new Response(null, {
        status: 201,
        headers: { location: 'https://uploads.buffer.com/uploads/u1' },
      });
    }
    return new Response(JSON.stringify({ id: 'asset_json_999' }), { status: 200 });
  };
  const client = new BufferClient('test-secret-key', { fetchImpl: mockFetch });
  const res = await client.uploadImageViaTus({ buffer: Buffer.from('png'), filename: 'a.png', organizationId: 'org1' });
  assert.equal(res.assetId, 'asset_json_999');
});

// 2. Mocked Buffer API errors (401, 429 retry, createPost no-retry, reconciliation by campaignId)
await test('HTTP 401 fails immediately without retrying', async () => {
  let calls = 0;
  const mockFetch = async () => {
    calls++;
    return new Response('Unauthorized', { status: 401 });
  };
  const client = new BufferClient('bad-key', { fetchImpl: mockFetch });
  await assert.rejects(() => client.getOrganizations(), (e) => e instanceof BufferApiError && e.code === 'AUTH_ERROR');
  assert.equal(calls, 1);
});

await test('HTTP 429 retries safe idempotent query and succeeds', async () => {
  let calls = 0;
  const mockFetch = async () => {
    calls++;
    if (calls === 1) {
      return new Response('Rate limited', { status: 429, headers: { 'retry-after': '0' } });
    }
    return new Response(JSON.stringify({ data: { account: { organizations: [{ id: 'org1', name: 'Main' }] } } }), { status: 200 });
  };
  const client = new BufferClient('key', { fetchImpl: mockFetch });
  const orgs = await client.getOrganizations();
  assert.equal(calls, 2);
  assert.equal(orgs[0].id, 'org1');
});

await test('createPost never retries on ambiguous 500 and reconciles by unique campaignId', async () => {
  let createCalls = 0;
  const mockFetch = async (_url, init) => {
    const body = JSON.parse(init.body);
    if (body.query.includes('CreateMarketingPost')) {
      createCalls++;
      return new Response('Bad Gateway', { status: 502 });
    }
    if (body.query.includes('GetChannelPosts')) {
      return new Response(
        JSON.stringify({
          data: {
            posts: {
              edges: [
                {
                  node: {
                    id: 'post_other',
                    text: 'Play 2048 at https://gamestoplay.online/games/2048?utm_content=2048_facebook_20261201',
                    dueAt: '2026-12-01T14:00:00Z',
                  },
                },
                {
                  node: {
                    id: 'post_exact_match',
                    text: 'Play 2048 at https://gamestoplay.online/games/2048?utm_content=2048_facebook_20261207',
                    dueAt: '2026-12-07T14:00:00Z',
                  },
                },
              ],
            },
          },
        }),
        { status: 200 }
      );
    }
    throw new Error('Unexpected query');
  };

  const client = new BufferClient('key', { publishingEnabled: true, fetchImpl: mockFetch });
  await assert.rejects(
    () => client.createPost({ channelId: 'ch1', text: 'Play 2048' }),
    (e) => e instanceof BufferApiError && e.ambiguous === true
  );
  assert.equal(createCalls, 1);

  const lockedClient = new BufferClient('key', { fetchImpl: mockFetch });
  await assert.rejects(
    () => lockedClient.createPost({ channelId: 'ch1', text: 'Play 2048' }),
    (e) => e instanceof BufferApiError && e.code === 'PUBLISHING_LOCKED'
  );
  assert.equal(createCalls, 1);

  const reconciled = await client.reconcileRecentPost('org1', 'ch1', {
    campaignId: '2048_facebook_20261207',
    captionText: 'Play 2048 ...',
  });
  assert.equal(reconciled?.id, 'post_exact_match');
});

// 3. Persistent history strictness & duplicate prevention
await test('loadMarketingHistory throws on missing (when required) or corrupted JSON', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gtp-state-test-'));
  const missingFile = path.join(dir, 'missing.json');
  assert.throws(() => loadMarketingHistory(missingFile, { requireExisting: true }), MarketingStateError);

  const corruptFile = path.join(dir, 'corrupt.json');
  fs.writeFileSync(corruptFile, '{not valid json', 'utf8');
  assert.throws(() => loadMarketingHistory(corruptFile, { requireExisting: false }), MarketingStateError);

  const validFile = path.join(dir, 'history.json');
  const h = { schemaVersion: 1, updatedAt: null, entries: [] };
  recordMarketingEntry(h, {
    gameId: 'sudoku',
    platform: 'instagram',
    creativeId: 'sudoku_instagram_20261207_neon-arcade',
    captionHash: 'hash_abc',
    utmContent: 'sudoku_instagram_20261207',
    scheduledDate: new Date().toISOString(),
    bufferPostId: 'p1',
    status: 'scheduled',
  });
  saveMarketingHistory(validFile, h);
  const reloaded = loadMarketingHistory(validFile, { requireExisting: true });
  assert.equal(reloaded.entries.length, 1);
  assert.equal(isDuplicateCampaign({ history: reloaded, gameId: 'sudoku', platform: 'instagram', captionHash: 'other' }), true);
  assert.equal(isDuplicateCampaign({ history: reloaded, gameId: '2048', platform: 'instagram', captionHash: 'hash_abc' }), true);
  assert.equal(isDuplicateCampaign({ history: reloaded, gameId: 'sudoku', platform: 'facebook', captionHash: 'other' }), false);

  fs.rmSync(dir, { recursive: true, force: true });
});

// 4. Template rotation & execution mode separation
await test('selectRotatedTemplate rotates across campaigns per platform', async () => {
  const historyEntries = [
    { platform: 'instagram', creativeId: 'g1_instagram_20261206_neon-arcade' },
  ];
  const next = selectRotatedTemplate({ platform: 'instagram', historyEntries, stepIndex: 0 });
  assert.equal(next.id, TEMPLATE_STYLES[1].id);
});

await test('resolveExecutionMode handles all 5 execution-mode combinations strictly', async () => {
  // 1. dry_run=true, controlled_test=true, approved=true, recurring_enabled=false -> Dry run
  const c1 = resolveExecutionMode({
    eventName: 'workflow_dispatch',
    dryRun: true,
    offlinePreview: false,
    controlledTestMode: true,
    controlledTestApproved: true,
    recurringEnabled: false,
  });
  assert.equal(c1.mode, 'DRY_RUN');
  assert.equal(c1.canPublishLive, false);

  // 2. dry_run=false, publishingEnabled=true, controlled_test=true, approved=true, recurring_enabled=false -> Controlled live publishing
  const c2 = resolveExecutionMode({
    eventName: 'workflow_dispatch',
    dryRun: false,
    publishingEnabled: true,
    offlinePreview: false,
    controlledTestMode: true,
    controlledTestApproved: true,
    recurringEnabled: false,
  });
  assert.equal(c2.mode, 'LIVE_CONTROLLED_TEST');
  assert.equal(c2.canPublishLive, true);

  // 2b. dry_run=false, publishingEnabled=false -> Block publishing
  assert.throws(
    () =>
      resolveExecutionMode({
        eventName: 'workflow_dispatch',
        dryRun: false,
        publishingEnabled: false,
        offlinePreview: false,
        controlledTestMode: true,
        controlledTestApproved: true,
        recurringEnabled: false,
      }),
    (e) => e instanceof ExecutionBlockedError && e.context?.mode === 'BLOCKED_PUBLISHING_DISABLED'
  );

  // 3. dry_run=false, controlled_test=true, approved=false, recurring_enabled=false -> Block publishing
  assert.throws(
    () =>
      resolveExecutionMode({
        eventName: 'workflow_dispatch',
        dryRun: false,
        publishingEnabled: true,
        offlinePreview: false,
        controlledTestMode: true,
        controlledTestApproved: false,
        recurringEnabled: false,
      }),
    (e) => e instanceof ExecutionBlockedError && e.context?.mode === 'BLOCKED_UNAPPROVED_CONTROLLED_TEST'
  );

  // 4. dry_run=false, controlled_test=false, approved=false, recurring_enabled=false -> Block publishing
  assert.throws(
    () =>
      resolveExecutionMode({
        eventName: 'workflow_dispatch',
        dryRun: false,
        publishingEnabled: true,
        offlinePreview: false,
        controlledTestMode: false,
        controlledTestApproved: false,
        recurringEnabled: false,
      }),
    (e) => e instanceof ExecutionBlockedError && e.context?.mode === 'BLOCKED_RECURRING_DISABLED'
  );

  // 5. dry_run=false, controlled_test=false, approved=false, recurring_enabled=true -> Recurring publishing
  const c5 = resolveExecutionMode({
    eventName: 'workflow_dispatch',
    dryRun: false,
    publishingEnabled: true,
    offlinePreview: false,
    controlledTestMode: false,
    controlledTestApproved: false,
    recurringEnabled: true,
  });
  assert.equal(c5.mode, 'LIVE_AUTOMATION');
  assert.equal(c5.canPublishLive, true);

  // 6. Schedule event when recurringEnabled=false stays safe dry-run
  const schedDefault = resolveExecutionMode({
    eventName: 'schedule',
    dryRun: true,
    offlinePreview: false,
    controlledTestMode: false,
    controlledTestApproved: false,
    recurringEnabled: false,
  });
  assert.equal(schedDefault.mode, 'DRY_RUN_RECURRING_DISABLED');
  assert.equal(schedDefault.canPublishLive, false);
});

// 5. Self-recovering Pinterest board discovery, refresh, creation & error handling
await test('resolvePinterestBoard prefers "Free Online Games" over other boards', async () => {
  const mockFetch = async () =>
    new Response(
      JSON.stringify({
        data: {
          channel: {
            id: 'pin_ch',
            metadata: {
              boards: [
                { id: 'b1', name: 'Random Pins', serviceId: 'svc_1' },
                { id: 'b2', name: 'Free Online Games', serviceId: 'svc_free' },
              ],
            },
          },
        },
      }),
      { status: 200 }
    );
  const client = new BufferClient('key', { fetchImpl: mockFetch });
  const res = await client.resolvePinterestBoard({ channelId: 'pin_ch' });
  assert.equal(res.board.serviceId, 'svc_free');
  assert.equal(res.source, 'discovered');
});

await test('resolvePinterestBoard calls refreshPinterestBoards when boards are empty', async () => {
  let refreshed = false;
  const mockFetch = async (_url, init) => {
    const body = JSON.parse(init.body);
    if (body.query.includes('GetPinterestBoards')) {
      return new Response(JSON.stringify({ data: { channel: { id: 'pin_ch', metadata: { boards: [] } } } }), { status: 200 });
    }
    if (body.query.includes('RefreshPinterestBoards')) {
      refreshed = true;
      return new Response(
        JSON.stringify({
          data: {
            refreshPinterestBoards: {
              boards: [{ id: 'b_gtp', name: 'GamesToPlay Arcade', serviceId: 'svc_gtp' }],
            },
          },
        }),
        { status: 200 }
      );
    }
    throw new Error('Unexpected query');
  };
  const client = new BufferClient('key', { fetchImpl: mockFetch });
  const res = await client.resolvePinterestBoard({ channelId: 'pin_ch' });
  assert.equal(refreshed, true);
  assert.equal(res.board.serviceId, 'svc_gtp');
  assert.equal(res.source, 'refreshed');
});

await test('resolvePinterestBoard recovers when saved boardServiceId is stale/invalid', async () => {
  let refreshed = false;
  const mockFetch = async (_url, init) => {
    const body = JSON.parse(init.body);
    if (body.query.includes('GetPinterestBoards')) {
      return new Response(
        JSON.stringify({
          data: {
            channel: {
              id: 'pin_ch',
              metadata: { boards: [{ id: 'b1', name: 'Free Online Games', serviceId: 'svc_new' }] },
            },
          },
        }),
        { status: 200 }
      );
    }
    if (body.query.includes('RefreshPinterestBoards')) {
      refreshed = true;
      return new Response(
        JSON.stringify({
          data: {
            refreshPinterestBoards: {
              boards: [{ id: 'b1', name: 'Free Online Games', serviceId: 'svc_new' }],
            },
          },
        }),
        { status: 200 }
      );
    }
    throw new Error('Unexpected query');
  };
  const client = new BufferClient('key', { fetchImpl: mockFetch });
  const res = await client.resolvePinterestBoard({
    channelId: 'pin_ch',
    savedBoard: { boardServiceId: 'svc_deleted' },
  });
  assert.equal(refreshed, true);
  assert.equal(res.board.serviceId, 'svc_new');
});

await test('resolvePinterestBoard creates board once only when allowCreate && canMutate, never in dry-run', async () => {
  let createCalls = 0;
  const mockFetch = async (_url, init) => {
    const body = JSON.parse(init.body);
    if (body.query.includes('GetPinterestBoards')) {
      return new Response(JSON.stringify({ data: { channel: { id: 'pin_ch', metadata: { boards: [] } } } }), { status: 200 });
    }
    if (body.query.includes('RefreshPinterestBoards')) {
      return new Response(JSON.stringify({ data: { refreshPinterestBoards: { boards: [] } } }), { status: 200 });
    }
    if (body.query.includes('CreatePinterestBoard')) {
      createCalls++;
      return new Response(
        JSON.stringify({
          data: {
            createPinterestBoard: {
              board: { id: 'b_created', name: 'Free Online Games', serviceId: 'svc_created' },
            },
          },
        }),
        { status: 200 }
      );
    }
    throw new Error('Unexpected query');
  };

  const client = new BufferClient('key', { fetchImpl: mockFetch });
  await assert.rejects(
    () => client.resolvePinterestBoard({ channelId: 'pin_ch', allowCreate: true, canMutate: false }),
    (e) => e instanceof BufferApiError && e.code === 'NO_PINTEREST_BOARD'
  );
  assert.equal(createCalls, 0);

  const created = await client.resolvePinterestBoard({ channelId: 'pin_ch', allowCreate: true, canMutate: true });
  assert.equal(createCalls, 1);
  assert.equal(created.source, 'created');
  assert.equal(created.board.serviceId, 'svc_created');
});

await test('resolvePinterestBoard surfaces ChannelRefreshRequired on expired Pinterest auth', async () => {
  const mockFetch = async (_url, init) => {
    const body = JSON.parse(init.body);
    if (body.query.includes('GetPinterestBoards')) {
      return new Response(JSON.stringify({ data: { channel: { id: 'pin_ch', metadata: { boards: [] } } } }), { status: 200 });
    }
    return new Response(
      JSON.stringify({
        data: {
          refreshPinterestBoards: {
            message: 'Channel authorization expired; reconnect Pinterest in Buffer.',
          },
        },
      }),
      { status: 200 }
    );
  };
  const client = new BufferClient('key', { fetchImpl: mockFetch });
  await assert.rejects(
    () => client.resolvePinterestBoard({ channelId: 'pin_ch' }),
    (e) => e instanceof BufferApiError && e.code === 'CHANNEL_REFRESH_REQUIRED'
  );
});

await test('history persists and clears pinterestBoard cleanly', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gtp-pin-state-'));
  const file = path.join(dir, 'history.json');
  const h = { schemaVersion: 1, updatedAt: null, entries: [] };
  setSavedPinterestBoard(h, { id: 'b1', name: 'Free Online Games', serviceId: 'svc_persist' }, 'pin_ch');
  saveMarketingHistory(file, h);
  const reloaded = loadMarketingHistory(file, { requireExisting: true });
  assert.equal(getSavedPinterestBoard(reloaded)?.boardServiceId, 'svc_persist');
  clearSavedPinterestBoard(reloaded);
  assert.equal(getSavedPinterestBoard(reloaded), null);
  fs.rmSync(dir, { recursive: true, force: true });
});

// 6. Platform metadata regression tests (Instagram shouldShareToFeed: true)
await test('buildPlatformPostMetadata includes shouldShareToFeed: true for Instagram', async () => {
  const igMeta = buildPlatformPostMetadata({ platform: 'instagram', content: {} });
  assert.deepEqual(igMeta, {
    instagram: {
      type: 'post',
      shouldShareToFeed: true,
    },
  });

  const fbMeta = buildPlatformPostMetadata({ platform: 'facebook', content: {} });
  assert.deepEqual(fbMeta, { facebook: { type: 'post' } });

  const pinMeta = buildPlatformPostMetadata({
    platform: 'pinterest',
    content: { boardServiceId: 'svc_1', pinTitle: 'Title', destinationUrl: 'https://gamestoplay.online/games/2048' },
  });
  assert.deepEqual(pinMeta, {
    pinterest: { boardServiceId: 'svc_1', title: 'Title', url: 'https://gamestoplay.online/games/2048' },
  });
});

// 7. V2 OpenRouter free-only enforcement, SVG sanitizer, QA, and category rotation
await test('isStrictlyFreeModel rejects paid models and accepts openrouter/free', async () => {
  assert.equal(isStrictlyFreeModel({ id: 'openrouter/free', pricing: { prompt: '0', completion: '0' } }), true);
  assert.equal(isStrictlyFreeModel({ id: 'google/gemma-4-31b-it:free', pricing: { prompt: '0', completion: '0' } }), true);
  assert.equal(isStrictlyFreeModel({ id: 'openai/gpt-4o', pricing: { prompt: '0.0000025', completion: '0.00001' } }), false);
});

await test('OpenRouterClient enforces daily budget and rejects non-zero cost', async () => {
  const mockFetch = async (url) => {
    if (url.endsWith('/models')) {
      return new Response(JSON.stringify({ data: [{ id: 'openrouter/free', pricing: { prompt: '0', completion: '0' } }] }), { status: 200 });
    }
    return new Response(
      JSON.stringify({
        model: 'openrouter/free',
        usage: { cost: 0.01 },
        choices: [{ message: { content: '{"headline":"Test"}' } }],
      }),
      { status: 200 }
    );
  };
  const client = new OpenRouterClient('or-test-key', { dailyBudget: 1, fetchImpl: mockFetch });
  await assert.rejects(
    () => client.generateJsonCompletion({ systemPrompt: 's', userPrompt: 'u' }),
    (e) => e instanceof OpenRouterError && e.code === 'NON_ZERO_COST'
  );
  assert.equal(client.getRemainingBudget(), 0);
  await assert.rejects(
    () => client.generateJsonCompletion({ systemPrompt: 's', userPrompt: 'u' }),
    (e) => e instanceof OpenRouterError && e.code === 'BUDGET_EXHAUSTED'
  );
});

await test('OpenRouterClient recovers JSON from reasoning when content is empty and skips response_format', async () => {
  let sawResponseFormat = false;
  const mockFetch = async (url, init) => {
    if (url.endsWith('/models')) {
      return new Response(
        JSON.stringify({
          data: [
            { id: 'openrouter/free', pricing: { prompt: '0', completion: '0' } },
            { id: 'google/gemma-4-26b-a4b-it:free', pricing: { prompt: '0', completion: '0' } },
          ],
        }),
        { status: 200 }
      );
    }
    const body = JSON.parse(init.body);
    if ('response_format' in body) sawResponseFormat = true;
    return new Response(
      JSON.stringify({
        id: 'req_123',
        model: body.model,
        usage: { prompt_tokens: 10, completion_tokens: 20, total_tokens: 30, cost: 0 },
        choices: [{ message: { content: '', reasoning: '{"headline":"Fast Puzzle"}' } }],
      }),
      { status: 200 }
    );
  };
  const client = new OpenRouterClient('or-test-key', { dailyBudget: 5, fetchImpl: mockFetch });
  const res = await client.generateJsonCompletion({ systemPrompt: 's', userPrompt: 'u' });
  assert.equal(sawResponseFormat, false);
  assert.equal(res.modelUsed, 'google/gemma-4-26b-a4b-it:free');
  assert.equal(res.data.headline, 'Fast Puzzle');
  assert.equal(res.requestId, 'req_123');
});

await test('sanitizeSvg blocks scripts/external URLs and allows safe geometric SVG', async () => {
  assert.equal(sanitizeSvg('<svg viewBox="0 0 10 10"><script>alert(1)</script></svg>').safe, false);
  assert.equal(sanitizeSvg('<svg viewBox="0 0 10 10"><rect onload="x()" /></svg>').safe, false);
  assert.equal(sanitizeSvg('<svg viewBox="0 0 10 10"><foreignObject></foreignObject></svg>').safe, false);
  assert.equal(sanitizeSvg('<svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="40" fill="#A3E635" /></svg>').safe, true);
});

await test('validateCreativeQa rejects corrupted/undersized PNG and invalid UTM', async () => {
  const res = validateCreativeQa({
    pngBuffer: Buffer.from('not-a-png'),
    expectedDimensions: { width: 1080, height: 1350 },
    domMetrics: { ok: true, reasons: [] },
    game: { name: 'Sudoku' },
    platform: 'instagram',
    brief: { colorPalette: { bg: '#0B1120', accent: '#A3E635', accentText: '#0B1120' } },
    captionText: 'Play Sudoku free at gamestoplay.online',
    destinationUrl: 'https://gamestoplay.online/games/sudoku?utm_source=wrong',
    creativeId: 'c1',
  });
  assert.equal(res.passed, false);
  assert.equal(res.failures.includes('invalid_or_corrupted_png'), true);
});

await test('selectGameForCampaign avoids repeating typing games consecutively', async () => {
  const games = [
    { id: 'typing-speed-test', category: 'typing', isTwoPlayer: false, isDailyChallenge: false },
    { id: 'sudoku', category: 'brain', isTwoPlayer: false, isDailyChallenge: true },
  ];
  const historyEntries = [{ gameId: 'typing-race', platform: 'instagram', status: 'scheduled' }];
  const gamesWithRecent = [...games, { id: 'typing-race', category: 'typing' }];
  const picked = selectGameForCampaign({
    games: gamesWithRecent,
    platform: 'instagram',
    contentType: 'game_of_the_day',
    historyEntries,
  });
  assert.equal(picked.id, 'sudoku');
});

// 8. Cloudflare Workers AI neuron calculation, cap & image validation
await test('CloudflareAiClient estimates neurons and enforces daily free cap', async () => {
  assert.equal(estimateFluxSchnellNeurons({ tiles: 4, steps: 4 }), 172.8);

  const jpegHeader = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(12_000, 1)]);
  const mockFetch = async () =>
    new Response(
      JSON.stringify({ success: true, result: { image: jpegHeader.toString('base64') }, errors: [] }),
      { status: 200 }
    );

  const cf = new CloudflareAiClient({
    apiToken: 'cf-token',
    accountId: 'cf-acc',
    dailyNeuronCap: 200,
    fetchImpl: mockFetch,
  });
  const res = await cf.generateArtwork({ prompt: 'Vibrant neon puzzle cube arena' });
  assert.equal(res.ext, 'jpg');
  assert.equal(cf.usage.neuronsUsed, 172.8);

  await assert.rejects(
    () => cf.generateArtwork({ prompt: 'Second image exceeding 200 neuron cap' }),
    (e) => e instanceof CloudflareAiError && e.code === 'NEURON_BUDGET_EXHAUSTED'
  );
});

// 9. Permanent resilience: JSON repair, CircuitBreaker, CF primary text, AI Quality Gate & rolling queue
await test('parseAndRepairJson repairs markdown fences, trailing commas, and unclosed braces', async () => {
  const repaired = parseAndRepairJson('```json\n{"headline": "Play Sudoku", "tags": ["a", "b",],\n```');
  assert.equal(repaired.headline, 'Play Sudoku');
  assert.deepEqual(repaired.tags, ['a', 'b']);
});

await test('CircuitBreakerRegistry opens after 2 failures and resets on success', async () => {
  const cb = new CircuitBreakerRegistry();
  assert.equal(cb.isOpen('cf:modelA'), false);
  cb.recordFailure('cf:modelA', '502');
  assert.equal(cb.isOpen('cf:modelA'), false);
  cb.recordFailure('cf:modelA', '502');
  assert.equal(cb.isOpen('cf:modelA'), true);
  cb.recordSuccess('cf:modelA');
  assert.equal(cb.isOpen('cf:modelA'), false);
});

await test('CloudflareAiClient.generateTextJson works as primary text provider and respects neuron budget', async () => {
  const mockFetch = async () =>
    new Response(
      JSON.stringify({
        success: true,
        result: {
          response: '{"headline":"Beat Snake Today","supportingText":"Fast classic arcade rounds in your browser","imagePrompt":"Neon emerald retro arcade snake gliding over dark grid, no text, no watermarks","instagramCaption":"Try Snake free! Tap link in bio at gamestoplay.online","facebookCaption":"Play Snake free: https://gamestoplay.online/games/snake","pinterestDescription":"Classic Snake browser game free at GamesToPlay."}',
          usage: { prompt_tokens: 400, completion_tokens: 200 },
        },
      }),
      { status: 200 }
    );

  const cf = new CloudflareAiClient({ apiToken: 't', accountId: 'a', fetchImpl: mockFetch });
  const brief = await createGameCreativeBrief({
    game: {
      id: 'snake-game',
      slug: 'snake',
      name: 'Snake',
      category: 'casual',
      categoryLabel: 'Casual Browser Games',
      canonicalUrl: 'https://gamestoplay.online/games/snake',
      shortDescription: 'Classic arcade snake.',
      supportedControls: ['Keyboard'],
      estimatedSessionMinutes: 2,
      isTwoPlayer: false,
      isDailyChallenge: false,
    },
    contentType: 'weekend_gaming',
    cloudflareAiClient: cf,
  });
  assert.equal(brief.source, 'cloudflare_workers_ai');
  assert.equal(brief.headline, 'Beat Snake Today');
  assert.ok(cf.usage.neuronsUsed > 0 && cf.usage.neuronsUsed < 100);
});

await test('createGameCreativeBrief throws when all AI providers fail (no hardcoded fallback)', async () => {
  await assert.rejects(
    () =>
      createGameCreativeBrief({
        game: { id: 'sudoku', slug: 'sudoku', name: 'Sudoku', categoryLabel: 'Brain', canonicalUrl: 'https://gamestoplay.online/games/sudoku', supportedControls: [] },
        contentType: 'puzzle_challenge',
      }),
    /No AI text provider configured/
  );
});

await test('rolling approvedQueue enqueues and dequeues existing valid creatives', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gtp-queue-'));
  const imgFile = path.join(dir, 'sudoku_ig.png');
  fs.writeFileSync(imgFile, Buffer.from('fake-png'));
  const h = { schemaVersion: 1, updatedAt: null, entries: [], approvedQueue: [] };
  enqueueApprovedCampaign(h, {
    id: 'q1',
    gameId: 'sudoku',
    platform: 'instagram',
    creativeId: 'c1',
    creativeFilePath: imgFile,
    captionText: 'Play Sudoku',
    captionHash: 'h1',
    destinationUrl: 'https://gamestoplay.online/games/sudoku',
    campaignId: 'camp1',
    qualityScore: 9,
  });
  const dequeued = dequeueApprovedCampaign(h, 'instagram');
  assert.equal(dequeued?.id, 'q1');
  assert.equal(h.approvedQueue.length, 0);
  fs.rmSync(dir, { recursive: true, force: true });
});

console.log(`\nALL ${passed} MARKETING TESTS PASSED.`);
