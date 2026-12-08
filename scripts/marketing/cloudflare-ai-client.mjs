/**
 * Official Cloudflare Workers AI REST Client (@cf/black-forest-labs/flux-1-schnell).
 *
 * Free-Tier & Safety Guarantees:
 * - Reads CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID securely; never logs credentials.
 * - Calculates conservative neuron consumption BEFORE every generation.
 * - Enforces a persistent daily neuron cap (default 8,500 / 10,000 free neurons/day).
 * - Never triggers paid overages or plan upgrades.
 */

const CF_MODEL = '@cf/black-forest-labs/flux-1-schnell';
const DEFAULT_STEPS = 4;
const DEFAULT_TILES = 4; // 1024x1024 = 4 x 512x512 tiles
const FREE_DAILY_ALLOWANCE_NEURONS = 10_000;
const SAFE_DAILY_NEURON_CAP = 8_500;
const REQUEST_TIMEOUT_MS = 45_000;

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

export class CloudflareAiError extends Error {
  constructor(message, { code = 'CF_AI_ERROR', status = null, retryable = false } = {}) {
    super(message);
    this.name = 'CloudflareAiError';
    this.code = code;
    this.status = status;
    this.retryable = retryable;
  }
}

/**
 * Conservative neuron estimate based on Cloudflare Workers AI official pricing:
 * - 4.80 neurons per 512x512 tile
 * - 9.60 neurons per step (conservatively multiplied per tile)
 */
export function estimateFluxSchnellNeurons({ tiles = DEFAULT_TILES, steps = DEFAULT_STEPS } = {}) {
  const clampedSteps = Math.max(1, Math.min(8, Number(steps) || DEFAULT_STEPS));
  const perTile = 4.8 + clampedSteps * 9.6;
  return Number((tiles * perTile).toFixed(2));
}

export function detectImageFormat(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return null;
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { mime: 'image/jpeg', ext: 'jpg' };
  }
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return { mime: 'image/png', ext: 'png' };
  }
  return null;
}

export class CloudflareAiClient {
  constructor({
    apiToken,
    accountId,
    dailyNeuronCap = SAFE_DAILY_NEURON_CAP,
    usageState = null,
    fetchImpl = globalThis.fetch,
  }) {
    if (!apiToken || !String(apiToken).trim() || !accountId || !String(accountId).trim()) {
      throw new CloudflareAiError('Missing CLOUDFLARE_API_TOKEN or CLOUDFLARE_ACCOUNT_ID', {
        code: 'MISSING_CF_CREDENTIALS',
      });
    }
    this.#apiToken = String(apiToken).trim();
    this.#accountId = String(accountId).trim();
    this.#fetch = fetchImpl;
    this.dailyNeuronCap = Math.min(FREE_DAILY_ALLOWANCE_NEURONS, dailyNeuronCap);

    const today = new Date().toISOString().slice(0, 10);
    this.usage =
      usageState && usageState.date === today
        ? { requests: [], ...usageState }
        : { date: today, imagesGenerated: 0, neuronsUsed: 0, model: CF_MODEL, requests: [] };
  }

  #apiToken;
  #accountId;
  #fetch;

  getRemainingNeurons() {
    return Math.max(0, Number((this.dailyNeuronCap - this.usage.neuronsUsed).toFixed(2)));
  }

  async generateArtwork({ prompt, steps = DEFAULT_STEPS, seed = undefined }) {
    const cleanPrompt = String(prompt || '').replace(/\s+/g, ' ').trim().slice(0, 2000);
    if (!cleanPrompt) {
      throw new CloudflareAiError('Empty image generation prompt', { code: 'EMPTY_PROMPT' });
    }

    const estimatedNeurons = estimateFluxSchnellNeurons({ tiles: DEFAULT_TILES, steps });
    if (this.usage.neuronsUsed + estimatedNeurons > this.dailyNeuronCap) {
      throw new CloudflareAiError(
        `Daily Cloudflare Workers AI free neuron cap (${this.dailyNeuronCap}) would be exceeded (used: ${this.usage.neuronsUsed}, needed: ${estimatedNeurons})`,
        { code: 'NEURON_BUDGET_EXHAUSTED' }
      );
    }

    const endpoint = `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(this.#accountId)}/ai/run/${CF_MODEL}`;
    const body = { prompt: cleanPrompt, steps: Math.max(1, Math.min(8, steps)) };
    if (typeof seed === 'number') body.seed = seed;

    let lastErr = null;
    for (let attempt = 1; attempt <= 2; attempt++) {
      const startedAt = Date.now();
      try {
        const res = await this.#fetch(endpoint, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${this.#apiToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(body),
          signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        });

        if (res.status === 401 || res.status === 403) {
          throw new CloudflareAiError(`Cloudflare Workers AI auth failed (HTTP ${res.status})`, {
            code: 'CF_AUTH_ERROR',
            status: res.status,
          });
        }

        if (res.status === 429 || res.status >= 500) {
          lastErr = new CloudflareAiError(`Cloudflare Workers AI transient error (HTTP ${res.status})`, {
            code: res.status === 429 ? 'CF_RATE_LIMITED' : 'CF_SERVER_ERROR',
            status: res.status,
            retryable: true,
          });
          if (attempt < 2) {
            await sleep(2000 * attempt);
            continue;
          }
          throw lastErr;
        }

        const json = await res.json();
        if (!res.ok || !json?.success || typeof json?.result?.image !== 'string') {
          const msg = Array.isArray(json?.errors) && json.errors.length > 0
            ? json.errors.map((e) => e.message || JSON.stringify(e)).join('; ')
            : `HTTP ${res.status}`;
          throw new CloudflareAiError(`Cloudflare Workers AI generation failed: ${msg}`, {
            code: 'CF_GENERATION_FAILED',
            status: res.status,
          });
        }

        const imgBuf = Buffer.from(json.result.image, 'base64');
        const fmt = detectImageFormat(imgBuf);
        if (!fmt || imgBuf.length < 10_000) {
          throw new CloudflareAiError('Cloudflare Workers AI returned invalid or undersized image payload', {
            code: 'CF_INVALID_IMAGE',
          });
        }

        this.usage.imagesGenerated += 1;
        this.usage.neuronsUsed = Number((this.usage.neuronsUsed + estimatedNeurons).toFixed(2));
        const durationMs = Date.now() - startedAt;
        this.usage.requests.push({
          model: CF_MODEL,
          status: res.status,
          durationMs,
          neuronsEstimated: estimatedNeurons,
          bytes: imgBuf.length,
        });

        return {
          buffer: imgBuf,
          mime: fmt.mime,
          ext: fmt.ext,
          bytes: imgBuf.length,
          model: CF_MODEL,
          status: res.status,
          durationMs,
          neuronsEstimated: estimatedNeurons,
          prompt: cleanPrompt,
        };
      } catch (err) {
        if (err instanceof CloudflareAiError && !err.retryable) throw err;
        lastErr = err;
        if (attempt < 2) {
          await sleep(2000);
          continue;
        }
      }
    }

    throw lastErr || new CloudflareAiError('Cloudflare Workers AI failed after retries', { code: 'CF_RETRY_EXHAUSTED' });
  }
}
