import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BufferClient, BufferApiError } from './buffer-client.mjs';
import { discoverPlayableGames, selectGameForCampaign } from './game-discovery.mjs';
import { generateCampaignContent, pickContentTypeForDate } from './captions.mjs';
import { generateCreatives, PLATFORM_DIMENSIONS } from './creative-generator.mjs';
import {
  clearSavedPinterestBoard,
  getSavedPinterestBoard,
  isDuplicateCampaign,
  loadMarketingHistory,
  recordMarketingEntry,
  saveMarketingHistory,
  setSavedPinterestBoard,
} from './state.mjs';

const TARGET_PLATFORMS = (process.env.TARGET_PLATFORMS || 'instagram,facebook,pinterest')
  .split(',')
  .map((s) => s.trim().toLowerCase())
  .filter((s) => s === 'instagram' || s === 'facebook' || s === 'pinterest');

const DRY_RUN = (process.env.DRY_RUN ?? 'true').toLowerCase() !== 'false';
const OFFLINE_PREVIEW_MODE = (process.env.OFFLINE_PREVIEW_MODE ?? 'false').toLowerCase() === 'true';
const RECURRING_ENABLED = (process.env.MARKETING_RECURRING_ENABLED ?? 'false').toLowerCase() === 'true';
const CONTROLLED_TEST_MODE = (process.env.CONTROLLED_TEST_MODE ?? 'false').toLowerCase() === 'true';
const CONTROLLED_TEST_APPROVED = (process.env.CONTROLLED_TEST_APPROVED ?? 'false').toLowerCase() === 'true';
const ALLOW_PINTEREST_BOARD_CREATION = (process.env.ALLOW_PINTEREST_BOARD_CREATION ?? 'false').toLowerCase() === 'true';
const CAPTURE_BASE_URL = process.env.MARKETING_CAPTURE_BASE_URL || 'https://gamestoplay.online';
const STATE_DIR = path.resolve(process.env.MARKETING_STATE_DIR || '.marketing-state');
const OUTPUT_DIR = path.resolve(process.env.MARKETING_OUTPUT_DIR || 'artifacts/marketing');
const HISTORY_PATH = path.join(STATE_DIR, 'history.json');

const ROLLING_QUEUE_TARGET = 5;

function matchChannel(channels, platform) {
  return channels.find((c) => (c.service || '').toLowerCase().includes(platform)) || null;
}

function appendStepSummary(markdown) {
  const summaryPath = process.env.GITHUB_STEP_SUMMARY;
  if (summaryPath) {
    fs.appendFileSync(summaryPath, `${markdown}\n`, 'utf8');
  }
}

export function resolveExecutionMode({
  dryRun = DRY_RUN,
  offlinePreview = OFFLINE_PREVIEW_MODE,
  recurringEnabled = RECURRING_ENABLED,
  controlledTestMode = CONTROLLED_TEST_MODE,
  controlledTestApproved = CONTROLLED_TEST_APPROVED,
} = {}) {
  if (offlinePreview) {
    return { mode: 'OFFLINE_LOCAL_PREVIEW', canPublishLive: false, requireBufferValidation: false };
  }
  if (dryRun) {
    return { mode: 'DRY_RUN', canPublishLive: false, requireBufferValidation: true };
  }
  if (controlledTestMode) {
    if (!controlledTestApproved) {
      throw new Error('Controlled live test requires CONTROLLED_TEST_APPROVED=true (separate from recurring automation).');
    }
    return { mode: 'LIVE_CONTROLLED_TEST', canPublishLive: true, requireBufferValidation: true };
  }
  if (!recurringEnabled) {
    return { mode: 'DRY_RUN_RECURRING_DISABLED', canPublishLive: false, requireBufferValidation: true };
  }
  return { mode: 'LIVE_AUTOMATION', canPublishLive: true, requireBufferValidation: true };
}

async function main() {
  const now = new Date();
  const contentType = pickContentTypeForDate(now);
  const { mode, canPublishLive, requireBufferValidation } = resolveExecutionMode();

  // 1. Discover and validate playable games
  const discovery = await discoverPlayableGames();
  if (discovery.verifiedCount === 0) {
    throw new Error('No verified playable games found in registry/sitemap');
  }

  // 2. Load persistent duplicate-prevention history (strictly refuse to silently reset)
  const history = loadMarketingHistory(HISTORY_PATH, { requireExisting: canPublishLive });

  // 3. Buffer API discovery & validation
  const apiKey = process.env.BUFFER_API_KEY || '';
  let buffer = null;
  let organization = null;
  const channelState = {};
  const apiErrors = [];
  let pinterestStatus = {
    enabled: TARGET_PLATFORMS.includes('pinterest'),
    ok: !TARGET_PLATFORMS.includes('pinterest'),
    boardServiceId: getSavedPinterestBoard(history)?.boardServiceId || null,
    boardName: getSavedPinterestBoard(history)?.name || null,
    source: getSavedPinterestBoard(history) ? 'saved' : 'none',
    error: null,
  };

  if (requireBufferValidation) {
    if (!apiKey.trim()) {
      throw new Error('BUFFER_API_KEY is required when OFFLINE_PREVIEW_MODE is false');
    }
    buffer = new BufferClient(apiKey);
    const orgs = await buffer.getOrganizations();
    organization = orgs[0] || null;
    if (!organization) {
      throw new Error('No Buffer organizations returned for BUFFER_API_KEY');
    }

    const channels = await buffer.getChannels(organization.id);
    for (const platform of TARGET_PLATFORMS) {
      const ch = matchChannel(channels, platform);
      if (!ch) {
        if (platform === 'pinterest') {
          pinterestStatus = {
            ...pinterestStatus,
            ok: false,
            error: `Connected pinterest channel not found in Buffer organization "${organization.name}"`,
          };
          apiErrors.push(`Pinterest isolated failure: ${pinterestStatus.error}`);
          continue;
        }
        throw new Error(`Connected ${platform} channel not found in Buffer organization "${organization.name}"`);
      }

      if (platform === 'pinterest') {
        try {
          const capacity = await buffer.getQueueCapacity(organization.id, ch.id);
          const resolved = await buffer.resolvePinterestBoard({
            channelId: ch.id,
            savedBoard: getSavedPinterestBoard(history),
            allowCreate: ALLOW_PINTEREST_BOARD_CREATION,
            canMutate: canPublishLive,
          });
          setSavedPinterestBoard(history, resolved.board, ch.id);
          if (canPublishLive || resolved.source === 'created') {
            saveMarketingHistory(HISTORY_PATH, history);
          }
          pinterestStatus = {
            enabled: true,
            ok: true,
            boardServiceId: resolved.board.serviceId,
            boardName: resolved.board.name,
            source: resolved.source,
            error: null,
          };
          channelState[platform] = { channel: ch, capacity, boards: resolved.boards, resolvedBoard: resolved.board };
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          pinterestStatus = {
            ...pinterestStatus,
            ok: false,
            error: msg,
          };
          apiErrors.push(`Pinterest isolated failure (Instagram/Facebook unaffected): ${msg}`);
        }
        continue;
      }

      const capacity = await buffer.getQueueCapacity(organization.id, ch.id);
      channelState[platform] = { channel: ch, capacity, boards: [] };
    }
  } else {
    apiErrors.push('Offline local preview mode enabled; Buffer API credential/channel checks skipped.');
  }

  // 4. Select un-repeated games & build campaign payloads per platform
  const tasks = [];
  const duplicatesSkipped = [];
  const sameRunGames = new Set();

  for (const platform of TARGET_PLATFORMS) {
    if (platform === 'pinterest' && requireBufferValidation && !pinterestStatus.ok) {
      continue;
    }
    const chInfo = channelState[platform];
    if (chInfo && chInfo.capacity.remaining <= 0) {
      apiErrors.push(`${platform} queue is full (${chInfo.capacity.scheduledCount}/${chInfo.capacity.limit}); skipping.`);
      continue;
    }
    if (chInfo && !CONTROLLED_TEST_MODE && chInfo.capacity.scheduledCount >= ROLLING_QUEUE_TARGET) {
      apiErrors.push(`${platform} already has ${chInfo.capacity.scheduledCount} queued posts (target ${ROLLING_QUEUE_TARGET}); skipping.`);
      continue;
    }

    const game = selectGameForCampaign({
      games: discovery.games,
      platform,
      contentType,
      historyEntries: history.entries,
      excludeGameIds: sameRunGames,
    });
    sameRunGames.add(game.id);

    const content = generateCampaignContent({
      game,
      platform,
      contentType,
      date: now,
      pinterestBoards: chInfo?.resolvedBoard ? [chInfo.resolvedBoard] : chInfo?.boards || [],
    });

    if (
      isDuplicateCampaign({
        history,
        gameId: game.id,
        platform,
        captionHash: content.captionHash,
      })
    ) {
      duplicatesSkipped.push({ platform, gameId: game.id, captionHash: content.captionHash });
      continue;
    }

    tasks.push({ game, platform, content });
  }

  // 5. Capture verified gameplay screenshots & render rotated platform creatives
  const creativesDir = path.join(OUTPUT_DIR, 'creatives');
  const { creatives, skippedCaptures } = tasks.length > 0
    ? await generateCreatives({
        tasks,
        outputDir: creativesDir,
        captureBaseUrl: CAPTURE_BASE_URL,
        historyEntries: history.entries,
      })
    : { creatives: [], skippedCaptures: [] };
  const creativeByPlatform = new Map(creatives.map((c) => [c.platform, c]));

  // 6. Dry-run preview OR live Buffer upload + scheduling (persisting after each post)
  const scheduledPosts = [];
  const failedPosts = [];

  for (const task of tasks) {
    const { game, platform, content } = task;
    const creative = creativeByPlatform.get(platform);
    if (!creative) {
      failedPosts.push({ platform, gameId: game.id, error: 'Skipped due to failed gameplay screenshot validation' });
      continue;
    }

    const chInfo = channelState[platform];

    if (!canPublishLive) {
      scheduledPosts.push({
        platform,
        gameId: game.id,
        gameName: game.name,
        creativeId: creative.creativeId,
        templateId: creative.templateId,
        dimensions: PLATFORM_DIMENSIONS[platform],
        destinationUrl: content.destinationUrl,
        captionPreview: content.text,
        pinTitle: content.pinTitle || null,
        boardName: content.boardName || null,
        status: 'dry_run',
      });
      continue;
    }

    try {
      const upload = await buffer.uploadImageViaTus({
        buffer: creative.buffer,
        filename: creative.filename,
        mimeType: 'image/png',
        organizationId: organization.id,
      });

      const metadata = {};
      if (platform === 'instagram') {
        metadata.instagram = { type: 'post' };
      } else if (platform === 'facebook') {
        metadata.facebook = { type: 'post' };
      } else if (platform === 'pinterest') {
        metadata.pinterest = {
          boardServiceId: content.boardServiceId,
          title: content.pinTitle,
          url: content.destinationUrl,
        };
      }

      let post;
      try {
        post = await buffer.createPost({
          channelId: chInfo.channel.id,
          text: content.text,
          assets: [{ image: { id: upload.assetId } }],
          metadata,
          mode: 'addToQueue',
        });
      } catch (postErr) {
        // Self-recover if a saved Pinterest board became invalid/deleted
        if (
          platform === 'pinterest' &&
          postErr instanceof BufferApiError &&
          postErr.code === 'MUTATION_ERROR' &&
          /board/i.test(postErr.message)
        ) {
          clearSavedPinterestBoard(history);
          const refreshed = await buffer.resolvePinterestBoard({
            channelId: chInfo.channel.id,
            savedBoard: null,
            allowCreate: ALLOW_PINTEREST_BOARD_CREATION,
            canMutate: true,
          });
          setSavedPinterestBoard(history, refreshed.board, chInfo.channel.id);
          saveMarketingHistory(HISTORY_PATH, history);
          metadata.pinterest.boardServiceId = refreshed.board.serviceId;
          pinterestStatus = {
            enabled: true,
            ok: true,
            boardServiceId: refreshed.board.serviceId,
            boardName: refreshed.board.name,
            source: refreshed.source,
            error: null,
          };
          post = await buffer.createPost({
            channelId: chInfo.channel.id,
            text: content.text,
            assets: [{ image: { id: upload.assetId } }],
            metadata,
            mode: 'addToQueue',
          });
        } else {
          throw postErr;
        }
      }

      recordMarketingEntry(history, {
        gameId: game.id,
        platform,
        creativeId: creative.creativeId,
        captionHash: content.captionHash,
        utmContent: content.campaignId,
        scheduledDate: post.dueAt || now.toISOString(),
        bufferPostId: post.id,
        status: 'scheduled',
      });
      saveMarketingHistory(HISTORY_PATH, history);

      scheduledPosts.push({
        platform,
        gameId: game.id,
        gameName: game.name,
        bufferPostId: post.id,
        dueAt: post.dueAt || null,
        creativeId: creative.creativeId,
        status: 'scheduled',
      });
    } catch (err) {
      if (err instanceof BufferApiError && err.ambiguous && chInfo) {
        const reconciled = await buffer
          .reconcileRecentPost(organization.id, chInfo.channel.id, {
            campaignId: content.campaignId,
            captionText: content.text,
          })
          .catch(() => null);

        if (reconciled) {
          recordMarketingEntry(history, {
            gameId: game.id,
            platform,
            creativeId: creative.creativeId,
            captionHash: content.captionHash,
            utmContent: content.campaignId,
            scheduledDate: reconciled.dueAt || now.toISOString(),
            bufferPostId: reconciled.id,
            status: 'scheduled',
          });
          saveMarketingHistory(HISTORY_PATH, history);

          scheduledPosts.push({
            platform,
            gameId: game.id,
            gameName: game.name,
            bufferPostId: reconciled.id,
            dueAt: reconciled.dueAt || null,
            status: 'reconciled_scheduled',
          });
          continue;
        }
      }

      const message = err instanceof Error ? err.message : String(err);
      if (platform === 'pinterest') {
        pinterestStatus = { ...pinterestStatus, ok: false, error: message };
      }
      recordMarketingEntry(history, {
        gameId: game.id,
        platform,
        creativeId: creative.creativeId,
        captionHash: content.captionHash,
        utmContent: content.campaignId,
        scheduledDate: now.toISOString(),
        bufferPostId: null,
        status: err instanceof BufferApiError && err.ambiguous ? 'ambiguous' : 'failed',
      });
      saveMarketingHistory(HISTORY_PATH, history);
      failedPosts.push({ platform, gameId: game.id, error: message });
    }
  }

  // 7. Write report & GitHub Actions Summary
  const report = {
    timestamp: now.toISOString(),
    mode,
    dryRun: DRY_RUN,
    offlinePreview: OFFLINE_PREVIEW_MODE,
    recurringEnabled: RECURRING_ENABLED,
    controlledTestMode: CONTROLLED_TEST_MODE,
    contentType,
    verifiedGamesCount: discovery.verifiedCount,
    skippedInvalidGames: discovery.skipped,
    skippedCaptures,
    pinterestStatus,
    connectedChannels: Object.fromEntries(
      Object.entries(channelState).map(([p, s]) => [
        p,
        {
          id: s.channel.id,
          name: s.channel.name,
          scheduledCount: s.capacity.scheduledCount,
          remainingQueueCapacity: s.capacity.remaining,
          boardsCount: s.boards.length,
        },
      ])
    ),
    generatedCreatives: creatives.map((c) => ({
      platform: c.platform,
      gameId: c.gameId,
      creativeId: c.creativeId,
      templateId: c.templateId,
      dimensions: `${c.width}x${c.height}`,
      bytes: c.bytes,
      filePath: path.relative(process.cwd(), c.filePath).replace(/\\/g, '/'),
    })),
    scheduledPosts,
    failedPosts,
    duplicatesSkipped,
    apiErrors,
  };

  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  fs.writeFileSync(path.join(OUTPUT_DIR, 'run-report.json'), JSON.stringify(report, null, 2), 'utf8');

  const mdLines = [
    `## GamesToPlay Organic Marketing Run (${report.mode})`,
    `- **Timestamp:** ${report.timestamp}`,
    `- **Content Theme:** \`${contentType}\``,
    `- **Verified Playable Games:** ${discovery.verifiedCount}/${discovery.totalPublished}`,
    `- **Generated Creatives:** ${creatives.length}`,
    `- **Skipped Captures:** ${skippedCaptures.length}`,
    `- **Scheduled / Dry-Run Posts:** ${scheduledPosts.length}`,
    `- **Failed Posts:** ${failedPosts.length}`,
    `- **Duplicates Prevented:** ${duplicatesSkipped.length}`,
    '',
    '### Platform Previews & Queue Status',
    ...scheduledPosts.map(
      (p) =>
        `- **${p.platform.toUpperCase()}** — *${p.gameName}* (\`${p.status}\`${p.bufferPostId ? `, post \`${p.bufferPostId}\`` : ''})`
    ),
    '',
    '### Pinterest Board Status',
    pinterestStatus.ok
      ? `- Board: **${pinterestStatus.boardName || 'N/A'}** (\`${pinterestStatus.boardServiceId || 'none'}\`, source: \`${pinterestStatus.source}\`)`
      : `- Pinterest isolated error: ${pinterestStatus.error}`,
    ...(skippedCaptures.length > 0
      ? ['', '### Skipped Captures', ...skippedCaptures.map((s) => `- ${s.platform} (${s.gameId}): ${s.reason}`)]
      : []),
    ...(apiErrors.length > 0 ? ['', '### Notices / API Errors', ...apiErrors.map((e) => `- ${e}`)] : []),
    ...(failedPosts.length > 0 ? ['', '### Failed Posts', ...failedPosts.map((f) => `- ${f.platform} (${f.gameId}): ${f.error}`)] : []),
  ];
  const md = mdLines.join('\n');
  fs.writeFileSync(path.join(OUTPUT_DIR, 'run-report.md'), md, 'utf8');
  appendStepSummary(md);

  console.log(JSON.stringify(report, null, 2));
  // Isolate Pinterest failures so Instagram & Facebook can continue independently;
  // only fail the exit code if non-Pinterest channels failed or zero posts succeeded when live.
  const nonPinterestFailed = failedPosts.some((f) => f.platform !== 'pinterest');
  if (canPublishLive && (nonPinterestFailed || (scheduledPosts.length === 0 && failedPosts.length > 0))) {
    process.exitCode = 1;
  }
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isDirectRun) {
  main().catch((err) => {
    console.error('Marketing automation failed:', err?.message || err);
    process.exit(1);
  });
}
