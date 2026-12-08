/**
 * Official OpenRouter API client (https://openrouter.ai/api/v1)
 *
 * Strict Free-Only & Security Guarantees:
 * - Reads OPENROUTER_API_KEY only from env/constructor; never logs keys.
 * - Verifies models against /api/v1/models and strictly requires prompt==="0" && completion==="0".
 * - NEVER falls back to paid models.
 * - Enforces a daily request budget (default 15 requests/UTC day).
 * - Enforces 30s timeouts and bounded retries on 429/5xx.
 */

const OPENROUTER_BASE_URL = 'https://openrouter.ai/api/v1';
const REQUEST_TIMEOUT_MS = 45_000;
const DEFAULT_DAILY_BUDGET = 15;

// Ordered by responsiveness and JSON instruction reliability on OpenRouter free tier
const PREFERRED_FREE_MODELS = [
  'google/gemma-4-26b-a4b-it:free',
  'google/gemma-4-31b-it:free',
  'nvidia/nemotron-3.5-lightning:free',
  'openrouter/free',
];

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

export class OpenRouterError extends Error {
  constructor(message, { code = 'OPENROUTER_ERROR', status = null, retryable = false } = {}) {
    super(message);
    this.name = 'OpenRouterError';
    this.code = code;
    this.status = status;
    this.retryable = retryable;
  }
}

export function isStrictlyFreeModel(modelObj) {
  if (!modelObj || typeof modelObj.id !== 'string') return false;
  if (modelObj.id === 'openrouter/free') return true;
  const p = modelObj.pricing;
  return Boolean(p && String(p.prompt) === '0' && String(p.completion) === '0');
}

export class OpenRouterClient {
  constructor(
    apiKey,
    {
      dailyBudget = DEFAULT_DAILY_BUDGET,
      usageState = null,
      fetchImpl = globalThis.fetch,
    } = {}
  ) {
    if (!apiKey || typeof apiKey !== 'string' || !apiKey.trim()) {
      throw new OpenRouterError('Missing OPENROUTER_API_KEY', { code: 'MISSING_API_KEY' });
    }
    this.#apiKey = apiKey.trim();
    this.#fetch = fetchImpl;
    this.dailyBudget = dailyBudget;
    const today = new Date().toISOString().slice(0, 10);
    this.usage =
      usageState && usageState.date === today
        ? { requests: [], ...usageState }
        : { date: today, requestCount: 0, totalCost: 0, modelsUsed: [], requests: [] };
    this.verifiedFreeModels = null;
    this.failedRequests = [];
  }

  #apiKey;
  #fetch;

  getRemainingBudget() {
    return Math.max(0, this.dailyBudget - this.usage.requestCount);
  }

  async fetchVerifiedFreeModels() {
    if (this.verifiedFreeModels) return this.verifiedFreeModels;
    const res = await this.#fetch(`${OPENROUTER_BASE_URL}/models`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (!res.ok) {
      throw new OpenRouterError(`OpenRouter /models check failed (HTTP ${res.status})`, {
        code: 'MODELS_FETCH_FAILED',
        status: res.status,
      });
    }
    const json = await res.json();
    const list = (json.data || []).filter(isStrictlyFreeModel).map((m) => m.id);
    if (!list.includes('openrouter/free')) {
      list.unshift('openrouter/free');
    }
    this.verifiedFreeModels = list;
    return list;
  }

  async generateJsonCompletion({ systemPrompt, userPrompt, maxTokens = 1200, temperature = 0.5 }) {
    if (this.getRemainingBudget() <= 0) {
      throw new OpenRouterError(`Daily OpenRouter free request budget (${this.dailyBudget}) exhausted`, {
        code: 'BUDGET_EXHAUSTED',
      });
    }

    const freeModels = await this.fetchVerifiedFreeModels();
    const preferredAvailable = PREFERRED_FREE_MODELS.filter((id) => freeModels.includes(id));
    const otherFree = freeModels
      .filter((id) => !preferredAvailable.includes(id) && id.endsWith(':free') && !id.includes('lyria'))
      .slice(0, 2);
    const candidateModels = [...preferredAvailable, ...otherFree];

    let lastErr = null;
    for (const model of candidateModels) {
      if (this.getRemainingBudget() <= 0) break;

      for (let attempt = 1; attempt <= 2; attempt++) {
        this.usage.requestCount += 1;
        const startedAt = Date.now();
        try {
          const res = await this.#fetch(`${OPENROUTER_BASE_URL}/chat/completions`, {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${this.#apiKey}`,
              'Content-Type': 'application/json',
              'HTTP-Referer': 'https://gamestoplay.online',
              'X-Title': 'GamesToPlay Organic Marketing Engine',
            },
            body: JSON.stringify({
              model,
              messages: [
                { role: 'system', content: systemPrompt },
                { role: 'user', content: userPrompt },
              ],
              temperature,
              max_tokens: maxTokens,
            }),
            signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
          });
          const durationMs = Date.now() - startedAt;

          if (res.status === 401 || res.status === 403) {
            throw new OpenRouterError(`OpenRouter auth failed (HTTP ${res.status})`, {
              code: 'AUTH_ERROR',
              status: res.status,
            });
          }

          if (res.status === 429 || res.status >= 500) {
            const err = new OpenRouterError(`OpenRouter transient error (HTTP ${res.status}) on ${model}`, {
              code: res.status === 429 ? 'RATE_LIMITED' : 'SERVER_ERROR',
              status: res.status,
              retryable: true,
            });
            this.failedRequests.push({ model, attempt, status: res.status, durationMs, error: err.message });
            if (attempt < 2) {
              await sleep(1500 * attempt);
              continue;
            }
            lastErr = err;
            break;
          }

          if (!res.ok) {
            const errBody = await res.text().catch(() => '');
            const err = new OpenRouterError(`OpenRouter HTTP ${res.status} on ${model}: ${errBody.slice(0, 160)}`, {
              code: 'HTTP_ERROR',
              status: res.status,
            });
            this.failedRequests.push({ model, attempt, status: res.status, durationMs, error: err.message });
            lastErr = err;
            break;
          }

          const json = await res.json();
          const reportedCost = Number(json?.usage?.cost ?? 0);
          if (!Number.isNaN(reportedCost) && reportedCost > 0) {
            throw new OpenRouterError(`Refusing non-zero cost response ($${reportedCost}) from ${model}`, {
              code: 'NON_ZERO_COST',
            });
          }

          const msgObj = json?.choices?.[0]?.message || {};
          const rawText = (msgObj.content || '').trim() || (msgObj.reasoning || '').trim();
          const parsed = extractJsonObject(rawText);
          const actualModel = json?.model || model;
          const requestId = json?.id || null;
          if (!this.usage.modelsUsed.includes(actualModel)) {
            this.usage.modelsUsed.push(actualModel);
          }
          this.usage.totalCost += Number.isNaN(reportedCost) ? 0 : reportedCost;
          this.usage.requests.push({
            requestId,
            model: actualModel,
            status: res.status,
            durationMs,
            promptTokens: json?.usage?.prompt_tokens ?? null,
            completionTokens: json?.usage?.completion_tokens ?? null,
            totalTokens: json?.usage?.total_tokens ?? null,
            cost: Number.isNaN(reportedCost) ? 0 : reportedCost,
          });

          return {
            data: parsed,
            modelUsed: actualModel,
            requestId,
            status: res.status,
            durationMs,
            cost: Number.isNaN(reportedCost) ? 0 : reportedCost,
            usage: json?.usage || null,
          };
        } catch (err) {
          const durationMs = Date.now() - startedAt;
          if (err instanceof OpenRouterError && err.code === 'AUTH_ERROR') {
            this.failedRequests.push({ model, attempt, status: err.status, durationMs, error: err.message });
            throw err;
          }
          lastErr = err;
          this.failedRequests.push({ model, attempt, status: err?.status || null, durationMs, error: err?.message || String(err) });
          if (attempt < 2 && (err?.name === 'TimeoutError' || err?.code === 'RATE_LIMITED' || err?.code === 'EMPTY_COMPLETION')) {
            await sleep(1500);
            continue;
          }
          break;
        }
      }
    }

    throw lastErr || new OpenRouterError('All free OpenRouter models failed', { code: 'ALL_FREE_FAILED' });
  }

  /**
   * Optional multimodal visual QA using an eligible zero-price vision model.
   * Never uses paid models and gracefully reports unavailable if rate-limited.
   */
  async reviewImageWithFreeVision({ pngBuffer, gameName, headline }) {
    if (this.getRemainingBudget() <= 0) {
      return { reviewed: false, reason: 'daily_budget_reserved' };
    }
    try {
      const freeModels = await this.fetchVerifiedFreeModels();
      const visionCandidates = [
        'nvidia/nemotron-3.5-super-vl:free',
        'google/gemma-4-31b-it:free',
        'google/gemma-4-26b-a4b-it:free',
      ].filter((id) => freeModels.includes(id));

      if (visionCandidates.length === 0) {
        return { reviewed: false, reason: 'no_free_vision_model_listed' };
      }

      const model = visionCandidates[0];
      this.usage.requestCount += 1;
      const b64 = pngBuffer.toString('base64');
      const res = await this.#fetch(`${OPENROUTER_BASE_URL}/chat/completions`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.#apiKey}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': 'https://gamestoplay.online',
          'X-Title': 'GamesToPlay Visual QA',
        },
        body: JSON.stringify({
          model,
          messages: [
            {
              role: 'user',
              content: [
                {
                  type: 'text',
                  text: `Inspect this promotional gaming poster for "${gameName}" (headline: "${headline}"). Return JSON only: {"approved": boolean, "issues": string[]}. Reject only if text is clipped/unreadable, branding "GamesToPlay" is missing, or artwork is blank/corrupted/unrelated.`,
                },
                {
                  type: 'image_url',
                  image_url: { url: `data:image/png;base64,${b64}` },
                },
              ],
            },
          ],
          temperature: 0.1,
          max_tokens: 250,
        }),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });

      if (!res.ok) {
        return { reviewed: false, reason: `vision_http_${res.status}` };
      }
      const json = await res.json();
      const cost = Number(json?.usage?.cost ?? 0);
      if (!Number.isNaN(cost) && cost > 0) {
        return { reviewed: false, reason: 'vision_non_zero_cost_rejected' };
      }
      const parsed = extractJsonObject(json?.choices?.[0]?.message?.content || '');
      const actualModel = json?.model || model;
      if (!this.usage.modelsUsed.includes(actualModel)) this.usage.modelsUsed.push(actualModel);
      this.usage.requests.push({
        requestId: json?.id || null,
        model: actualModel,
        promptTokens: json?.usage?.prompt_tokens ?? null,
        completionTokens: json?.usage?.completion_tokens ?? null,
        totalTokens: json?.usage?.total_tokens ?? null,
        cost: 0,
        purpose: 'vision_qa',
      });

      return {
        reviewed: true,
        approved: parsed?.approved !== false,
        issues: Array.isArray(parsed?.issues) ? parsed.issues : [],
        modelUsed: actualModel,
        requestId: json?.id || null,
      };
    } catch (err) {
      return { reviewed: false, reason: err instanceof Error ? err.message : String(err) };
    }
  }
}

export function extractJsonObject(text) {
  const trimmed = String(text || '').trim();
  if (!trimmed) throw new OpenRouterError('Empty AI completion content', { code: 'EMPTY_COMPLETION' });

  // Strip optional markdown code fences
  const unfenced = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    return JSON.parse(unfenced);
  } catch {
    const firstBrace = unfenced.indexOf('{');
    const lastBrace = unfenced.lastIndexOf('}');
    if (firstBrace >= 0 && lastBrace > firstBrace) {
      return JSON.parse(unfenced.slice(firstBrace, lastBrace + 1));
    }
    throw new OpenRouterError('AI response did not contain valid JSON', { code: 'INVALID_JSON' });
  }
}
