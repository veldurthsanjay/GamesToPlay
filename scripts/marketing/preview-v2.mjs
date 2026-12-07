import fs from 'node:fs';
import path from 'node:path';
import { discoverPlayableGames } from './game-discovery.mjs';
import { generateCampaignContent } from './captions.mjs';
import { OpenRouterClient } from './openrouter-client.mjs';
import { createGameCreativeBrief } from './ai-creative-director.mjs';
import { generateCreatives } from './creative-generator.mjs';

const TARGET_CONCEPTS = [
  { gameId: 'typing-speed-test', contentType: 'typing_speed_challenge' },
  { gameId: 'reaction-time-test', contentType: 'high_score_challenge' },
  { gameId: 'sudoku', contentType: 'puzzle_challenge' },
  { gameId: 'snake-game', contentType: 'weekend_gaming' },
  { gameId: 'memory-cards', contentType: 'brain_challenge' },
];

const PLATFORMS = ['instagram', 'facebook', 'pinterest'];
const OUTPUT_DIR = path.resolve(process.env.MARKETING_OUTPUT_DIR || 'artifacts/marketing/preview-v2');

async function main() {
  const now = new Date();
  const discovery = await discoverPlayableGames();
  const gameById = new Map(discovery.games.map((g) => [g.id, g]));

  const apiKey = (process.env.OPENROUTER_API_KEY || '').trim();
  const openRouter = apiKey ? new OpenRouterClient(apiKey, { dailyBudget: 15 }) : null;

  const tasks = [];
  const briefs = [];

  for (let i = 0; i < TARGET_CONCEPTS.length; i++) {
    const { gameId, contentType } = TARGET_CONCEPTS[i];
    const game = gameById.get(gameId);
    if (!game) {
      throw new Error(`Target preview game "${gameId}" not found in verified playable registry`);
    }

    const brief = await createGameCreativeBrief({
      game,
      contentType,
      date: now,
      openRouterClient: openRouter,
      conceptIndex: i,
    });
    briefs.push({ gameId, gameName: game.name, source: brief.source, modelUsed: brief.modelUsed, cost: brief.cost, headline: brief.headline, concept: brief.marketingConcept, fallbackReason: brief.fallbackReason || null });

    for (const platform of PLATFORMS) {
      const content = generateCampaignContent({ game, platform, contentType, date: now });
      content.text = brief.captions[platform] || content.text;
      content.headline = brief.headline;
      content.cta = brief.cta;
      tasks.push({ game, platform, content, brief });
    }
  }

  const creativesDir = path.join(OUTPUT_DIR, 'creatives');
  const { creatives, skippedCaptures } = await generateCreatives({
    tasks,
    outputDir: creativesDir,
    historyEntries: [],
  });

  const report = {
    timestamp: now.toISOString(),
    mode: 'PREVIEW_V2_NO_PUBLISH',
    publishingDisabled: true,
    openRouterAuthenticated: Boolean(openRouter),
    openRouterRequestCount: openRouter ? openRouter.usage.requestCount : 0,
    modelsUsed: openRouter ? openRouter.usage.modelsUsed : ['deterministic_local_v2'],
    reportedApiCostUsd: openRouter ? openRouter.usage.totalCost : 0,
    failedAiRequests: openRouter ? openRouter.failedRequests : [],
    briefs,
    totalRequestedImages: tasks.length,
    passedQaCount: creatives.length,
    rejectedQaCount: skippedCaptures.length,
    rejectedDetails: skippedCaptures,
    creatives: creatives.map((c) => ({
      platform: c.platform,
      gameId: c.gameId,
      creativeId: c.creativeId,
      concept: c.concept,
      templateId: c.templateId,
      aiSource: c.aiSource,
      modelUsed: c.modelUsed,
      dimensions: `${c.width}x${c.height}`,
      bytes: c.bytes,
      qaPassed: c.qa.passed,
      filePath: path.relative(process.cwd(), c.filePath).replace(/\\/g, '/'),
    })),
  };

  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  fs.writeFileSync(path.join(OUTPUT_DIR, 'preview-v2-report.json'), JSON.stringify(report, null, 2), 'utf8');

  const md = [
    `## GamesToPlay Creative Engine V2 — 15-Image Preview Report`,
    `- **Publishing:** Disabled (Preview Only)`,
    `- **OpenRouter Authenticated:** ${report.openRouterAuthenticated}`,
    `- **OpenRouter Request Count:** ${report.openRouterRequestCount} (Budget: 15/day)`,
    `- **Models Used:** ${report.modelsUsed.join(', ') || 'deterministic_local_v2'}`,
    `- **Reported API Cost:** $${report.reportedApiCostUsd}`,
    `- **QA Passed:** ${report.passedQaCount} / ${report.totalRequestedImages}`,
    `- **QA Rejected:** ${report.rejectedQaCount}`,
    '',
    '### Generated Creative Concepts (5 Games × 3 Platforms)',
    ...briefs.map((b) => `- **${b.gameName}** (\`${b.concept}\`, source: \`${b.source}\`, model: \`${b.modelUsed}\`): "${b.headline}"${b.fallbackReason ? ` _(fallback: ${b.fallbackReason})_` : ''}`),
  ].join('\n');

  fs.writeFileSync(path.join(OUTPUT_DIR, 'preview-v2-report.md'), md, 'utf8');
  if (process.env.GITHUB_STEP_SUMMARY) {
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${md}\n`, 'utf8');
  }

  console.log(JSON.stringify(report, null, 2));
  if (creatives.length !== tasks.length) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error('Preview V2 failed:', err?.message || err);
  process.exit(1);
});
