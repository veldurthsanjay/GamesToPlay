/**
 * Strict SVG sanitizer for AI-generated vector accents.
 * Never allows scripts, foreignObject, external URLs, event handlers, or unsafe tags.
 */

const FORBIDDEN_PATTERNS = [
  /<script\b/i,
  /<foreignObject\b/i,
  /<iframe\b/i,
  /<object\b/i,
  /<embed\b/i,
  /<image\b/i,
  /<style\b/i,
  /\bon[a-z]+\s*=/i,
  /javascript:/i,
  /vbscript:/i,
  /data:text\/html/i,
  /(?:href|xlink:href|src)\s*=\s*["']\s*(?:https?:|\/\/)/i,
  /url\(\s*["']?\s*(?:https?:|\/\/)/i,
  /@import/i,
];

const ALLOWED_TAGS = new Set([
  'svg',
  'g',
  'defs',
  'lineargradient',
  'radialgradient',
  'stop',
  'rect',
  'circle',
  'ellipse',
  'line',
  'polyline',
  'polygon',
  'path',
  'text',
  'tspan',
]);

export function sanitizeSvg(rawSvg) {
  if (!rawSvg || typeof rawSvg !== 'string') {
    return { safe: false, reason: 'empty_svg' };
  }
  const svg = rawSvg.trim();
  if (svg.length > 20_000) {
    return { safe: false, reason: 'svg_too_large' };
  }
  if (!/^<svg\b[^>]*>[\s\S]*<\/svg>$/i.test(svg)) {
    return { safe: false, reason: 'missing_svg_root' };
  }
  if (!/\bviewBox\s*=\s*["'][^"']+["']/i.test(svg)) {
    return { safe: false, reason: 'missing_viewbox' };
  }

  for (const pattern of FORBIDDEN_PATTERNS) {
    if (pattern.test(svg)) {
      return { safe: false, reason: `forbidden_pattern_${pattern.source}` };
    }
  }

  const tagMatches = [...svg.matchAll(/<\/?([a-zA-Z][a-zA-Z0-9]*)\b/g)];
  for (const m of tagMatches) {
    const tag = m[1].toLowerCase();
    if (!ALLOWED_TAGS.has(tag)) {
      return { safe: false, reason: `disallowed_tag_${tag}` };
    }
  }

  return { safe: true, svg };
}
