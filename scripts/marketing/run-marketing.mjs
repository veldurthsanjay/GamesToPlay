import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BufferClient, BufferApiError } from './buffer-client.mjs';
import { discoverPlayableGames, selectGameForCampaign } from './game-discovery.mjs';
import { generateCampaignContent, pickContentTypeForDate } from './captions.mjs';
import { generateCreatives, PLATFORM_DIMENSIONS } from './creative-generator.mjs';
import { OpenRouterClient } from './openrouter-client.mjs';
import { CloudflareAiClient } from './cloudflare-ai-client.mjs';
import { createGameCreativeBrief, reviewCampaignQualityWithAi } from './ai-creative-director.mjs';
import { CircuitBreakerRegistry } from './resilience.mjs';
import {
  clearSavedPinterestBoard,
  dequeueApprovedCampaign,
  getSavedPinterestBoard,
  isDuplicateCampaign,
  loadMarketingHistory,
  recordMarketingEntry,
  saveMarketingHistory,
  setSavedPinterestBoard,
} from './state.mjs';

function parseBool(val, defaultVal = false) {
  if (val === undefined || val === null || String(val).trim() === '') return defaultVal;
  const s = String(val).trim().toLowerCase();
  if (s === 'true' || s === '1' || s === 'yes') return true;
  if (s === 'false' || s === '0' || s === 'no') return false;
  return defaultVal;
}

const EVENT_NAME = (process.env.GITHUB_EVENT_NAME || '').trim();
const RAW_PLATFORMS = process.env.INPUT_PLATFORMS || process.env.TARGET_PLATFORMS || 'instagram,facebook,pinterest';
const TARGET_PLATFORMS = RAW_PLATFORMS
  .split(',')
  .map((s) => s.trim().toLowerCase())
  .filter((s) => s === 'instagram' || s === 'facebook' || s === 'pinterest');

const OFFLINE_PREVIEW_MODE = parseBool(process.env.OFFLINE_PREVIEW_MODE, false);
const PUBLISHING_ENABLED = parseBool(process.env.MARKETING_PUBLISHING_ENABLED, false);
const RECURRING_ENABLED = parseBool(process.env.MARKETING_RECURRING_ENABLED, false);
const CONTROLLED_TEST_APPROVED = parseBool(
  process.env.MARKETING_CONTROLLED_TEST_APPROVED ?? process.env.CONTROLLED_TEST_APPROVED,
  false
);
const CONTROLLED_TEST_MODE = parseBool(
  EVENT_NAME === 'workflow_dispatch'
    ? process.env.INPUT_CONTROLLED_TEST
    : (process.env.INPUT_CONTROLLED_TEST || process.env.CONTROLLED_TEST_MODE),
  false
);
const DRY_RUN = parseBool(
  EVENT_NAME === 'workflow_dispatch'
    ? process.env.INPUT_DRY_RUN
    : EVENT_NAME === 'schedule'
      ? !RECURRING_ENABLED
      : (process.env.INPUT_DRY_RUN ?? process.env.DRY_RUN),
  true
);
const ALLOW_PINTEREST_BOARD_CREATION = parseBool(
  EVENT_NAME === 'workflow_dispatch'
    ? (process.env.INPUT_ALLOW_BOARD_CREATION || process.env.ALLOW_PINTEREST_BOARD_CREATION)
    : process.env.ALLOW_PINTEREST_BOARD_CREATION,
  false
);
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

export class ExecutionBlockedError extends Error {
  constructor(message, context) {
    super(message);
    this.name = 'ExecutionBlockedError';
    this.context = context;
  }
}

export function buildPlatformPostMetadata({ platform, content }) {
  if (platform === 'instagram') {
    return {
      instagram: {
        type: 'post',
        shouldShareToFeed: true,
      },
    };
  }
  if (platform === 'facebook') {
    return {
      facebook: {
        type: 'post',
      },
    };
  }
  if (platform === 'pinterest') {
    return {
      pinterest: {
        boardServiceId: content.boardServiceId,
        title: content.pinTitle,
        url: content.destinationUrl,
      },
    };
  }
  return {};
}

export function resolveExecutionMode({
  eventName = EVENT_NAME,
  dryRun = DRY_RUN,
  offlinePreview = OFFLINE_PREVIEW_MODE,
  publishingEnabled = PUBLISHING_ENABLED,
  recurringEnabled = RECURRING_ENABLED,
  controlledTestMode = CONTROLLED_TEST_MODE,
  controlledTestApproved = CONTROLLED_TEST_APPROVED,
} = {}) {
  const requestedInputs = {
    eventName: eventName || 'manual',
    dryRun: Boolean(dryRun),
    publishingEnabled: Boolean(publishingEnabled),
    controlledTest: Boolean(controlledTestMode),
    approved: Boolean(controlledTestApproved),
    recurringEnabled: Boolean(recurringEnabled),
    offlinePreview: Boolean(offlinePreview),
  };

  if (offlinePreview) {
    return {
      mode: 'OFFLINE_LOCAL_PREVIEW',
      canPublishLive: false,
      requireBufferValidation: false,
      requestedInputs,
      blockReason: null,
    };
  }

  if (dryRun || !publishingEnabled) {
    const modeName = eventName === 'schedule' && !recurringEnabled ? 'DRY_RUN_RECURRING_DISABLED' : 'DRY_RUN';
    if (!dryRun && !publishingEnabled && eventName === 'workflow_dispatch') {
      const reason =
        'Blocked live publishing: MARKETING_PUBLISHING_ENABLED is not "true". Set repository variable MARKETING_PUBLISHING_ENABLED=true after approving creative previews.';
      throw new ExecutionBlockedError(reason, { mode: 'BLOCKED_PUBLISHING_DISABLED', requestedInputs, blockReason: reason });
    }
    return {
      mode: modeName,
      canPublishLive: false,
      requireBufferValidation: true,
      requestedInputs,
      blockReason: null,
    };
  }

  if (controlledTestMode) {
    if (!controlledTestApproved) {
      const reason =
        'Blocked controlled live publishing: MARKETING_CONTROLLED_TEST_APPROVED is not "true". Set repository variable MARKETING_CONTROLLED_TEST_APPROVED=true to approve controlled test publishing.';
      throw new ExecutionBlockedError(reason, { mode: 'BLOCKED_UNAPPROVED_CONTROLLED_TEST', requestedInputs, blockReason: reason });
    }
    return {
      mode: 'LIVE_CONTROLLED_TEST',
      canPublishLive: true,
      requireBufferValidation: true,
      requestedInputs,
      blockReason: null,
    };
  }

  if (!recurringEnabled) {
    const reason =
      'Blocked live recurring publishing: MARKETING_RECURRING_ENABLED is not "true". Set repository variable MARKETING_RECURRING_ENABLED=true to enable recurring publishing, or enable controlled_test=true with MARKETING_CONTROLLED_TEST_APPROVED=true.';
    throw new ExecutionBlockedError(reason, { mode: 'BLOCKED_RECURRING_DISABLED', requestedInputs, blockReason: reason });
  }

  return {
    mode: 'LIVE_AUTOMATION',
    canPublishLive: true,
    requireBufferValidation: true,
    requestedInputs,
    blockReason: null,
  };
}

async function main() {
  const now = new Date();
  const contentType = pickContentTypeForDate(now);
  const { mode, canPublishLive, requireBufferValidation, requestedInputs } = resolveExecutionMode();

  console.log(
    'Execution context:',
    JSON.stringify({
      requestedInputs,
      resolvedMode: mode,
      canPublishLive,
      requireBufferValidation,
      allowPinterestBoardCreation: ALLOW_PINTEREST_BOARD_CREATION,
      targetPlatforms: TARGET_PLATFORMS,
    })
  );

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
    buffer = new BufferClient(apiKey, { publishingEnabled: canPublishLive && PUBLISHING_ENABLED });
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

  const breakers = new CircuitBreakerRegistry(history.circuitBreakers || {});
  const openRouterKey = (process.env.OPENROUTER_API_KEY || '').trim();
  const openRouterClient = openRouterKey
    ? new OpenRouterClient(openRouterKey, { dailyBudget: 15, usageState: history.aiUsage || null })
    : null;

  const cfToken = (process.env.CLOUDFLARE_API_TOKEN || '').trim();
  const cfAccountId = (process.env.CLOUDFLARE_ACCOUNT_ID || '').trim();
  const cloudflareAiClient =
    cfToken && cfAccountId
      ? new CloudflareAiClient({
          apiToken: cfToken,
          accountId: cfAccountId,
          usageState: history.cfAiUsage || null,
          circuitBreakers: breakers,
        })
      : null;

  const queuedFallbacks = [];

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

    let brief;
    try {
      brief = await createGameCreativeBrief({
        game,
        contentType,
        date: now,
        cloudflareAiClient,
        openRouterClient,
        conceptIndex: tasks.length,
        pinterestBoards: chInfo?.resolvedBoard ? [chInfo.resolvedBoard] : chInfo?.boards || [],
      });
      const qaReview = await reviewCampaignQualityWithAi({ cloudflareAiClient, game, brief });
      if (!qaReview.approved) {
        throw new Error(`AI Quality Gate rejected ${game.id}: ${(qaReview.issues || []).join('; ')}`);
      }
      brief.aiQualityReview = qaReview;
    } catch (aiErr) {
      const msg = aiErr instanceof Error ? aiErr.message : String(aiErr);
      // If AI fails, check rolling approved queue before skipping (never publish low-quality fallback)
      const approvedItem = canPublishLive ? dequeueApprovedCampaign(history, platform) : null;
      if (approvedItem) {
        queuedFallbacks.push(approvedItem);
        apiErrors.push(`AI unavailable for ${platform}; using pre-approved queued campaign ${approvedItem.creativeId}.`);
      } else {
        apiErrors.push(`AI Creative Director skipped ${game.id} (${platform}): ${msg}`);
      }
      continue;
    }

    const content = generateCampaignContent({
      game,
      platform,
      contentType,
      date: now,
      pinterestBoards: chInfo?.resolvedBoard ? [chInfo.resolvedBoard] : chInfo?.boards || [],
    });
    content.text = brief.captions[platform] || content.text;
    content.headline = brief.headline || content.headline;
    content.cta = brief.cta || content.cta;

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

    tasks.push({ game, platform, content, brief });
  }

  history.circuitBreakers = breakers.exportState();
  if (openRouterClient) history.aiUsage = openRouterClient.usage;
  if (cloudflareAiClient) history.cfAiUsage = cloudflareAiClient.usage;
  if (canPublishLive && (openRouterClient || cloudflareAiClient)) {
    saveMarketingHistory(HISTORY_PATH, history);
  }

  // 5. Render V2 AI-directed Cloudflare FLUX.1 Schnell creatives & validate via automated QA
  const creativesDir = path.join(OUTPUT_DIR, 'creatives');
  const { creatives, skippedCaptures } = tasks.length > 0
    ? await generateCreatives({
        tasks,
        outputDir: creativesDir,
        cloudflareAiClient,
        openRouterClient,
        historyEntries: history.entries,
      })
    : { creatives: [], skippedCaptures: [] };

  // Independent Cloudflare Workers AI diagnostic if OpenRouter failed before generating any tasks
  let independentCloudflareProbe = null;
  if (tasks.length === 0 && cloudflareAiClient && !OFFLINE_PREVIEW_MODE) {
    try {
      const probe = await cloudflareAiClient.generateArtwork({
        prompt: 'Vibrant neon arcade puzzle arena with glowing geometric blocks, dark midnight background, crisp 3D render, no text',
        steps: 4,
      });
      const probePath = path.join(OUTPUT_DIR, 'raw-artwork', `diagnostic_probe.${probe.ext}`);
      fs.mkdirSync(path.dirname(probePath), { recursive: true });
      fs.writeFileSync(probePath, probe.buffer);
      independentCloudflareProbe = {
        ok: true,
        model: probe.model,
        status: probe.status,
        durationMs: probe.durationMs,
        neuronsEstimated: probe.neuronsEstimated,
        bytes: probe.bytes,
      };
    } catch (cfErr) {
      independentCloudflareProbe = {
        ok: false,
        error: cfErr instanceof Error ? cfErr.message : String(cfErr),
      };
    }
  }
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

      const metadata = buildPlatformPostMetadata({ platform, content });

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
    requestedInputs,
    dryRun: DRY_RUN,
    offlinePreview: OFFLINE_PREVIEW_MODE,
    recurringEnabled: RECURRING_ENABLED,
    controlledTestMode: CONTROLLED_TEST_MODE,
    controlledTestApproved: CONTROLLED_TEST_APPROVED,
    contentType,
    verifiedGamesCount: discovery.verifiedCount,
    skippedInvalidGames: discovery.skipped,
    skippedCaptures,
    pinterestStatus,
    aiDiagnostics: {
      openRouter: openRouterClient
        ? {
            requestCount: openRouterClient.usage.requestCount,
            modelsUsed: openRouterClient.usage.modelsUsed,
            reportedCostUsd: openRouterClient.usage.totalCost,
            requests: openRouterClient.usage.requests,
            failedRequests: openRouterClient.failedRequests,
          }
        : null,
      cloudflareWorkersAi: cloudflareAiClient
        ? {
            model: cloudflareAiClient.usage.model,
            imagesGenerated: cloudflareAiClient.usage.imagesGenerated,
            neuronsUsed: cloudflareAiClient.usage.neuronsUsed,
            requests: cloudflareAiClient.usage.requests,
            independentProbe: independentCloudflareProbe,
          }
        : null,
    },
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
  // Fail workflow if zero creatives were generated when platforms were targeted
  // (unless every platform was intentionally skipped due to full queue / duplicate cooldown).
  const allSkippedByPolicy = duplicatesSkipped.length >= TARGET_PLATFORMS.length || apiErrors.every((e) => /queue is full|already has \d+ queued posts/i.test(e));
  if (!OFFLINE_PREVIEW_MODE && creatives.length === 0 && !allSkippedByPolicy) {
    process.exitCode = 1;
  }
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
    if (err instanceof ExecutionBlockedError) {
      console.error('Publishing blocked:', err.message);
      console.error('Execution context:', JSON.stringify(err.context));
      appendStepSummary(`## GamesToPlay Organic Marketing Run (BLOCKED)\n- **Reason:** ${err.message}\n- **Requested Inputs:** \`${JSON.stringify(err.context.requestedInputs)}\``);
    } else {
      console.error('Marketing automation failed:', err?.message || err);
    }
    process.exit(1);
  });
}
