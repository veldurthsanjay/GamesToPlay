import { contrastRatio } from './ai-creative-director.mjs';

const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

export function parsePngDimensions(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 24) return null;
  if (!buffer.subarray(0, 8).equals(PNG_MAGIC)) return null;
  const ihdr = buffer.subarray(12, 16).toString('ascii');
  if (ihdr !== 'IHDR') return null;
  return {
    width: buffer.readUInt32BE(16),
    height: buffer.readUInt32BE(20),
  };
}

export function validateDestinationUrl(urlStr, expectedPlatform) {
  try {
    const u = new URL(urlStr);
    if (u.protocol !== 'https:' || u.hostname !== 'gamestoplay.online') {
      return { ok: false, reason: `invalid_host_${u.hostname}` };
    }
    if (!u.pathname.startsWith('/games/')) {
      return { ok: false, reason: `invalid_path_${u.pathname}` };
    }
    if (u.searchParams.get('utm_source') !== expectedPlatform) {
      return { ok: false, reason: 'missing_or_mismatched_utm_source' };
    }
    if (u.searchParams.get('utm_medium') !== 'organic_social') {
      return { ok: false, reason: 'invalid_utm_medium' };
    }
    if (u.searchParams.get('utm_campaign') !== 'gamestoplay_organic') {
      return { ok: false, reason: 'invalid_utm_campaign' };
    }
    if (!u.searchParams.get('utm_content')) {
      return { ok: false, reason: 'missing_utm_content' };
    }
    return { ok: true };
  } catch {
    return { ok: false, reason: 'malformed_url' };
  }
}

export function validateCreativeQa({
  pngBuffer,
  expectedDimensions,
  domMetrics,
  game,
  platform,
  brief,
  captionText,
  destinationUrl,
  creativeId,
  historyEntries = [],
}) {
  const failures = [];

  // 1. Non-corrupted & non-blank PNG + exact dimensions
  const dims = parsePngDimensions(pngBuffer);
  if (!dims) {
    failures.push('invalid_or_corrupted_png');
  } else if (dims.width !== expectedDimensions.width || dims.height !== expectedDimensions.height) {
    failures.push(`dimension_mismatch_${dims.width}x${dims.height}_expected_${expectedDimensions.width}x${expectedDimensions.height}`);
  }
  if (!pngBuffer || pngBuffer.length < 18_000) {
    failures.push(`suspiciously_small_or_blank_png_${pngBuffer?.length || 0}`);
  }

  // 2. DOM text clipping, branding, and readability
  if (!domMetrics || !domMetrics.ok) {
    failures.push(...(domMetrics?.reasons || ['dom_qa_failed']));
  }

  // 3. Color contrast
  const pal = brief?.colorPalette || {};
  if (contrastRatio('#FFFFFF', pal.bg) < 7.0) failures.push('low_headline_contrast');
  if (contrastRatio(pal.accentText, pal.accent) < 4.5) failures.push('low_cta_contrast');

  // 4. Game accuracy & caption relevance
  if (!captionText || captionText.length < 30 || !captionText.toLowerCase().includes(game.name.toLowerCase())) {
    failures.push('caption_missing_game_name_or_too_short');
  }

  // 5. Destination URL & UTM validation
  const urlCheck = validateDestinationUrl(destinationUrl, platform);
  if (!urlCheck.ok) {
    failures.push(`url_${urlCheck.reason}`);
  }

  // 6. Duplicate design check
  if (historyEntries.some((e) => e.status !== 'failed' && e.creativeId === creativeId)) {
    failures.push('duplicate_creative_id');
  }

  return {
    passed: failures.length === 0,
    failures,
    dimensions: dims,
    bytes: pngBuffer?.length || 0,
  };
}
