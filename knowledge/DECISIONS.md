---
generated_by: "OpenAI Codex (exact model variant not exposed)"
timestamp: "2026-11-07T16:31:28.188948-06:00"
---

# Decisions
## 2026-12-14 — How High live foreground
Reuse Maritime’s vendored Three.js 0.160.1 for the trees and shadows. Keep the distant range in CSS and scales in SVG so the experiment remains usable without WebGL. Include the maritime vendor module when packaging the experiment separately.

## 2026-11-07 — Small static website
Use plain HTML/CSS/JS with a standard-library Python packaging script. A showcase with three routes does not need React or a server runtime. Render is the user-selected host. Publish only the allowlisted `dist/` output.

## 2026-11-07 — Released content
Apple’s public listing advertises six games as of this date. Use released v1 screenshots rather than local seven-game beta assets. Fifteen watchface listings are taken from round release evidence; T9 is omitted because its known reported failure remains unresolved.

## 2026-11-07 — Complete public catalog and Gridcore
Use the terminal browser-observed public developer catalog as the gallery membership contract. Include categoryFaces; exclude PickleballKeeper,VolleyKeeper,Constellation,SatelliteOverpass. Retire ClassicLCD,Triangle,Lume from the site because current public pages report Application not found. Replace hardcoded15counts with catalog-derived counts.

Daniel explicitly approved Gridcore in Labs as an experiment supporting Globe & Atlas identity. Preserve canonical specs byte-for-byte; link original master-branch repository. Host a source-adapted companion demo with synthetic-data disclosure. Keep Labs branding distinct.

## 2026-11-07 — Hourly cloud synchronization
Use deterministic GitHub Actions instead of a laptop-owned timer or recurring LLM task. Discover via the public developer page’s serverdata; keep the static website fast. Commit validated source before calling the existing Render deployment hook. Compare output hashes to skip unchanged deployments and recover failed ones. Store the hook in a GitHub Actions secret. Preserve the last successful site on discovery/acquisition/build/deploy failure.

## 2026-11-07 — Browser-native public experiments
Publish curated adaptations within the existing static Render site. Retro's Python/Streamlit runtime was ported to Canvas and a module worker, avoiding a new backend and keeping images local. Lexical's production bundle is committed with the adapted source plus a correspondence manifest, allowing Python-only Render builds. Remove URL imports instead of shipping the local /proxy or external content relays. Keep local paste/file intake, bounded inputs, original sample, self-hosted font, graphics fallback, and a Labs return route. Original workshop apps remain untouched. User explicitly authorized public launch.

## Lexical canonical model and local results — 2026-11-07
One deterministic token model owns colors, occurrences, spelling positions and synthetic sheets. Instanced 3D and complete SVG 2D consume it; 2D never silently samples. Decorative particles default off. PNG exports include passage context and Labs credit. Built-in links contain bounded view settings without passage text; custom sessions download locally as JSON and restore text/settings/camera. Original lexical-viz remains untouched.

## Maritime — 2026-11-07
Approved direction: predominantly tactical overhead watch-and-explore experience, with optional atmospheric perspective. Implement four illustrative encounters spanning galley, sailing and steam fleets rather than a command game. Keep historical sequence source-linked; label routes, spacing, timing and enlarged ships schematic. Use curated questions for this release; no live AI historian is claimed. Suppress Yalu weapon sectors until ship-specific mountings are researched. Alternative rejected: applying sailing broadside geometry to every armoured vessel, which would teach a false relationship.

## Lexical workspace consolidation — 2026-11-08
User feedback favored an obvious custom-text action and fewer competing scroll areas. The default surface is now one chart, with selected words and compact occurrence controls. Reading and view options use separate native dialogs. Excerpt sidebar removed; recurrence analysis is optional within settings. On phones/short screens, one page scroll preserves usable chart height rather than clipping controls. See domain/lexical-workspace-flow.md.

## Lexical responsive chart and browser URL import — 2026-11-08
Use landscape sheet spreads and projected camera fitting to fill the chart rather than magnifying overlapping portrait planes. Preserve canonical occurrence identity. URL import remains browser-only; bundle the specifically requested Gutenberg default with its original license because its endpoint does not permit cross-origin browser reads. Other URLs require permission from their origin. Split long sources into explicit editable20k sections instead of silently truncating or rendering an unbounded whole book.

## Restore the defining3D book — 2026-11-08
User correction supersedes the landscape3D spread decision above. The dimensional portrait-page book is the primary visualization; keep its depth-separated pages and recurring-word threads. Camera/viewport improvements must preserve it. Landscape spreads remain a2D fallback. Sherlock Holmes is now the embedded default illustration. See domain/lexical-book-identity.md and the associated failure record.

## Give the book the window — 2026-11-08
Preserve the dimensional portrait book while enlarging its canvas. Default desktop book focus puts nonessential word-editing rows on demand and keeps compact edge controls. Reframing responds to the larger canvas; page geometry is unchanged. Phone layout remains unchanged because the book already fills its available width.

## Whole-book default with bounded views — 2026-11-08
The user expects the complete Sherlock book, not an opening excerpt. Embed the licensed full body; retain bounded custom intake. Offer top ten mapped-word tags while initially following one, matching original lexical-viz behavior. Normalize spacing beyond8sheets and batch page geometry instead of discarding source/pages. Keep reader DOM bounded with source-offset-preserving sections; search and model still cover the entire book.

## Overview before focused reading — 2026-11-08
Fresh Lexical visits show a complete-book point cloud before focused threads. Use one batched point geometry instead of tens of thousands of sphere meshes; preserve canonical word positions, full source and portrait pages. Keep Holmes active through the tutorial; word selection is the transition into focus. Explicit saved/shared views bypass the default introduction unless overview was saved.

## Visit memory and genuinely unfiltered intro — 2026-11-08
Separate introduction visibility from the selected view. Overview draws all mapped word points without highlighted paths; an explicit word choice introduces its thread. Remember a validated compact view locally after the intro is seen, preserving explicit shared links and replaying without replacing the saved view. Built-ins use source IDs instead of duplicated text; custom text remains local and bounded.

## 2026-11-16 — One list of experiments; share tags added at build time
- **Decision:** `data/experiments.json` is the only place an experiment's title, number, date, status and card text live. `execution/site_content.py` renders the Experiments page cards and the home page section from it. Numbers are derived from list order, which must be oldest first.
- **Why:** the cards were hand-written on two pages. The home page showed three of seven experiments and the numbering had drifted (06, 04, 05 on one page; 07, 06, 04, 05 on the other).
- **Decision:** share tags (`og:image`, `twitter:card`, missing `og:title`/`og:description`/canonical) are added to `dist/` pages by the build, never to source pages.
- **Why:** Lexical and Rack Lab are attested bundles; editing their `index.html` would break the source/output hash check. One injection point also covers all 13 pages.
- **Decision:** share images are photographed locally with Chrome by `execution/build_share_cards.py` and committed. `data/share-cards.json` records a hash of each card's text and artwork and a hash of the image file; `verify_site.py` fails when a card is stale or the shipped image is not the recorded one. It cannot tell whether an image was photographed with the right fonts, so look at each new image.
- **Alternatives considered:** rendering images in CI (needs a browser in the hourly job); drawing them with Pillow (would not match the site's type).
- **Decision:** the watchfaces share image uses two fixed copies (`assets/share-watch-one.png`, `-two.png`), not catalog files.
- **Why:** catalog image names change when the hourly sync runs. A share image tied to them would go stale and fail the unattended build, which has no browser to rebuild it.
- **Decision:** the visitor counter is wired for GoatCounter and stays off until `analytics.goatcounter` in `data/site.json` holds a site code. Daniel has not chosen a provider; GoatCounter is Claude Code's suggestion.

## 2026-11-28 — Tournament collection page
Use /tournament/ as a static collection front door rather than registering a fourth experiment/game. The catalogue keeps the three actual games; each card links to the collection, and each game's trilogy navigation returns to it. Reuse the published painted field, rider and covers; no new art provenance or game rules. Add the root directory to the public build allowlist and catalogue build fixture together. Share metadata lives in data/site.json with a generated tournament share card.

## 2026-11-28 — Ordered tournament ledger
Keep individual game rules and personal bests intact. Tournament mode is opt-in through a run-id query parameter; versioned sessionStorage tracks an ordered ledger of completed games in the same tab. Scores are raw signed sums with a per-game breakdown; Ring Run consequently has the largest contribution, explained in the UI. Completion hooks record actual final scores, including early-ending Westminster bouts. Earlier scores survive interrupted/reloaded current games; incomplete game state is intentionally not serialized. Pure validation rejects wrong-order, duplicate, stale-run and malformed score writes. Current storage is reread before each completion so an old page cannot overwrite new progress. No account, network score service or cross-tab synchronization. If browser storage is blocked, show a message and retain standalone game entry points.

## 2026-11-28 — Equal tournament contributions (supersedes raw combined sum)
Each event contributes0–100 tournament points; combined maximum300. Retain native score in the breakdown. Westminster target6native spear points (three clean helm strikes), with100for the player's unhorsing at any bout length, following native merit. Native penalties reduce conversion, floored0; unhorsing retains priority even if prior faults lowered native score. Ring target2400 is its theoretical perfect all-small-ring multiplier total; Quintain target150 is its perfect hit/duck total. Round each contribution to an integer before summing so the breakdown adds exactly. Equal ceilings are not a claim of identical difficulty or expected score distributions.
Version2 session key/schema stores explicit Westminster unhorsing metadata. Keep old version1 raw ledgers untouched in their own key; show a new-run notice instead of guessing whether an old3point bout was three body strikes or an early unhorsing. New tournament points are recomputed from validated native scores, never independently persisted.

## 2026-11-28 — Practical Ring Run conversion (supersedes perfect-score weighting)
The theoretical2400point run proved a poor calibration target: repeated observed40raw native runs yielded just2tournament points, and Daniel explicitly rejected that weighting. Keep100pergame/300combined, but give Ring Run two continuous linear segments:0–100raw maps0–50tournament;100–400raw maps50–100; scores above400cap100. Examples:10=>5,40=>20,80=>40,100=>50,200=>67,300=>83,400=>100. This rewards early progress and preserves stronger-run headroom. It is a design hypothesis anchored to observed40point runs, not a measured population percentile. Westminster/Quintain conversions and native game rules remain.
Retain v2raw ledger and metadata; recompute contributions on read so existing runs benefit without erasure or restart. Whole-point rounding and exactsum remain. Tuning should next be judged by Daniel’s active play across weak/moderate/strong Ring runs; equal ceilings alone did not establish equal practical weighting.

Independent active native review of the new curve:370game points from20/30rings,67%accuracy,beststreak8,little3 converted95/100. Westminster50+Ring95 banked145 and survivedreload. This supports400as a strong-run target without claiming a player percentile; the earlier repeated40point runs remain the modest anchor at20/100.

## 2026-11-29 — Browser-local tournament personal best
Store a validated completed three-event ledger in localStorage, separate from the current sessionStorage run and each native game’s best. Key zpl-tournament-best-practical-v1 is scoped to the current practical scoring curve; future incompatible scoring seasons should retain this record and choose a new key or explicitly migrate it. Derive the0–300best from its native scores and metadata. Only complete validated ledgers qualify, including0; higher totals replace, ties/lower/incomplete totals never overwrite. Preserve the previous best and record-setting run id to distinguish first/new/matched best on results without fake improvement on reload.
Save immediately after successful final-event session commit, then retry/import from a valid completed session on the hub. Best-save failures are separate from tournament result persistence, so they cannot strand a completed run. Hub displays an actionable save message. Starting a new tournament does not clear the best. Storage events refresh other open hub tabs. No server/account or new dependency.

## 2026-11-29 — Browser-generated tournament results image
Generate a1200×1500portraitPNG in the browser for validated completed tournaments. Card snapshot calls shared contribution/total/rawLabel helpers and reads the saved-best record passed by the hub; never invent a best when browser storage failed. Reuse published Ring Run field/rider and the three game cover paintings; artwork remains original illustration, not a claimed game screenshot. No image-generation service, new dependency, server upload or stored score mutation.
Prepare image/assets/fonts before enabling export so native navigator.share can run directly in the click gesture. Offer file sharing only after navigator.canShare({files}) succeeds; always keep PNG download. Cancelled/unsupported sharing falls back to download. Artwork/export failure offers retry; font network failure uses serif/mono fallback. Card preview is optional through a disclosure, leaving game results primary.


## 2026-11-29 — Score-only tournament invitations
Challenge URLs carry a bounded combined target plus the practical-v1 rules identifier. They do not carry a friend's full ledger, personal best, identity, or run token. Invitations require explicit acceptance before replacing current progress. The optional target lives inside the validated session ledger so event saves retain it; it never enters scoring arithmetic. Existing runs remain compatible. Perfect 300-point invitations ask players to match the maximum. Share card text includes the challenge URL; standalone link sharing and a copy/select fallback cover recipients whose apps omit PNG captions. Links are informal score challenges, not authenticated records.


## 2026-11-29 — Challenge context inside result images
Cards snapshot the accepted run target alongside combined score and independently saved personal best. A challenge-only panel states target, outcome and point difference. Compact score rows make room within the existing1200×1500 portrait; ordinary cards retain their previous geometry. The outgoing invitation continues to challenge the player's own combined score, rather than their prior opponent's target.


## 2026-12-06 — Series entry points and companion folders
A multi-page series gets one gallery entry, its index (Anatomy of Timekeeping, /experiments/timekeeping/). Its member pages stay where they are. Because site_content requires every experiments/*/index.html to be a listed experiment, data/experiments.json carries `companion_folders` (now ["mechanical-watch"]): folders that belong to a listed series and have no card or number of their own. A companion folder's page keeps its sitemap entry and share card through a data/site.json page entry, copied unchanged from its former experiment spec so the committed card stays current. Alternatives rejected: listing both the series and the mechanical watch (two cards for one series, not what Daniel asked); moving the mechanical watch into the series folder (breaks its live URL and every companion link); an href override on the experiment entry (share card, structured data and canonical URL would point at different pages).

### 2026-12-06 — Collections that keep their pieces' numbers
The three jousting games became one gallery entry, The Tournament (the existing /tournament/ hub). An experiment entry may point at a page outside experiments/ ("path") and occupy several catalogue numbers ("numbers"), shown as a range (18–20) on its tile, home row and share card, so every later experiment keeps its number (Daniel chose stable numbers over closing the list up). The games are companion folders with share cards and VideoGame data from data/site.json; the hub is a CollectionPage with hasPart. load_experiments rejects a path that is also a site.json page, a path with "..", and a non-integer or boolean "numbers". At the Butts stays a separate tile (archery, not jousting; Daniel's choice).

## 2026-12-07 — Ring Run tournament target 1,200 (amends the practical conversion)
The 400 cap meant a perfect wide-ring-only run (800) already earned 100, so the 30-point ring added nothing in the tournament. Keep the knee (0–100 raw → 0–50, so 40 still earns 20), but the second segment now runs 100–1,200 → 50–100. Examples: 200⇒55, 400⇒64, 800⇒82, 1,200⇒100. Full marks now need little rings or long streaks. Alternatives considered: 2,400 (the theoretical max, too harsh against the other games, whose targets are near their practical max) and leaving 400. Daniel asked for the fix ("fix … 6") in the Ring Run review.

## 2026-12-18 — Zero Page Labs Release, QA & Launch Studio + site-wide slashless-URL hardening
- Built the unified Release, QA & Launch Studio (`execution/zpl_studio.py`, `studio_sync.py`, `studio_qa.py`, `studio_canary.py`, `studio_launch.py`, `data/studio-manifest.json`, `directives/zpl_release_studio.md`) plus fast post-deploy HTTP canary in `.github/workflows/sync-pebble.yml` and nightly/manual full Playwright Chromium live canary in `.github/workflows/live-canary.yml`.
- Hardened `execution/build_site.py` (and enforced in `verify_site.py`) for Render static hosting, which serves `/experiments/<slug>` as HTTP 200 without redirecting: every non-root `index.html` now rewrites relative `href`/`src`/`poster`/`srcset` asset attributes to root-relative URLs (preventing Chromium speculative preload-scanner 404s) AND injects a synchronous trailing-slash canonicalizer at the start of `<head>`.
- Fixed an uncaught `TypeError` on `/chroma-run/` caught by the first 38-route studio sweep (`thumbwords/screenshots.js` lacked null guards when `.tw-gallery`/`.tw-player` were absent).
- Alternatives considered: relying only on Render dashboard redirect rules (fragile if not synced) or only inline JS redirect without asset absolutization (disproved by Playwright: Chromium's preload scanner still fired 404s before JS ran).
