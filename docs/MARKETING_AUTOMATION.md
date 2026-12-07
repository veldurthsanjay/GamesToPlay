# GamesToPlay Automated Organic Marketing Engine

Zero-cost, privacy-safe social media marketing automation for `https://gamestoplay.online/` using GitHub Actions, headless Chrome creative generation, and the official Buffer GraphQL API (`https://api.buffer.com`).

---

## 1. Architecture Overview

- **Game Discovery (`scripts/marketing/game-discovery.mjs`)**: Evaluates the authoritative TypeScript game registry (`src/data/game-registry.ts`), cross-checked against `public/games-catalog.json` and `public/sitemap.xml` so only live, canonical, playable games are promoted.
- **Buffer GraphQL & Tus Client (`scripts/marketing/buffer-client.mjs`)**:
  - Uses `POST https://api.buffer.com` with `Authorization: Bearer $BUFFER_API_KEY` and `redirect: 'manual'`.
  - Discovers organizations, connected Instagram/Facebook/Pinterest channels, and self-recovers Pinterest `boardServiceId`s via `channel.metadata.boards` → `refreshPinterestBoards` → (only if explicitly authorized via `ALLOW_PINTEREST_BOARD_CREATION=true` and zero boards exist) one-time `createPinterestBoard` (`Free Online Games`), persisting `boardServiceId` in `history.json`.
  - Isolates Pinterest failures so Instagram and Facebook marketing continue independently.
  - Enforces Buffer Free Plan queue limits (max 10 scheduled posts/channel; rolling queue target of 5 posts/week).
  - Uploads PNG creatives via Buffer's official `tus` service (`https://uploads.buffer.com`), strictly validates the `Location` host (`uploads.buffer.com` over HTTPS) before forwarding `Authorization` on `PATCH`, and reads the completed asset `id` from the `200 OK` JSON response.
  - Never blindly retries `createPost` on ambiguous errors; reconciles against recent channel posts using the unique `campaignId` or exact normalized caption text.
- **Creative Generator (`scripts/marketing/creative-generator.mjs`)**:
  - Verifies HTTP `200`, full page load, non-404 content, and an active game-stage element (`#game-stage, [data-game-stage], main section`) before capturing a genuine gameplay screenshot (skipping any invalid capture).
  - Rotates 4 branded templates across campaigns per platform at exact dimensions:
    - Instagram portrait: `1080 × 1350`
    - Facebook landscape: `1200 × 630`
    - Pinterest portrait: `1000 × 1500`
- **Deterministic Captions & UTM Attribution (`scripts/marketing/captions.mjs`)**:
  - Generates platform-specific English copy across 9 themes without paid AI APIs.
  - Appends `utm_source=<platform>&utm_medium=organic_social&utm_campaign=gamestoplay_organic&utm_content=<campaignId>`.
- **Duplicate Prevention (`scripts/marketing/state.mjs`)**:
  - Stores campaign history (`history.json`) on an automatically initialized, isolated `marketing-state` orphan branch so `main` and Cloudflare Workers deployments are never triggered.
  - Refuses to publish if `history.json` is missing unexpectedly, corrupted, or cannot be saved atomically, and persists each scheduled post immediately.

---

## 2. Two-Stage Safety Controls & GitHub Actions Steps

Recurring automation (`MARKETING_RECURRING_ENABLED`) and controlled live test approval (`MARKETING_CONTROLLED_TEST_APPROVED`) are **strictly separated** and both default to `'false'`.

1. **GitHub Dry-Run (No Publishing)**:
   - Go to **Actions → Organic Social Marketing Automation → Run workflow**.
   - Keep `dry_run=true`, `controlled_test=true`.
   - The workflow automatically initializes `marketing-state` if missing, validates `BUFFER_API_KEY`, verifies Instagram/Facebook/Pinterest channels and Pinterest boards (failing clearly if any are missing), and uploads PNG creative previews + `run-report.md` as workflow artifacts.
2. **Controlled Live Test (1 Post per Channel, Recurring Still OFF)**:
   - Under **Settings → Secrets and variables → Actions → Variables**, create **`MARKETING_CONTROLLED_TEST_APPROVED`** = `true` (leave `MARKETING_RECURRING_ENABLED` unset/`false`).
   - Run `workflow_dispatch` with `dry_run=false` and `controlled_test=true`.
   - Verify the 3 queued posts in Buffer (image asset, caption, Pinterest board, UTM link) and `history.json` on `marketing-state`.
3. **Activate Recurring Schedule (Only After Approving Controlled Test)**:
   - Set Repository Variable **`MARKETING_RECURRING_ENABLED`** = `true` (and optionally remove `MARKETING_CONTROLLED_TEST_APPROVED`).
   - The `Mon–Fri 14:00 UTC` schedule will maintain a rolling 5-post/week queue automatically.

---

## 3. Limitations & Maintenance Notes

- **GitHub Scheduled Workflow Inactivity Rule**: GitHub automatically disables scheduled workflows (`on.schedule`) if a repository has no commits on the default branch for **60 consecutive days**.
- **Buffer `BUFFER_API_KEY` Scope**: Uploading images to `https://uploads.buffer.com` requires the Buffer API key to include the `assets:write` scope.
- **GA4 Reporting Separation**: Social impressions/clicks come from Buffer/platform insights; website visitors, `game_start`, and `game_complete` events are viewed in GA4 Acquisition reports (`utm_campaign=gamestoplay_organic`).
