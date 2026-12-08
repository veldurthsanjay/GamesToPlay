import { generateCampaignContent } from './captions.mjs';

export const MARKETING_CONCEPTS = [
  'premium_gaming_ad',
  'brain_teaser_challenge',
  'arcade_illustration',
  'minimalist_poster',
  'competitive_challenge',
  'daily_challenge',
  'game_discovery',
  'interactive_puzzle_post',
];

export const ENGAGEMENT_ANGLES = [
  'competitive_challenges',
  'curiosity',
  'personal_achievement',
  'daily_gaming_challenges',
  'nostalgia',
  'entertainment',
  'puzzle_solving',
  'skill_improvement',
  'friendly_competition',
];

export const VISUAL_COMPOSITIONS = [
  'hero_card',
  'radial_spotlight',
  'editorial_badge',
  'puzzle_grid',
  'split_arcade',
];

const CURATED_PALETTES = [
  { bg: '#0B1120', surface: '#131C2E', accent: '#A3E635', accentText: '#0B1120', secondary: '#38BDF8' },
  { bg: '#0F172A', surface: '#1E293B', accent: '#22C55E', accentText: '#052E16', secondary: '#FACC15' },
  { bg: '#111827', surface: '#1F2937', accent: '#38BDF8', accentText: '#082F49', secondary: '#A3E635' },
  { bg: '#181028', surface: '#25193D', accent: '#FACC15', accentText: '#1F1600', secondary: '#38BDF8' },
  { bg: '#091916', surface: '#122B26', accent: '#34D399', accentText: '#022C22', secondary: '#A3E635' },
];

function hexToRgb(hex) {
  const clean = String(hex || '').replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function relLuminance([r, g, b]) {
  const conv = (v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * conv(r) + 0.7152 * conv(g) + 0.0722 * conv(b);
}

export function contrastRatio(hexA, hexB) {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  if (!a || !b) return 1;
  const l1 = relLuminance(a);
  const l2 = relLuminance(b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

function validatePalette(candidate, fallbackIndex = 0) {
  const fallback = CURATED_PALETTES[fallbackIndex % CURATED_PALETTES.length];
  if (!candidate || typeof candidate !== 'object') return fallback;

  const { bg, surface, accent, accentText, secondary } = candidate;
  if (!hexToRgb(bg) || !hexToRgb(surface) || !hexToRgb(accent) || !hexToRgb(accentText) || !hexToRgb(secondary)) {
    return fallback;
  }
  if (contrastRatio('#FFFFFF', bg) < 7.0) return fallback;
  if (contrastRatio('#CBD5E1', surface) < 4.5) return fallback;
  if (contrastRatio(accentText, accent) < 4.5) return fallback;
  return { bg, surface, accent, accentText, secondary };
}

function clampText(str, maxLen, fallback = '') {
  const clean = String(str || '').replace(/\s+/g, ' ').trim();
  if (!clean) return fallback;
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen - 1).trim()}…`;
}

/**
 * 5-Role AI Creative Intelligence:
 * 1. Marketing Strategist (audience, engagement angle, hook rationale)
 * 2. Creative Director (concept, visual direction, palette)
 * 3. Graphic Designer (text-free FLUX.1 Schnell prompt)
 * 4. Copywriter (human-like platform-specific IG/FB/Pinterest copy & CTAs)
 * 5. Quality Reviewer (independent AI + deterministic quality gate)
 *
 * Uses Cloudflare Workers AI as PRIMARY text provider and OpenRouter free models
 * ONLY as optional secondary text provider. Never returns hardcoded generic captions.
 */
export async function createGameCreativeBrief({
  game,
  contentType,
  date = new Date(),
  cloudflareAiClient = null,
  openRouterClient = null,
  conceptIndex = 0,
  pinterestBoards = [],
}) {
  if (!cloudflareAiClient && !openRouterClient) {
    throw new Error(`No AI text provider configured for ${game.name} (hardcoded generic captions prohibited).`);
  }

  // Deterministic UTM URL & board metadata only (copy is strictly AI-authored)
  const igMeta = generateCampaignContent({ game, platform: 'instagram', contentType, date, pinterestBoards });
  const fbMeta = generateCampaignContent({ game, platform: 'facebook', contentType, date, pinterestBoards });
  const pinMeta = generateCampaignContent({ game, platform: 'pinterest', contentType, date, pinterestBoards });

  const engagementAngle = ENGAGEMENT_ANGLES[(conceptIndex + date.getUTCDate()) % ENGAGEMENT_ANGLES.length];
  const palette = CURATED_PALETTES[conceptIndex % CURATED_PALETTES.length];

  const systemPrompt = [
    'You are a 4-role senior marketing team (Marketing Strategist, Creative Director, Graphic Designer, Copywriter) for GamesToPlay (https://gamestoplay.online), a free instant HTML5 browser games platform with zero downloads or sign-ups.',
    'Return ONLY a single valid JSON object (no markdown fences, no commentary).',
    'STRICT ACCURACY RULES:',
    '- Base every claim ONLY on the provided game facts. NEVER invent scores, user counts, multiplayer if isTwoPlayer=false, or fake reviews.',
    '- Write natural, human, curiosity-driven gaming copy — avoid robotic clichés ("Dive into", "Unleash", "Embark on", "Look no further") and keep hashtags concise (3-5 relevant tags).',
    '- headline: <= 42 chars, mobile-readable punchy hook.',
    '- supportingText: <= 88 chars, clear value proposition.',
    '- imagePrompt: 180-360 chars describing a rich, cinematic, game-specific 3D/illustrated scene for FLUX.1 Schnell. MUST explicitly specify "no text, no letters, no numbers, no watermarks, no UI buttons".',
    '- instagramCaption: natural copy + "Play free via the link in bio at gamestoplay.online" (do NOT paste raw URLs).',
    '- facebookCaption: natural copy + exact Facebook UTM URL provided.',
    '- pinterestDescription: searchable, helpful Pin description (60-380 chars, no raw URLs).',
    'Required JSON keys: engagementAngle, targetAudience, marketingConcept, visualComposition, colorPalette {bg, surface, accent, accentText, secondary}, headline, supportingText, imagePrompt, cta, instagramCaption, facebookCaption, pinterestDescription, hashtags (string[]).',
  ].join('\n');

  const userPrompt = JSON.stringify({
    game: {
      name: game.name,
      category: game.categoryLabel,
      shortDescription: game.shortDescription,
      howToPlay: (game.howToPlay || []).slice(0, 3),
      supportedControls: game.supportedControls,
      estimatedSessionMinutes: game.estimatedSessionMinutes,
      isTwoPlayer: game.isTwoPlayer,
      isDailyChallenge: game.isDailyChallenge,
    },
    targetEngagementAngle: engagementAngle,
    suggestedPalette: palette,
    facebookUtmUrl: fbMeta.destinationUrl,
  });

  let aiRes = null;
  let primaryError = null;

  // 1. Primary: Cloudflare Workers AI Text Generation
  if (cloudflareAiClient) {
    try {
      aiRes = await cloudflareAiClient.generateTextJson({ systemPrompt, userPrompt });
    } catch (err) {
      primaryError = err instanceof Error ? err.message : String(err);
    }
  }

  // 2. Secondary: OpenRouter free models (ONLY when Cloudflare text fails or is unconfigured)
  if (!aiRes && openRouterClient) {
    aiRes = await openRouterClient.generateJsonCompletion({ systemPrompt, userPrompt });
  }

  if (!aiRes || !aiRes.data) {
    throw new Error(primaryError || 'Both primary (Cloudflare) and secondary (OpenRouter) AI text providers failed.');
  }

  const ai = aiRes.data;
  if (typeof ai.headline !== 'string' || ai.headline.trim().length < 4) {
    throw new Error('AI Copywriter output missing valid headline');
  }
  if (typeof ai.imagePrompt !== 'string' || ai.imagePrompt.trim().length < 30) {
    throw new Error('AI Graphic Designer output missing valid imagePrompt');
  }
  if (typeof ai.instagramCaption !== 'string' || ai.instagramCaption.trim().length < 25) {
    throw new Error('AI Copywriter output missing valid instagramCaption');
  }
  if (typeof ai.facebookCaption !== 'string' || ai.facebookCaption.trim().length < 25) {
    throw new Error('AI Copywriter output missing valid facebookCaption');
  }
  if (typeof ai.pinterestDescription !== 'string' || ai.pinterestDescription.trim().length < 25) {
    throw new Error('AI Copywriter output missing valid pinterestDescription');
  }

  const fbCaption = ai.facebookCaption.includes(fbMeta.destinationUrl)
    ? ai.facebookCaption.trim()
    : `${ai.facebookCaption.trim()}\n\nPlay free: ${fbMeta.destinationUrl}`;

  const igCaption = /gamestoplay\.online|bio/i.test(ai.instagramCaption)
    ? ai.instagramCaption.trim()
    : `${ai.instagramCaption.trim()}\n\nTap the link in bio to play free at gamestoplay.online.`;

  return {
    source: aiRes.provider || 'openrouter_secondary',
    primaryError,
    modelUsed: aiRes.modelUsed,
    requestId: aiRes.requestId || null,
    usage: aiRes.usage || null,
    neuronsEstimated: aiRes.neuronsEstimated || 0,
    cost: aiRes.cost || 0,
    engagementAngle: ENGAGEMENT_ANGLES.includes(ai.engagementAngle) ? ai.engagementAngle : engagementAngle,
    marketingConcept: MARKETING_CONCEPTS.includes(ai.marketingConcept)
      ? ai.marketingConcept
      : MARKETING_CONCEPTS[conceptIndex % MARKETING_CONCEPTS.length],
    targetAudience: clampText(ai.targetAudience, 70, `${game.categoryLabel} players`),
    headline: clampText(ai.headline, 46),
    supportingText: clampText(ai.supportingText, 92, game.shortDescription),
    imagePrompt: clampText(ai.imagePrompt, 600),
    visualComposition: VISUAL_COMPOSITIONS.includes(ai.visualComposition)
      ? ai.visualComposition
      : VISUAL_COMPOSITIONS[conceptIndex % VISUAL_COMPOSITIONS.length],
    colorPalette: validatePalette(ai.colorPalette, conceptIndex),
    cta: clampText(ai.cta, 32, 'Play Free Now'),
    captions: {
      instagram: igCaption,
      facebook: fbCaption,
      pinterest: ai.pinterestDescription.trim().slice(0, 495),
    },
    pinTitle: pinMeta.pinTitle,
    hashtags: Array.isArray(ai.hashtags) ? ai.hashtags.slice(0, 5) : [],
    destinationUrls: {
      instagram: igMeta.destinationUrl,
      facebook: fbMeta.destinationUrl,
      pinterest: pinMeta.destinationUrl,
    },
    campaignIds: {
      instagram: igMeta.campaignId,
      facebook: fbMeta.campaignId,
      pinterest: pinMeta.campaignId,
    },
    captionHashes: {
      instagram: igMeta.captionHash,
      facebook: fbMeta.captionHash,
      pinterest: pinMeta.captionHash,
    },
    boardServiceId: pinMeta.boardServiceId,
    boardName: pinMeta.boardName,
  };
}

/**
 * Role 5: Independent AI Quality Reviewer evaluating originality, naturalness,
 * game relevance, and absence of fabricated claims before rendering/publishing.
 */
export async function reviewCampaignQualityWithAi({ cloudflareAiClient = null, game, brief }) {
  if (!cloudflareAiClient) {
    return { reviewed: false, approved: true, score: null, reason: 'no_cf_reviewer' };
  }
  try {
    const res = await cloudflareAiClient.generateTextJson({
      systemPrompt:
        'You are the Quality Reviewer for GamesToPlay. Evaluate the campaign brief against the game facts. Reject if it invents unsupported features, sounds spammy/robotic, or misrepresents the game. Return JSON only: {"approved": boolean, "score": number (1-10), "issues": string[]}.',
      userPrompt: JSON.stringify({
        game: { name: game.name, category: game.categoryLabel, shortDescription: game.shortDescription, isTwoPlayer: game.isTwoPlayer },
        brief: {
          headline: brief.headline,
          supportingText: brief.supportingText,
          imagePrompt: brief.imagePrompt,
          instagramCaption: brief.captions.instagram,
        },
      }),
      maxTokens: 250,
      temperature: 0.1,
    });
    const d = res.data || {};
    const score = Number(d.score ?? 8);
    const approved = d.approved !== false && score >= 6;
    return {
      reviewed: true,
      approved,
      score,
      issues: Array.isArray(d.issues) ? d.issues : [],
      modelUsed: res.modelUsed,
      neuronsEstimated: res.neuronsEstimated,
    };
  } catch (err) {
    return {
      reviewed: false,
      approved: true, // Do not block on reviewer transient failure; deterministic QA still enforces hard checks
      score: null,
      reason: err instanceof Error ? err.message : String(err),
    };
  }
}
