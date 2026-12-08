/**
 * Official Buffer GraphQL API client (https://api.buffer.com) & Tus Media Uploader (https://uploads.buffer.com).
 *
 * Security & Reliability guarantees:
 * - Never logs API keys or Authorization headers.
 * - Uses redirect: 'manual' and strictly validates upload Location host before sending credentials.
 * - Enforces request timeouts via AbortSignal.timeout.
 * - Retries ONLY safe idempotent reads and HTTP 429 rate limits with exponential backoff.
 * - NEVER blindly retries createPost mutations on ambiguous network/5xx errors;
 *   uses reconcileRecentPost() with unique campaignId / exact caption matching instead.
 */

const BUFFER_GRAPHQL_URL = 'https://api.buffer.com';
const BUFFER_UPLOAD_URL = 'https://uploads.buffer.com/uploads';
const TRUSTED_UPLOAD_HOST = 'uploads.buffer.com';
const REQUEST_TIMEOUT_MS = 20_000;
const FREE_PLAN_QUEUE_LIMIT = 10;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function normalizeText(str) {
  return String(str || '')
    .replace(/\s+/g, ' ')
    .trim();
}

export class BufferApiError extends Error {
  constructor(message, { code = 'BUFFER_ERROR', status = null, retryable = false, ambiguous = false } = {}) {
    super(message);
    this.name = 'BufferApiError';
    this.code = code;
    this.status = status;
    this.retryable = retryable;
    this.ambiguous = ambiguous;
  }
}

export function validateTrustedUploadUrl(locationHeader, baseUrl = BUFFER_UPLOAD_URL) {
  if (!locationHeader || typeof locationHeader !== 'string') {
    throw new BufferApiError('Buffer tus upload init did not return a Location header', {
      code: 'UPLOAD_NO_LOCATION',
    });
  }
  let parsed;
  try {
    parsed = new URL(locationHeader, baseUrl);
  } catch {
    throw new BufferApiError('Buffer tus upload returned an invalid Location URL', {
      code: 'INVALID_UPLOAD_URL',
    });
  }
  if (parsed.protocol !== 'https:' || parsed.hostname !== TRUSTED_UPLOAD_HOST) {
    throw new BufferApiError(
      `Refusing to send credentials to untrusted upload host: ${parsed.protocol}//${parsed.hostname}`,
      { code: 'UNTRUSTED_UPLOAD_HOST' }
    );
  }
  return parsed.toString();
}

export class BufferClient {
  constructor(apiKey, { publishingEnabled = false, fetchImpl = globalThis.fetch } = {}) {
    if (!apiKey || typeof apiKey !== 'string' || !apiKey.trim()) {
      throw new BufferApiError('Missing BUFFER_API_KEY', { code: 'MISSING_API_KEY' });
    }
    this.#apiKey = apiKey.trim();
    this.#publishingEnabled = Boolean(publishingEnabled);
    this.#fetch = fetchImpl;
  }

  #apiKey;
  #publishingEnabled;
  #fetch;

  isPublishingEnabled() {
    return this.#publishingEnabled;
  }

  async graphql(query, variables = {}, { retryable = true, maxAttempts = 3 } = {}) {
    let lastError = null;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const res = await this.#fetch(BUFFER_GRAPHQL_URL, {
          method: 'POST',
          redirect: 'manual',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${this.#apiKey}`,
          },
          body: JSON.stringify({ query, variables }),
          signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        });

        if (res.status >= 300 && res.status < 400) {
          throw new BufferApiError(`Unexpected redirect from Buffer API (HTTP ${res.status})`, {
            code: 'UNEXPECTED_REDIRECT',
            status: res.status,
            retryable: false,
          });
        }

        if (res.status === 401 || res.status === 403) {
          throw new BufferApiError(`Buffer authentication failed (HTTP ${res.status})`, {
            code: 'AUTH_ERROR',
            status: res.status,
            retryable: false,
          });
        }

        if (res.status === 429) {
          const retryAfterSec = Number(res.headers?.get?.('retry-after') || 0);
          const delayMs = retryAfterSec > 0 ? Math.min(retryAfterSec * 1000, 30_000) : 2000 * attempt;
          if (retryable && attempt < maxAttempts) {
            await sleep(delayMs);
            continue;
          }
          throw new BufferApiError('Buffer API rate limit exceeded (HTTP 429)', {
            code: 'RATE_LIMITED',
            status: 429,
            retryable: true,
          });
        }

        if (res.status >= 500) {
          const err = new BufferApiError(`Buffer server error (HTTP ${res.status})`, {
            code: 'SERVER_ERROR',
            status: res.status,
            retryable,
            ambiguous: !retryable,
          });
          if (retryable && attempt < maxAttempts) {
            await sleep(1500 * attempt);
            continue;
          }
          throw err;
        }

        const json = await res.json();
        if (Array.isArray(json.errors) && json.errors.length > 0) {
          const msg = json.errors.map((e) => e.message).join('; ');
          throw new BufferApiError(`Buffer GraphQL error: ${msg}`, {
            code: 'GRAPHQL_ERROR',
            status: res.status,
            retryable: false,
          });
        }

        return json.data;
      } catch (err) {
        if (err instanceof BufferApiError) {
          lastError = err;
          if (!err.retryable || attempt >= maxAttempts) throw err;
        } else {
          const isTimeoutOrNet = err?.name === 'TimeoutError' || err?.name === 'AbortError' || err?.code === 'ECONNRESET';
          lastError = new BufferApiError(err?.message || 'Network failure calling Buffer API', {
            code: isTimeoutOrNet ? 'NETWORK_TIMEOUT' : 'NETWORK_ERROR',
            retryable,
            ambiguous: !retryable,
          });
          if (!retryable || attempt >= maxAttempts) throw lastError;
          await sleep(1500 * attempt);
        }
      }
    }
    throw lastError;
  }

  async getOrganizations() {
    const data = await this.graphql(`
      query GetOrganizations {
        account {
          organizations {
            id
            name
          }
        }
      }
    `);
    return data?.account?.organizations || [];
  }

  async getChannels(organizationId) {
    const data = await this.graphql(
      `
        query GetChannels($organizationId: OrganizationId!) {
          channels(input: { organizationId: $organizationId }) {
            id
            name
            service
            type
          }
        }
      `,
      { organizationId }
    );
    return data?.channels || [];
  }

  async getPinterestBoards(channelId) {
    const data = await this.graphql(
      `
        query GetPinterestBoards($channelId: ChannelId!) {
          channel(input: { id: $channelId }) {
            id
            name
            metadata {
              ... on PinterestMetadata {
                boards {
                  id
                  name
                  serviceId
                }
              }
            }
          }
        }
      `,
      { channelId }
    );
    return data?.channel?.metadata?.boards || [];
  }

  async refreshPinterestBoards(channelId) {
    const data = await this.graphql(
      `
        mutation RefreshPinterestBoards($input: RefreshPinterestBoardsInput!) {
          refreshPinterestBoards(input: $input) {
            ... on RefreshPinterestBoardsSuccess {
              boards {
                id
                name
                serviceId
              }
            }
            ... on ChannelRefreshRequired {
              message
            }
            ... on InvalidInputError {
              message
            }
            ... on MutationError {
              message
            }
          }
        }
      `,
      { input: { channelId } },
      { retryable: true, maxAttempts: 2 }
    );

    const res = data?.refreshPinterestBoards;
    if (!res) {
      throw new BufferApiError('Empty response from refreshPinterestBoards', {
        code: 'PINTEREST_REFRESH_EMPTY',
      });
    }
    if (Array.isArray(res.boards)) {
      return res.boards;
    }
    const msg = res.message || 'Failed to refresh Pinterest boards';
    const isAuthRefresh = /refresh|reconnect|token|auth|expired/i.test(msg);
    throw new BufferApiError(msg, {
      code: isAuthRefresh ? 'CHANNEL_REFRESH_REQUIRED' : 'PINTEREST_REFRESH_ERROR',
    });
  }

  async createPinterestBoard({ channelId, name, description }) {
    const input = { channelId, name };
    if (description) input.description = description;

    const data = await this.graphql(
      `
        mutation CreatePinterestBoard($input: CreatePinterestBoardInput!) {
          createPinterestBoard(input: $input) {
            ... on CreatePinterestBoardSuccess {
              board {
                id
                name
                serviceId
              }
            }
            ... on ChannelRefreshRequired {
              message
            }
            ... on InvalidInputError {
              message
            }
            ... on MutationError {
              message
            }
          }
        }
      `,
      { input },
      { retryable: false, maxAttempts: 1 }
    );

    const res = data?.createPinterestBoard;
    if (!res) {
      throw new BufferApiError('Empty response from createPinterestBoard', {
        code: 'PINTEREST_CREATE_EMPTY',
      });
    }
    if (res.board?.serviceId) {
      return res.board;
    }
    const msg = res.message || 'Failed to create Pinterest board';
    const isAuthRefresh = /refresh|reconnect|token|auth|expired/i.test(msg);
    throw new BufferApiError(msg, {
      code: isAuthRefresh ? 'CHANNEL_REFRESH_REQUIRED' : 'PINTEREST_CREATE_ERROR',
    });
  }

  /**
   * Self-recovering Pinterest board resolution:
   * 1. Checks saved boardServiceId against live boards.
   * 2. Automatically calls refreshPinterestBoards if boards are empty or saved board is stale/missing.
   * 3. Prefers "Free Online Games", otherwise any suitable GamesToPlay/public board.
   * 4. Supports one-time automatic creation via createPinterestBoard ONLY when explicitly authorized
   *    (allowCreate && canMutate) and no suitable board exists after refresh.
   */
  async resolvePinterestBoard({
    channelId,
    savedBoard = null,
    allowCreate = false,
    canMutate = false,
    preferredName = 'Free Online Games',
    preferredDescription = 'Free instant browser games, typing tests, Sudoku, puzzles, and 2-player classics at gamestoplay.online.',
  }) {
    let boards = await this.getPinterestBoards(channelId);
    let source = 'discovered';

    if (!Array.isArray(boards) || boards.length === 0) {
      boards = await this.refreshPinterestBoards(channelId);
      source = 'refreshed';
      if (!Array.isArray(boards) || boards.length === 0) {
        boards = await this.getPinterestBoards(channelId);
      }
    }

    if (savedBoard?.boardServiceId) {
      let matchedSaved = boards.find((b) => b.serviceId === savedBoard.boardServiceId);
      if (!matchedSaved) {
        boards = await this.refreshPinterestBoards(channelId);
        source = 'refreshed';
        matchedSaved = boards.find((b) => b.serviceId === savedBoard.boardServiceId);
      }
      if (matchedSaved) {
        return { board: matchedSaved, boards, source: source === 'refreshed' ? 'refreshed' : 'saved' };
      }
    }

    if (Array.isArray(boards) && boards.length > 0) {
      const exact = boards.find((b) => (b.name || '').trim().toLowerCase() === preferredName.toLowerCase());
      if (exact) return { board: exact, boards, source };

      const gamesBoard = boards.find((b) => {
        const n = (b.name || '').toLowerCase();
        return n.includes('gamestoplay') || n.includes('games to play') || n.includes('free online games') || n.includes('browser games') || n.includes('online games');
      });
      if (gamesBoard) return { board: gamesBoard, boards, source };

      const nonPrivate = boards.find((b) => !/private|secret/i.test(b.name || ''));
      return { board: nonPrivate || boards[0], boards, source };
    }

    if (allowCreate && canMutate) {
      try {
        const created = await this.createPinterestBoard({
          channelId,
          name: preferredName,
          description: preferredDescription,
        });
        return { board: created, boards: [created], source: 'created' };
      } catch (err) {
        // Prevent duplicate board creation races: refresh & reuse if Pinterest reports it already exists
        if (err instanceof BufferApiError && err.code === 'PINTEREST_CREATE_ERROR') {
          const refreshed = await this.refreshPinterestBoards(channelId).catch(() => []);
          if (refreshed.length > 0) {
            const existing = refreshed.find((b) => (b.name || '').trim().toLowerCase() === preferredName.toLowerCase()) || refreshed[0];
            return { board: existing, boards: refreshed, source: 'refreshed' };
          }
        }
        throw err;
      }
    }

    throw new BufferApiError(
      `No Pinterest boards discovered for channel "${channelId}" even after refreshPinterestBoards. ` +
        (canMutate
          ? 'Set ALLOW_PINTEREST_BOARD_CREATION=true to authorize one-time creation of "Free Online Games".'
          : 'Dry-run mode will not create a board automatically.'),
      { code: 'NO_PINTEREST_BOARD' }
    );
  }

  async getChannelPosts(organizationId, channelId, statuses = ['scheduled', 'sent'], first = 30) {
    const data = await this.graphql(
      `
        query GetChannelPosts($organizationId: OrganizationId!, $channelIds: [ChannelId!], $status: [PostStatus!], $first: Int) {
          posts(
            first: $first
            input: {
              organizationId: $organizationId
              filter: { status: $status, channelIds: $channelIds }
              sort: [{ field: createdAt, direction: desc }]
            }
          ) {
            edges {
              node {
                id
                text
                status
                channelId
                createdAt
                dueAt
              }
            }
          }
        }
      `,
      {
        organizationId,
        channelIds: [channelId],
        status: statuses,
        first,
      }
    );
    return (data?.posts?.edges || []).map((e) => e.node).filter(Boolean);
  }

  async getQueueCapacity(organizationId, channelId) {
    const scheduled = await this.getChannelPosts(organizationId, channelId, ['scheduled'], 20);
    return {
      scheduledCount: scheduled.length,
      limit: FREE_PLAN_QUEUE_LIMIT,
      remaining: Math.max(0, FREE_PLAN_QUEUE_LIMIT - scheduled.length),
      scheduledPosts: scheduled,
    };
  }

  /**
   * Uploads image bytes to Buffer's official tus upload service (https://uploads.buffer.com/uploads).
   * Validates the Location host before sending Authorization headers on PATCH.
   * Parses the completed asset object ID from the 200 OK JSON body.
   */
  async uploadImageViaTus({ buffer, filename, mimeType = 'image/png', organizationId }) {
    const encodeMeta = (val) => Buffer.from(String(val), 'utf8').toString('base64');
    const metadataHeader = [
      `filename ${encodeMeta(filename)}`,
      `filetype ${encodeMeta(mimeType)}`,
      `organizationId ${encodeMeta(organizationId)}`,
    ].join(',');

    const createRes = await this.#fetch(BUFFER_UPLOAD_URL, {
      method: 'POST',
      redirect: 'manual',
      headers: {
        Authorization: `Bearer ${this.#apiKey}`,
        'Tus-Resumable': '1.0.0',
        'Upload-Length': String(buffer.length),
        'Upload-Metadata': metadataHeader,
      },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (createRes.status === 401 || createRes.status === 403) {
      throw new BufferApiError(`Buffer media upload permission denied (HTTP ${createRes.status}; ensure assets:write scope)`, {
        code: 'UPLOAD_FORBIDDEN',
        status: createRes.status,
      });
    }
    if (!createRes.ok) {
      throw new BufferApiError(`Buffer tus upload init failed (HTTP ${createRes.status})`, {
        code: 'UPLOAD_INIT_FAILED',
        status: createRes.status,
      });
    }

    const resolvedUploadUrl = validateTrustedUploadUrl(createRes.headers?.get?.('location'));

    const patchRes = await this.#fetch(resolvedUploadUrl, {
      method: 'PATCH',
      redirect: 'manual',
      headers: {
        Authorization: `Bearer ${this.#apiKey}`,
        'Tus-Resumable': '1.0.0',
        'Upload-Offset': '0',
        'Content-Type': 'application/offset+octet-stream',
      },
      body: buffer,
      signal: AbortSignal.timeout(30_000),
    });

    if (patchRes.status >= 300 && patchRes.status < 400) {
      throw new BufferApiError(`Unexpected redirect during tus PATCH (HTTP ${patchRes.status})`, {
        code: 'UNTRUSTED_REDIRECT',
        status: patchRes.status,
      });
    }
    if (!patchRes.ok) {
      throw new BufferApiError(`Buffer tus upload PATCH failed (HTTP ${patchRes.status})`, {
        code: 'UPLOAD_PATCH_FAILED',
        status: patchRes.status,
      });
    }

    let bodyAssetId = null;
    try {
      const text = await patchRes.text();
      if (text && text.trim().startsWith('{')) {
        const json = JSON.parse(text);
        bodyAssetId = json?.id || json?.asset?.id || json?.data?.id || null;
      }
    } catch {
      // Non-JSON response; fall back to documented headers below
    }

    const assetId =
      bodyAssetId ||
      patchRes.headers?.get?.('buffer-asset-id') ||
      patchRes.headers?.get?.('x-asset-id') ||
      createRes.headers?.get?.('buffer-asset-id') ||
      null;

    if (!assetId || typeof assetId !== 'string' || !assetId.trim()) {
      throw new BufferApiError('Buffer tus upload completed without returning an asset ID in body or headers', {
        code: 'UPLOAD_NO_ASSET_ID',
      });
    }

    return { assetId: assetId.trim(), uploadUrl: resolvedUploadUrl };
  }

  /**
   * Creates/schedules a post via Buffer GraphQL createPost mutation.
   * NEVER retries automatically to prevent duplicate posts on ambiguous failures.
   */
  async createPost({ channelId, text, assets = [], metadata = undefined, mode = 'addToQueue', dueAt = undefined }) {
    if (!this.#publishingEnabled) {
      throw new BufferApiError(
        'Buffer publishing lock active: MARKETING_PUBLISHING_ENABLED must be true to create Buffer posts.',
        { code: 'PUBLISHING_LOCKED', retryable: false }
      );
    }
    const input = {
      channelId,
      text,
      schedulingType: 'automatic',
      mode,
    };
    if (dueAt) input.dueAt = dueAt;
    if (assets.length > 0) input.assets = assets;
    if (metadata && Object.keys(metadata).length > 0) input.metadata = metadata;

    const data = await this.graphql(
      `
        mutation CreateMarketingPost($input: CreatePostInput!) {
          createPost(input: $input) {
            ... on PostActionSuccess {
              post {
                id
                text
                status
                dueAt
              }
            }
            ... on LimitReachedError {
              message
            }
            ... on InvalidInputError {
              message
            }
            ... on MutationError {
              message
            }
          }
        }
      `,
      { input },
      { retryable: false, maxAttempts: 1 }
    );

    const result = data?.createPost;
    if (!result) {
      throw new BufferApiError('Empty response from createPost mutation', {
        code: 'EMPTY_CREATE_RESPONSE',
        ambiguous: true,
      });
    }
    if (result.post?.id) {
      return result.post;
    }
    throw new BufferApiError(result.message || 'Buffer createPost returned an error', {
      code: 'MUTATION_ERROR',
      retryable: false,
    });
  }

  /**
   * Reconciles an ambiguous createPost failure by checking recent scheduled/sent posts
   * using the unique campaignId (when embedded in text/URL) or exact normalized caption text.
   */
  async reconcileRecentPost(organizationId, channelId, { campaignId, captionText }) {
    const posts = await this.getChannelPosts(organizationId, channelId, ['scheduled', 'sent'], 20);
    const normTarget = normalizeText(captionText);
    return (
      posts.find((p) => {
        if (typeof p.text !== 'string') return false;
        if (campaignId && p.text.includes(campaignId)) return true;
        return normTarget.length > 0 && normalizeText(p.text) === normTarget;
      }) || null
    );
  }
}
