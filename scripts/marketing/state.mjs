import fs from 'node:fs';
import path from 'node:path';

export class MarketingStateError extends Error {
  constructor(message) {
    super(message);
    this.name = 'MarketingStateError';
  }
}

/**
 * Loads persistent marketing history strictly.
 * NEVER silently resets missing (when requireExisting=true) or corrupted history files,
 * preventing accidental duplicate publishing.
 */
export function loadMarketingHistory(historyPath, { requireExisting = false } = {}) {
  if (!fs.existsSync(historyPath)) {
    if (requireExisting) {
      throw new MarketingStateError(
        `Persistent marketing history file missing at "${historyPath}". Refusing to publish without duplicate-prevention state.`
      );
    }
    return { schemaVersion: 1, updatedAt: null, entries: [] };
  }

  let raw;
  try {
    raw = fs.readFileSync(historyPath, 'utf8');
  } catch (err) {
    throw new MarketingStateError(`Failed to read marketing history "${historyPath}": ${err?.message || err}`);
  }

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch (err) {
    throw new MarketingStateError(
      `Corrupted marketing history JSON at "${historyPath}" (${err?.message || err}). Refusing to reset history.`
    );
  }

  if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.entries)) {
    throw new MarketingStateError(
      `Invalid marketing history schema at "${historyPath}": "entries" array is required. Refusing to reset history.`
    );
  }

  return parsed;
}

export function getSavedPinterestBoard(history) {
  const b = history?.pinterestBoard;
  if (b && typeof b.boardServiceId === 'string' && b.boardServiceId.trim()) {
    return b;
  }
  return null;
}

export function setSavedPinterestBoard(history, board, channelId) {
  if (!board?.serviceId) return;
  history.pinterestBoard = {
    boardServiceId: board.serviceId,
    boardId: board.id || null,
    name: board.name || 'Free Online Games',
    channelId: channelId || null,
    verifiedAt: new Date().toISOString(),
  };
}

export function clearSavedPinterestBoard(history) {
  delete history.pinterestBoard;
}

/**
 * Atomically persists marketing history (temp file + rename).
 * Throws immediately if state cannot be written so publishing halts safely.
 */
export function getApprovedQueue(history) {
  return Array.isArray(history?.approvedQueue) ? history.approvedQueue : [];
}

export function enqueueApprovedCampaign(history, item) {
  if (!Array.isArray(history.approvedQueue)) history.approvedQueue = [];
  history.approvedQueue.push({
    id: item.id,
    gameId: item.gameId,
    platform: item.platform,
    creativeId: item.creativeId,
    creativeFilePath: item.creativeFilePath,
    captionText: item.captionText,
    captionHash: item.captionHash,
    pinTitle: item.pinTitle || null,
    boardServiceId: item.boardServiceId || null,
    destinationUrl: item.destinationUrl,
    campaignId: item.campaignId,
    qualityScore: item.qualityScore ?? null,
    createdAt: new Date().toISOString(),
  });
  history.approvedQueue = history.approvedQueue.slice(-30);
}

export function dequeueApprovedCampaign(history, platform) {
  if (!Array.isArray(history.approvedQueue)) return null;
  const idx = history.approvedQueue.findIndex(
    (q) => q.platform === platform && q.creativeFilePath && fs.existsSync(q.creativeFilePath)
  );
  if (idx === -1) return null;
  const [item] = history.approvedQueue.splice(idx, 1);
  return item;
}

export function saveMarketingHistory(historyPath, history) {
  const dir = path.dirname(historyPath);
  fs.mkdirSync(dir, { recursive: true });
  const payload = {
    schemaVersion: 1,
    updatedAt: new Date().toISOString(),
    ...(history.pinterestBoard ? { pinterestBoard: history.pinterestBoard } : {}),
    ...(history.aiUsage ? { aiUsage: history.aiUsage } : {}),
    ...(history.cfAiUsage ? { cfAiUsage: history.cfAiUsage } : {}),
    ...(history.circuitBreakers ? { circuitBreakers: history.circuitBreakers } : {}),
    approvedQueue: getApprovedQueue(history),
    entries: history.entries.slice(-1000),
  };
  const tmpPath = `${historyPath}.${process.pid}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(payload, null, 2), 'utf8');
  fs.renameSync(tmpPath, historyPath);
}

export function isDuplicateCampaign({ history, gameId, platform, captionHash, cooldownDays = 21 }) {
  const cutoffMs = Date.now() - cooldownDays * 86_400_000;
  return history.entries.some((entry) => {
    if (entry.status === 'failed') return false;
    if (entry.captionHash === captionHash) return true;
    if (entry.gameId === gameId && entry.platform === platform) {
      const ts = Date.parse(entry.scheduledDate || entry.createdAt || 0);
      if (!Number.isNaN(ts) && ts >= cutoffMs) return true;
    }
    return false;
  });
}

export function recordMarketingEntry(history, entry) {
  history.entries.push({
    gameId: entry.gameId,
    platform: entry.platform,
    creativeId: entry.creativeId,
    captionHash: entry.captionHash,
    utmContent: entry.utmContent,
    scheduledDate: entry.scheduledDate,
    bufferPostId: entry.bufferPostId || null,
    status: entry.status,
    createdAt: new Date().toISOString(),
  });
}
