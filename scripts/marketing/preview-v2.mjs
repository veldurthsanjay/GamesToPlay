import fs from 'node:fs';
import path from 'node:path';
import { discoverPlayableGames } from './game-discovery.mjs';
import { generateCampaignContent } from './captions.mjs';
import { OpenRouterClient } from './openrouter-client.mjs';
import { CloudflareAiClient } from './cloudflare-ai-client.mjs';
import { createGameCreativeBrief, reviewCampaignQualityWithAi } from './ai-creative-director.mjs';
import { generateCreatives } from './creative-generator.mjs';

// 3 diverse categories (no repeated typing games): Brain/Puzzle, Casual Arcade, Racing
const TARGET_CONCEPTS = [
  { gameId: 'sudoku', contentType: 'puzzle_challenge' },
  { gameId: 'snake-game', contentType: 'weekend_gaming' },
  { gameId: 'highway-racer', contentType: 'high_score_challenge' },
];

const PLATFORMS = ['instagram', 'facebook', 'pinterest'];
const OUTPUT_DIR = path.resolve(process.env.MARKETING_OUTPUT_DIR || 'artifacts/marketing/preview-final');

async function main() {
  const now = new Date();
  const discovery = await discoverPlayableGames();
  const gameById = new Map(discovery.games.map((g) => [g.id, g]));

  const cfToken = (process.env.CLOUDFLARE_API_TOKEN || '').trim();
  const cfAccountId = (process.env.CLOUDFLARE_ACCOUNT_ID || '').trim();
  const openRouterKey = (process.env.OPENROUTER_API_KEY || '').trim();

  if (!cfToken || !cfAccountId) {
    throw new Error('CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID are required for primary AI text & image generation.');
  }

  const cloudflareAi = new CloudflareAiClient({ apiToken: cfToken, accountId: cfAccountId });
  const openRouter = openRouterKey ? new OpenRouterClient(openRouterKey, { dailyBudget: 15 }) : null;

  // 1. Independent preflight API verification (Text + Image + optional Secondary Text)
  const preflight = {
    cloudflareText: null,
    cloudflareImage: null,
    openRouterSecondary: openRouter ? null : { skipped: true, reason: 'OPENROUTER_API_KEY not set' },
  };

  try {
    const tProbe = await cloudflareAi.generateTextJson({
      systemPrompt: 'Return valid JSON only: {"ok": true, "provider": "cloudflare"}',
      userPrompt: 'Ping',
      maxTokens: 60,
      temperature: 0,
    });
    preflight.cloudflareText = {
      ok: true,
      modelUsed: tProbe.modelUsed,
      status: tProbe.status,
      durationMs: tProbe.durationMs,
      neuronsEstimated: tProbe.neuronsEstimated,
    };
  } catch (err) {
    preflight.cloudflareText = { ok: false, error: err instanceof Error ? err.message : String(err) };
  }

  try {
    const iProbe = await cloudflareAi.generateArtwork({
      prompt: 'Minimalist dark neon geometric game controller emblem, crisp 3D render, no text',
      steps: 4,
    });
    preflight.cloudflareImage = {
      ok: true,
      model: iProbe.model,
      status: iProbe.status,
      durationMs: iProbe.durationMs,
      neuronsEstimated: iProbe.neuronsEstimated,
      bytes: iProbe.bytes,
    };
  } catch (err) {
    preflight.cloudflareImage = { ok: false, error: err instanceof Error ? err.message : String(err) };
  }

  if (openRouter) {
    try {
      const oProbe = await openRouter.generateJsonCompletion({
        systemPrompt: 'Return JSON only: {"ok": true}',
        userPrompt: 'Ping',
        maxTokens: 50,
        temperature: 0,
      });
      preflight.openRouterSecondary = {
        ok: true,
        modelUsed: oProbe.modelUsed,
        status: oProbe.status,
        durationMs: oProbe.durationMs,
        requestId: oProbe.requestId,
        cost: oProbe.cost,
      };
    } catch (err) {
      preflight.openRouterSecondary = { ok: false, error: err instanceof Error ? err.message : String(err) };
    }
  }

  // 2. Generate 3 complete 5-role AI campaigns
  const tasks = [];
  const briefs = [];

  for (let i = 0; i < TARGET_CONCEPTS.length; i++) {
    const { gameId, contentType } = TARGET_CONCEPTS[i];
    const game = gameById.get(gameId);
    if (!game) {
      throw new Error(`Target preview game "${gameId}" not found in verified playable registry`);
    }

    let brief = null;
    let aiError = null;
    try {
      brief = await createGameCreativeBrief({
        game,
        contentType,
        date: now,
        cloudflareAiClient: cloudflareAi,
        openRouterClient: openRouter,
        conceptIndex: i,
      });
      const qualityReview = await reviewCampaignQualityWithAi({ cloudflareAiClient: cloudflareAi, game, brief });
      if (!qualityReview.approved) {
        throw new Error(`AI Quality Gate rejected ${game.id}: ${(qualityReview.issues || []).join('; ')}`);
      }
      brief.aiQualityReview = qualityReview;
    } catch (err) {
      aiError = err instanceof Error ? err.message : String(err);
    }

    if (!brief) {
      briefs.push({
        gameId,
        gameName: game.name,
        category: game.categoryLabel,
        source: 'failed',
        error: aiError,
      });
      continue;
    }

    briefs.push({
      gameId,
      gameName: game.name,
      category: game.categoryLabel,
      source: brief.source,
      modelUsed: brief.modelUsed,
      requestId: brief.requestId,
      tokenUsage: brief.usage,
      neuronsEstimated: brief.neuronsEstimated,
      cost: brief.cost,
      engagementAngle: brief.engagementAngle,
      headline: brief.headline,
      supportingText: brief.supportingText,
      imagePrompt: brief.imagePrompt,
      concept: brief.marketingConcept,
      aiQualityReview: brief.aiQualityReview,
      captions: brief.captions,
      destinationUrls: brief.destinationUrls,
    });

    for (const platform of PLATFORMS) {
      const content = generateCampaignContent({ game, platform, contentType, date: now });
      content.text = brief.captions[platform] || content.text;
      content.headline = brief.headline;
      content.cta = brief.cta;
      tasks.push({ game, platform, content, brief });
    }
  }

  // 3. Generate 9 native platform-specific promotional PNGs
  const creativesDir = path.join(OUTPUT_DIR, 'creatives');
  const { creatives, skippedCaptures } = tasks.length > 0
    ? await generateCreatives({
        tasks,
        outputDir: creativesDir,
        cloudflareAiClient: cloudflareAi,
        openRouterClient: null, // AI Quality Review already completed via Cloudflare AI
        historyEntries: [],
      })
    : { creatives: [], skippedCaptures: [] };

  const report = {
    timestamp: now.toISOString(),
    mode: 'AUTHENTICATED_FINAL_PREVIEW_NO_PUBLISH',
    publishingDisabled: true,
    preflight,
    cloudflareWorkersAi: {
      authenticated: true,
      textRequests: cloudflareAi.usage.textRequests,
      imagesGenerated: cloudflareAi.usage.imagesGenerated,
      neuronsUsed: cloudflareAi.usage.neuronsUsed,
      dailyFreeAllowance: 10000,
      remainingSafeCapNeurons: cloudflareAi.getRemainingNeurons(),
      requests: cloudflareAi.usage.requests,
      failedRequests: cloudflareAi.failedRequests,
    },
    openRouterSecondary: openRouter
      ? {
          requestCount: openRouter.usage.requestCount,
          modelsUsed: openRouter.usage.modelsUsed,
          reportedApiCostUsd: openRouter.usage.totalCost,
          requests: openRouter.usage.requests,
          failedRequests: openRouter.failedRequests,
        }
      : null,
    briefs,
    totalRequestedImages: TARGET_CONCEPTS.length * PLATFORMS.length,
    passedQaCount: creatives.length,
    rejectedQaCount: skippedCaptures.length,
    rejectedDetails: skippedCaptures,
    creatives: creatives.map((c) => ({
      platform: c.platform,
      gameId: c.gameId,
      creativeId: c.creativeId,
      concept: c.concept,
      templateId: c.templateId,
      textModelUsed: c.textModelUsed,
      imageModelUsed: c.imageModelUsed,
      neuronsEstimated: c.neuronsEstimated,
      rawArtworkPath: c.rawArtworkPath,
      dimensions: `${c.width}x${c.height}`,
      bytes: c.bytes,
      qaPassed: c.qa.passed,
      filePath: path.relative(process.cwd(), c.filePath).replace(/\\/g, '/'),
    })),
  };

  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  fs.writeFileSync(path.join(OUTPUT_DIR, 'preview-report.json'), JSON.stringify(report, null, 2), 'utf8');

  const md = [
    `## GamesToPlay Autonomous AI Marketing — 9-Image Preview Report`,
    `- **Publishing:** Disabled (\`MARKETING_PUBLISHING_ENABLED=false\`)`,
    `- **Preflight CF Text:** ${preflight.cloudflareText?.ok ? `PASS (${preflight.cloudflareText.modelUsed}, ${preflight.cloudflareText.durationMs}ms)` : `FAIL (${preflight.cloudflareText?.error})`}`,
    `- **Preflight CF Image:** ${preflight.cloudflareImage?.ok ? `PASS (${preflight.cloudflareImage.model}, ${preflight.cloudflareImage.durationMs}ms)` : `FAIL (${preflight.cloudflareImage?.error})`}`,
    `- **Preflight OpenRouter Secondary:** ${preflight.openRouterSecondary?.ok ? `PASS (${preflight.openRouterSecondary.modelUsed})` : preflight.openRouterSecondary?.reason || preflight.openRouterSecondary?.error}`,
    `- **Cloudflare Neurons Used:** ${report.cloudflareWorkersAi.neuronsUsed} / 10,000 daily free allowance`,
    `- **QA Passed:** ${report.passedQaCount} / ${report.totalRequestedImages}`,
    '',
    '### 3 Multi-Category Campaigns (Sudoku, Snake, Highway Racer)',
    ...briefs.map((b) =>
      b.source === 'failed'
        ? `- **${b.gameName}** — FAILED: ${b.error}`
        : `- **${b.gameName}** (${b.category}, angle: \`${b.engagementAngle}\`, model: \`${b.modelUsed}\`, QA score: ${b.aiQualityReview?.score ?? 'N/A'}/10): "${b.headline}"`
    ),
  ].join('\n');

  fs.writeFileSync(path.join(OUTPUT_DIR, 'preview-report.md'), md, 'utf8');
  if (process.env.GITHUB_STEP_SUMMARY) {
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${md}\n`, 'utf8');
  }

  console.log(JSON.stringify(report, null, 2));
  if (creatives.length === 0 || creatives.length !== TARGET_CONCEPTS.length * PLATFORMS.length) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error('Final Preview failed:', err?.message || err);
  process.exit(1);
});
