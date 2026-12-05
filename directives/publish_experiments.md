---
generated_by: "OpenAI Codex (exact model variant not exposed)"
timestamp: "2026-11-07T18:31:23-06:00"
---

# Publish browser experiments

## Goal
Keep the public Experiments available as anonymous browser playgrounds on Zero Page Labs.

## Boundaries
Original retro-glitch-studio and lexical-viz repositories remain separate. Publication adaptations live here. Do not restore Lexical's development proxy or third-party URL relay imports. Images and text are not sent to an application server.

## Execution
For Lexical changes, edit experiments-source/lexical. Run `python3 execution/build_experiments.py --install` to install the locked dependencies, compile the app, include license notices, and update data/experiments-build.json. Commit the generated experiments/lexical output with its source. Normal site builds reject stale source/output manifests.

For Retro changes, edit experiments/retro-glitch. Effects run in a module worker. Image headers are checked before decode: PNG/JPEG, 10MB, 24MP. Longest output edge is1200px. Export the processed pixels to PNG; preserve alpha.

## Verification
Run `node --test execution/test_experiments.mjs`, `python3 -m unittest discover -s execution -p 'test_*.py'`, `python3 execution/build_site.py`, and `python3 execution/verify_site.py --deep`. Use browser-qa for sample/input/effect-or-mode/reset/back flows at desktop and375px. Confirm a downloaded PNG decodes. Verify Lexical paste and a directly accessible local text file; file selection is followed by Load file. Check the2D view.

## Publish
Push the verified source and generated output to main. Existing GitHub sync workflow runs the tests, validates the site, calls the existing Render hook, then compares the public deployment fingerprint. No new Render service is needed. Verify /experiments/, /experiments/retro-glitch/, and /experiments/lexical/ after success.

## Learnings — 2026-11-07 Lexical playground
Verify scene-to-reader occurrence navigation, both modes, complete 2D counts, PNG download, custom saved-view JSON roundtrip and responsive layouts after changes. Shared built-in view URLs must exclude custom text. PNG aspect ratio must survive tall sheet grids. Build experiments before the site to refresh the committed manifest.

## Learnings — 2026-11-07 Maritime
Maritime is served directly from experiments/maritime (HTML/CSS/ES modules); no bundler or dependency installation is required. Run node --test execution/test_experiments.mjs execution/test_maritime.mjs before the normal site build. Historical encounter data lives in battles.mjs, deterministic replay helpers in model.mjs. Ordinary anchor hashes must not restore default replay state. Shared moments begin paused. Keep representative markers distinct from named ships. Yalu sectors remain omitted pending mounting research.

## Learnings — 2026-11-08 Maritime dimensional renderer
Maritime scene.mjs is an optional local ES module using the vendored pinned Three build; no bundler is required. Keep the independent SVG chart usable on renderer import/WebGL failure. The browser model and scene share replay positions; camera-aware picking/panning must use projected scene coordinates rather than SVG coordinates. Verify classic switch, keyboard selection, pause pixels, phone/tablet framing and the Yalu geometry exclusion after visual changes. The dimensional renderer is published; preserve the Classic chart fallback.

## Learnings — 2026-11-08 Shot effects
Run node --test execution/test_experiments.mjs execution/test_maritime.mjs execution/test_maritime_combat.mjs. Keep shot events replay-derived rather than wall-clock particles, so pause/scrub remain exact. Synthetic near misses were removed in the evidence-led episode migration; do not restore them without a clearly labelled separate mode. Bring the chart into view instantly before starting a short muzzle flash. Use Watch a salvo for the browser shot-to-hit check; verify Fire & smoke off and classic fallback. Episode evidence and limits live in battle-events.mjs. Material effects remain representative, not measured damage geometry.

## Learnings — 2026-11-08 URL intake and camera framing
Verify the default URL from the public origin, choose a later section, edit preview, map it and restore a saved view. Preserve the complete Gutenberg source/license and provenance hash when updating its bundled default. Confirm both chart modes fill their stage, phone spreads fit, and saved camera poses re-fit across layout revisions or Atlas column transitions. External URLs that deny CORS should show the direct paste/file alternative; do not add a third-party relay.

## Learnings — 2026-11-08 Sourced combat collection
Coverage checks require episode/source sets for Diu,Lepanto,Gravelines,Downs,Quiberon,Chesapeake,Nile,Trafalgar,HamptonRoads,Lissa,Yalu,ManilaBay. Do not assign an individual hit from fleet-level evidence. Choose muzzle-only when target attribution is absent. Distinguish forward mounting position from unverified gun-train angle. Verify typed effects in SVG and3D, fire cutoff at loss, source uncertainty labels, and mobile source-card navigation before publishing.

## Learnings — 2026-11-09 Rack Lab
The public adaptation lives in `experiments-source/rack-lab`. Keep the workshop repo independent. Run `python3 execution/build_experiments.py --rack-lab --install` after changes. Commit source, generated `experiments/rack-lab`, and `data/rack-lab-build.json` together. The static app starts on COME AT ME! for new visitors, keeps returning visitors’ saved settings, and uses browser-local STL geometry without the workshop slicer API. The direct STL lives in the adaptation’s `public` folder. When changing that preset, export and independently verify the replacement STL, then update the expected SHA-256 in `execution/test_experiments.mjs`. Verify a generated export, the fixed download, and the WebGL-disabled fallback before publishing.

## Learnings — 2026-11-16 Listing an experiment
A published experiment must also be added to `data/experiments.json` and `sitemap.xml`, and given a share image; the build stops if an `experiments/<slug>/` page is not in the list. Follow `directives/maintain_showcase.md`.

## Learnings — 2026-11-30 Splat Yourself
Served directly from experiments/splat-yourself (ES modules, module workers, no dependencies). Run `node --test execution/test_splat.mjs`; it finite-difference checks every gradient in splat-core.mjs, so run it after any change to the blend or the parameterisation. Browser QA: wait for "Done" in the progress label, then check hold-to-compare, the PNG download, the slider restart, a file-picker photo, a dropped photo, and both explainer panels after scrolling to them (they start on scroll). Do not add ML models whose weights are research-only (Apple SHARP).

## Learnings — 2026-11-30 Splat Yourself in 3D
The 3D section trains real 3D Gaussian splats (splat3d.mjs: projection, depth-sorted front-to-back compositing, hand-written gradients) on a ray-traced toy scene (scene3d.mjs). The page opens with blobs from `node execution/build_splat3d.mjs` (about 30 s; settings in scene3d-config.mjs). Rerun it and commit `scene3d-splats.bin` after any change to splat3d.mjs, scene3d.mjs or the config; `test_splat.mjs` checks the file's size and its unseen-view score. The WebGL2 viewer (splat3d-gl.mjs) must keep matching the CPU renderer: browser QA compares them (52 dB at 558 px on 2026-11-30).

## Learnings — 2026-12-04 How High Does It Go?
Served directly from experiments/how-high (no bundler). Facts live in execution/how_high_research/claims.json; motor curves are the saved ThrustCurve API responses there. Run `python3 execution/build_how_high.py --verify` (re-finds every quote; Estes edu rate-limits with 429, so check its kits against the pinned copies on SSD .tmp/how-high-sources), then `python3 execution/build_how_high.py` and `node --test execution/test_how_high.mjs`. The drag coefficient (0.75) is ours and must stay labelled; the model test keeps each kit within 15 % of Estes's projection.
