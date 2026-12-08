/**
 * Permanent AI Reliability Utilities:
 * - JSON response repair for recoverable formatting errors (fences, trailing commas, truncated braces).
 * - Persistent CircuitBreaker per provider/model to avoid hammering degraded endpoints.
 */

export function parseAndRepairJson(rawInput) {
  if (rawInput && typeof rawInput === 'object' && !Array.isArray(rawInput)) {
    return rawInput;
  }

  let text = String(rawInput || '').trim();
  if (!text) {
    throw new Error('Empty AI response payload');
  }

  // 1. Strip markdown code fences
  text = text
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  // 2. Direct parse attempt
  try {
    return JSON.parse(text);
  } catch {
    // Continue to repair
  }

  // 3. Extract outermost JSON object
  const first = text.indexOf('{');
  if (first === -1) {
    throw new Error('AI response contains no JSON object');
  }
  const last = text.lastIndexOf('}');
  let candidate = last > first ? text.slice(first, last + 1) : text.slice(first);

  // 4. Remove trailing commas before } or ] and control chars inside strings
  candidate = candidate
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
    .replace(/,\s*([}\]])/g, '$1');

  try {
    return JSON.parse(candidate);
  } catch {
    // 5. Balance unclosed braces/brackets for mildly truncated outputs
    let openBraces = 0;
    let openBrackets = 0;
    let inString = false;
    let escaped = false;
    for (const ch of candidate) {
      if (escaped) {
        escaped = false;
        continue;
      }
      if (ch === '\\' && inString) {
        escaped = true;
        continue;
      }
      if (ch === '"') {
        inString = !inString;
        continue;
      }
      if (!inString) {
        if (ch === '{') openBraces++;
        else if (ch === '}') openBraces--;
        else if (ch === '[') openBrackets++;
        else if (ch === ']') openBrackets--;
      }
    }
    let repaired = candidate;
    if (inString) repaired += '"';
    while (openBrackets > 0) {
      repaired += ']';
      openBrackets--;
    }
    while (openBraces > 0) {
      repaired += '}';
      openBraces--;
    }
    repaired = repaired.replace(/,\s*([}\]])/g, '$1');
    return JSON.parse(repaired);
  }
}

const DEFAULT_COOLDOWN_MS = 6 * 3600 * 1000; // 6 hours
const FAILURE_THRESHOLD = 2;

export class CircuitBreakerRegistry {
  constructor(initialState = {}) {
    this.state = initialState && typeof initialState === 'object' ? { ...initialState } : {};
  }

  isOpen(key, nowMs = Date.now()) {
    const rec = this.state[key];
    if (!rec || !rec.openUntilMs) return false;
    return nowMs < rec.openUntilMs;
  }

  recordSuccess(key) {
    this.state[key] = {
      failures: 0,
      openUntilMs: 0,
      lastSuccessAt: new Date().toISOString(),
      lastError: null,
    };
  }

  recordFailure(key, errorMsg, { nowMs = Date.now(), cooldownMs = DEFAULT_COOLDOWN_MS } = {}) {
    const prev = this.state[key] || { failures: 0, openUntilMs: 0 };
    const failures = (prev.failures || 0) + 1;
    const openUntilMs = failures >= FAILURE_THRESHOLD ? nowMs + cooldownMs : 0;
    this.state[key] = {
      failures,
      openUntilMs,
      lastFailureAt: new Date(nowMs).toISOString(),
      lastError: String(errorMsg || 'unknown').slice(0, 200),
    };
  }

  exportState() {
    return this.state;
  }
}
