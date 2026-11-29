---
generated_by: "OpenAI Codex (exact model variant not exposed)"
timestamp: "2026-11-07T16:31:28.188948-06:00"
---

# Build and verify
1. Edit source HTML, `style.css`, `src/app.js`, or `data/watchfaces.json`. Experiment cards and share images are not edited in HTML: change `data/experiments.json` or `data/site.json` and follow `directives/maintain_showcase.md`.
2. Run `python3 execution/build_site.py`.
3. Run `python3 execution/verify_site.py`.
4. Serve `dist/` locally for desktop/mobile browser QA.
5. Push reviewed source; deploy the corresponding commit in Render.

Build uses an allowlist so knowledge, environment files, and temporary artifacts are excluded. CSS must keep `img { height: auto; }` because explicit HTML width/height attributes otherwise stretch the narrow phone screenshot vertically.

## Automatic watchface inventory
GitHub workflow `.github/workflows/sync-pebble.yml` checks hourly at minute17, on relevantmain pushes, or manualdispatch. It runs without the Mac or this chat. `execution/discover_catalog.py` reads public server-rendered developer data, resolves UTF8 text records as data, validates Daniel’s developerID, follows explicit pagination, rejects duplicates, and caps the page count. No login or Pebble write API.

`python3 execution/sync_catalog.py --refresh` acquires changed native200×228 previews with bounded retries. CompletePNG/GIF decoding requires `python3 -m pip install -r requirements-sync.txt`. An invalid source or large unexpected catalog drop fails the job; the published site remains unchanged. Unknown new face styles useOther. Observation dates alone do not cause source commits.

Cloud order: tests → discover/sync → build → `verify_site.py --deep` → commit/push updated catalog → compare public outputfingerprint → scoped Render hook pinned to the newcommit → poll public deployment.json for verified output. No-content-change runs skip Render. A failed deployment can recover on the next run even if the catalog itself is unchanged. Monthly repositoryheartbeat prevents long periods of no source activity; its metadata is excluded from the outputfingerprint.

The existing Render hook is stored only as GitHub Actions secretRENDER_DEPLOY_HOOK_URL. Localtemporary.env was removed after secret setup. Never print a hook URL or log secret-bearing requestexceptions. When retrieving a hook throughUI, capture it into a variable and hide it again before emitting the next pageobservation.

Manual run: `gh workflow run sync-pebble.yml --repo dbally-gis/zero-page-labs`. Optional `-f force_deploy=true` verifies a deployment even if output is unchanged. Inspect `gh run list --workflow sync-pebble.yml --repo dbally-gis/zero-page-labs` for failures. Scheduled GitHub jobs can be delayed; invalid provider-format changes need a parser fix, not a catalog wipe.

Gridcore companion source is vendored in gridcore/demo; original projects remain untouched. Original specification copies under gridcore/specs are verified by hashes in data/gridcore-provenance.json.

## Verified activation — 2026-11-07
Workflow410738005 is active. Initialpush run https://github.com/dbally-gis/zero-page-labs/actions/runs/42424934350 passed17tests, live discovery34Faces, deepimagevalidation, Renderhook deployment, and publiccommit/hash verification. Renderdep-dbnr5au7bikc73dakerg published6a6b86d. Manualrun https://github.com/dbally-gis/zero-page-labs/actions/runs/42425037120 passed with catalog_unchanged and deployment_unchanged; GitHEAD stayed6a6b86d. No localenv or Mac-owned schedule required.

## Learnings — 2026-11-08 Public fingerprint caching
Observed deployment.json headers: Cache-Control public,max-age=0,s-maxage=300 with a Cloudflare cache hit. An earlier release can remain visible at the old cache key while a fresh diagnostic query returns the new source_commit. A queued workflow may wait behind that earlier public-verification step. Read workflow status and compare the exact expected fingerprint; use a fresh diagnostic query to distinguish cache staleness from a failed deployment. Do not cancel another active owner’s release or treat push success as live verification.

## Traffic reporting — 2026-11-25
Google Analytics web stream `16414445542`, measurement ID `G-RGDHSTD8FE`, site `https://zeropagelabs.com`. Optional account data sharing disabled. Enhanced measurement: page views, scrolls, outbound clicks, downloads. Search, form, video measurement disabled.
Build injects `/src/analytics.js` into generated HTML after experiment packaging; edit the shared source rather than generated experiment HTML. New visitors must allow analytics before Google loads. Analytics settings permits withdrawal. Page addresses preserve only standard UTM labels; do not put private information in campaign labels. Google signals and ad personalization disabled. The public measurement ID is not a secret.
Reports: Pages and screens for popularity, Traffic acquisition for sources, Realtime to check collection. Counts begin at activation, omit visitors declining consent or blocking Analytics, and cannot recover historical traffic.

Dashboard: https://analytics.google.com/analytics/web/#/a417473277p565868648/reports/intelligenthome

## Learnings — 2026-11-29 Tournament best save timing
To distinguish the final-game save hook from the results page’s completed-session import, finish The Quintain in tournament mode and open a separate same-origin tournament tab before clicking See tournament results. The second tab must already show the completed personal best. Then check the result highlight, reload persistence and starting a new tournament without clearing the best. Higher/lower/tie/zero/corrupt/quota cases have focused deterministic tests in execution/test_tournament_best.mjs; they do not substitute for checking the actual finish hook. Local and public origins have separate browser records.

## Learnings — 2026-11-29 Tournament results PNG verification
Finish a real tournament, expand Your tournament results card, compare preview/accessible description to score breakdown and personal best, then click Download results PNG. Decode the actual file and inspect at full1200×1500size; a canvas preview alone does not prove export. File-share capability is runtime-dependent; do not send a test result to recipients. Cancellation/error fallback can be source-reviewed when no safe share-sheet test is available.
CUA download monitoring may time out even though the browser saved the file (observed normal Chrome export). Use bounded wait/path timeouts; inspect the actual downloaded artifact rather than treating monitor timeout as an app failure. Generated QAfixtures and exports stay in .tmp; rebuild beforefinaldeepverification to exclude temporary fixtureHTML fromdist.


### 2026-11-29 — Results PNG verification fallback
IAB download monitoring can stall or time out without producing a fresh file. Check actual download timestamps and contents; never substitute an older similarly named PNG. Chrome native download worked for a fresh normal live trilogy run and yielded the corrected challenge image. Browser ledgers are profile-specific, so a new profile needs a real completed run. Native mobile share verification remains separate from desktop export and mobile-width layout.
