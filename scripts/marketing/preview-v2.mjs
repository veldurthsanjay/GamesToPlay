import fs from 'node:fs';
import path from 'node:path';
import { discoverPlayableGames } from './game-discovery.mjs';
import { generateCampaignContent } from './captions.mjs';
import { OpenRouterClient } from './openrouter-client.mjs';
import { CloudflareAiClient } from './cloudflare-ai-client.mjs';
import { createGameCreativeBrief } from './ai-creative-director.mjs';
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

  const openRouterKey = (process.env.OPENROUTER_API_KEY || '').trim();
  const cfToken = (process.env.CLOUDFLARE_API_TOKEN || '').trim();
  const cfAccountId = (process.env.CLOUDFLARE_ACCOUNT_ID || '').trim();

  if (!openRouterKey) {
    throw new Error('OPENROUTER_API_KEY is required for authenticated preview test.');
  }
  if (!cfToken || !cfAccountId) {
    throw new Error('CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID are required for native Cloudflare Workers AI artwork.');
  }

  const openRouter = new OpenRouterClient(openRouterKey, { dailyBudget: 15 });
  const cloudflareAi = new CloudflareAiClient({ apiToken: cfToken, accountId: cfAccountId });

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
        openRouterClient: openRouter,
        requireAi: true,
        conceptIndex: i,
      });
    } catch (err) {
      aiError = err instanceof Error ? err.message : String(err);
    }

    if (!brief) {
      briefs.push({
        gameId,
        gameName: game.name,
        category: game.categoryLabel,
        source: 'failed',
        modelUsed: null,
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
      cost: brief.cost,
      headline: brief.headline,
      supportingText: brief.supportingText,
      imagePrompt: brief.imagePrompt,
      concept: brief.marketingConcept,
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

  const creativesDir = path.join(OUTPUT_DIR, 'creatives');
  const { creatives, skippedCaptures } = tasks.length > 0
    ? await generateCreatives({
        tasks,
        outputDir: creativesDir,
        cloudflareAiClient: cloudflareAi,
        openRouterClient: openRouter,
        historyEntries: [],
      })
    : { creatives: [], skippedCaptures: [] };

  // Independent Cloudflare Workers AI diagnostic if OpenRouter failed all briefs
  let independentCloudflareProbe = null;
  if (tasks.length === 0) {
    try {
      const probe = await cloudflareAi.generateArtwork({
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

  const report = {
    timestamp: now.toISOString(),
    mode: 'AUTHENTICATED_FINAL_PREVIEW_NO_PUBLISH',
    publishingDisabled: true,
    openRouter: {
      authenticated: true,
      requestCount: openRouter.usage.requestCount,
      modelsUsed: openRouter.usage.modelsUsed,
      reportedApiCostUsd: openRouter.usage.totalCost,
      requests: openRouter.usage.requests,
      failedRequests: openRouter.failedRequests,
    },
    cloudflareWorkersAi: {
      authenticated: true,
      model: cloudflareAi.usage.model,
      imagesGenerated: cloudflareAi.usage.imagesGenerated,
      neuronsUsed: cloudflareAi.usage.neuronsUsed,
      dailyFreeAllowance: 10000,
      remainingSafeCapNeurons: cloudflareAi.getRemainingNeurons(),
      requests: cloudflareAi.usage.requests,
      independentProbe: independentCloudflareProbe,
    },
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
      visionReview: c.visionReview,
      filePath: path.relative(process.cwd(), c.filePath).replace(/\\/g, '/'),
    })),
  };

  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  fs.writeFileSync(path.join(OUTPUT_DIR, 'preview-report.json'), JSON.stringify(report, null, 2), 'utf8');

  const md = [
    `## GamesToPlay Final AI Marketing Preview (9 Images — Zero Publishing)`,
    `- **Publishing:** Disabled (\`MARKETING_PUBLISHING_ENABLED=false\`)`,
    `- **OpenRouter Models Used:** ${report.openRouter.modelsUsed.join(', ')}`,
    `- **OpenRouter Requests:** ${report.openRouter.requestCount} (Cost: $${report.openRouter.reportedApiCostUsd})`,
    `- **Cloudflare Workers AI Model:** \`${report.cloudflareWorkersAi.model}\``,
    `- **Cloudflare Neurons Used:** ${report.cloudflareWorkersAi.neuronsUsed} / 10,000 daily free allowance`,
    `- **QA Passed:** ${report.passedQaCount} / ${report.totalRequestedImages}`,
    `- **QA Rejected:** ${report.rejectedQaCount}`,
    '',
    '### 3 Multi-Category Campaigns (Sudoku, Snake, Highway Racer)',
    ...briefs.map(
      (b) =>
        `- **${b.gameName}** (${b.category}, \`${b.concept}\`, model: \`${b.modelUsed}\`, req: \`${b.requestId}\`): "${b.headline}"`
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
