# Directive: Zero Page Labs Release, QA & Launch Studio

## Goal
Provide a single, deterministic, team-grade workflow to sync external experiment repositories into `zero-page-labs`, verify every page across desktop (`1280×800`), mobile (`390×844`), and Render-accurate slashless URLs, catch visual regressions, monitor live production deployments, and produce ready-to-publish launch packs in Zero Page Labs' workshop voice.

## Architecture (3-Layer)
- **Layer 1 (Directive):** This document (`directives/zpl_release_studio.md`) + `data/studio-manifest.json`.
- **Layer 2 (Orchestration):** `execution/zpl_studio.py` CLI (`sync`, `qa`, `canary`, `launch`, `ship`) plus GitHub Actions workflows (`.github/workflows/sync-pebble.yml` and `.github/workflows/live-canary.yml`).
- **Layer 3 (Deterministic Execution):**
  - `execution/studio_sync.py` — Manifest-driven external repo syncer, parked-file guard, ZPL header verifier, `?v=` cache-buster, and source test runner.
  - `execution/studio_qa.py` — Render-accurate local server (`RenderStaticHandler` serves slashless directory URLs with HTTP 200 to faithfully expose preload-scanner/relative-asset bugs), headless Playwright Chromium multi-viewport auditor, PIL/numpy pixel visual-diff engine, and standalone interactive HTML report (`qa-report.html`).
  - `execution/studio_canary.py` — Pure-stdlib fast live HTTP/asset/slashless canary (zero Playwright dependency; safe for fast CI steps).
  - `execution/studio_launch.py` — Pillow-composited desktop+mobile `hero-pair.png` + Substack essay draft + LinkedIn post + release notes under `reports/launches/YYYY-MM-DD_<slug>/`.

## Commands
Run Playwright-backed commands using the workspace venv (`/Users/danielbally/Git/.venv/bin/python3`):

```sh
# 1. Check external repo sync & parked-file hygiene
python3 execution/zpl_studio.py sync --slug knots --check

# 2. Full end-to-end pre-flight ship (local build + verify + QA + launch kit)
/Users/danielbally/Git/.venv/bin/python3 execution/zpl_studio.py ship --slug knots

# 3. Full site-wide 38-route QA + visual-diff baseline refresh
/Users/danielbally/Git/.venv/bin/python3 execution/zpl_studio.py qa --all --update-baselines

# 4. Fast live HTTP/asset/slashless canary against production
python3 execution/zpl_studio.py canary --origin https://zeropagelabs.com

# 5. Live Playwright Chromium audit against production
/Users/danielbally/Git/.venv/bin/python3 execution/zpl_studio.py qa --all --live https://zeropagelabs.com

# 6. Full ship + commit + push + Actions watch + live canary + launch kit
/Users/danielbally/Git/.venv/bin/python3 execution/zpl_studio.py ship --slug knots --push --watch
```

## Guardrails & Edge Cases
- **Render slashless directory URLs:** Render static hosting returns `200 OK` for `/experiments/<slug>` without redirecting to `/experiments/<slug>/`. `execution/build_site.py` prevents both broken pages AND Chromium preload-scanner 404s by rewriting relative `href`/`src`/`poster`/`srcset` asset attributes to root-relative paths on every non-root `index.html` AND injecting a synchronous trailing-slash canonicalizer at the start of `<head>`.
- **Parked files:** Never ship unlinked prototypes listed under `forbidden_files` in `data/studio-manifest.json` (e.g., `src/quiz.mjs`, `src/quiz-rounds.mjs`).
- **Generated reports:** `reports/launches/` and `reports/qa/` are git-ignored so multi-MB PNGs never pollute commits or `dist/`.

## Learnings
### 2026-12-18 — First full 38-route studio sweep
- Running the Render-accurate local server with Playwright immediately exposed two real site-wide issues:
  1. Chromium's speculative preload scanner fetched relative `<link>`, `<script>`, `<img>`, `<video poster>`, and `<img srcset>` assets on slashless URLs before inline JS redirected — fixed at build time in `build_site.py`.
  2. `/chroma-run/` threw an uncaught `TypeError` on every load because `thumbwords/screenshots.js` assumed `.tw-gallery` and `.tw-player` existed — fixed with null guards.
- High-concurrency local pages (`slideways-open-road` loads 40+ ES modules concurrently) exceeded Python's default `ThreadingHTTPServer` backlog of 5; raising `request_queue_size = 128` eliminated all local `ERR_CONNECTION_RESET` flakiness.
