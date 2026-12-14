---
generated_by: "OpenAI Codex (exact model variant not exposed)"
timestamp: "2026-11-07T16:24:55.330339-06:00"
---

# Zero Page Labs launch

## 2026-12-11 — Bird race (honest flight speeds)

Surface: experiments/bird-race. Research: execution/bird_speed_research/claims.json (claim, URL, verbatim quote, mode, method, status). Decisions (Daniel, 2026-12-11): built before the cat-toy page; laned race where the visitor picks the racers; generated illustrations.

- [x] A visitor can pick at least 2 racers.
- [x] A visitor cannot pick more than 6 racers.
- [x] Usain Bolt is available as a racer.
- [x] At least one vehicle is available as a racer.
- [x] The race animates each racer at its sourced speed on one shared scale.
- [x] A switch toggles between level-flight speeds and dive speeds.
- [x] A bird with no sourced dive speed is shown as having none in dive mode, not given a made-up figure.
- [x] Every bird speed shows a status tag: measured, estimated, disputed or myth.
- [x] The car's speed is tagged as a posted limit, not a measurement.
- [x] Every speed states its flight mode (level airspeed, ground speed, dive, display or migration average).
- [x] Every speed links to its source.
- [x] Every speed has a source quote found in its source.
- [x] Every illustration is recorded in experiments-source/bird-race/art.json with source and output SHA-256.
- [x] At least three "the chart says X, the truth is Y" cases are shown on the page.
- [x] The finish order matches the sorted sourced speeds for every racer combination tested.
- [x] The 1440 px page has no horizontal overflow.
- [x] The 390 px page has no horizontal overflow.
- [x] No console errors during a race.
- [x] The deep site verifier passes.
- [x] The fresh-context verifier passes. (Run 1 FAIL, run 2 FAIL, run 3 FAIL on one medium sentence; all findings fixed; run 4 on the changed sentences PASS, its low findings fixed, 2026-12-11.)
- [x] Daniel approves publishing. ("yes", 2026-12-11; live at /experiments/bird-race/, commit e8a9028, deploy run 48844068881; live page raced in both modes at 1440 and 390 with no errors.)

## 2026-12-13 — Play Like Prey: motion and a visible wand

Decision (Daniel, 2026-12-13, after the side-by-side test): "keep motion, crop the wand, and ship it". Drawing only; cat.mjs is unchanged.

- [x] The pounce is drawn as a leap off the floor (QA: cat 40-80 px higher during pounces than on the ground).
- [x] The toy hangs on a damped spring from the hand and swings (QA: string off vertical by up to 331 px at 1440, 128 px at 390).
- [x] When a pounce starts, the drawn toy is within the 0.35 m landing distance of the hand (28 pounces: median 0.04 m, max 0.22 m).
- [x] The wand is drawn as its feather tuft hanging from its tie, not the whole stick.
- [x] The method text says the movement is drawn and the decisions come from the model.
- [x] Drawing stays under 0.5 ms per frame at 1440 and 390 (p95 0.3 ms; 60 fps held).
- [x] The model tests pass unchanged (61).
- [x] Browser QA passes at 1440 and 390, including the new swing check.
- [x] The deep site verifier passes.
- [ ] Live page checked after deploy.

## 2026-12-11 — Cat toys (play like prey), queued after the bird race

Decisions (Daniel, 2026-12-11): timed round (60 s) with a live interest meter and an end card explaining what worked; generated illustrations (cat poses as separate images); side-on floor scene, toy follows the mouse (approved "yes"); three coats: tabby, tuxedo, ragdoll. Research: execution/cat_play_research/claims.json (38 claims, all quotes re-found 2026-12-11; gaps in unverified.md). Model rules marked (ours) are labelled assumptions on the page.

- [x] A round lasts 60 seconds.
- [x] The visitor moves the toy with the mouse.
- [x] A live interest meter is visible during the round.
- [x] A dash away from the cat earns more than the same dash toward it (toward share labelled our assumption).
- [x] A stop after movement can trigger a pounce.
- [x] Playing with the same toy lowers interest over the round (habituation, sourced).
- [x] A toy that never stops lowers interest (jerky-movement guidance, sourced).
- [x] In the model, prey-like darting (dash, then freeze within reach) averages at least 2.5 times the interest of slow dragging, sweeping, a still toy or out-of-reach play.
- [x] The page shows no score to beat (decision, Daniel 2026-12-11: "Drop the score").
- [x] At most 10 of 100 patient darting rounds leave the cat below 5 % interest for 15 s or more.
- [x] Every rule in the rules table has a name.
- [x] The same hand motion on a slower screen (positions held 2 or 3 steps) keeps at least 75 % of the average interest.
- [x] On a phone-width screen the room narrows to 3.5 m so the reachable floor fills more of the play area.
- [x] Switching to a new toy restores interest (novelty, sourced).
- [x] The cat goes through visible stalk, chase and pounce poses (a run pose for the chase).
- [x] Every number in the rules table is labelled as our choice.
- [x] Of pounces that land on the toy, a bit under half catch it (source: an estimated less than 50 % chance per hunting attempt).
- [x] A round with misses but no catch ends with a frustration note; a round with no pounce says the cat never pounced.
- [x] The end card names what raised interest in that round.
- [x] The end card names what bored the cat in that round.
- [x] Every claim on the end card has a source quote found in its source.
- [x] The Cecchetti 2021 play result (25 % fewer prey brought home) is shown with its source.
- [x] A visitor can choose a tabby, a tuxedo or a ragdoll cat.
- [x] The chosen coat does not change the behaviour model (same inputs give the same interest for every coat).
- [x] The page says the coat is cosmetic and that breed differences in play are not modelled.
- [x] Every cat pose and toy image is recorded in experiments-source/play-like-prey/art.json with source and output SHA-256.
- [x] The 1440 px page has no horizontal overflow.
- [x] The 390 px page has no horizontal overflow.
- [x] No console errors during a full round.
- [x] The deep site verifier passes.
- [x] The fresh-context verifier passes. (Runs 1-4 FAIL: exploits, a motion-integral scoring core (rebuilt), gameability (score dropped), end-card truth; all fixed. Run 5, limited to the run-4 fixes, PASS with two lows: creeping toy read as still (reworded), a twitch far away can trigger a brief chase (left).)
- [x] Daniel approves publishing. ("Quick check, then publish", 2026-12-11; check PASS; live at /experiments/play-like-prey/, commit 9c35a59 (run 48929015556), chase fix 66263a0 (run 48929748680); live full rounds at 1440 and 390 OK.)

## 2026-12-04 — How High Does It Go? (model rocket altitude)

Surface: experiments/how-high. Execution: `execution/build_how_high.py` (claims + ThrustCurve → data/flight.json), `node --test execution/test_how_high.mjs`, site build and deep verify.

- [x] A visitor can pick one of three Estes kits.
- [x] Only engines on Estes's recommended list for the picked kit can be selected.
- [x] Launch animates the flight against landmark heights.
- [x] The result shows peak height in feet.
- [x] The result says whether the ejection is early, on time or late.
- [x] Every kit spec on the page has a source quote found in its source.
- [x] Every landmark height has a source quote found in its source.
- [x] The engine-code explanation has a source quote found in its source.
- [x] The drag coefficient is labelled as our assumption.
- [x] With no drag, the coast matches v²/2g within 1 %.
- [x] On its biggest engine, each kit lands within 15 % of Estes's projected height.
- [x] The 1440 px page has no horizontal overflow.
- [x] The 390 px page has no horizontal overflow.
- [x] No console errors on any kit/engine flight.
- [x] The deep site verifier passes.
- [x] The fresh-context verifier passes. (Run 1 FAIL, 9 findings fixed; run 2 FAIL, 3 findings fixed and every mutation from both runs confirmed failing the suite, 2026-12-05.)
- [x] Daniel approves publishing. ("go ahead, publish first", 2026-12-05; live at /experiments/how-high/, deploy run 47552301816.)

### 2026-12-05 Wind game (same page)
- [x] Rod tilt limit (30°) comes from a verbatim safety-code quote.
- [x] Wind limit (20 mph) comes from a verbatim safety-code quote.
- [x] Field size per engine letter (A 100, B 200, C 400 ft) comes from a verbatim safety-code quote.
- [x] In still air the side-on model's peak is within 0.5 % of the vertical model.
- [x] In still air the rocket lands within 0.5 m of the pad.
- [x] With wind and no tilt, every kit is upwind of the pad when its recovery deploys.
- [x] Parachute fall speed is within 2 % of drag-equals-weight speed.
- [x] Every assumption (uniform wind, instant weathercock, 3-ft rod, chute Cd 0.75, streamer 7 m/s) is labelled on the page.
- [x] At 20 mph at least one kit/engine/tilt lands inside its field.
- [x] Each deliberate model break tried (7) fails the suite.
- [x] Chrome 1440 and 390: no console errors, no horizontal overflow, five rounds end in a score.
- [x] A parachute or streamer that opens below 30 ft scores 0 stars (Daniel kept this rule, 2026-12-05).
- [x] A charge that fires on the landing step counts as a crash.
- [x] Dropping the too-low rule from the game's scoring fails the suite.
- [x] The fresh-context verifier passes. (Wind run 1 FAIL, 9 findings fixed; run 2 FAIL, deploy-below-ground fixed and 30-ft rule added; run 3 FAIL on scoring-test coverage only, fixed with score() in wind.mjs and both scoring mutations confirmed failing, 2026-12-05.)
- [x] Published to main and the live page plays a round. (Commit 9ee0371, deploy run 47570039830; five rounds plus control locks and New game checked live at 1440 and 390, 2026-12-05.)

## 2026-11-09 — Publish Rack Lab

Surface: Experiments index and the static Rack Lab adaptation. Execution: `execution/build_experiments.py --rack-lab`, `execution/build_site.py`, and the existing Render workflow.

- [x] Experiments links to Rack Lab.
- [x] Experiments links directly to the featured STL.
- [x] A fresh Rack Lab visit selects COME AT ME! — 8 slots.
- [x] The featured STL matches the verified workshop export.
- [x] A changed design exports a different STL in the browser.
- [x] The app serves its geometry runtime from the site origin.
- [x] The static edition makes zero slicer API requests.
- [x] The STL download remains available with WebGL disabled.
- [x] The desktop experiment page has no horizontal overflow.
- [x] The 375 px experiment page has no horizontal overflow.
- [x] The deep site verifier passes.
- [x] The fresh-context verifier passes.
- [x] The public Rack Lab URL serves the featured preset.
- [x] The public STL response matches the verified workshop export.

## Contract
- Output: static multipage site in `dist/`, published on Render.
- Execution: `execution/build_site.py`; `execution/verify_site.py`.
- Source projects are read-only.
- No secrets are included in the published output.
- Launch content covers Thumbwords plus the fifteen verified watchface listings.
## Validation contract
- [x] Home introduces Zero Page Labs as Daniel Bally’s independent playground.
- [x] Thumbwords has its own project page.
- [x] Thumbwords availability matches the public Apple listing.
- [x] Gallery contains fifteen individual Pebble store links.
- [x] Gallery filtering changes the visible collection.
- [x] About section identifies Daniel Bally.
- [x] Mobile viewport at 375 pixels has no horizontal overflow.
- [x] Desktop viewport renders project imagery.
- [x] Internal links resolve in the built output.
- [x] Browser console has no site-caused errors.
- [x] Independent verifier has no unresolved blocking finding.
- [x] Render deployment reaches a successful terminal state.
- [x] Public Render URL serves the launch site.
## Progress
- Render deployment dep-dbnqdt67bikc73d8r8hg is Live for commit b48dda8. https://zero-page-labs.onrender.com/ serves the site. Custom domains verified; certificates issued. https://zeropagelabs.com/ is live; www redirects to root. Desktop and 375px mobile browser checks passed; gallery filters and return navigation passed; console clear. Independent review passed.

## Imagery refresh — 2026-11-07
Surface: home, Thumbwords project page, gallery, asset manifest. Source projects remain read-only.
- [x] Thumbwords imagery shows the current illustrated handset UI.
- [x] Screenshot provenance names the source build.
- [x] Gallery renders fifteen faces inside the official Time 2 hardware frame.
- [x] Home watchface artwork uses the same Time 2 hardware frame.
- [x] Screen overlays preserve the 200×228 aspect ratio.
- [x] Desktop browser checks pass.
- [x] Mobile375px has no page overflow.
- [x] Independent review finds no blocking defect.
- [x] Render serves the refreshed images.

## Full catalog and Gridcore — 2026-11-07
Source: public developer page supplied by Daniel, including its loaded pagination. Scope expands the launch catalog and includes Gridcore as a Labs experiment supporting Globe & Atlas identity.
- [x] Published Faces entries from the complete developer-page snapshot appear in the gallery.
- [x] Non-watchface apps are excluded from the watchface gallery.
- [x] Each added face has a native Time2 screenshot.
- [x] Catalog counts derive from catalog data.
- [x] Gridcore appears as a Labs experiment.
- [x] Gridcore copy identifies its Globe & Atlas connection.
- [x] Catalog verifier rejects an omitted published face.
- [x] Mobile375px gallery has no page overflow.
- [x] Independent verification passes.
- [x] Render deployment serves the updated catalog.

## Automatic catalog synchronization — 2026-11-07
Execution: public developer-page discovery, native asset acquisition, scheduled GitHub workflow, Render deploy hook. No Pebble sign-in or write APIs.
- [x] Live discovery traverses the developer-page pagination without browser assistance.
- [x] Discovery rejects a mismatched developer identity.
- [x] Discovery rejects duplicate app IDs across pages.
- [x] A malformed source leaves the committed catalog unchanged.
- [x] A valid new face appears in the built gallery.
- [x] An unchanged catalog creates no content commit.
- [x] An unchanged built website triggers no Render deployment after initial setup.
- [x] Workflow checks for changes hourly.
- [x] Workflow persists the updated catalog before deploying.
- [x] Deployment credentials are stored in a GitHub Actions secret.
- [x] A manual workflow run succeeds in GitHub.
- [x] Independent verification passes.
- [x] Render serves the verified workflow commit.

## Experiments public launch — 2026-11-07
Goal: Let visitors play with Retro-Glitch Studio and Lexical from Zero Page Labs.
Execution: browser-native Retro adaptation; production Lexical bundle; execution/build_site.py; execution/verify_site.py. Original project repositories remain untouched.

### Validation contract
- [x] Homepage has an Experiments section linking to Retro-Glitch Studio.
- [x] Homepage Experiments section links to Lexical.
- [x] Retro opens with a built-in sample.
- [x] Retro applies an effect to an uploaded image.
- [x] Retro exports a valid PNG.
- [x] Retro reset restores its source image.
- [x] Lexical opens with visible sample text geometry.
- [x] Lexical accepts pasted text.
- [x] Lexical accepts a local text file.
- [x] Lexical exposes both visualization modes.
- [x] Lexical shows a usable fallback when WebGL is unavailable.
- [x] Visitor image processing stays in the browser.
- [x] Visitor text processing stays in the browser.
- [x] Each experiment has a visible route back to Experiments.
- [x] At 375px Retro has no page horizontal overflow.
- [x] At 375px Lexical controls remain reachable.
- [x] Build passes with experiment assets included.
- [x] Static publication checks pass.
- [x] Fresh verifier reviews final source against this contract.
- [x] Public Render deployment serves both experiments.

## Retro filter examples
- [x] Four example cards show an original image beside processed output.
- [x] Example previews use the shipped effect engine.
- [x] Each Try button loads its displayed source.
- [x] Each Try button applies its displayed recipe.
- [x] Example cards fit a 375px viewport.
- [x] The updated page is verified on the public domain.

## Lexical built-in examples
- [x] Four named examples are selectable without text entry.
- [x] Each example provides a viewing suggestion.
- [x] Selecting a built-in passage resets prior text filters.
- [x] Pasting custom text clears the built-in selection.
- [x] The example selector fits a 375px viewport.
- [x] Public deployment serves the example selector.

## Lexical playground update
Goal: choose a passage, follow a word, understand its context, keep a result.
Execution: public adaptation in experiments-source/lexical; execution/build_experiments.py; execution/build_site.py. Original lexical-viz stays untouched.
- [x] A word uses one color in 3D, 2D, chips, recurrence, and reader highlights.
- [x] Default scene is framed within its dedicated stage.
- [x] Advanced controls start collapsed.
- [x] Reset camera restores the fitted scene.
- [x] Selecting a word opens its readable occurrences.
- [x] Selecting an occurrence highlights its mapped position.
- [x] Save image downloads a valid PNG with passage context.
- [x] Clean view removes surrounding controls.
- [x] 2D view renders every mapped occurrence in the supported passage.
- [x] Atlas displays the actual number of synthetic sheets.
- [x] Spelling coordinates are explained in the interface.
- [x] Synthetic sheets are labeled as groups of 250 filtered words.
- [x] Background particles start disabled.
- [x] A built-in view can be restored from its share link.
- [x] A custom view can be restored from a downloaded session file.
- [x] Custom text is excluded from shared links.
- [x] Phone controls fit 375px.
- [x] Tablet controls fit 768px.
- [x] Fresh verifier reviews final implementation.
- [x] Public deployment matches the verified build.

## Maritime battle explorer — active
Goal: Build the approved predominantly overhead watch-and-explore naval history experience; run review-app (requested as review-pp), fix recommendations, deploy to zeropagelabs.com.
Execution: browser-native HTML/CSS/ES modules in experiments/maritime; existing static build and GitHub/Render deployment. Historical routes are explicitly schematic, with cited factual explanations.

### Validation contract
- [x] Maritime opens from the homepage Experiments section.
- [x] Maritime opens from the Experiments directory.
- [x] The default view shows an animated overhead naval encounter.
- [x] The battle selector offers distinct historical encounters within 1400–1900.
- [x] Play/pause controls change replay progression.
- [x] Scrubbing updates ship positions deterministically.
- [x] Selecting a chapter displays its historical explanation.
- [x] Selecting a ship displays its identity.
- [x] Course overlays can be toggled.
- [x] Weapon overlays can be toggled.
- [x] The map supports zoom.
- [x] A reset control restores map framing.
- [x] An atmosphere view offers an oblique perspective.
- [x] Contextual questions highlight relevant map features.
- [x] Historical explanations link to supporting sources.
- [x] Schematic positions are labelled visibly.
- [x] The interface does not claim generated answers are historical evidence.
- [x] Controls remain usable at 375px.
- [x] Controls remain usable at 768px.
- [x] Reduced-motion visitors begin with playback paused.
- [x] Keyboard users can select ships.
- [x] Replay model tests pass.
- [x] Existing experiment tests pass.
- [x] Site build passes.
- [x] Deep static publication verification passes.
- [x] A fresh review-app reviewer assesses the original request against the final artifact.
- [x] Review release blockers are resolved.
- [x] Production deployment fingerprint matches the reviewed output.
- [x] The public Maritime route renders.

Maritime published 2026-11-08: source6f4e2da122e95774b2f0ed7c43a14b416a32dbd5; GitHub run42492853378 succeeded; public fingerprint c25effe9ca033208be1da2c608e09a54ea58e3bd7df74b6d61acb700e523c3f0 matches local reviewed output. Four battle chapter flows and curated guide/source navigation verified on https://zeropagelabs.com/experiments/maritime/ with clean console.

## Maritime dimensional visual preview — 2026-11-08
Goal: closer to render2 overhead tactical clarity, with render1 sea/ship atmosphere. Local preview before replacing the live visual design.
Execution: existing replay state; new scene.mjs renderer; pinned vendored Three0.160.1, MIT license. Historical paths/data remain unchanged.
- [x] Tactical view renders three-dimensional ship models.
- [x] Atmosphere view lowers the camera.
- [x] The sea has directional wave lighting.
- [x] Sailing ships show raised masts.
- [x] Sailing ships show billowed canvas.
- [x] Decorative gun smoke appears only during contact phases.
- [x] Replay pause freezes environmental motion.
- [x] Ship selection works on the dimensional scene.
- [x] Keyboard ship selection remains usable.
- [x] Course overlays follow the existing replay paths.
- [x] Weapon sectors preserve the existing source limitations.
- [x] Classic chart remains selectable.
- [x] A renderer failure leaves the classic chart usable.
- [x] Reduced-motion mode begins paused.
- [x] Phone375px has no page overflow.
- [x] Tablet768px has no page overflow.
- [x] Existing JavaScript experiment tests pass (87 current tests).
- [x] Site build passes.
- [x] Deep publication verifier passes.
- [x] Fresh independent review has no unresolved blocker.

## Lexical passage word selection — 2026-11-08
Scope: public Lexical adaptation; build_experiments.py → build_site.py. Preserve unrelated Maritime work.
- [x] Clicking an ordinary passage word selects its exact occurrence.
- [x] Clicking a common linking word adds it to the map.
- [x] Clicking a one-letter word produces finite Throughline coordinates.
- [x] Selecting a seventh word retains six followed words.
- [x] A saved view restores an explicitly selected short word.
- [x] The reading view fits 375px.
- [x] Independent source review passes.
- [x] Public deployment serves the change.

## Maritime shots and hits — 2026-11-08
Goal: visible muzzle fire/gun smoke plus delayed hit fire/smoke and near-miss water splashes in the local dimensional preview.
- [x] Muzzle flashes originate on a firing vessel.
- [x] Gun smoke expands away from the muzzle.
- [x] Impacts occur after projectile travel.
- [x] Hull impacts show transient fire.
- [x] Hull impacts show smoke.
- [x] Near misses show water splashes.
- [x] Effects are deterministic when scrubbing.
- [x] Pausing freezes shot effects.
- [x] Effects can be disabled.
- [x] Reduced-motion mode suppresses flashes.
- [x] Illustrative effects are labelled.
- [x] A visible preview control starts a salvo.
- [x] Effect model tests pass.
- [x] Existing experiment tests pass.
- [x] Browser playback shows a shot-to-impact sequence.
- [x] Fresh independent verification finds no unresolved blocker.

## Maritime visual release — 2026-11-08
- [x] Shot accuracy is audited against published historical sources.
- [x] A visible notice distinguishes invented gunfire from sourced history.
- [x] JavaScript release checks pass.
- [x] Deep site verification passes.
- [x] Production deployment succeeds.
- [x] Public deployment fingerprint matches this release.
- [x] Public browser renders the dimensional scene.
- [x] Public browser shows impact effects.

## Trafalgar evidence-led gunfire — 2026-11-08
Target: Maritime combat model, effects renderer, source-linked event controls. Preserve other encounters.
- [x] Trafalgar uses a finite authored firing sequence instead of synthetic targeting.
- [x] Each animated Trafalgar exchange cites supporting evidence.
- [x] Trafalgar solid-shot impacts do not create flames.
- [x] Trafalgar solid-shot impacts show timber debris.
- [x] A reported Redoutable stern fire is distinguished from shot impact.
- [x] Event controls seek to their corresponding replay moments.
- [x] Replay timing uncertainty is visible.
- [x] Other encounters retain their labelled illustrative effects.
- [x] Relevant JavaScript tests pass.
- [x] Deep site verification passes.
- [x] Desktop browser verification passes.
- [x] Mobile browser verification passes.
- [x] Independent verification passes.

## Lexical flow simplification — 2026-11-08
Target: public Lexical adaptation. Scripts: build_experiments.py, build_site.py, verify_site.py. Preserve other projects.
- [x] Initial viewport contains a primary Use your own text action.
- [x] Pasting a passage updates the current text title.
- [x] Default workspace has no excerpt sidebar.
- [x] Default workspace has no recurrence-strip panel.
- [x] Desktop chart fits within the viewport at1512×741.
- [x] Phone workspace has no horizontal overflow at375px.
- [x] Reading search follows a new word without closing the reader.
- [x] Reading occurrence navigation wraps using the keyboard.
- [x] Settings remain reachable without moving the chart.
- [x] Automated experiment checks pass.
- [x] Independent review passes.
- [x] Public deployment serves the verified update.
- [x] Footer contains the exact dedication in memory of Jeff McGuire.

## Lexical chart framing and URL import — 2026-11-08
Scope: responsive chart presentation plus browser-only URL intake. Default Gutenberg book is a bundled public-domain copy with its license retained. No proxy/backend.
- [x] Default Atlas occupies at least75% of the chart width on a wide desktop.
- [x] Camera reset fits the responsive sheet spread.
- [x] Phone framing shows the complete sheet spread.
- [x] URL input is prefilled with the requested Gutenberg URL.
- [x] The default URL imports successfully on the public domain.
- [x] Long sources expose a bounded section chooser.
- [x] Imported passage preview is editable before mapping.
- [x] URL requests have a timeout.
- [x] URL responses are bounded to2MiB.
- [x] Closing intake aborts an active request.
- [x] Blocked cross-origin URLs show a usable error.
- [x] Automated framing/import tests pass.
- [x] Independent verification passes.
- [x] Public deployment serves the update.

## Restore the 3D book illustration — 2026-11-08
User correction: the dimensional book is the primary experience; do not replace it with a sheet spread.
- [x] Book mode renders portrait pages at distinct depth positions.
- [x] Default camera makes page depth visible.
- [x] The complete book geometry fits the default camera.
- [x] A fresh visit starts with Sherlock Holmes.
- [x] The default illustration requires no remote fetch.
- [x] Sherlock focus words recur in the opening passage.
- [x] URL import remains available.
- [x] Existing reader controls still work.
- [x] Independent review passes.
- [x] Public deployment serves the restored book.

## Larger default 3D book — 2026-11-08
Preserve portrait pages, depth, threads and Sherlock default. Increase canvas space rather than replacing or cropping the book.
- [x] Desktop default book canvas is at least70% of viewport height at1512×685.
- [x] Default book corners stay within the camera frustum.
- [x] Word controls can be revealed.
- [x] Word controls can be hidden again.
- [x] Text entry remains reachable in focus view.
- [x] Reading view remains reachable in focus view.
- [x] Phone book view has no horizontal overflow at375px.
- [x] Independent review passes.
- [x] Public deployment serves the larger default book.

## Full-screen 3D book — 2026-11-08
Native Fullscreen API for the chart card; in-tab expansion when unsupported/rejected. Preserve book geometry and Sherlock default.
- [x] Native fullscreen requests are covered by the API test.
- [x] Exit full screen restores the normal book view.
- [x] Escape exits fullscreen.
- [x] Reset camera remains reachable in fullscreen.
- [x] Keyboard focus stays among visible fullscreen controls.
- [x] Unsupported fullscreen requests use an expanded in-tab view.
- [x] The fullscreen event listener is removed on cleanup.
- [x] Body scrolling is restored after exit.
- [x] Independent review passes.
- [x] Public deployment serves the fullscreen control.

## Fullscreen word following — 2026-11-08
Target: Lexical App.jsx and CSS; rebuild committed experiment through execution/build_experiments.py. Preserve 3D geometry. Existing publication authorization applies.
- [x] Fullscreen offers a passage-word selector.
- [x] Selecting a word updates the book without exiting fullscreen.
- [x] Followed words can be selected directly in fullscreen.
- [x] Next occurrence wraps from last to first in fullscreen.
- [x] Previous occurrence wraps from first to last in fullscreen.
- [x] Exiting fullscreen retains the selected occurrence.
- [x] Fullscreen controls fit a 375px viewport.
- [x] Experiment tests pass.
- [x] Deep site validation passes.
- [x] Independent verifier reports no blockers.
- [x] Public deployment serves the controls.

## Searchable full-book Lexical — 2026-11-08
Scope: searchable fullscreen control, complete bundled Sherlock body, top ten mapped words, scalable portrait-book rendering. Keep custom-text intake bounded. Rebuild via build_experiments.py; publish existing Render site.
- [x] Fullscreen search filters words by typed query.
- [x] Enter follows the active search result.
- [x] Arrow keys choose a search result.
- [x] Escape clears a query without leaving fullscreen.
- [x] Default Sherlock includes the final story ending.
- [x] Default Sherlock offers the ten highest-frequency mapped word tags.
- [x] Full-book pages fit inside the default camera.
- [x] Saved views preserve ten followed words.
- [x] Fullscreen controls fit at375px.
- [x] Node tests pass.
- [x] Deep site validation passes.
- [x] Independent review finds no blockers.
- [x] Public site serves the change.

## Focus the active word thread — 2026-11-08
Scope:3D book and2D fallback thread/node emphasis, using current active occurrence word; preserve positions, selected tags and occurrence navigation.
- [x] Active word thread uses brighter styling than other selected threads.
- [x] Inactive selected nodes are dimmed.
- [x] Choosing another tag transfers emphasis without dropping context threads.
- [x] Fullscreen search transfers emphasis.
- [x] Occurrence navigation keeps word emphasis stable.
- [x] Whole-book coverage stays54,411mapped occurrences.
- [x]2D book uses equivalent emphasis.
- [x] Node tests pass.
- [x] Browser checks pass.
- [x] Independent verification finds no blockers.
- [x] Public deployment serves the change.

## Hide context threads — 2026-11-08
Chart-owned toggle switches dimmed context to solo active word in3D/2D book. Preserve mapped positions, full source, followed tags and saved/share view behavior.
- [x] Hide other threads removes inactive3D threads.
- [x] Hide other threads removes inactive3D nodes.
- [x] Selecting another word while hidden displays that word.
- [x] Turning the toggle off restores dimmed context.
- [x] Toggle is reachable in fullscreen.
- [x]2D book follows the toggle.
- [x] Saved views restore the toggle.
- [x] Example links restore the toggle.
- [x]375px fullscreen controls fit.
- [x] Node tests pass.
- [ ] Independent review passes. Blocked: verifier account usage limit.
- [x] Public change is verified.

## Discover normal-view word controls — 2026-11-08
- [x] Default desktop book shows word search without a toggle.
- [x] Default desktop book shows ten suggested tags.
- [x] Visible coverage text states the full book is mapped.
- [x] Header explicitly offers full-text reading.
- [x] Tag selection works outside fullscreen.
- [x] Phone retains visible word controls.
- [x] Tests pass.
- [x] Live site is verified.

## Maritime twelve encounters and sourced losses — 2026-11-08
Scope: battles data, encounter chooser, SVG/3D status markers, inspector, combat eligibility. Preserve concurrent Lexical changes.
- [x] Collection contains exactly twelve distinct battles.
- [x] Each encounter has five teaching chapters.
- [x] Each encounter has three guided questions.
- [x] Each encounter links its historical sources.
- [x] Chooser exposes twelve encounters at375px.
- [x] Sourced sunk markers appear only after their authored narrative threshold.
- [x] Sunk vessels retain selectable loss markers.
- [x] Reverse scrubbing restores pre-loss vessels.
- [x] Captured vessels do not receive sunk markers.
- [x] Sunk vessels cannot fire synthetic shots.
- [x] Sunk vessels cannot be targeted by synthetic shots.
- [x] Inspector explains sourced losses.
- [x] JavaScript suites pass.
- [x] Deep site verifier passes.
- [x] Desktop browser checks pass.
- [x] Mobile browser checks pass.
- [x] Independent review passes.

## Maritime sourced events across twelve battles — 2026-11-08
Target: shared event data/model, 3D/SVG effects, event guide; existing build/Render workflow. Preserve unrelated site work. No secrets or dependencies required.
- [x] Diu has source-linked selected combat events.
- [x] Lepanto has source-linked selected combat events.
- [x] Gravelines has source-linked selected combat events.
- [x] The Downs has source-linked selected combat events.
- [x] Quiberon Bay has source-linked selected combat events.
- [x] Chesapeake has source-linked selected combat events.
- [x] The Nile has source-linked selected combat events.
- [x] Hampton Roads has source-linked selected combat events.
- [x] Lissa has source-linked selected combat events.
- [x] The Yalu has source-linked selected combat events.
- [x] Manila Bay has source-linked selected combat events.
- [x] Trafalgar retains its selected sourced events.
- [x] Algorithmic shooter/target/hit selection is removed.
- [x] Fleet-level evidence does not animate invented individual hits.
- [x] Timber impacts show debris without fireballs.
- [x] Armour impacts show brief sparks without sustained flame.
- [x] Shell bursts differ from persistent fires.
- [x] Ramming events show no cannon muzzle flash.
- [x] Documented fires stop when the ship is lost.
- [x] Event controls seek to their authored moment.
- [x] Scrubbing restores deterministic effects.
- [x] Desktop browser checks pass.
- [x] Mobile browser checks pass.
- [x] Relevant tests pass.
- [x] Deep publication verification passes.
- [x] Independent source/effect review passes.
- [x] Production deployment succeeds.
- [x] Public browser checks pass.

## Sorted tags and whole-book introduction — 2026-11-08
Scope: sort curated/followed tags by descending count; fresh default starts in a whole-book point overview with Holmes active; explicit tag/search selection enters focus; replay overview from toolbar. Saved/shared views retain explicit mode.
- [x] Curated tags are ordered by descending occurrence count.
- [x] Holmes remains active on fresh entry.
- [x] Fresh introduction represents54,411mapped word points.
- [x] Introduction retains218synthetic pages.
- [x] Follow Holmes enters focused view.
- [x] Selecting a tag enters focused view.
- [x] Search selection enters focused view.
- [x] Show whole book restores the overview.
- [x] Show whole book refits the camera to the full book.
- [x] Shared views restore explicit overview state.
- [x] Intro controls fit at375px.
- [x] Node tests pass.
- [x] Browser checks pass.
- [x] Independent verifier finds no blockers.
- [x] Live deployment is verified.

## Remember visits and remove intro filtering — 2026-11-08
Scope: unfiltered overview rendering, local-only validated visit memory, explicit replay; preserve shared-link priority and private custom text on-device.
- [x] Intro renders54,411word points without word threads.
- [x] Intro does not draw an active-word marker.
- [x]2D intro does not draw word threads.
- [x] Returning visitors skip the intro.
- [x] Last selected word survives reload.
- [x] Last occurrence survives reload.
- [x] View settings survive reload.
- [x] User camera movement is saved.
- [x] Replay introduction shows the unfiltered overview.
- [x] Replay does not erase the prior saved view while open.
- [x] Explicit example links override remembered visits.
- [x] Corrupt visit storage falls back safely.
- [x] Unavailable storage leaves the app usable.
- [x] Built-in remembered views omit bundled book text.
- [x] Phone controls fit at375px.
- [x] Tests pass.
- [x] Independent review passes.
- [x] Public behavior is verified.

## Read words when zooming into a book page
- [x] The distant 3D overview shows points.
- [x] A close page shows the original spelling at each mapped word position.
- [x] Clicking a displayed word follows its occurrence.
- [x] Zooming out restores the point overview.
- [x] Focused threads retain their existing behavior.
- [x] Browser and regression checks pass.
- [x] Independent review passes.

## Biblical Travels — 2026-11-12
Source: existing Acts prototype. Output: static experiment under /experiments/biblical-travels/.
- [x] The experiment is discoverable from the Experiments index.
- [x] A fresh visit opens at Samaria.
- [x] A fresh visit follows Philip the Evangelist.
- [x] A fresh visit uses the flat map.
- [x] The Samaria event offers a Peter handoff.
- [x] The Peter handoff preserves the Samaria event.
- [x] The reading link opens the selected Acts passage.
- [x] The cube preserves the selected person.
- [x] The cube preserves the selected event.
- [x] Desktop and mobile browser checks pass.
- [x] A fresh verifier reviews the implementation.

Local verification: 235 Node tests, 17 Python tests, deep build verification, and Chrome checks at 1440px and 375px.

## Jesus’s Gospel journeys
- [x] The default atlas opens at Samaria in Acts.
- [x] The reader can select Matthew.
- [x] The reader can select Mark.
- [x] The reader can select Luke.
- [x] The reader can select John.
- [x] Gospel events open their source verses.
- [x] The cube preserves the selected Gospel stop.
- [x] A fresh verifier reviews the implementation.

## Compare Gospel journeys
- [x] Comparison shows routes from Matthew, Mark, Luke, and John on one map.
- [x] A shared place lists passages in the other accounts.
- [x] A passage handoff preserves the selected place.
- [x] A passage handoff preserves the map view.
- [x] Acts still opens at Samaria.
- [x] A fresh verifier reviews the comparison.

## Clickable Gospel overlap markers
- [x] A shared-place marker is selectable on the flat map.
- [x] A shared-place marker is selectable on the 3D map floor.
- [x] The selected place lists its mapped Gospel passages.
- [x] A passage handoff preserves the current view.
- [x] A keyboard user can select a shared-place marker.
- [x] Acts retains its Samaria opening.

## Atlas map controls and cube layer
- [x] Visible map points open their mapped events.
- [x] Grouped points expose each event in a list.
- [x] Tilt changes the cube projection.
- [x] Zoom reaches 500 percent.
- [x] The space-time frame can be toggled independently.
- [x] Acts still opens flat at Samaria.

## Atlas pan and pinch gestures
- [x] Dragging the zoomed flat map pans it.
- [x] Dragging the 3D map without modifiers rotates it.
- [x] Shift-dragging the zoomed 3D map pans it.
- [x] A two-finger pinch changes zoom in flat view.
- [x] A two-finger pinch changes zoom in 3D.
- [x] A two-finger drag pans the zoomed 3D view.
- [x] Gesture changes preserve the selected event.

## Showcase front door — 2026-11-16
Goal: the home page and shared links present the showcase as it is now, from one list of experiments.
- [x] `data/experiments.json` lists all seven experiments.
- [x] The Experiments page shows each of the seven experiments exactly once.
- [x] The Experiments page cards are generated from the list at build time.
- [x] The home page features Biblical Travels as a full card.
- [x] The home page features Inside HMS Bellona as a full card.
- [x] The home page links each of the other five experiments.
- [x] Experiment numbers run 04 to 10 in publication order.
- [x] Each experiment card shows a status.
- [x] Each experiment card shows the date it was added.
- [x] The home page hero line mentions the historical work.
- [x] The home page search description mentions historical atlases.
- [x] Each of the 13 sitemap pages has one `og:image` tag.
- [x] Each `og:image` file is a 1200×630 PNG.
- [x] Each of the 13 sitemap pages has a `twitter:card` tag.
- [x] The build fails verification when a share image is older than its text or artwork.
- [x] Share images do not depend on the hourly watchface catalog.
- [x] No visitor counter script ships while `analytics.goatcounter` is empty.
- [x] Python tests pass (44).
- [x] Node tests pass (240).
- [x] `verify_site.py --deep` passes.
- [x] Home page checked at 1440 px.
- [x] Home page checked at 390 px.
- [x] Experiments page checked at 1440 px.
- [x] Experiments page checked at 390 px.
- [ ] Daniel chooses a visitor counter and creates the account.
- [ ] Daniel chooses a public contact method for the About section.
- [x] Merged to main and deployed.
- [ ] A shared link shows its preview image on one real platform after deployment.

## COME AT ME showcase at seven cards — 2026-11-21

Target: Daniel's request to update the showcase page after the game moved to 7-card rows and numbers 1–44. He chose to re-record the gameplay clip and to keep the 8-slot rack with corrected wording. Owner: Claude Code CLI. The clip is recorded by `scripts/record_showcase_clip.mjs` in the Wrecko repo from its `showcase-clip` fixture.

- [x] The COME AT ME page's opening line says seven cards.
- [x] The COME AT ME page's description tag says seven cards.
- [x] The Experiments listing summary for COME AT ME says seven cards.
- [x] The home page tagline for COME AT ME says seven cards.
- [x] The clip's final screen reads "All 7 cards are in order".
- [x] The clip is 1280 x 720.
- [x] The captions file has five cues.
- [x] Each caption cue starts where the one before it ends.
- [x] No caption cue says eight.
- [x] The transcript names the 44 repair card.
- [x] The poster is 1280 x 720.
- [x] The poster shows the seven-card final scores.
- [x] The rack text says the eight slots hold the seven-card row with one spare.
- [x] `build_share_cards.py --check` reports every share card current.
- [x] `verify_site.py` passes.
- [x] The COME AT ME page has no horizontal overflow at 390 px.
- [x] The COME AT ME page logs no console errors at 1280 px.
- [x] The clip is recorded in the Toybox look.
- [x] The hero's number 42 card is the current print face.
- [x] The hero's Trade card is the current print face.
- [x] The hero's Deflect card is the current print face.
- [x] Each hero card image is cropped to the card's trim size.
- [x] Daniel has watched the clip and approved it.
- [x] The change is live on zeropagelabs.com.

## 2026-11-25 — Traffic analytics
Surface: static build, shared analytics script, privacy notice. Publish through existing Render workflow.
- [x] Built HTML pages each load the shared analytics script exactly once.
- [x] Google Analytics loads only after visitor opt-in.
- [x] Declining persists across page navigation.
- [x] Advertising consent remains denied.
- [x] Privacy notice explains Google Analytics.
- [x] Deep site verification passes.
- [x] Fresh independent review passes.
- [x] Production serves the analytics script.
- [x] Analytics receives a real browser visit.

## 2026-11-25 — Realistic Bellona card
- [x] Bellona cover uses a realistic ship illustration.
- [x] Home page shows the replacement cover.
- [x] Experiments index shows the replacement cover.
- [x] Share card fingerprints match the changed cover.
- [x] Deep site verification passes.
- [x] Public site serves the replacement cover.

## 2026-11-25 — Realistic Maritime cover
- [x] Maritime cover uses the new realistic fleet illustration.
- [x] Experiments index loads the replacement image.
- [x] Maritime share card matches the replacement image.
- [x] Deep site verification passes.
- [x] Public site serves the replacement image.

## 2026-11-25 — Realistic Biblical Travels cover
- [x] Biblical Travels uses the realistic journey illustration.
- [x] Homepage loads the replacement image.
- [x] Experiments index loads the replacement image.
- [x] Share-card freshness verification passes.
- [x] Deep site verification passes.
- [x] Public site serves the replacement image.

## 2026-11-25 — Approved Lexical thumbnail
- [x] Lexical catalog cover references the approved image.
- [x] Experiments index loads the approved image.
- [x] Share-card freshness verification passes.
- [x] Deep site verification passes.
- [x] Public site serves the approved image.

## 2026-11-26 — Orbits Projection cabinet browser edition

Surface: `experiments/projection/`, Experiments catalog, sitemap. Directive: `directives/publish_experiments.md`. Execution: existing static build and verification. Source: Orbits bundled engine, coastlines, license notices. Preserve unrelated dirty work. No source-app changes.

- [x] The browser selector exposes the 24 Orbits projection identities.
- [x] Unfold changes the canvas between globe and selected map.
- [x] Distortion circles can be toggled.
- [x] Each projection has its Orbits explanation.
- [x] Reset restores the opening view.
- [x] The Experiments catalog links to the cabinet.
- [x] The copied engine matches the source SHA-256.
- [x] The static build passes deep verification.
- [x] Desktop browser interaction passes.
- [x] A 375px viewport has no horizontal overflow.
- [x] A fresh verifier reviews the final output.

Status: published source 5542cf8; public browser verification passed.

## 2026-11-26 — UNVEIL (hex-reveal satellite guessing game, prototype, unlinked)

Daniel: "i like reveal, lets do this for zpl". Experiment at `experiments/unveil/`.

- [x] Every site in `sites.json` has a saved Sentinel-2 image in `experiments/unveil/img/`.
- [x] Every site has exactly one correct answer and three decoys, all different.
- [x] Every site has an https "learn more" link.
- [x] The daily site is the same for every visitor on a given date.
- [x] Consecutive dates give different sites until the list is used up.
- [x] The first tile flip is free.
- [x] Each further flip lowers the score.
- [x] A wrong guess lowers the score.
- [x] A wrong guess disables that option.
- [x] The score never goes below zero.
- [x] A correct guess uncovers the whole image.
- [x] A correct guess shows the site's name, coordinates and explanation.
- [x] The page shows the Copernicus Sentinel attribution.
- [x] Today's result survives a page reload.
- [x] Practice mode serves a site other than today's.
- [x] A full round plays to the result card in desktop Chrome with a mouse.
- [x] A full round plays to the result card at 375 px with touch.
- [x] The 375 px page has no horizontal overflow.
- [x] The browser console shows no errors during a round.
- [x] The page is listed in `data/experiments.json` (superseded "unlinked" when Daniel said "push to zpl"; the site build requires every published experiment to be listed).
- [x] The page carries no `noindex` tag and has a canonical link.
- [x] On desktop the side panel is exactly as tall as the square board ("off balance with the square map").
- [x] On desktop the solved result, including Copy result and Practice another, is visible without scrolling the page at 1280x760.
- [x] On phones the score strip and answers attach directly under the board.

## 2026-11-26 — The Composing Ark, 1650 (Kircher's Arca Musarithmica, Syntagma I)

Daniel: "let's try 1" then "build it". Experiment at `experiments/arca/`.

- [x] Every note comes from Kircher's Syntagma I tables, not invented data (Pinax I and II transcribed from the 1650 scan; 8 emendations (5 figures, 3 rhythms) listed in tables.json).
- [x] Every syllable count the tables cover produces four voices of equal length.
- [x] The chosen tone (mode) sets the pitches the numbers map to.
- [x] The chosen metre sets the note values.
- [x] A phrase's penultimate syllable, marked long or short, selects the matching column.
- [x] The user can step through the permutations offered for a phrase.
- [x] Playback sounds all four voices in time.
- [x] Playback highlights the chord currently sounding.
- [x] The score shows the four voices on staves with the text underlaid.
- [x] The lifted slat shows the numbers used for the current phrase.
- [x] The page credits Kircher 1650 and the transcription source it used.
- [x] The page states what Kircher left unspecified and what this version decided.
- [x] The rod area states, for the selected phrase, its syllable count, its second-to-last syllable's length and the chosen pinax ("don't understand it ... doesn't seem to clearly relate to the selection").
- [x] The rod area shows the chosen tone's number-to-note key.
- [x] Each figure on the slat shows the note it becomes.
- [x] The rack shows both pinakes with the chosen rod lifted on the chosen board.
- [x] The page is listed in `data/experiments.json`, with no `noindex` tag and a canonical link ("push to zpl").
- [x] The page opens with three illustrated panels explaining the box, the stick and the four singers ("love the idea, dumb it down for me further").
- [x] The page's controls and explanations use plain words: stick, board, scale, rhythm, soprano/alto/tenor/bass, stressed/unstressed.
- [x] A scale ladder shows each singer's step for the selected chord.
- [x] Tapping a column on the stick plays that chord.
- [x] The scale ladder follows the music during playback.
- [x] A full compose-and-play run works in desktop Chrome with a mouse.
- [x] A full compose-and-play run works at 375 px with touch.
- [x] The 375 px page has no horizontal overflow.
- [x] The browser console shows no errors during a run.

## 2026-11-26 — Longitude, 1714 (dead-reckoning voyage game)

Contract:
- [x] The day's voyage is the same for every visitor on the same local date.
- [x] The player can set the ship's heading by dragging the compass.
- [x] The player can set the ship's heading with arrow keys.
- [x] Each "Sail one day" advances the ship by one noon-to-noon run.
- [x] The chart shows the reckoned position, not the true one, while the voyage is on.
- [x] A noon sun sight resets reckoned latitude, except on cloudy days.
- [x] Reckoned longitude is never corrected by a noon sight in the 1714 voyage.
- [x] Passing within sight of land in daylight stops the ship with "Land ho".
- [x] Running onto land at night ends the voyage as a wreck.
- [x] Sighting the destination ends the voyage as a success.
- [x] Running out of water ends the voyage as a failure.
- [x] The end screen reveals the true track beside the reckoned track.
- [x] After a 1714 voyage the same voyage can be sailed again with Harrison's clock.
- [x] The clock voyage uses the same winds and currents as the 1714 voyage.
- [x] In the clock voyage each noon fixes longitude as well as latitude.
- [x] A finished daily voyage survives a page reload.
- [x] The page has no horizontal overflow at 390 px wide.
- [x] The page logs no console errors on desktop or phone.
- [x] execution/test_longitude.mjs passes.

Verifier (fresh context) failed the first build: ship could walk inland after "Land ho" in daylight; wrong coasts (Normandy, east Hispaniola) scored as arrival; hourly night collision checks; no Scilly. Fixed: quarter-hour land checks, ship held at last safe point, arrival = land sighted within a per-voyage radius of the destination, Scilly traced by hand, gazetteer names for Channel/Hispaniola coasts; regression tests added (33 pass) and the verifier's own probes rerun clean.

## 2026-11-27 — Map Monsters accuracy and completeness
Surface: experiments/map-monsters and experiments-source/map-monsters. Execution: execution/rebuild_map_monsters.py, build_site.py, verify_site.py. Output: revised static page, source plates, tracked provenance manifest. Preserve the existing illustrated images as explicitly labelled legacy interpretations. No push or deployment is requested.

- [x] A fresh visit opens Plate VIII from the sources.
- [x] Explicit illustrated deep links retain their meaning.
- [x] Plate X describes parallel traditions rather than a retreat into the sky.
- [x] Each occupied source cell has a readable catalogue entry.
- [x] Each catalogue entry links to its source context.
- [x] The unnamed horned head carries an adjacent tentative identification.
- [x] Date decisions cite edition-level evidence.
- [x] A tracked manifest enumerates the crop inputs.
- [x] Rebuild verifies input checksums.
- [x] Rebuild creates missing output directories.
- [x] The rebuild produces the three published WebP source plates.
- [x] Targeted tests pass.
- [x] The deep site verifier passes.
- [x] Desktop browser checks pass.
- [x] Mobile browser checks pass.
- [x] A fresh independent verifier reports no unresolved blocker.

## 2026-11-27 — Replace the Montfort reproduction
Surface: Map Monsters Plate IX source image, crop context, manifest and evidence notes. Execution: execution/rebuild_map_monsters.py. Preserve An X as 1801–1802 unless primary evidence narrows it. Publication follows the existing approved Zero Page Labs release workflow after verification.

- [x] The replacement scan belongs to a complete original-edition volume.
- [x] The volume title page identifies Dufart as publisher.
- [x] The title page bears An X.
- [x] The selected sheet identifies plate XXVI.
- [x] The selected sheet bears Le poulpe colossal.
- [x] The manifest records the institutional scan URL.
- [x] The manifest records the replacement checksum.
- [x] Plate IX uses the replacement scan.
- [x] The specimen context uses the replacement scan.
- [x] Current copy removes the reproduction-edition uncertainty.
- [x] The Montfort provenance regression passes.
- [x] The deep site verifier passes.
- [x] Browser inspection confirms the replacement image renders.
- [x] Independent verification reports no unresolved blocker.

## 2026-11-27 — Confirmed squid photograph date
- [x] Plate IX dates the photograph to 2 December 1873.
- [x] The specimen entry cites Murray’s contemporary date statement.
- [x] The specimen entry cites Harvey’s photographic-room account.
- [x] Targeted caption checks pass.
- [x] Deep site verification passes.
- [x] The production specimen displays the confirmed date.

## 2026-11-27 — Myth or Record? Prisons and dungeons, 1200–1800

Option A from the concept render: one composite tower, 24 floors, each a real site in date order; the last floor is the oubliette.

Contract:
- [x] The page has exactly 24 floors.
- [x] Floors 1–23 are in date order of their claim.
- [x] Every floor names a real place and its dates.
- [x] Every floor has one claim the player answers Myth or Record.
- [x] Every floor's answer reveals an explanation after the player chooses.
- [x] Every floor cites at least two sources.
- [x] At least one source on every floor is not Wikipedia.
- [x] Every cited URL was opened by a researcher, not cited from memory.
- [x] Every floor whose claim simplifies a disputed story says so in a visible note.
- [x] The page states that the tower is a composite, not a real building.
- [x] The page states that floor illustrations are not likenesses.
- [x] Myth and Record answers are each at least a third of the 24.
- [x] Answers and score survive a page reload.
- [x] A reset button clears answers and score.
- [x] The page has no horizontal overflow at 390 px wide.
- [x] The page logs no console errors on desktop or phone.
- [x] A test file checks the data (24 floors, order, two sources each, verdict balance).

Research: three agents, eight sites each, every URL opened; 23 sources spot-checked by phrase, all matched. Independent verifier FAILED the first build (Black Hole claim a wording trick; two editorial overrides changed meaning; Lancaster "ringleader" unsourced; Magdeburg overstated; Newgate URL wrong; Nuremberg misread; Mont-Saint-Michel weak date; five images leaned toward myths). All fixed via REPLACE/EDITS in execution/assemble_myth_floors.py and regenerated art; re-review PASS.

## 2026-11-27 — Places That Weren’t
Surface: experiments/places-that-werent, experiments-source/places-that-werent, catalogue and companion links. Directives: maintain_showcase.md, publish_experiments.md. Execution: existing site build; a deterministic image preparation script. Output: archival atlas with four case studies. Publication approved: “Looks good, push Places That Weren’t to Zero Page Labs and verify the live page.” Preserve existing worktrees.
- [x] California has an identified map scan.
- [x] Frisland has an identified map scan.
- [x] Mountains of Kong has an identified map scan.
- [x] Terra Australis has an identified map scan.
- [x] Each of California, Frisland, Kong and Terra Australis has evidence links.
- [x] Each case distinguishes map date from later evidence.
- [x] Selecting a case updates the URL.
- [x] Browser Back restores the previous case.
- [x] A full-sheet view preserves access to the uncropped scan.
- [x] Map Monsters links to the companion.
- [x] The experiment appears in the site catalogue.
- [x] Asset checksums are recorded.
- [x] Targeted tests pass.
- [x] Deep site verification passes.
- [x] Desktop browser verification passes.
- [x] A 375px viewport has no horizontal overflow.
- [x] An independent verifier reviews the final artifact.

## Places That Weren’t — production verification
- [x] The public deployment matches the release fingerprint.
- [x] The live atlas loads four case scans.
- [x] Live whole-sheet switching works.
- [x] The public catalogue lists Places That Weren’t.
- [x] Live Map Monsters links to Places That Weren’t.

## 2026-11-28 — Expand Places That Weren’t
Surface: case data, prepared scans, atlas navigation, catalogue copy. Execution: build_places.py, build_share_cards.py, build_site.py, verify_site.py. Preserve the four existing hashes. Local preview only; no publication requested.
- [x] Hy-Brasil has an identified archival scan.
- [x] Sea of the West has an identified archival scan.
- [x] Lake Parime has an identified archival scan.
- [x] Each new case links its historical evidence.
- [x] Each new case states an evidence limitation.
- [x] Each new scan has an input checksum.
- [x] Each new detail shows its named geographical claim.
- [x] The atlas offers seven cases.
- [x] The last case returns to California.
- [x] The existing four case hashes still work.
- [x] Targeted tests pass.
- [x] The deep site verifier passes.
- [x] Desktop browser checks pass.
- [x] A 375px viewport has no horizontal overflow.
- [x] A fresh independent review has no unresolved blocker.

## Expanded atlas — publication
Publication approved: “Looks good, push the expanded Places That Weren’t to Zero Page Labs and verify the live page.”
- [x] The release reaches main.
- [x] The public deployment fingerprint matches the release.
- [x] The live page offers seven cases.
- [x] The three new detail images load publicly.
- [x] Live whole-sheet switching works.
- [x] The live atlas fits a 375px viewport.

## 2026-11-28 — App support migration
Surface: static support/privacy pages for Orbits, Ham Radio, Airwaves, Thumbwords and Chroma Run.
Execution: build_site.py, verify_site.py, existing GitHub/Render deployment.
Safety: preserve unrelated checkouts; do not change app data practices; do not email newsletter subscribers.
- [x] Each of the five named apps has a public support page on Zero Page Labs.
- [x] Each of the five named apps has a public privacy page on Zero Page Labs.
- [x] The support index links to the five named apps.
- [x] App privacy disclosures preserve the published data practices.
- [x] Website-hosting disclosures describe Zero Page Labs.
- [x] Each migrated old Substack URL remains usable.
- [x] Each migrated old Substack page links to its matching new page.
- [x] support@zeropagelabs.com forwards to dbally@gmail.com in Namecheap.
- [x] A test message reaches the destination inbox. (Daniel confirmed receipt.)
- [x] Deep site verification passes.
- [x] Desktop browser renders the support index.
- [x] Mobile browser has no horizontal overflow on migrated pages.
- [x] A fresh verifier reviews the migration against the request.
- [x] Production fingerprint matches the verified build.

Substack exposes no external redirect control in its current page settings; use clear moved-page links without deleting the existing pages.

Email split confirmed by Daniel: Orbits, Ham Radio and Airwaves retain dbally@gmail.com. Activate support@zeropagelabs.com for Thumbwords and Chroma Run after delivery verification. G&A-branded email is a separate possibility pending domain ownership check.

## 2026-11-25 — The Westminster Tilt, 1511 (prototype, unlinked)
Surface: `experiments/westminster-tilt/`. Tests: `execution/test_tilt.mjs`. Not linked from /experiments/ until Daniel approves.
- [x] The player can choose any of the four 1511 challengers as opponent.
- [x] A bout runs three courses.
- [x] Each course resolves into a helm, body, saddle, tilt or miss outcome from the lance-tip height at impact.
- [x] A spear broken on the body scores 1.
- [x] A spear broken on the helm scores 2.
- [x] Unhorsing scores 3.
- [x] A spear broken on the saddle subtracts 1.
- [x] A first strike on the tilt subtracts 2.
- [x] A second strike on the tilt subtracts 3.
- [x] Three strikes on the tilt forfeit the prize.
- [x] The verdict ranks unhorsing above three helm strikes, and three helm strikes above most spears.
- [x] The cheque marks head hits above the top line.
- [x] The cheque marks body hits below the top line.
- [x] The cheque marks broken lances on the middle line.
- [x] The cheque marks faults on the bottom line.
- [x] Every historical claim on the page links to a source in the sources table.
- [x] The page states that the cheque format comes from a 1520 cheque.
- [x] The page states that the Roll's helm hit by Henry did not happen.
- [x] A full bout plays to a verdict in desktop Chrome.
- [x] A full bout plays to a verdict at 375 px with touch input.
- [x] The 375 px page has no horizontal overflow.
- [x] The browser console shows no errors during a bout.

## 2026-11-28 — The Westminster Tilt: build toward target renders 1 and 2, with steer buttons
Targets: `.tmp/tilt-target/target_gallop.png` (the charge) and `target_aim.png` (down-the-lance close-up), chosen by Daniel. One tilt barrier stays between the riders (the renders put both in one lane; not copied).

- [x] At t=0 of a charge both riders are on screen in the desktop viewBox (each sprite at least 40% inside 0–1600).
- [x] The near rider is drawn at least 360 units tall.
- [x] The far rider is drawn at least 290 units tall.
- [x] At t=MEET the near lance tip lies inside the far rider's sprite x-range.
- [x] At t=MEET the far lance tip lies inside the near rider's sprite x-range.
- [x] At t=MEET the far rider's centre is left of the desktop aim panel (x < 1040).
- [x] Each of the four challengers has a down-the-lance close-up painting.
- [x] In each close-up the helm's centre falls in the HELM band (34–96).
- [x] In each close-up the chest's centre falls in the BODY band (96–172).
- [x] In each close-up the barrier's top rail falls between y 190 and 215.
- [x] The close-up draws your lance from the lower-left to the red ring, and the lance follows the ring as it moves.
- [x] On a coarse pointer, Steer up and Steer down buttons show while the close-up is open.
- [x] Holding Steer up moves the ring up; releasing stops it.
- [x] Holding Steer down moves the ring down; releasing stops it.
- [x] On a fine pointer the steer buttons are hidden.
- [x] `node execution/test_tilt.mjs` passes.
- [x] A full bout plays at 1440 px and at a 390 px emulated phone with no console errors.
- [x] The page has no horizontal overflow at a 390 px emulated phone.
- [x] On a phone your rider is at least half in view from the trumpet to the meet, and the challenger is in view at the meet (added after verification; `phoneCamX`).

Verified 2026-11-28 by an independent verifier subagent: all 18 items PASS. Its findings that were fixed after: the phone showed no riders for most of the charge (now a chase camera), the countdown pop spilled sideways on phones, and a stale comment. Its findings left open: the chest band is assumed at 0.52 of the painting's height rather than measured; Knyvet, Courtenay and Neville sit right on the 215 rail limit.
- [x] An unhorsed challenger falls behind the tilt barrier, not into your lane (per-lane `drop`: far 30, near 55).
- [x] An unhorsed you lands in the sand, still in frame.
- [x] Your lance (brown and cream, PLAYER colours) differs from every challenger's lance in the close-ups and side views.
- [x] Henry's close-up lance is purple and cream, matching his side view (`LANCE_RECOLOR` in prepare_tilt_art.py).

## 2026-11-28 — Ring Run
Goal: A playable five-course ring tournament using Westminster Tilt’s vertical lance steering and gallop bob, with the approved painted tournament render as art direction.
Surface: experiments/ring-run, catalogue, cover/share image, sitemap. Existing static build. Owner: OpenAI Codex. Local review only; no push or deployment.
- [x] The player can start a run from the public entry page.
- [x] The run contains five courses.
- [x] Each course has six ring gates.
- [x] Each gate offers a large safe ring.
- [x] Each gate offers a smaller higher-value ring.
- [x] A hit requires lance alignment at crossing.
- [x] One gate awards at most one hit.
- [x] A miss resets the streak.
- [x] Arrow keys steer the lance.
- [x] Mouse movement steers the lance.
- [x] Touch dragging steers the lance.
- [x] The visible tip corresponds to the judged aim.
- [x] Pause freezes course progress.
- [x] Hidden-tab changes pause play.
- [x] Restart clears current run results.
- [x] A completed run reports score and accuracy.
- [x] Best score survives a reload when storage is available.
- [x] The knight and targets move independently of the painted background.
- [x] Desktop browser play reaches a completed run.
- [x] A 375px browser viewport has no horizontal overflow.
- [x] Focused rules tests pass.
- [x] Deep site verification passes.
- [x] A fresh independent verifier reviews the playable result.

Verification boundary: touch-pointer dragging and document-hidden pause were source-reviewed; physical/emulated-touch and real visibility-transition behavior remain unobserved. Desktop, mouse, keyboard, mobile viewport, steer buttons, pause, completion and persistence were exercised through normal browser UI.

## Ring Run — idle scoring correction
Daniel reported good scores while leaving the controls alone. Change ring placement, not an invisible input-activity gate.
- [x] An untouched five-course run scores zero.
- [x] Each adjacent gate requires a different aiming band.
- [x] Deliberate aim can catch thirty wide rings.
- [x] Deliberate aim can catch thirty small rings.
- [x] Focused rules tests pass.
- [x] Browser play confirms untouched misses.
- [x] A fresh verifier reviews the correction.

## Ring Run — publication
Approved: “Looks good, push Ring Run to Zero Page Labs and verify the live page.”
- [x] The release reaches main.
- [x] The public fingerprint matches the checked build.
- [x] The live artwork loads.
- [x] Live controls respond.
- [x] An untouched live course scores zero.
- [x] The live game fits a375px viewport.

## Ring Run — unmistakable hit feedback
- [x] A catch displays a gold impact burst.
- [x] A catch displays the points earned beside the aiming view.
- [x] A catch animates the score counter.
- [x] A miss has distinct text and styling.
- [x] Misses do not animate the score counter.
- [x] Feedback remains readable at375px with sound off.
- [x] Existing scoring tests pass.
- [x] Independent review reports no blocking defect.
Local preview only; publication not requested.

## Ring Run — jousting-quality graphics
Local visual upgrade, preserving accepted feedback and scoring. References: published Westminster Tilt assets/scene and selected Ring Run render.
- [x] The rider uses detailed painted armour and heraldry.
- [x] The ring frames use painted timber and metalwork.
- [x] The field matches the rider’s painted treatment.
- [x] The aiming view has illustrated depth.
- [x] The visible lance remains attached to the glove.
- [x] Main-view and aiming-view tip positions agree.
- [x] Gold catch feedback remains visible.
- [x] Miss feedback remains distinct.
- [x] A375px viewport has no horizontal overflow.
- [x] Scoring regressions pass.
- [x] An independent verifier reviews the result.

## Ring Run graphics/feedback — publication
Approved: “Looks good, push the updated Ring Run graphics and scoring feedback ... and verify the live page.”
- [x] Main contains the approved update.
- [x] Public fingerprint matches the checked build.
- [x] Live v2 artwork loads.
- [x] A live catch displays positive points feedback.
- [x] A live miss displays the no-points response.
- [x] Live375px layout has no overflow.

## 2026-11-28 — The Quintain
Original request: finish the medieval game trilogy with the spinning dummy, consistent art and simple controls. Builder owns source/UI/tests/catalogue. Root owns new painted art. Local review only; no publication.
- [x] The entry page starts five passes.
- [x] Arrow keys steer the lance vertically.
- [x] Mouse movement steers the lance vertically.
- [x] Touch dragging steers the lance vertically.
- [x] The shield is judged once at crossing.
- [x] A bullseye awards20points.
- [x] An edge hit awards10points.
- [x] A successful hit triggers the returning counterweight.
- [x] A miss awards no dodge points.
- [x] Holding the lance in the duck zone avoids the return.
- [x] Ducking earns10bonuspoints.
- [x] A counterweight hit subtracts10points.
- [x] A stronger strike returns faster.
- [x] Untouched play earns zero points.
- [x] The game pauses on interrupted focus.
- [x] A finished game reports hits and dodges.
- [x] Replay clears the current score.
- [x] Best completed score survives reload when storage is available.
- [x] The scene uses the same painted tournament world as Ring Run.
- [x] The catalogue links to The Quintain.
- [x] Node rules tests pass.
- [x] Browser verification covers desktop.
- [x] A375px viewport has no horizontal overflow.
- [x] A fresh independent verifier reviews the result.

Verification boundary: actual touch-pointer dragging and real hidden-tab transition remain source-reviewed, not device-observed. Keyboard, mouse, mobile steer buttons, pause, full tournament, persistence and375px rendering were exercised through normal browser UI.

## Quintain publication
- [x] Release is pushed to main.
- [x] Public deployment fingerprint matches the release.
- [x] Public painted sprites render.
- [x] Public strike and duck awards30points.
- [x] Public miss leaves score unchanged.
- [x] Public375px layout has no overflow.

## Trilogy mobile controls — 2026-11-28
Owner: OpenAI Codex. Local changes only; no new publication requested.
Target: existing three static games. Scripts: build_site.py, verify_site.py, Node rules tests.
- [x] Up is left of Down in Westminster Tilt.
- [x] Up is left of Down in Ring Run.
- [x] Up is left of Down in The Quintain.
- [x] Each game's steer buttons appear directly below its aiming view on mobile.
- [x] Each game's steer buttons have minimum48px height.
- [x] Quintain Down during a return reaches the duck pose on the next frame.
- [x] Quintain aiming speed before impact remains220units/second.
- [x] An untouched Quintain pass earns zero points.
- [x] Mobile375px layouts have no horizontal overflow for the three named games.
- [x] Focused automated checks pass.
- [x] Fresh independent verification reviews the final working tree.

## Trilogy mobile publication
- [x] Approved mobile controls are pushed to main.
- [x] Public deployment fingerprint matches release.
- [x] Westminster live mobile controls verified.
- [x] Ring Run live mobile controls verified.
- [x] Quintain live short tap duck verified.

## Shared tournament page — 2026-11-28
Owner: OpenAI Codex. Output: tournament/index.html and tournament.css.
Directives: maintain_showcase.md; existing static build/share workflow. Reuse existing painted assets; no dependencies. Local review before publication.
- [x] Tournament page links to Westminster Tilt.
- [x] Tournament page links to Ring Run.
- [x] Tournament page links to The Quintain.
- [x] Each challenge has a distinct description.
- [x] Page explains shared mobile controls.
- [x] Page uses the trilogy's existing painted artwork.
- [x] Westminster Tilt links back to the tournament page.
- [x] Ring Run links back to the tournament page.
- [x] The Quintain links back to the tournament page.
- [x] Experiments catalogue provides a route to the tournament page.
- [x] Share metadata is registered.
- [x] Site deep verification passes.
- [x] Desktop browser layout is verified.
- [x]375px browser layout has no horizontal overflow.
- [x] Fresh verifier reviews final output.

## Tournament publication
- [x] Tournament release is pushed to main.
- [x] Public deployment fingerprint matches release.
- [x] Public tournament artwork renders.
- [x] Public Westminster link roundtrip succeeds.
- [x] Public Ring Run link roundtrip succeeds.
- [x] Public Quintain link roundtrip succeeds.
- [x] Public375px page has no horizontal overflow.

## Tournament mode — 2026-11-28
Owner: OpenAI Codex. Static shared state module under tournament/; completion adapters in the three games. Local review only. No dependency additions.
- [x] Start tournament opens Westminster Tilt.
- [x] Completed Westminster score unlocks Ring Run.
- [x] Completed Ring Run score unlocks The Quintain.
- [x] Completed Quintain opens combined results.
- [x] Combined score equals the sum of the three recorded scores.
- [x] Final results show a separate score for each named game.
- [x] Completed scores survive a page reload in the same tab.
- [x] An interrupted game can be restarted without clearing earlier game scores.
- [x] Duplicate completion does not add points.
- [x] Out-of-order event URLs do not record a score.
- [x] Standalone games do not change tournament scores.
- [x] Starting a new tournament clears previous tournament scores.
- [x] Storage failure displays an actionable message.
- [x] New UI fits375px width.
- [x] Deterministic state tests pass.
- [x] Native browser play exercises ordered completion.
- [x] Fresh independent verifier reviews final output.

## Tournament mode publication
- [x] Approved mode is pushed to main.
- [x] Public fingerprint matches release.
- [x] Live normal play completes Westminster.
- [x] Live normal play completes five Ring Run courses.
- [x] Live normal play completes five Quintain passes.
- [x] Live final total equals the three displayed contributions.
- [x] Live results survive reload.

## Equal tournament scoring — 2026-11-28
Owner: OpenAI Codex. Scope: shared ledger/conversion, tournament UI, Westminster completion metadata, focused tests. Local review only.
- [x] Westminster contribution is bounded0–100.
- [x] Ring Run contribution is bounded0–100.
- [x] Quintain contribution is bounded0–100.
- [x] Three perfect contributions total300.
- [x] Three half-score contributions total150.
- [x] A Westminster unhorsing earns100 even in an early-ending bout.
- [x] Negative raw Westminster scores without unhorsing contribute0.
- [x] Breakdown shows native scores.
- [x] Breakdown shows tournament points out of100.
- [x] Total equals the sum of displayed rounded contributions.
- [x] Old raw-score sessions remain stored separately.
- [x] Reload preserves new scoring metadata.
- [x] Scoring rules are explained on the tournament page.
- [x] Native browser flow shows converted scores.
- [x]375px layout has no overflow.
- [x] Focused tests pass.
- [x] Fresh independent verification passes.

## Balanced scoring publication
- [x] Balanced scoring release is pushed to main.
- [x] Public deployment identity matches release.
- [x] Live Westminster completion banks converted points.
- [x] Live five-course Ring Run banks converted points.
- [x] Live five-pass Quintain banks converted points.
- [x] Live combined total equals displayed contributions.
- [x] Live results survive reload.
- [x] Live375px results fit without overflow.

## Realistic Ring Run weighting — 2026-11-28
Owner: OpenAI Codex. Shared tournament conversion/UI/tests; no native mechanics change. Local review.
- [x] Ring40converts20.
- [x] Ring100converts50.
- [x] Ring200converts67.
- [x] Ring400converts100.
- [x] Ring2400remains capped100.
- [x] Ring0remains0.
- [x] Ring conversion never decreases across native0–2400.
- [x] Westminster conversion remains unchanged.
- [x] Quintain conversion remains unchanged.
- [x] Existing v2 raw ledgers remain readable.
- [x] Combined total equals displayed contributions.
- [x] Scoring guidance explains the practical Ring Run curve.
- [x] Native browser Ring Run completion shows converted points.
- [x]375px scoring UI has no overflow.
- [x] Focused tests pass.
- [x] Fresh independent verification passes.

## Practical Ring Run scoring publication — 2026-11-29
- [x] Approved curve is pushed to main.
- [x] Public release fingerprint matches.
- [x] Live scoring guidance shows40=>20 and400=>100.

## Tournament personal best — 2026-11-29
Owner: OpenAI Codex. Shared best module/localStorage; event completion and hub UI. Local review only.
- [x] Only a valid three-game completion can set a best.
- [x] A first completed score of0 can set a best.
- [x] A higher completed score replaces the best.
- [x] A lower completed score cannot replace the best.
- [x] A tied completed score cannot replace the best.
- [x] Best survives a new tournament.
- [x] Best survives page reload.
- [x] Best survives a separate tab on the same origin.
- [x] Third-game finish saves best before results navigation.
- [x] Results show a new-record highlight for the record-setting run.
- [x] Results show the saved best beside the combined score.
- [x] An already-completed valid current run can establish the initial best.
- [x] Corrupt best data is ignored safely.
- [x] Failed best saving does not block tournament results.
- [x]375px best/results UI has no overflow.
- [x] Focused tests pass.
- [x] Fresh independent verification passes.

## Tournament best publication — 2026-11-29
- [x] Personal-best release is pushed to main.
- [x] Public release identity matches.
- [x] Full live tournament completion saves personal best.
- [x] Live reload preserves personal best.
- [x] New live tournament preserves personal best.

## Tournament results card — 2026-11-29
Owner: OpenAI Codex. Source: tournament/results-card.mjs plus hub mount/CSS. Reuse published paintings; no dependencies. Local review only.
- [x] Only completed tournaments offer a results card.
- [x] Card shows Westminster native score.
- [x] Card shows Ring Run native score.
- [x] Card shows Quintain native score.
- [x] Card shows each game's tournament contribution.
- [x] Card total equals the three contributions.
- [x] Card shows the saved personal best.
- [x] Unavailable best is labelled honestly.
- [x] Card reuses the trilogy's painted artwork.
- [x] Download produces a1200×1500PNG.
- [x] File-share control appears only when supported.
- [x] Cancelled native sharing leaves download usable.
- [x] Artwork failure offers a retry.
- [x] Card generation does not change tournament scores.
- [x]375px preview has no horizontal overflow.
- [x] Exported image is visually inspected.
- [x] Focused tests pass.
- [x] Fresh independent verification passes.

## Results-card publication — 2026-11-29
- [x] Approved results-card release is pushed to main.
- [x] Public deployment fingerprint matches release.
- [x] Live completed-run preview matches real game scores.
- [x] Live preview shows saved personal best.
- [x] Live downloadedPNG decodes at1200×1500.
- [x] DownloadedPNG visually matches live results.


## Tournament challenge links — 2026-11-29
Scope: shared score invitations, ordered trilogy, completed comparison. Local implementation; no publication requested.
- [x] Shared results include a canonical challenge URL.
- [x] A copy-link fallback is available.
- [x] A valid challenge landing shows its target.
- [x] Accepting a challenge starts Westminster Tilt.
- [x] Accepting a challenge requires an explicit click before replacing a run.
- [x] The target survives event recording and reload.
- [x] Completed results distinguish beaten, tied, and lower totals.
- [x] Invalid targets are ignored.
- [x] Existing personal best remains independent of the target.
- [x] Mobile layout fits at 390px.
- [x] Focused tests pass.
- [x] Independent review passes.


## Challenge publication — 2026-11-29
- [x] Approved release is pushed to main.
- [x] Production fingerprint matches the release.
- [x] Live invitation retains the shared target on acceptance.
- [x] A full live trilogy retains the challenge target.
- [x] Final live comparison matches the combined total.
- [x] Native iPhone sharing opens with the updated payload.
- [x] Cancelling mobile sharing leaves download usable.


## Results-card challenge outcome — 2026-11-29
Local change only; retain 1200×1500 painted export.
- [x] Challenge cards show the accepted target.
- [x] A higher combined score is labelled beaten.
- [x] An equal combined score is labelled matched.
- [x] A lower combined score is labelled fell short.
- [x] Challenge cards show the correct point difference.
- [x] Ordinary cards omit the challenge panel.
- [x] Card accessibility text includes challenge outcome.
- [x] Preview and PNG use the same challenge data.
- [x] Native scores remain unchanged.
- [x] Saved personal best remains independent.
- [x] Exported PNG is visually inspected.
- [x] Focused tests pass.
- [x] Independent review passes.


## Challenge-card publication — 2026-11-29
- [x] Release is pushed to main.
- [x] Public fingerprint matches release.
- [x] Live completed challenge preview shows target and outcome.
- [x] Downloaded live PNG includes correct challenge data.
- [ ] Native iPhone sharing opens with the updated card.

Native iPhone sharing remains blocked: Mirroring repeatedly timed out after user locked phone; new mobile target300run has Westminster50 banked, not complete.

## Splat Yourself — 2026-11-30

Surface: new experiment `experiments/splat-yourself/` (photo → 2D Gaussian splats in the browser, with a "What is a splat?" explainer). Concept renders: `.tmp/renders/splat/1a-splat-yourself.png`, `3-what-is-a-splat.png` (Daniel: "build 1a along with 4 for explaination"). No SHARP model or other ML weights (research-only licence).

- [x] The analytic gradients match finite differences for position, scale, rotation, opacity and colour.
- [x] A fit of a sample image raises PSNR by at least 5 dB over its initial state.
- [x] More blobs give a higher final PSNR on the same image.
- [x] Fitting runs in a Web Worker.
- [x] The page makes no network request carrying the visitor's photo.
- [x] A sample loads and starts fitting with no visitor action.
- [x] A visitor's own photo can be chosen with the file picker.
- [x] A visitor's own photo can be dropped onto the canvas.
- [x] Changing the BLOBS slider restarts the fit with the new count.
- [x] Download PNG saves a decodable PNG.
- [x] Holding "Hold to see the photo" shows the original photo.
- [x] Explainer panel 01 lets a visitor move one blob.
- [x] Explainer panel 01 lets a visitor stretch and rotate one blob.
- [x] Explainer panels 02 and 03 show live fits of one image at two blob counts.
- [x] The "Show outlines" toggle draws blob outlines on panels 02 and 03.
- [x] The experiment is listed in data/experiments.json.
- [x] The experiment is listed in sitemap.xml.
- [x] The experiment has a share image.
- [x] The site verifier passes.
- [x] The 1440 px page has no horizontal overflow.
- [x] The 390 px page has no horizontal overflow.
- [x] The browser console shows no errors during a fit.
- [x] A fresh-context verifier passes.

## Splat Yourself in 3D, and accuracy fixes — 2026-11-30

Daniel: "splats should be 3d so have that as part of demo. also, qc splat page for technical accuracy". Independent accuracy review findings (weighted average vs depth-sorted compositing, "flat 2D version" naming, initialisation wording, likeness resolution, outline σ, opacity label, meta description) applied to the copy.

- [x] 3D gradients match finite differences for centre, covariance, opacity and colour.
- [x] The 3D gradient checks fail when a single gradient term is broken (seven mutations tried, including both centre-dependent Jacobian terms and the opacity-cap branch, after the verifier found the first test missed them).
- [x] A late-arriving pretrained file does not overwrite a training run.
- [x] "Back to the trained scene" restores the pretrained blobs.
- [x] "Show blobs" works on the CPU fallback without WebGL2.
- [x] The unseen-view badge reappears after a full turn.
- [x] One 3D blob composites as α·colour over the background.
- [x] A nearer opaque blob hides a farther one.
- [x] Training on the photos raises likeness on a view it never trained on.
- [x] The shipped trained blobs score above 33 dB on the unseen view.
- [x] The WebGL drawing matches the CPU reference renderer (52 dB at 558 px).
- [x] Dragging turns the 3D view.
- [x] "Jump to the unseen view" shows the unseen-view badge.
- [x] "Hold to see the real scene" shows the ray-traced scene from the same camera.
- [x] "Show blobs" changes the 3D drawing.
- [x] "Train from scratch" trains in a worker and updates the view.
- [x] The page reads nothing over the network except its own trained-blob file.
- [x] The 2D copy says blobs are averaged by weight, not layered by depth.
- [x] Every explainer panel draws outlines at one standard deviation.
- [x] Likeness copy states the 256-pixel measuring size.
- [x] The 1440 px page has no horizontal overflow.
- [x] The 390 px page has no horizontal overflow.
- [x] The browser console shows no errors.
- [x] A fresh-context verifier passes (second run, after a first-run FAIL; its two low-severity notes fixed afterwards).

## 2026-12-14 How High scenery
- [x] Height view shows a woodland range.
- [x] Wind view shows the range at phone width.
- [x] Flight tests pass.

## 2026-12-14 Live pines
- [x] Sunlight shades 3D branches.
- [x] Wind direction drives the field trees.
- [x] Reduced motion freezes the canopy.
- [x] The launch works without WebGL.

## 2026-12-14 Skyline and model art
- [x] Six landmarks have silhouettes.
- [x] The three kit illustrations have distinct paint schemes.
- [x] Exhaust fades after burnout.
- [x] Flight calculations pass existing tests.

## 2026-12-14 Launch audio
- [x] Motor audio follows the engine burn time.
- [x] Wind playback scales motor duration.
- [x] Both Sound controls reflect the same preference.
- [x] Instant playback stays quiet.
- [x] Recovery is audible during animated flight.
- [x] Landing is audible during animated flight.

## 2026-12-14 Open Road release-readiness audit + listing refresh

Scope (Daniel, 2026-12-14): audit the live Slideways Open Road only; refresh its site listing (summary, tagline, cover, share image). Desktop only. Branch dbally-gis/open-road-release.

Audit (live zeropagelabs.com, Chrome, 1280×720 / 1440×900 / 1920×1080):
- [x] The Open Road landing page has no horizontal overflow at each of the three sizes.
- [x] Just Drive starts from the home list.
- [x] Predict the Hazard starts from the home list.
- [x] Driver School starts from the home list.
- [x] Each Driving Challenges course starts (Turning, Freeway, Low-speed, Under pressure, Quick backing, Other drills, Parking Lot Free Drive).
- [x] Driving Exam starts from the home list.
- [x] Explore Cedar County starts from the home list.
- [x] Mayhem starts from the home list.
- [x] Each Controls & demos preview plays (blackbird swarm, traffic, pedestrian, cyclist, animal).
- [x] Pause then Resume returns to driving in each started mode that has a pause panel.
- [x] End session returns to the home list.
- [x] A finished lesson shows a report.
- [x] The report's Menu button opens the compact pause panel.
- [x] No page errors during the audit run.
- [x] No failed (4xx/5xx) requests during the audit run.
- [x] Driving holds at least 30 fps at 1440×900 in headless Chrome (57 fps; a floor, not a real-device figure).
- [x] Every number in the listing and home-list copy matches the code (lessons, turns, Mayhem length).
- [x] Every finding is fixed or listed for Daniel's decision. (Fixed: redundant New variation after a finished lesson. For Daniel: consent banner under Predict modal on first visit; Analytics settings chip over the map label; plain gray parking-yard buildings.)

Listing refresh:
- [x] The summary names the modes on the current home list.
- [x] The cover is a new 960×640 capture from the current game.
- [x] The cover alt text describes the new cover.
- [x] The share image is rebuilt with build_share_cards.py.
- [x] build_site.py succeeds.
- [x] verify_site.py --deep passes.
- [ ] Daniel approves before it is pushed to main.

### 2026-12-14 — Slideways Open Road closeout
- [x] ZPL served b42b0ee.
- [x] The offline environment comparison builds outside the public site.
- [x] Sound installer tests run without paid requests.
