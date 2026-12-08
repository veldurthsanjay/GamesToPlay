/**
 * Official Cloudflare Workers AI REST Client:
 * - Primary Text Generation: @cf/meta/llama-3.3-70b-instruct-fp8-fast & @cf/meta/llama-3.1-8b-instruct-fp8-fast
 * - Primary Native Image Generation: @cf/black-forest-labs/flux-1-schnell
 *
 * Free-Tier & Safety Guarantees:
 * - Reads CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID securely; never logs credentials.
 * - Dynamically checks model availability via /ai/models/search when readable.
 * - Calculates conservative neuron consumption BEFORE every text or image call.
 * - Enforces a persistent daily neuron cap (8,500 / 10,000 free neurons/day).
 * - Uses CircuitBreakerRegistry & parseAndRepairJson for permanent self-recovery.
 */

import { CircuitBreakerRegistry, parseAndRepairJson } from './resilience.mjs';

export const CF_IMAGE_MODEL = '@cf/black-forest-labs/flux-1-schnell';
export const CF_TEXT_MODELS = [
  '@cf/meta/llama-3.3-70b-instruct-fp8-fast',
  '@cf/meta/llama-3.1-8b-instruct-fp8-fast',
  '@cf/meta/llama-3.1-8b-instruct',
];

const TEXT_MODEL_NEURONS = {
  '@cf/meta/llama-3.3-70b-instruct-fp8-fast': { inputPerM: 26_668, outputPerM: 204_805 },
  '@cf/meta/llama-3.1-8b-instruct-fp8-fast': { inputPerM: 4_119, outputPerM: 34_868 },
  '@cf/meta/llama-3.1-8b-instruct': { inputPerM: 25_608, outputPerM: 75_147 },
};

const DEFAULT_STEPS = 4;
const DEFAULT_TILES = 4;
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

export function estimateFluxSchnellNeurons({ tiles = DEFAULT_TILES, steps = DEFAULT_STEPS } = {}) {
  const clampedSteps = Math.max(1, Math.min(8, Number(steps) || DEFAULT_STEPS));
  const perTile = 4.8 + clampedSteps * 9.6;
  return Number((tiles * perTile).toFixed(2));
}

export function estimateTextModelNeurons(model, { inputChars = 2400, maxOutputTokens = 700 } = {}) {
  const rates = TEXT_MODEL_NEURONS[model] || TEXT_MODEL_NEURONS['@cf/meta/llama-3.3-70b-instruct-fp8-fast'];
  const estInputTokens = Math.ceil(inputChars / 3.5);
  const neurons = (estInputTokens / 1_000_000) * rates.inputPerM + (maxOutputTokens / 1_000_000) * rates.outputPerM;
  return Number(neurons.toFixed(2));
}

export function detectImageFormat(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return null;
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { mime: 'image/jpeg', ext: 'jpg' };
  }
  if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) {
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
    circuitBreakers = null,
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
    this.breakers = circuitBreakers instanceof CircuitBreakerRegistry ? circuitBreakers : new CircuitBreakerRegistry(circuitBreakers);

    const today = new Date().toISOString().slice(0, 10);
    this.usage =
      usageState && usageState.date === today
        ? { requests: [], textRequests: 0, ...usageState }
        : { date: today, imagesGenerated: 0, textRequests: 0, neuronsUsed: 0, model: CF_IMAGE_MODEL, requests: [] };
    this.discoveredModels = null;
    this.failedRequests = [];
  }

  #apiToken;
  #accountId;
  #fetch;

  getRemainingNeurons() {
    return Math.max(0, Number((this.dailyNeuronCap - this.usage.neuronsUsed).toFixed(2)));
  }

  async verifyAvailableModels() {
    if (this.discoveredModels) return this.discoveredModels;
    try {
      const url = `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(this.#accountId)}/ai/models/search`;
      const res = await this.#fetch(url, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${this.#apiToken}`,
          'Content-Type': 'application/json',
        },
        signal: AbortSignal.timeout(15_000),
      });
      if (!res.ok) {
        // Token may have Workers AI:Edit without Workers AI:Read; do not fail ai/run calls
        return null;
      }
      const json = await res.json();
      if (json?.success && Array.isArray(json.result)) {
        this.discoveredModels = new Set(json.result.map((m) => m.name).filter(Boolean));
        return this.discoveredModels;
      }
    } catch {
      // Non-fatal discovery skip
    }
    return null;
  }

  async generateTextJson({ systemPrompt, userPrompt, maxTokens = 900, temperature = 0.55 }) {
    const availableSet = await this.verifyAvailableModels();
    const candidates = CF_TEXT_MODELS.filter((m) => {
      if (this.breakers.isOpen(`cf:${m}`)) return false;
      if (availableSet && availableSet.size > 0 && !availableSet.has(m)) return false;
      return true;
    });
    const modelsToTry = candidates.length > 0 ? candidates : CF_TEXT_MODELS.filter((m) => !this.breakers.isOpen(`cf:${m}`));
    if (modelsToTry.length === 0) {
      throw new CloudflareAiError('All Cloudflare Workers AI text models have open circuit breakers', {
        code: 'CF_ALL_CIRCUITS_OPEN',
      });
    }

    let lastErr = null;
    for (const model of modelsToTry) {
      const estNeurons = estimateTextModelNeurons(model, {
        inputChars: (systemPrompt?.length || 0) + (userPrompt?.length || 0),
        maxOutputTokens: maxTokens,
      });
      if (this.usage.neuronsUsed + estNeurons > this.dailyNeuronCap) {
        throw new CloudflareAiError(
          `Daily Cloudflare neuron cap (${this.dailyNeuronCap}) would be exceeded by ${model} text request`,
          { code: 'NEURON_BUDGET_EXHAUSTED' }
        );
      }

      const endpoint = `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(this.#accountId)}/ai/run/${model}`;
      for (let attempt = 1; attempt <= 2; attempt++) {
        const startedAt = Date.now();
        try {
          const res = await this.#fetch(endpoint, {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${this.#apiToken}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              messages: [
                { role: 'system', content: systemPrompt },
                { role: 'user', content: userPrompt },
              ],
              max_tokens: maxTokens,
              temperature,
            }),
            signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
          });
          const durationMs = Date.now() - startedAt;

          if (res.status === 401 || res.status === 403) {
            throw new CloudflareAiError(`Cloudflare Workers AI auth failed (HTTP ${res.status})`, {
              code: 'CF_AUTH_ERROR',
              status: res.status,
            });
          }

          if (res.status === 429 || res.status >= 500) {
            const err = new CloudflareAiError(`Cloudflare text HTTP ${res.status} on ${model}`, {
              code: res.status === 429 ? 'CF_RATE_LIMITED' : 'CF_SERVER_ERROR',
              status: res.status,
              retryable: true,
            });
            this.failedRequests.push({ model, attempt, status: res.status, durationMs, error: err.message });
            if (attempt < 2) {
              await sleep(1500 * attempt);
              continue;
            }
            this.breakers.recordFailure(`cf:${model}`, err.message);
            lastErr = err;
            break;
          }

          const json = await res.json();
          if (!res.ok || !json?.success || json?.result?.response === undefined) {
            const msg = Array.isArray(json?.errors) && json.errors.length > 0
              ? json.errors.map((e) => e.message || JSON.stringify(e)).join('; ')
              : `HTTP ${res.status}`;
            const err = new CloudflareAiError(`Cloudflare text failed on ${model}: ${msg}`, {
              code: 'CF_TEXT_FAILED',
              status: res.status,
            });
            this.failedRequests.push({ model, attempt, status: res.status, durationMs, error: err.message });
            this.breakers.recordFailure(`cf:${model}`, err.message);
            lastErr = err;
            break;
          }

          const parsed = parseAndRepairJson(json.result.response);
          const actualUsage = json.result.usage || null;
          const actualNeurons = actualUsage
            ? estimateTextModelNeurons(model, {
                inputChars: (actualUsage.prompt_tokens || 500) * 3.5,
                maxOutputTokens: actualUsage.completion_tokens || 400,
              })
            : estNeurons;

          this.breakers.recordSuccess(`cf:${model}`);
          this.usage.textRequests += 1;
          this.usage.neuronsUsed = Number((this.usage.neuronsUsed + actualNeurons).toFixed(2));
          this.usage.requests.push({
            type: 'text',
            model,
            status: res.status,
            durationMs,
            neuronsEstimated: actualNeurons,
            usage: actualUsage,
          });

          return {
            data: parsed,
            modelUsed: model,
            provider: 'cloudflare_workers_ai',
            status: res.status,
            durationMs,
            neuronsEstimated: actualNeurons,
            usage: actualUsage,
            cost: 0,
          };
        } catch (err) {
          const durationMs = Date.now() - startedAt;
          if (err instanceof CloudflareAiError && err.code === 'CF_AUTH_ERROR') {
            this.failedRequests.push({ model, attempt, status: err.status, durationMs, error: err.message });
            throw err;
          }
          const msg = err instanceof Error ? err.message : String(err);
          this.failedRequests.push({ model, attempt, status: err?.status || null, durationMs, error: msg });
          lastErr = err;
          if (attempt < 2 && (err?.name === 'TimeoutError' || err?.code === 'CF_RATE_LIMITED')) {
            await sleep(1500);
            continue;
          }
          this.breakers.recordFailure(`cf:${model}`, msg);
          break;
        }
      }
    }

    throw lastErr || new CloudflareAiError('All Cloudflare Workers AI text models failed', { code: 'CF_TEXT_EXHAUSTED' });
  }

  async generateArtwork({ prompt, steps = DEFAULT_STEPS, seed = undefined }) {
    if (this.breakers.isOpen(`cf:${CF_IMAGE_MODEL}`)) {
      throw new CloudflareAiError(`Circuit breaker open for ${CF_IMAGE_MODEL}`, { code: 'CF_IMAGE_CIRCUIT_OPEN' });
    }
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

    const endpoint = `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(this.#accountId)}/ai/run/${CF_IMAGE_MODEL}`;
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
          this.breakers.recordFailure(`cf:${CF_IMAGE_MODEL}`, lastErr.message);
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

        this.breakers.recordSuccess(`cf:${CF_IMAGE_MODEL}`);
        this.usage.imagesGenerated += 1;
        this.usage.neuronsUsed = Number((this.usage.neuronsUsed + estimatedNeurons).toFixed(2));
        const durationMs = Date.now() - startedAt;
        this.usage.requests.push({
          type: 'image',
          model: CF_IMAGE_MODEL,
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
          model: CF_IMAGE_MODEL,
          status: res.status,
          durationMs,
          neuronsEstimated: estimatedNeurons,
          prompt: cleanPrompt,
        };
      } catch (err) {
        if (err instanceof CloudflareAiError && !err.retryable) {
          this.breakers.recordFailure(`cf:${CF_IMAGE_MODEL}`, err.message);
          throw err;
        }
        lastErr = err;
        if (attempt < 2) {
          await sleep(2000);
          continue;
        }
      }
    }

    if (lastErr) this.breakers.recordFailure(`cf:${CF_IMAGE_MODEL}`, lastErr.message);
    throw lastErr || new CloudflareAiError('Cloudflare Workers AI failed after retries', { code: 'CF_RETRY_EXHAUSTED' });
  }
}
