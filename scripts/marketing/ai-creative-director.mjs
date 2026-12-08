import { sanitizeSvg } from './svg-sanitizer.mjs';
import { buildUtmUrl, generateCampaignContent } from './captions.mjs';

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
  if (
    !hexToRgb(bg) ||
    !hexToRgb(surface) ||
    !hexToRgb(accent) ||
    !hexToRgb(accentText) ||
    !hexToRgb(secondary)
  ) {
    return fallback;
  }

  // Require dark-canvas WCAG AA contrast for white headlines and CTA button text
  if (contrastRatio('#FFFFFF', bg) < 7.0) return fallback;
  if (contrastRatio('#CBD5E1', surface) < 4.5) return fallback;
  if (contrastRatio(accentText, accent) < 4.5) return fallback;

  return { bg, surface, accent, accentText, secondary };
}

function clampText(str, maxLen, fallback) {
  const clean = String(str || '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!clean) return fallback;
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen - 1).trim()}…`;
}

function buildLocalFallbackBrief({ game, contentType, date, conceptIndex = 0, pinterestBoards = [] }) {
  const ig = generateCampaignContent({ game, platform: 'instagram', contentType, date, pinterestBoards });
  const fb = generateCampaignContent({ game, platform: 'facebook', contentType, date, pinterestBoards });
  const pin = generateCampaignContent({ game, platform: 'pinterest', contentType, date, pinterestBoards });

  const conceptMap = {
    typing_speed_challenge: 'competitive_challenge',
    brain_challenge: 'brain_teaser_challenge',
    puzzle_challenge: 'interactive_puzzle_post',
    daily_challenges: 'daily_challenge',
    high_score_challenge: 'premium_gaming_ad',
    two_player_games: 'competitive_challenge',
    weekend_gaming: 'arcade_illustration',
    game_of_the_day: 'minimalist_poster',
  };

  const palette = CURATED_PALETTES[conceptIndex % CURATED_PALETTES.length];
  const composition = VISUAL_COMPOSITIONS[conceptIndex % VISUAL_COMPOSITIONS.length];

  return {
    source: 'local_fallback',
    modelUsed: 'deterministic_local_v2',
    requestId: null,
    usage: null,
    cost: 0,
    marketingConcept: conceptMap[contentType] || MARKETING_CONCEPTS[conceptIndex % MARKETING_CONCEPTS.length],
    targetAudience: game.isTwoPlayer ? 'Friends & casual desktop/mobile players' : `${game.categoryLabel} players`,
    headline: clampText(ig.headline, 48, `Play ${game.name} Free`),
    supportingText: clampText(game.shortDescription, 96, `Instant ${game.categoryLabel} browser game with zero downloads.`),
    imagePrompt: `Cinematic vibrant gaming illustration inspired by ${game.name} (${game.categoryLabel}), sleek dark midnight atmosphere with glowing neon lime and cyan lighting, crisp 3D depth, clean composition with clear breathing room, no text, no letters, no words, no watermarks.`,
    visualComposition: composition,
    colorPalette: palette,
    accentSvg: null,
    cta: clampText(ig.cta, 32, 'Play Free in Browser'),
    captions: {
      instagram: ig.text,
      facebook: fb.text,
      pinterest: pin.text,
    },
    pinTitle: pin.pinTitle,
    hashtags: ['#BrowserGames', '#FreeOnlineGames', '#GamesToPlay'],
    destinationUrls: {
      instagram: ig.destinationUrl,
      facebook: fb.destinationUrl,
      pinterest: pin.destinationUrl,
    },
    campaignIds: {
      instagram: ig.campaignId,
      facebook: fb.campaignId,
      pinterest: pin.campaignId,
    },
    captionHashes: {
      instagram: ig.captionHash,
      facebook: fb.captionHash,
      pinterest: pin.captionHash,
    },
    boardServiceId: pin.boardServiceId,
    boardName: pin.boardName,
  };
}

/**
 * Uses OpenRouter free AI models to craft a structured Creative Brief grounded strictly
 * in verified game registry facts, falling back cleanly to deterministic templates.
 */
export async function createGameCreativeBrief({
  game,
  contentType,
  date = new Date(),
  openRouterClient = null,
  requireAi = true,
  conceptIndex = 0,
  pinterestBoards = [],
}) {
  const fallback = buildLocalFallbackBrief({ game, contentType, date, conceptIndex, pinterestBoards });
  if (!openRouterClient) {
    if (requireAi) {
      throw new Error(`OpenRouter AI client is required for ${game.name} (hardcoded generic captions disabled).`);
    }
    return fallback;
  }

  const systemPrompt = [
    'You are the Creative Director for GamesToPlay (https://gamestoplay.online), a free instant HTML5 browser games site.',
    'Generate a structured JSON creative brief for a single real game.',
    'STRICT RULES:',
    '- Use ONLY facts provided about the game. NEVER invent scores, player counts, features, or fake reviews.',
    '- Keep headline punchy (<= 44 chars) and supportingText concise (<= 92 chars) so mobile posters never clip.',
    '- Write "imagePrompt": a vivid, cinematic, game-specific FLUX.1 Schnell illustration prompt (150-350 chars) with NO embedded text, NO letters, NO words, and NO watermarks.',
    '- Return valid JSON only with keys: marketingConcept, targetAudience, headline, supportingText, imagePrompt, visualComposition, colorPalette {bg, surface, accent, accentText, secondary}, cta, instagramCaption, facebookCaption, pinterestDescription, hashtags (array of 4-6 strings).',
    '- Instagram caption must tell users to tap the link in bio to play at gamestoplay.online (no raw URL in Instagram caption).',
    '- Facebook caption must include the exact Facebook UTM URL provided.',
    '- Pinterest description must be helpful, engaging, and searchable without raw URL spam.',
  ].join('\n');

  const userPrompt = JSON.stringify({
    game: {
      name: game.name,
      category: game.categoryLabel,
      shortDescription: game.shortDescription,
      howToPlay: (game.howToPlay || []).slice(0, 2),
      supportedControls: game.supportedControls,
      estimatedSessionMinutes: game.estimatedSessionMinutes,
      isTwoPlayer: game.isTwoPlayer,
      isDailyChallenge: game.isDailyChallenge,
    },
    suggestedConcept: fallback.marketingConcept,
    suggestedComposition: fallback.visualComposition,
    facebookUtmUrl: fallback.destinationUrls.facebook,
    pinterestUtmUrl: fallback.destinationUrls.pinterest,
  });

  try {
    const aiRes = await openRouterClient.generateJsonCompletion({ systemPrompt, userPrompt });
    const ai = aiRes.data || {};

    const palette = validatePalette(ai.colorPalette, conceptIndex);

    if (typeof ai.headline !== 'string' || !ai.headline.trim()) {
      throw new Error('OpenRouter response missing required headline');
    }
    if (typeof ai.imagePrompt !== 'string' || ai.imagePrompt.trim().length < 30) {
      throw new Error('OpenRouter response missing required imagePrompt');
    }

    const fbCaption =
      typeof ai.facebookCaption === 'string' && ai.facebookCaption.includes(fallback.destinationUrls.facebook)
        ? ai.facebookCaption.trim()
        : `${clampText(ai.facebookCaption, 220, fallback.captions.facebook)}\n\nPlay free: ${fallback.destinationUrls.facebook}`;

    const igCaption =
      typeof ai.instagramCaption === 'string' && /bio|gamestoplay\.online/i.test(ai.instagramCaption)
        ? ai.instagramCaption.trim()
        : `${clampText(ai.instagramCaption, 260, fallback.captions.instagram)}\n\nTap the link in bio to play free at gamestoplay.online.`;

    const pinDesc =
      typeof ai.pinterestDescription === 'string' && ai.pinterestDescription.trim().length >= 40
        ? ai.pinterestDescription.trim().slice(0, 495)
        : fallback.captions.pinterest;

    return {
      ...fallback,
      source: 'openrouter_free',
      modelUsed: aiRes.modelUsed,
      requestId: aiRes.requestId,
      usage: aiRes.usage,
      cost: aiRes.cost || 0,
      marketingConcept: MARKETING_CONCEPTS.includes(ai.marketingConcept) ? ai.marketingConcept : fallback.marketingConcept,
      targetAudience: clampText(ai.targetAudience, 60, fallback.targetAudience),
      headline: clampText(ai.headline, 48, fallback.headline),
      supportingText: clampText(ai.supportingText, 96, fallback.supportingText),
      imagePrompt: clampText(ai.imagePrompt, 600, fallback.imagePrompt),
      visualComposition: VISUAL_COMPOSITIONS.includes(ai.visualComposition) ? ai.visualComposition : fallback.visualComposition,
      colorPalette: palette,
      accentSvg: null,
      cta: clampText(ai.cta, 32, fallback.cta),
      captions: {
        instagram: igCaption,
        facebook: fbCaption,
        pinterest: pinDesc,
      },
      hashtags: Array.isArray(ai.hashtags) && ai.hashtags.length > 0 ? ai.hashtags.slice(0, 6) : fallback.hashtags,
    };
  } catch (err) {
    if (requireAi) {
      throw err;
    }
    return {
      ...fallback,
      fallbackReason: err instanceof Error ? err.message : String(err),
    };
  }
}
