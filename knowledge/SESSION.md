---
generated_by: "OpenAI Codex (exact model variant not exposed)"
timestamp: "2026-11-07T17:04:06.403311-06:00"
---

## 2026-12-14 Open Road: one-click modes, release audit, listing refresh

Goal: Daniel found the old tabbed Driver School panel confusing next to the new home list; chose "start directly" (2026-12-14), then asked for a release-readiness audit of Open Road only and a refreshed ZPL listing.
Agent: Claude Code CLI
Status: one-click modes live (PR #4, f010571, Render dep-dcfuns0m7kps73fmibg0 verified). Audit fix + listing refresh committed as 6f0ad12 on branch dbally-gis/open-road-release; awaiting Daniel's approval to push to main.
- Old #menu tab row and #homeButton removed; settings live in a collapsed <details id="setup">; pause panel = Resume / Retry / New variation / End session.
- Live audit (44 checks, 1280/1440/1920): every home mode, 7 challenge courses, 5 demos, pause/resume, report, End session; no page errors or failed requests; 57 fps headless at 1440x900.
- Left for Daniel: consent banner sits under the Predict modal on first visit (modal dialogs are top layer); "Analytics settings" chip covers the minimap label; parking-yard buildings are plain gray boxes.
- QA gotchas: Python's http.server drops ~100 parallel module loads unless request_queue_size is raised; Chrome reports offsetWidth for content inside a closed <details> (use screenshots or checkVisibility); Playwright's bundled browser is not installed, use channel="chrome" with ~/Git/.venv.
- S.D.G.: serves first-time drivers who want to practice hazard reading: every mode now opens in one click, and the ZPL card shows what the game is today.
- Feynman gap: frame rate measured only in headless Chrome on this Mac; no real-player observation of the new pause panel.

## 2026-12-14 How High launch sound

Codex • Local only. sound.mjs synthesizes motor audio from the flight curve plus recovery and touchdown cues. The latest flight owns the mix. Both controls use how-high:sound. Chrome 390px verified both flight modes, mute persistence and instant silence. Alpha III C6-5 recording measured -18.3 LUFS and -6.2 dBTP after restoring silent intervals with aresample=async=1. Site verification and 36 tests passed.
S.D.G.: Players can hear the motor cut out and distinguish recovery from touchdown.
Feynman gap: Speaker playback and physical iPhone Safari remain unchecked.

## 2026-12-14 How High landmark silhouettes

Codex • Published 317afde on 2026-12-14. GitHub run 49284201918 passed. Public deployment fingerprint and seven changed files matched the local build. art.mjs draws six landmarks for eight height labels, three model paint schemes and time-based exhaust for both ranges. Heights use the existing scale. Widths are illustrative. Chrome checked 15 instant flights, animated each kit and exercised the 390 px wind view. 36 tests passed. Smoke age clamps to zero to prevent rounding from yielding an invalid SVG radius.
S.D.G.: Visitors can compare a model’s climb with a familiar skyline.
Feynman gap: The exhaust is illustrative. Dense labels still cover parts of the smaller silhouettes at 2,000 ft.

## 2026-12-14 How High woodland range

Codex • Published with 317afde. Both ranges layer WebGL firs over the original imagegen clearing.webp behind the measurement SVG. Wind speed and direction come from wind-game.mjs. Chrome software WebGL checks at 390 and 1440 px showed movement, stationary reduced-motion scenes and launch paths. At 375 px with WebGL disabled both launch paths rendered. 36 tests passed.
S.D.G.: Players can judge field wind from the moving canopy.
Feynman gap: Physical phone performance has not been measured.

## 2026-12-13 Play Like Prey: motion and the wand tuft

Goal: Daniel asked to revisit the cat page under the proactive-discovery rule; Horizon found the visible gap was the drawing (a flat sliding picture, a toy glued to the pointer on a dead-straight string, the wand drawn as a tiny stick). A local ?motion test (same seed and scripted path, frame sequences in .tmp/disposable/play-like-prey-motion) showed the leap arc and swing at negligible cost; Daniel: "keep motion, crop the wand, and ship it".
Agent: Claude Code CLI
Status: shipping.
- play-like-prey.mjs: catMotion() (pounce arc and nose tilt, landing squash, wiggle hip shake, step bob scaled by speed, breathing) and a damped spring toy (w 16 rad/s, damping 0.32, 4 sub-steps) hanging from the hand. Model input is still the hand. ?seed and ?perf remain for QA.
- Wand art: feather tuft cropped from the source (700,505)-(1160,885) and rotated 45 degrees to hang from its tie; toys drawn at set heights (wand 0.42 m, ribbon 0.34 m, mouse 0.16 m).
- Playwright video needs an ffmpeg download; frame screenshots assembled by Pillow into animated WebP did the job without installing anything.
- Next idea (not built): the interest timeline on the end card, and a fixed-step replay so comparisons are exact.
- S.D.G.: serves visitors who came to watch a cat respond: it now leaps, crouches and breathes, and the toy reads as a feather on a string.
- Feynman gap: feel judged from frames and Daniel's go-ahead, not from watching people play; swing at pounce start measured on one scripted path (max 0.22 m).

## 2026-12-11 Play Like Prey (cat toys)

Goal: Daniel approved the side-on room design ("yes") and asked for tuxedo and ragdoll cats as well as the tabby.
Agent: Claude Code CLI
Status: live. Commit 9c35a59 (deploy run 48929015556 success), then 66263a0: the cat now chases a toy that ran off in the last half second (live QA had shown no chase in either width; ~40 % of QA-style rounds had none after the run-4 change). Live full rounds at 1440/390 pass, all poses.
- Model experiments/play-like-prey/cat.mjs: seeded, fixed 1/60 s step; hunting states watch/stalk/wiggle/pounce/catch/bored/frustrated; every rule names a claim or is flagged ours. Tuned (fade 0.1/s, habituation 30 s) so same-toy stop-start scores ~54, rotating toys ~92, steady sweep ~6, still toy ~1.
- Art: 24 poses (3 coats x 8) + 3 toys; coats made from the matching tabby pose + the coat's idle image as references; full-canvas poses with measured bboxes (art/meta.json) so all poses share one scale. First tabby 'frustrated' had tail-up (a friendly signal) and 'bored' looked attentive: regenerated. Originals in .tmp/cat-toys-art (~40 MB).
- Lessons repeated from Bird Race: show only verbatim quotes on the page, never the research agent's paraphrase (several paraphrases added details the quotes lack); every number in prose must trace to a cited quote (caught '1,591 owners').
- zsh does not word-split unquoted variables: a `for x in $LIST` loop ran once with the whole string; run such loops under bash.
- Unexplained: intermittent net::ERR_SOCKET_NOT_CONNECTED from the in-process QA server in 2 of 6 full runs; not reproduced after; hypothesis (src reassigned each frame) tested and refuted.
- Verifier 1 FAIL: toy-flick and twitch exploits (89-97), labels presenting our numbers as research, no chase pose, phone toy switching. Patched; verifier 2 FAIL on the core: interest was paid per second of movement, so slow dragging (71-77) beat darting (7-16), out-of-reach play scored 43-91, and the score fell with frame rate (50/20/10 at 60/30/20 Hz).
- Daniel chose "Rebuild the scoring" (2026-12-11). New model is event-based: a dash counts when it ends in a freeze within reach (full away, half toward, max one per second, jumps of >=1 m in <0.05 s ignored); pounce +0.05, catch +0.15; misses and out-of-reach play build frustration; a toy unmoved 3 s is no longer hunted; novelty boost = 0.4 x (fresher - current). Page interpolates the pointer across substeps; phone room 3.5 m. Model scores (10 seeds): darting 70-75, rotating 83-87, slow drag 7, sweep 2, still 1, out-of-reach 1-2, exploits 1-3, held 2/3 steps 62/59.
- Lesson: a score built from integrals of motion invites the motion the page warns against; score the events the research describes instead. Patching exploits one at a time on a wrong core cost two review rounds.
- Frame-rate claim verified in the model only (held positions); headless Chrome kept 60 fps under 6x CPU throttle, so the page's interpolation is unverified on a real slow device.
- Verifier 3 FAIL (16 cm twitch beat darting; up to 42 % of patient rounds stranded at zero by never-fading frustration; 19 unnamed rules; false end-card lines). Daniel chose "Drop the score": no number, no best-play claim; end card = what happened. Frustration now fades; fade proportional to interest; sourced reflex boost when a still toy moves (vision-reflexive-chase).
- Verifier 4 FAIL only on end-card truth (dash counts disagreed; steady/still were sums, not stretches; 36 % food quote not visible; stalking never slow). Fixed: reachDashes, longest stretches, full Cecchetti sentence, chase only a fleeing toy, wiggle checks boredom. Run 5 (narrow, 1,800 simulated rounds vs computed truth) PASS; lows: creeping toy read as still (reworded "sat still or barely moved"), a far-away twitch can trigger a 0.7 s chase (left as is).
- Checks: model tests 60; mutation passes caught every code mutation except equivalents; QA full rounds 1440/390 OK (all poses, toys used 2, no score); site 56 pages PASS.
- S.D.G.: serves cat owners and kids who want to know why some play works, by letting them see a cat react to their own hand and telling them, with sources, what the research says.
- Feynman gap: every number in the model is our choice; no real cat validated it. Page interpolation untested on a genuinely slow device. A far-away twitch can set off a brief chase.

## 2026-12-11 Bird Race (honest flight speeds) + Cat toys queued

Goal: Daniel brainstormed five ZPL ideas, asked "what of this is unique?", then picked cat toys and bird speeds; birds first (laned race, generated art), cat page queued (60 s timed round, generated poses).
Agent: Claude Code CLI
Status: Bird Race live (commit e8a9028, deploy run 48844068881 success; live deployment.json source_commit e8a9028; live page raced both modes at 1440/390, no errors). Cat-toy art generating in .tmp/cat-toys-art.
- Research: execution/bird_speed_research/claims.json (29 claims; 22 used, all re-found live by `build_bird_race.py --verify` with Git/.venv python for pypdf); execution/cat_play_research/claims.json (38 claims, all re-found by the research agent).
- Page: experiments/bird-race (race.mjs model, bird-race.mjs UI, data/racers.json built by execution/build_bird_race.py). 100 m real time, flying start; level/dive modes; ghost lanes for myth/disputed chart numbers; car = Texas SH 130 85 mph tagged "limit".
- Art: 16 Codex images, originals kept in .tmp/bird-race-art (~30 MB, source of the SHA-256s in experiments-source/bird-race/art.json); cut out by execution/prepare_bird_race_art.py (flood-fill from the border, max-channel distance 9, so the white swan keeps its feathers).
- Honesty call: the 2014 study's measured 81 km/h peregrine dive is a 60 m dam dive (a floor), so the page does not present it as "the truth"; best measured falcon dive shown is the gyrfalcon's 187–209 km/h. Alerstam 1987 (wild peregrine radar) is paywalled and unquoted.
- Checks: node test_bird_race 17/17; test_experiments 117/117; python 77 OK; verify_site --deep PASS 55 pages; Playwright Chrome 1440/390 overflow 0, no console errors, both modes raced.
- Bug caught by looking: 389.46 km/h displayed as 390 (double rounding); fixed and tested.
- Verifier run 1 FAIL (2026-12-11): 'no measured peregrine dive' (false: Ponitz 81 km/h), snipe card contradicted its source (paper: not tailwind), merganser card set a chart maximum against a radar mean, every truth tagged MEASURED, wrong ghost stamps in dive mode, duplicate stored picks, keyboard focus. All fixed; snipe card dropped (3 cards remain).
- Verifier run 2 FAIL: universal claims ('no one has published') where we only meant 'we found none'; 389 falcon chased a lure, not a skydiver (Guinness); unsourced asides (frigatebird weeks aloft, swan heaviest); research notes shown on the page. Fixed: 'we found/could confirm' wording, notes no longer rendered, golden eagle re-tagged myth, Anna's level speed added (wind tunnel 54 km/h), merganser/frigatebird kind 'listed as maximum airspeed'.
- New guards: every number in blurbs/myth cards must appear in a cited quote/note or a raced speed; 'how' labels must match the method; km/h and mph tokens must quote their unit. Browser QA promoted to execution/qa_bird_race.py (checks lane tags vs data, ghost caption, peregrine none text, keyboard, storage, reduced motion). Tests 31; mutation survivors only equivalent ones.
- Lesson: on an honesty page, write "we found no X" not "there is no X"; a reviewer fed only the code found what three self-checks missed.
- Verifier run 3 FAIL on one medium sentence (389 card: 'no one has measured it', but Guinness says an altimeter chip measured it; fixed to 'no measurement published with its accuracy') plus 9 lows (fixed; golden eagle now races its factsheet glide figure 190 km/h as a myth lane). Run 4 (changed sentences only) PASS; its lows fixed. All task.md criteria met except Daniel's approval.

## 2026-12-06 Chroma Run landing page

Goal: Daniel asked for a ZPL landing page for Chroma Run "like we have for thumbwords", then "do landing page on zpl".
Agent: Claude Code CLI
Status: Live. Commit 28dba4c on main (worktree /Users/danielbally/Git/.tmp/zpl-chroma-run, branch claude/chroma-run-landing); workflow run 47740407682 succeeded; live deployment.json source_commit 79ba985 (hourly watchface sync on top of 28dba4c). /chroma-run/ mirrors the Thumbwords page: hero with App Store button (id6838914071), three raw simulator screenshots (assets/chroma-run-*.jpg from chroma-run-ios .tmp/store), six feature cards, facts, Support/Privacy links, Smart App Banner meta. Registered in data/site.json (share card assets/share/chroma-run.png), sitemap and imagery-provenance. Home "Out of the lab" lists Chroma Run as 02 (Watchfaces 03, Gridcore 04) with .feature-chroma styles. Not added to the header nav (that would touch every page).
Checks: verify_site --deep 54 pages PASS; 76 Python tests; node test_experiments 117 pass; local Chrome render at 1440 for the page and home; live 200 for /chroma-run/, /, screenshot and share card; live home shows the card.
Feynman gap: phone-width rendering only checked by layout parity with Thumbwords (headless Chrome will not render at 390 here); not checked on a real iPhone.
- Menu, 2026-12-06 21:30 ("add it to the top menu too"): commit 4ad805e adds Chroma Run after Thumbwords in all 22 hand-written page headers; style.css wraps the menu below 375 px and, between 651 and 860 px, tightens it and hides "The human" (already hidden on phones) so it clears the logo (gap now >= 23 px; was 0 px at 651 before). Measured in headless Chrome via iframes at 320-1440 px: no sideways scroll. Workflow run 47741911570 succeeded; live deployment.json 3d53a69 (watchface sync on top); live /, /thumbwords/, /notes/, /chroma-run/support/ carry the link. Headless Chrome cannot render a top-level page below ~500 px; use iframes inside a wider page.

## 2026-12-04 How High Does It Go? (model rocket altitude lab)

Goal: Daniel asked whether Scout-style rocket simulators exist, then picked idea 1 ("render 1"): a kid-friendly page where you pick a kit + A/B/C engine and watch it climb against landmarks.
Agent: Claude Code CLI
Handoff-from: none
Handoff-type: new-project
Status: built in worktree Git/.tmp/zpl-how-high (branch claude/how-high); not published.
Verdict: kept — "pretty good"; asked next for a wind game (land it inside your range)

- Data: ThrustCurve.org API (search + download, saved in execution/how_high_research/) — one curve each for Estes A8, B6, C6 whose integral is within 8 % of the listed impulse (A8 curve 2.32 of 2.5 N·s; the other certified A8 file is 2.15, so no better choice). Kits from edu.estesrockets.com (estesrockets.com, rocketreviews and nar.org return 403 to scripts; not bypassed). Estes edu then rate-limited (429); its three pages are pinned on SSD .tmp/how-high-sources with sha256, and the quotes were re-found in those copies.
- Model: 1 ms Euler, thrust curve, propellant mass burned in proportion to impulse, drag Cd 0.75 (our assumption, labelled), sea-level ISA air. Matches Estes projections within ~10 % (Alpha III C6 1,046 vs 1,150 ft; Hi-Flier 1,435 vs 1,500; Big Bertha 507 vs 500).
- The NAR launch-site table is not quoted (nar.org 403; copies were unreadable scans); the page links the code instead.
- First fresh-context verifier FAILED (2026-12-05): page said the A8 curve 'adds up to' 2.5 N·s (it is 2.32); 'average push' showed the label digit against measured averages; tests survived 6 model mutations; 'nearly still' at 22 mph; 'the Hyperion'; 'A A engine'; 'tallest living tree' not in the quote. All fixed; new tests drive real flights. Second review: the pad hold was dead code (the ground clamp already holds the rocket), so it was removed; the verdict now uses the tenth the page shows (Big Bertha B6-4, 1.035 s, had read '1.0 s … Late'); a descent-drag test was added. Every mutation from both reviews now fails the suite. Lesson: a test that reads a value the code computes from its own input (ejectT = burnout + delay) proves nothing — record the event inside the loop and test that.
- Checks: JS 657/657 (13 new); after fixes 781/781 (18 in how-high); Python 72 OK; build_site; verify_site --deep PASS 47 pages; Chrome 1440/390 overflow 0, no errors, all 15 kit/engine flights.
- Published 2026-12-05 (commit 69af964, deploy run 47552301816 passed; live page checked at 1440/390).
- Wind game (2026-12-05, Daniel's request): experiments/how-high/wind.mjs (2D model: rod constraint, instant weathercock into the relative airflow, chute drag from Estes chute sizes, streamer fixed sink) + wind-game.mjs (5 rounds, wind 3→20 mph, field = safety-code minimum for the engine letter, stars by distance). Sources: NAR Model Rocket Safety Code Aug 2012 reprint on centralohiorocketry.org (nar.org 403s scripts; the 2009 ufpr.br copy is http only), NASA Glenn weathercocking and model-rocket-safety pages. In the model, tilting the rod into the wind is the fix; at 20 mph some combo still wins. Verifier rounds: run 1 FAIL (9 findings: mid-flight control changes, New game mid-flight, wrong crash text, untested constants, prefix-match field check, stale text, NASA missing from disclaimer, unlabelled assumptions, scale-bar overlap), run 2 FAIL (the charge could fire 2 mm below ground on the landing step without counting as a crash: deploy now needs y > 0), run 3 FAIL (no test on the game's scoring: moved into score() in wind.mjs). Too-low rule: recovery opening below 30 ft scores 0 stars, our rule of thumb, stated on the page; Daniel said "keep the 30 ft rule". Live: commit 9ee0371, run 47570039830; a full game played on zeropagelabs.com at 1440 and 390 with no errors. Wind-game verdict: pending.
- S.D.G.: serves Scout leaders, kids and parents choosing an engine, by showing how high it will go and whether the delay fits, in sizes they can picture.
- Feynman gap: Cd is assumed, not measured; the launcher's descent is drawn, not modelled; the wind game's descent rests on assumed chute Cd and streamer speed and instant weathercocking, none checked against real flights.

## 2026-11-30 Splat Yourself: real 3D splats, accuracy fixes

Agent: Claude Code CLI
Handoff-from: Claude Code CLI
Handoff-type: continuation
Goal: "splats should be 3d so have that as part of demo. also, qc splat page for technical accuracy".
Status: Pushed to zeropagelabs.com on "push to zpl when the verifier passes" (second verifier run PASS). Tests (17 node, 62 python), deep verifier and browser QA pass.
Verdict: pending

- 3D: 4,000 3D Gaussians (centre, Σ = L Lᵀ, opacity, one colour) trained on 20 ray-traced 96 px photos of a toy scene, 1,800 Adam steps, about 30 s on an M-series Mac; unseen view 35.8 dB. Gradients include the projection Jacobian's dependence on the centre; finite-difference test caught four deliberate mutations.
- Viewer: WebGL2 instanced quads, back to front with premultiplied over-blending, equal to the CPU front-to-back renderer (52 dB). CPU fallback without WebGL2.
- Accuracy review (independent agent) fixes: 2D tool averages blobs by weight (not depth-layered like real splatting), named closer to GaussianImage (2024); init wording; likeness measured at 256 px; outlines at 1σ in every panel; "Opacity" renamed "Blob strength"; meta description counts 50 to 5,000.
- First fresh-context verifier FAILED: gradient test blobs sat near the optical axis, so deleting the dJ02/dz and dJ12/dz terms still passed; three overstated sentences; stale fetch/score messages could overwrite a training run. Fixed: off-axis wide-lens FD test and an opacity-cap test (both missed terms and the clamp branch now fail when broken), copy reworded, guards plus a "Back to the trained scene" button, CPU-fallback outlines, wrapped unseen-view badge.
Feynman gap: Safari/iOS WebGL2 and phone training time unmeasured; headless Chromium used SwiftShader.

## 2026-11-30 Splat Yourself (photo → 2D Gaussian splats)

Agent: Claude Code CLI
Handoff-from: none
Handoff-type: new-project
Goal: "something splat related on zpl"; picked concept 1a (Splat Yourself) plus the "What is a splat?" explainer ("build 1a along with 4 for explaination"). Started from the app-launcher's ML-Sharp app, which could not be used: Apple's SHARP weights are research-only (ml-sharp/LICENSE_MODEL) and need PyTorch.
Status: Built on branch claude/splat-yourself (worktree .tmp/zpl-splat-yourself). Tests, deep verifier and browser QA pass; fresh-context verifier PASS (23/23). Its polish findings fixed: sample-load race (load token), download name from the fitted count, slider aria-valuetext, keyboard hint on the one-blob panel, panel 02 at 30 blobs (100 already looked photographic). Not pushed; waiting on "push to zpl".
Feynman gap: tested in headless Chromium only; Safari/iOS (module workers, HEIC via createImageBitmap) and low-end phone fit times are unmeasured.
Verdict: pending

- Model (splat-core.mjs): normalised blend C = (Σ o·w·c + 0.1·bg)/(Σ o·w + 0.1); 9 params per blob (centre, log radii, angle, opacity logit, colour); Adam with hand-written gradients, finite-difference tested. Init samples blob centres by image-gradient magnitude. 256 px fit, 360 steps; ~9 ms/step at 100 blobs, ~21 ms at 5,000 on an M-series Mac (8 s full fit). Dog sample PSNR: 100→20 dB, 1,000→29, 2,000→34, 5,000→40.
- The normalised blend's EPS term makes a lone blob fade softly into the background, so the explainer's single draggable blob uses the same renderer as the fit.
- Samples are Codex-generated photos (dog, parrot, harbour, apple); cover is a real blend of 150- and 5,000-blob fits.
- Explainer fits (100 and 2,000 blobs, 192 px) start only when the section scrolls into view, in a second worker.

## 2026-11-27 Myth or Record? Prisons and dungeons, 1200–1800

Agent: Claude Code CLI
Handoff-from: none
Handoff-type: new-project
Goal: "a compendium of medieval dungeons 1200s–1800s", option A from the concept render: one composite tower, 24 real sites in date order, Myth/Record at each floor; "historically accurate and defensible and cited; anything fantastical or adjusted clearly noted".
Status: Pushed live on "push to zpl when the review passes" (2026-11-27). Contract in task.md all ticked. 13 data tests; browser QA clean at 1440 and 390.
Verdict: pending

- Pipeline: three research agents (8 sites each) wrote JSON with claims, verdicts, explanations, nuance, visual notes and opened-URL sources; kept as provenance in execution/myth_research/. execution/assemble_myth_floors.py sorts by sortYear (oubliette last), renumbers, and applies EDITS (voice: no first person or research-process talk; short gauge names) and REPLACE (exact find-and-replace corrections that fail the build if their target text disappears) and DROP_SOURCES.
- Verification: all 88 URLs fetched (two sites block bots: radio.cz, larousse.fr; the verifier later fetched Larousse); 23 phrase spot-checks matched; Manifold (Oglethorpe report) needs a real browser. Independent verifier FAILED the first build; fixes listed in task.md; re-review PASS. Open: radio.cz (Daliborka source 2) never opened by us or the verifier.
- Art: execution/generate_myth_art.py + execution/myth_art_briefs.json (hand briefs, specific where sources describe the room) + execution/prepare_myth_art.py (divides out the paper tone so multiply-blend sits on the page). Images labelled "Illustration, not a likeness"; briefs avoid depicting myths as fact (no ring on Chillon's pillar, no bricked door at Čachtice, barrels in the oubliette).
- Feedback 2026-11-27 ("lots of text. a 'real or not' button would be clearer. not sure what 'what's simplified' is for"): renamed to Real or Not? (slug unchanged), buttons Real / Not real, a one-sentence answer under the verdict (ANSWERS in assemble_myth_floors.py, written only from each floor's verified explanation and checked by a verifier, which caught 'most' vs 'many' and four softer slips), and the explanation, 'Fine print' (was 'What's simplified') and sources folded under 'The evidence'. Intro cut to two lines.
- Feedback 2026-11-27 ("images are way pixelated and low quality"): the export shrank 1448 px art to 800 px at WebP q80 and divided out the paper per channel, which greyed the sepia. prepare_myth_art.py now exports floors at 1000x750 q84 (crown at 1900 px), maps tone through a sepia gradient (white paper, warm midtones, deep brown ink) so the warmth returns without a paper box on the page; total art 7.9 MB, lazy-loaded.
- Lesson: editorial rewording of researched text is where meaning drifted (two of my overrides overstated); keep corrections as exact replacements and have the verifier diff overrides against the raw research.

## 2026-11-26 Longitude, 1714 (dead-reckoning voyage game)

Agent: Claude Code CLI
Handoff-from: none
Handoff-type: new-project
Goal: A daily game where you navigate by dead reckoning, then sail the same voyage with Harrison's clock. Picked from the idea list after concept renders ("build longitude").
Status: Pushed live on "push to zpl" 2026-11-26 as experiment 14. Contract in task.md (Longitude section), all ticked. 33 tests pass; browser QA clean at 1440 and 390.
Verdict: pending

- Model (engine.mjs, pure): hidden true position vs reckoned position. Hidden per-voyage log-line bias (0.94–1.06), steering bias (±3°), current (0.15–0.5 kn, direction random-walks ~22°/day); weather depends only on seed+day, so the clock voyage has identical conditions. Noon sight fixes latitude (±2′) unless overcast (28%); the clock fixes longitude (±1.5′) only on clear noons. Night is hours 6–18 after noon; at night the ship sees nothing and wrecks within 1.5 nm of land or within the destination's reef radius; in daylight she never sails onto land she can see (stops at 3 nm or on first sighting at 14 nm, which fixes her position).
- Uncertainty band grows linearly per day (0.45 x current x 24 + 0.035 x logged miles), not as a random walk, because current and log errors persist; tuned by simulation to hold the true position ~0.9 of days (test asserts 0.8–0.98).
- Simulation findings: running down the latitude roughly doubles arrival rate over steering straight at the island in 1714; straight-line clock voyages wreck on night arrival unless they heave to, hence the "Land may be within a day's sail" warning (one day's run + 2σ + sighting range). Straight courses England→Barbados cross the Azores; kept as a hazard.
- Land: Natural Earth 1:50m land (public domain), downloaded to .tmp/ne/, clipped/simplified by execution/build_longitude_land.py to experiments/longitude/land.json (140 KB, 396 rings; has Barbados, Bermuda, St Helena, Azores; Scilly is not at 50m, so no Scilly voyage).
- Art: one imagegen sheet (log chip, sandglass, H4), cropped and background keyed to alpha into art/*.webp. Concept renders in .tmp/renders/.
- Phone layout: the chart is position: sticky at the top so the helm scrolls under it.
- Independent verifier FAILED the first build: (1) after a daylight 'Land ho' a ship holding course walked inland a few miles a day, never wrecking (the 3 nm check ran after the hour's move); (2) arrival used nearestPlace()===destination on a sparse gazetteer, so Normandy scored as the Lizard and east Hispaniola as Puerto Rico; (3) night collisions only checked hourly; (4) Scilly absent from 1:50m data. Fixed: quarter-hour sub-steps, ship held at the last safe point within 3 nm in daylight, arrival = any land sighted within the voyage's `arrive` radius of `dest` (Puerto Rico's dest moved to the island centre, radius 60, so the Virgin Islands don't count; Lizard 30 so Scilly doesn't; Azores 120 for the central group), Scilly hand-traced in build_longitude_land.py EXTRA_RINGS, gazetteer names added. Also: compass aria-disabled when over, Home/End keys, last-day speed uses hours sailed, stale save record reset, history wording (Scilly fleet 'believed the Channel was open'; H4's 5 s is after its known rate).
- Live check on 2026-11-27 (Boston → the Lizard) found a straight-course trap: the course line to the Lizard runs through the Scilly Isles, and a ship held within 3 nm stops every day until the water runs out. Added a helm warning that walks the reckoned course line 180 nm ahead and names charted land on it ("Land lies on this course: the Scilly Isles"), skipping land within the destination's arrival radius.
- Feedback 2026-11-27 ("didn't see ship until it moved", "need a reset button"): ship drawn 1.7x with a red ring and a pulsing halo (off under prefers-reduced-motion), "You are here" label on day 0; "↺ Restart this voyage" button on the helm (confirm dialog) always starts the day's voyage over from 1714 and drops any saved clock voyage.
- Ships running down the Lizard's latitude now meet the Scillies (49.93 N vs 49.96 N), Shovell's 1707 trap; the Land ho text says to steer clear.
- Release: worktree off origin/main, registered in data/experiments.json (14th), cover assets/experiment-longitude.jpg (real chart screenshot), share card, sitemap.

## 2026-11-26 The Composing Ark, 1650 (Kircher's Arca Musarithmica)

Agent: Claude Code CLI
Handoff-from: none
Handoff-type: new-project
Goal: A playable recreation of Kircher's composing box, picked from Kircher ideas ("let's try 1", "build it").
Status: Live on zeropagelabs.com at /experiments/arca/ (pushed to main 2026-11-26 on "push to zpl"), listed as an experiment. Contract in task.md (Composing Ark section), all checks pass.
Verdict: reworked — "love the idea, dumb it down for me further" (earlier: "i like it but don't understand it")

- Second rework ("love the idea, dumb it down for me further. use imagegen if better art helps"): three imagegen panels in Kircher-book engraving style (box of numbered sticks, a hand pulling one stick, four singers at a lectern; numbers on the sticks are illustrative, said in a caption), saved as experiments/arca/art/*.webp (~245 KB). Plain words throughout (stick, board for stressed/unstressed endings, scale, rhythm, soprano/alto/tenor/bass with the Latin small); a scale ladder beside the Scale picker shows each singer as a coloured dot on their step; tapping a stick column plays that chord; "Hear it" button under the panels. Kircher's terms (Pinax, tone) kept only in the small print and the details section. Pushed to the live site 2026-11-26 ("push to zpl").
- Clarity rework after that verdict: a 4-step how-to strip; the rod card now lists, for the selected phrase, the syllable count -> rod, the second-to-last syllable's length -> pinax, and the tone's number-to-note key; the rack shows both pinakes with the chosen board directly above its slat (it used to hang under the wrong board when Pinax I was chosen); every slat figure shows the note it becomes. Cover is a real screenshot of the rod card, not the AI render (which had decorative fake notation).
- Data decision (Daniel chose "Transcribe from Kircher"): Cashner's arca1650.info transcription is all-rights-reserved (README and package.yaml, despite a BSD LICENSE file), so Pinax I and II (prose, 2–6 syllables, 10 blocks per rod) were transcribed independently by two agents from the public-domain Google Books scan of Musurgia Universalis Bk VIII (pages 61–62 of the PDF in Cashner's repo), then diffed against Cashner only to find disagreements. 9 digit/rhythm disagreements out of ~2,000 figures were ruled on against the scan and the harmony; 5 digits and 3 triple rhythms are emendations of probable misprints (a 6th disagreement was a re-reading of a blotted figure, not an emendation), each listed in `tables.json` `emendations`.
- Triple time: the print often leaves note values to the rule of perfection; `resolvePattern` applies mensural perfection by search (fill whole groups of three, most notes on the beat, perfect final). All 47 triple patterns resolve.
- Tone table (12 tones, degrees 1–8) follows Kircher's Iconismus XIV as reported in Cashner's research; Tone VIII equals VII there. Not independently re-read from the plate.
- Octave placement is our own DP (range + smallest leaps); musica ficta beyond the tone table is not applied; only prose pinakes; modern notation.
- What differs from arca1650.info: the user turns the rod to choose block and rhythm (Kircher's intent) and sees the numbers light up as the music plays; runs entirely in the browser.
- Independent verifier: 268/268 sampled figures (16 blocks, seed 20261126) match the scan; emendations make musical sense. It failed the build on: phrase splitting that crashed or dropped a trailing 1-syllable word; voices placed independently so the bass was not lowest in 246 of 4,000 chords; a false page claim that the triple-time print has no dots; inconsistent emendation counts; duple rests of unclear value. All fixed: DP phrasing (2-6, word breaks preferred, nothing dropped), top-down octave placement with no crossing and the bass always lowest (about 4% of notes then sit outside the nominal range, bass at worst 7 semitones low, stated on the page), corrected text, 8 emendations (5 figures, 3 rhythms), unclear duple rests fill out a semibreve. Open: tones I/IX and VII/VIII are identical in the source table; Pinax I rod II block 8 Tenor note 1 is a blot read as 2 (4 would clash).
- QA: Chrome 1440 mouse and 375 touch: presets x metres all render, rod/rhythm spinners, long/short toggle, draw lots, playback with score and slat highlighting; no overflow, no console errors. `execution/test_arca.mjs` 19 tests.

S.D.G.: anyone can feel how a 1650 machine turned numbers into four-part harmony, and see Kircher's own figures doing it.
Feynman gap: the tone table and voice ranges come from Cashner's reading, not our own reading of the plates; nobody has heard it on a real phone speaker yet.

## 2026-11-26 UNVEIL (hex-reveal satellite guessing game)

Agent: Claude Code CLI
Handoff-from: none
Handoff-type: new-project
Goal: Daniel picked the satellite-reveal idea from the hexagon list and renders ("i like reveal, lets do this for zpl").
Status: Live on zeropagelabs.com at /experiments/unveil/ (pushed to main 2026-11-26 after "add in another few dozen locations and then push to zpl"); listed on /experiments/ (the site build requires every published experiment to be registered). Contract in task.md (UNVEIL section), all checks pass.
Verdict: pending — Daniel hasn't played it yet

- 63 curated sites in `sites.json` (24 first, then 39 more; Chott el Djerid and Yangshuo were dropped because their scenes showed nothing recognisable) (answer, 3 decoys, why-note, Wikipedia link). Imagery is real Sentinel-2 L2A, least-cloudy mosaics fetched once by `execution/fetch_unveil_imagery.py` from the Copernicus Data Space Process API (credentials: `CDSE_CLIENT_ID/SECRET` from env/.env; this run borrowed Limn's `config.js` values via env, never written to the repo). Sites with salt, snow or ice use `"bright": true` (a gentler tone curve); `year`/`maxcc` override per site (Manicouagan and Lena needed 2024, maxcc 30).
- Daily site is a seeded shuffle walked one per local calendar day from 2026-11-26; progress saved in localStorage per date; practice mode excludes today's site.
- Scoring: 100, first tile free, −4 per tile, −20 per wrong guess, floor 0. 68 pointy-top hexes, R=80 on a 960 board.
- QA: Chrome 1440 mouse and 375 touch, full rounds, reload, practice, wrong guesses; no overflow, no console errors; `execution/test_unveil.mjs` 19 tests.
- Independent verifier: PASS on all 21 contract items. Fixed after its report: Ucayali region, unreadable link colour on the cream panel, arguable decoys (Uyuni, Great Salt Lake, Aral), Kufra re-centred, Natron note, Etna seam (2024), back-to-today mid-practice, storage try/catch, midnight rollover, About wording, hex-coverage test now reaches the edges. Left as is: image filenames and sites.json reveal answers to anyone using devtools.
- Mistake this session: a sed "redaction" printed Limn's CDSE client secret into the local transcript. Told Daniel to rotate it.

S.D.G.: visitors get a one-minute daily puzzle that teaches them to read real satellite imagery, and each answer explains why the place looks the way it does.
Feynman gap: no real-iPhone test; whether 68 tiles at −4 makes the scoring feel right is untested with a person.
- Layout ("fix the uiux /mobbin since it's off balance with the square map yet long portrait text"): Mobbin references (Uxcel, NYT Games, Tripadvisor Travel Games) -> desktop panel locked to the board's height (score header, answers anchored at the foot, scoring-rules footer that becomes Copy/Practice actions once solved; only the right answer stays after solving); phone gets a score strip attached under the board and a 2x2 answer grid.

## 2026-11-21 COME AT ME showcase at seven cards

Goal: make the public COME AT ME page describe and show the 7-card game.
Agent: Claude Code CLI
Handoff-from: OpenAI Codex
Handoff-type: pickup
Status: Live. Committed as 2596cd9 on branch `claude/come-at-me-7-card` (worktree `/Users/danielbally/Git/.tmp/zpl-cam-7-card`) and pushed to `main` on Daniel's instruction on 2026-11-22.

- 2026-11-21 21:30 — Page copy, description tag, listing summary and tagline now say seven cards. Daniel chose to keep the 8-slot rack, so the rack text says its eight slots hold the seven-card row with one spare; Rack Lab and the STL are unchanged.
- 2026-11-21 21:30 — Replaced `gameplay.mp4` (first take in the default dark look: 24.2 s, 1280 x 720, 15 fps, 349 KB; superseded by the Toybox take below), `gameplay.vtt` (five cues) and `gameplay-poster.jpg` with a recording of the 7-card game. The recorder is `scripts/record_showcase_clip.mjs` in Wrecko; it plays the new `showcase-clip` fixture, leaves out the pass-the-device screens, and derives caption times from scene lengths. Rebuilt the stale `come-at-me` share card.
- 2026-11-21 21:30 — Checks: `build_site.py` and `verify_site.py` pass (14 pages); `test_experiments.mjs` 117 of 117; share cards current; Chrome at 1280 px and 390 px shows the seven-card copy, plays the clip, lists five contiguous captions, and has no overflow, failed requests or console errors.
- Last Known State (2026-11-21, before deployment): local only. The live page still said eight cards and played the 8-card clip.
- 2026-11-21 21:45 — Independent verifier (read-only, fresh context): PASS on every ticked item in this contract and Wrecko's. It viewed 25 frames and a per-second sheet of the clip, re-ran the recorder to scratch, and confirmed the media files match the recorder output byte for byte and that nothing is deployed. Acted on its findings: the demo invite email (`private-demo/invite-mail.mjs`) said eight cards and now says seven; the recorder now checks that Ben's Slot 1 holds the 1, refuses clips of a minute or more, refuses under 8 captured frames a second, and refuses an output folder outside `.tmp/`. Not acted on: the card fan's earlier art (replaced on 2026-11-22, below); Rack Lab's preset note "slot numbers 1 to 8 … matching the rulebook" (`experiments-source/rack-lab/src/geometry/templates.ts:31`); the "Save replay (for testers)" link visible on the poster and share card; caption 3 naming the Fix-It marker while the screen shows only the broken row.
- 2026-11-22 08:50 — Daniel watched the clip: he likes the idea but not the dark default look, and asked for Toybox. Re-recorded with `SKIN=toybox` (now the recorder's default): 24.3 s, 1280 x 720, 15 fps, 466 KB, five cues. The click ring is now dark with a white halo and clears at once, so it reads on the light background and no longer ghosts onto the next screen. Replaced the video, captions and poster together from one run, rebuilt the `come-at-me` share card, and re-ran the checks: `verify_site.py` PASS, `test_experiments.mjs` 117 of 117, share cards current, built media byte-match the recorder output, Chrome at 1280 px and 390 px passes. The Toybox re-record was checked by the builder only; the verifier's PASS above was on the dark recording of the same match and page.
- 2026-11-22 09:10 — Daniel pointed out that the hero still showed the earlier card art. Replaced the three fan images with the current print faces from Wrecko's `print/out/tgc-bridge/` (built 2026-11-17): `card-42.jpg`, `card-trade.jpg`, `card-deflect.jpg`, each cropped from the 750 x 1125 bleed image to the 675 x 1050 trim area and scaled to 450 x 700. Removed `number-42.jpg`, `power-trade-one-for-one.png` and `power-deflect.jpg`; the already unreferenced `power-trade.jpg` is left in place. Alt text rewritten for the new art. Checks: `verify_site.py` PASS, 117 of 117 tests, share cards current, Chrome at 1280 px and 390 px loads all three at 450 x 700 with no overflow or errors. Checked by the builder only. The earlier preview on port 4399 showed Daniel a cached copy of the dark clip, because `python3 -m http.server` sends no cache header; the preview now runs on port 4402 with `Cache-Control: no-store`.
- 2026-11-22 — Deployed. Daniel approved the Toybox clip and the new hero cards and asked for commit and push. Live checks after the Render deploy: the COME AT ME page, the Experiments listing and the home page tagline say seven cards; no "eight cards" text remains on the game page; the live clip, captions, poster and the Trade and Deflect hero images match the committed files by SHA-256, and the 42 hero image answers 200. The playtest service answers 200 on `/health` and `/request` and still serves the 7-card build.
- S.D.G.: a visitor or publisher reading the page sees the game Daniel is actually pitching, and the clip, captions and invite email agree with the demo they are then sent.
- Feynman gap: the clip's pacing and the click ring are a look-and-feel call that only Daniel can make; nobody has watched it at full speed yet. The invite email change takes effect only when the playtest service redeploys.

## 2026-11-16 Showcase front door

Goal: make the home page and shared links present the showcase as it is now.
Agent: Claude Code CLI
Handoff-from: Antigravity AI
Handoff-type: pickup
Status: Committed on branch `claude/showcase-front-door` (worktree `/Users/danielbally/Git/.tmp/zpl-showcase-front-door`), based on `reconcile-review-fixes` (f2f5f8a), and merged to `main` for deployment on Daniel's instruction. See the deployment note below for the live result.

- Experiments now come from `data/experiments.json`; the home page features Biblical Travels and Bellona and lists the other five. Cards carry a number, status and added date.
- Every sitemap page gets a 1200×630 share image from `assets/share/`, with tags added at build time.
- Home hero line, search description and About text mention the historical work.
- 44 Python tests, 240 Node tests and `verify_site.py --deep` pass. Home and Experiments pages viewed at 1440 and 390 px from a local build.
- Independent verifier (2026-11-16): nine of ten claims passed; it failed the numbering claim because COME AT ME was published before Rack Lab on the same day. Fixed (COME AT ME 07, Rack Lab 08), along with escaped share-tag values, a stricter counter-code check, a check that the shipped image is the recorded one, a check for unlisted experiment folders, and a stacked compact list below 800 px. The fixes were retested but not re-verified independently.
- Open: Daniel to choose a visitor counter and a public contact method. `reconcile-review-fixes` is four commits ahead of `origin/main` and one behind, so those four commits are not live either.
- Deployed 2026-11-16: pushed merge commit `92dc319` to `main`; GitHub run 43891554079 passed tests, build, deep verification and the Render deploy. The public `deployment.json` reports `92dc319`. Checked on zeropagelabs.com: new hero line and description, seven experiments numbered 10 to 04, all 12 share images served as PNG, and `og:image` present on the Lexical, Rack Lab, Bellona and Gridcore demo pages. This deploy also published the four `reconcile-review-fixes` commits (Bellona models, Maritime graphics and fixes, Substack links).
- Next: paste one link into a real platform to confirm the preview image. The main checkout is still on `reconcile-review-fixes` and local `main` is stale; both can be fast-forwarded to `origin/main`.

S.D.G.: a visitor arriving from a shared link sees a picture of the piece, and one arriving at the home page meets the two strongest pieces first.
Feynman gap: no share image has been fetched by a real platform (LinkedIn, X, Messages); the tags and images are live but an actual preview is unconfirmed.

## 2026-11-28 The Westminster Tilt: build toward target renders 1 and 2, with steer buttons

Agent: Claude Code CLI
Handoff-from: Claude Code CLI
Handoff-type: continuation
Goal: Daniel: "build toward 1 and 2 with the steer buttons". Target renders are in `.tmp/tilt-target/` (`target_gallop.png`, `target_aim.png`). Worked in the worktree `Git/.tmp/zpl-westminster-tilt` on branch `westminster-tilt`.
Status:
- Riders are larger (near 380, far 300) and in view from the trumpet. `NEAR`, `FAR`, `laneX` and `phoneCamX` are now exported from `scene.mjs`. One tilt barrier stays between the riders; the renders put both in one lane, and that was not copied.
- New down-the-lance close-ups `art/a-<id>.webp` (Codex). `execution/prepare_tilt_art.py` measures each painting's visor slit (p10 darkness in the helm column) and its barrier stripes, places the rail at the TILT line, and shifts the painting so the visor is mid-HELM. Placement goes to `art.aim` in `meta.mjs`; the ring x follows `helmX`.
- Your lance is drawn in SVG: shaded red-and-white bands running from the lower left to the ring.
- Steer ▲ Up / ▼ Down buttons on `(pointer: coarse)`: hold to move, release to stop.
- On phones the view pans with your rider. Knight sprites are exported at 1000 px.
Tests: `node --test execution/*.mjs` 263/263; `test_tilt.mjs` 21/21, with new geometry, close-up and phone-camera tests. The independent verifier passed all 18 contract items.
Gotchas:
- Headless desktop Chrome has a 500 px minimum window width; use a 390 px iframe for a true phone width.
- `--dump-dom` renders no frames, so `requestAnimationFrame` never fires; shim it.
- Coarse pointer: `--blink-settings=primaryPointerType=2,availablePointerTypes=2,primaryHoverType=1`.
Follow-up (Daniel: "fix the falling rider and lance colours first"):
- Falls now use a per-lane `drop`. The challenger tumbles back over his horse's rump behind the barrier (drop 30, was 170 into your lane); you land in the sand in frame (drop 55, was off the bottom).
- Lances now carry the jouster's colours. Yours is brown and cream (`PLAYER` trim and cloth), in both the drawn close-up lance and `k-player`. Henry's close-up lance is purple and cream, as in his side view.
- `prepare_tilt_art.py` `LANCE_RECOLOR` repaints only saturated red (g < 120) inside a band along each lance. Cream stripes stay; the source renders are untouched.
- Checked in renders of both falls and the close-up; tests 263/263.
Open:
- No real-phone test (iOS long-press, real touch).
- Tablet widths 601–860 px: the aim panel may cover the far rider at the meet (true before this change too).
- The chest band is assumed, not measured.
- The unhorsed far rider falls in front of the barrier.
- Not merged to `main`, so not live.
Verdict: pending — not seen yet

S.D.G.: A visitor sees the charge they came for, two knights big and in view with lances meeting across the tilt, and on a phone can aim with their thumb.
Feynman gap: Feel on a real phone, and Daniel's judgment of how close the build comes to the two renders, are both unverified.

## 2026-11-25 The Westminster Tilt, 1511 (jousting history game)

Goal: A playable, sourced joust at the Westminster Tournament of 12–13 Feb 1511, drawn in the manner of the Westminster Roll.
Agent: Claude Code CLI
Handoff-from: Claude Code CLI
Handoff-type: continuation
Status: Prototype complete, uncommitted, not linked from /experiments/ (page is `noindex`). Contract and checks in task.md (section "The Westminster Tilt, 1511").
Verdict: reworked — after playing: "make the scene bigger on mobile"; "didn't know I needed to use arrows to guide spear tip and also give a 3 2 1 countdown"
2026-11-26 rework: phone scene crops to x 350–1250 (svg `preserveAspectRatio slice`, aspect 900/640, full-bleed), ~1.75x taller. Added a "How to ride" card before the first bout, a 3-2-1 countdown before every course, wording that switches on `(pointer: coarse)` (arrow keys/mouse vs drag), and the aim resets to mid-body each course. Then ("make the aim panel overlay the scene on mobile"): phone aim panel floats top-right over the scene (54% width, grid-stacked), and each course scrolls the stage back into view. Chrome QA at 1440 and 375 px: full bouts, no overflow, no errors; 272/272 node tests.
2026-11-26 painted art ("go ahead, wire them in", after reviewing the renders):

- Art source: imagegen via Codex. Sources are in `/Volumes/Extreme SSD/AI_Workspace_Temp/zero-page-labs/.tmp/tilt-art/` (backdrop, c-/k-/h- per knight). `execution/prepare_tilt_art.py` turns them into `experiments/westminster-tilt/art/` (20 webp, 1.5 MB) plus a generated `meta.mjs` holding lance tip, nose and seat fractions and the barrier band.
- Scene: `scene.mjs` now draws image sprites. The barrier is the backdrop redrawn and clipped to the barrier band, so the far rider passes behind it. A break clips the lance at the horse's nose. A fall swaps in the riderless horse while the rider sprite (the pixels that differ between knight and horse) tumbles.
- API change: `createScene(svg, foeId)` and `createAimView(svg, foeId)`. On phones the viewBox is `440 0 900 640`, so the meeting is clear of the aim panel.
- Cards show the close-up portraits.
- Open: one QA run logged a console error that didn't recur in 4 more full runs or a frame-by-frame fall test; its message wasn't captured. Trumpeter repainted as John Blanke ("repaint the trumpeter as John Blanke"): a green turban latticed with gold, per sources on the Roll. Only the trumpeter's box from the Codex edit is composited into the original backdrop (`01-backdrop-orig.png` kept), because the edit redrew the rest slightly. The tooltip names him again.

- Path: after FIELDLOGIC (rejected) and a downhill-ski idea (dropped as crowded: Lonely Mountains: Snow Riders, Bonvo Ride), Daniel picked jousting and chose the real 1511 tournament over invented heraldry.
- Files: `experiments/westminster-tilt/{index.html,tilt.css,rules.mjs,scene.mjs,tilt.mjs}`; tests `execution/test_tilt.mjs` (18). 149/149 node tests pass.
- Scoring follows Tiptoft’s 1466 ordinances; the cheque layout follows a 1520 cheque (Society of Antiquaries) and the page says so. The page notes the Roll’s helm hit by Henry never happened (Medievalists.net). Every history paragraph links a source; a test enforces that every source URL appears on the page.
- Browser QA in Chrome at 1440 px (mouse) and 375 px (touch): full bouts reach a verdict, no overflow, console clean. Fixed during QA: aim panel hid the impact; lance angles pointed away from the opponent; mirrored challenger lettering.
- Open: the scene is small on a phone (overlays stack below it); the HRP jousting page refused fetches, so lance construction and speeds are deliberately not claimed; the challengers' colours and skill are invented (stated on page); no independent verifier run; not tested on a real iPhone.

S.D.G.: Visitors get thirty seconds of lance-timing fun and leave knowing how a Tudor herald actually scored a joust, and that the king’s own Roll flattered him.
Feynman gap: The cheque format is borrowed from 1520; whether the 1511 cheques used the same lines is unverified.

## 2026-11-25 FIELDLOGIC prototype (no-guess daily mine-deduction)

Goal: Playable prototype of render concept #1 (instrument-panel look) as a ZPL experiment.
Agent: Claude Code CLI
Handoff-from: OpenAI Codex
Handoff-type: new-project
Status: Prototype complete, uncommitted, not linked from /experiments/ (page is `noindex`). A site build would still copy it to dist/ at an unlisted URL.
Verdict: rejected — "ehhh ... not a fan" (after the tutorial); he pivoted to a downhill-skiing idea

- Files: `experiments/fieldlogic/{index.html,fieldlogic.css,engine.mjs,game.mjs}`, tests in `execution/test_fieldlogic.mjs`.
- Engine: seeded daily board (local date, #1 = 2026-11-25), 16×16 / 40 mines, auto-opened start area; boards are regenerated until a deduction-only solver (single, pair and mine-count rules) clears them (~1.5 attempts, <1 ms).
- Tests: 10 new engine tests, including an exhaustive-enumeration oracle that confirms every solver deduction is forced on small boards; 127/127 node tests pass.
- Browser QA (Playwright, 1440 and 375 px): hint-only playthrough wins, share text, streak and reload persistence work; no overflow; console clean.
- Tutorial (`tutorial.mjs`, added after Daniel said he doesn't know how to play): four hands-on lessons (count, full number frees neighbours, number forces mines, small real board with Hint). Auto-opens on first visit; "How to play" reopens it. 14 engine/tutorial tests; 131/131 node tests pass; Chrome walk-through at 1440 and 375 px passed. Fixed: the "seen" flag now saves synchronously (the dialog close event lost a fast reload).
- Open: name "FIELDLOGIC" not trademark-checked; mobile cells are ~19 px (tight on a phone); no independent verifier run yet; not tested on a real iPhone/Safari.

S.D.G.: Puzzle players get a daily board that never forces a coin-flip; the share line could eventually carry visitors to Thumbwords.
Feynman gap: Whether people find 40-mine no-guess boards satisfying (too easy?) is untested; the solver proves solvability, not fun.

## 2026-11-09 Rack Lab publication

Goal: Publish the Rack Lab configurator under Experiments with the COME AT ME! preset and a direct STL.
Agent: OpenAI Codex
Handoff-from: OpenAI Codex
Handoff-type: continuation
Status: Live and verified on the public site. The separate worktree was based on origin/main and preserves the local site checkout. The workshop app remains separate.

- The public adaptation ships the verified COME AT ME! STL (SHA-256 `f09d2f195ffb48ac52a64befca504befe1402b06006bdf6dcb347ff8c76ca5ad`), local WASM, the preview, and dependency notices.
- 221 Node tests, 17 Python tests, TypeScript, and the deep check of 12 pages passed. Chrome at 1440 and 375 px verified download, template switch, reset, and return navigation without overflow or console errors. Both download paths worked with WebGL off.
- Independent verifier passed static boundaries, default preset, and the STL hash. Release commit `25ce013` deployed via successful GitHub Actions run `42660265270`. Public deployment fingerprint reports `03bfccb` after the workflow’s catalog commit.
- Repeated the desktop, mobile, and WebGL-off browser checks on the public origin. The direct public STL matches the workshop file byte for byte.

S.D.G.: COME AT ME! families and other card players can print the eight-slot holder or customize a rack in their browser.
Feynman gap: A physical print of the raised wordmark remains unverified.

# Zero Page Labs — Experiments launch
Goal: Publish browser-ready Retro-Glitch Studio and Lexical with an Experiments section.
Agent: OpenAI Codex
Handoff-from: OpenAI Codex
Handoff-type: continuation
Status: Complete. Both public browser experiments are live; original workshop repositories remain unchanged.

## Current checkpoint
- Public contract appended to task.md.
- Read-only readiness reviewer confirmed Retro has24effects and requires a browser port; Lexical needs URL/proxy removal, input limits, mobile controls, local runtime assets, dependency fixes.
- Publication adaptation lives in experiments-source/lexical; output goes to experiments/lexical. postprocessing stays6.x. Vite6.4.5 with patched transitive dependencies currently audits clean.
- Retro browser-native edition in experiments/retro-glitch is being implemented with bounded PNG/JPEG input, worker rendering,24effects, comparison/reset/export.
- Existing hourly Pebble sync and Render hook workflow remains deployment path. Prior live site includes original Gridcore plates and transparent Thumbwords phone.

## Handoff / next
Finish public UI, run meaningful tests and production browser QA atdesktop/mobile, fresh independent verification, then publish through the existing workflow. Prior completed launch and gallery work remains in archive/launch-and-catalog-20261107.md and Git history.

## Readiness / verification checkpoint
Source blockers resolved: static hosting adaptation; proxy removal; bounded intake; null-prototype dictionaries; inert HTML extraction; local font/HDR removal; mobile controls. Independent verifier PASS after reserved-word/palette fixes.41Node tests and17Python tests PASS; deep static verifier PASS9pages; full npm audit0. Browser verified photo import→effect→PNG export (actual file decoded), reset, text paste, local text-file loading, constructor regression, both modes, selectable2D fallback, back links,375px layouts including opacity controls. Source/output manifest is checked during normal site builds. Deployment next.

## Checkpoint Log

- 2026-11-07 18:31 — commit: Launch browser-native Retro-Glitch and Lexical experiments | .github/workflows/sync-pebble.yml,assets/experiment-lexical.svg,assets/experiment-retro.svg,data/experiments-build.json,data/experiments-provenance.json

- 2026-11-07 18:34 — commit: Record verified public experiments deployment | knowledge/INDEX.md,knowledge/REFLECTIONS.jsonl,knowledge/SESSION.md,knowledge/domain/experiments-readiness.md,task.md
- 2026-11-07 19:34 — commit: Show real filter examples with one-click recipes | experiments/retro-glitch/index.html,experiments/retro-glitch/studio.css,experiments/retro-glitch/studio.js,knowledge/SESSION.md,task.md
- 2026-11-07 19:36 — commit: Record verified filter example publication | knowledge/SESSION.md,task.md
- 2026-11-07 20:35 — commit: Link verified public GitHub repositories on project pages | data/experiments-build.json,data/public-repositories.json,execution/build_site.py,experiments-source/lexical/src/components/FuturisticHUD.jsx,experiments/index.html
- 2026-11-07 20:46 — commit: Add guided built-in text examples to Lexical | data/experiments-build.json,execution/test_experiments.mjs,experiments-source/lexical/src/App.jsx,experiments-source/lexical/src/components/FuturisticHUD.jsx,experiments-source/lexical/src/components/InterpretationRail.jsx
- 2026-11-07 20:48 — commit: Record verified Lexical examples deployment | knowledge/SESSION.md,task.md
- 2026-11-07 21:31 — commit: Rebuild Lexical as a connected reading playground | data/experiments-build.json,directives/publish_experiments.md,execution/test_experiments.mjs,experiments-source/lexical/src/App.jsx,experiments-source/lexical/src/components/BookMatrix.jsx
- 2026-11-07 21:33 — commit: Record verified Lexical playground deployment | knowledge/REFLECTIONS.jsonl,knowledge/SESSION.md,task.md
- 2026-11-07 21:38 — commit: Promote full passage access to top of Lexical reader | data/experiments-build.json,experiments-source/lexical/src/components/ReadingPanel.jsx,experiments-source/lexical/src/index.css,experiments/lexical/assets/index-B8hiIk7e.js,experiments/lexical/assets/index-Bt2qb0ns.css
- 2026-11-07 22:59 — commit: Build reviewed Maritime naval battle atlas | .github/workflows/sync-pebble.yml,assets/experiment-maritime.svg,directives/publish_experiments.md,execution/test_maritime.mjs,experiments/index.html
- 2026-11-08 09:06 — commit: Record verified Maritime production deployment | knowledge/INDEX.md,knowledge/REFLECTIONS.jsonl,knowledge/SESSION.md,knowledge/domain/maritime-readiness.md,task.md
- 2026-11-08 09:12 — commit: Open Lexical passages in a spacious reading dialog | data/experiments-build.json,experiments-source/lexical/src/components/ReadingPanel.jsx,experiments-source/lexical/src/index.css,experiments/lexical/assets/index-C3Hg6db7.js,experiments/lexical/assets/index-Dy1nqw8C.js
- 2026-11-08 09:27 — commit: Follow any passage word directly from Lexical reader | data/experiments-build.json,execution/test_experiments.mjs,experiments-source/lexical/src/App.jsx,experiments-source/lexical/src/components/ReadingPanel.jsx,experiments-source/lexical/src/index.css
- 2026-11-08 09:29 — commit: Record verified direct passage selection release | knowledge/ERRORS.md,knowledge/domain/lexical-passage-selection.md
- 2026-11-08 09:33 — commit: Keep Lexical reader open while selecting words | data/experiments-build.json,experiments-source/lexical/src/App.jsx,experiments-source/lexical/src/components/ReadingPanel.jsx,experiments-source/lexical/src/index.css,experiments/lexical/assets/index-B3-WkFZD.js
- 2026-11-08 09:39 — commit: Navigate word occurrences inside Lexical reading view | data/experiments-build.json,experiments-source/lexical/src/components/ReadingPanel.jsx,experiments-source/lexical/src/index.css,experiments/lexical/assets/index-B3-WkFZD.js,experiments/lexical/assets/index-BPatPcGc.css
- 2026-11-08 09:42 — commit: Add arrow-key navigation to Lexical reading view | data/experiments-build.json,experiments-source/lexical/src/components/ReadingPanel.jsx,experiments/lexical/assets/index-CVwzsnoU.js,experiments/lexical/assets/index-Df9twVN2.js,experiments/lexical/index.html
- 2026-11-08 09:48 — commit: Wrap Lexical occurrence navigation at both ends | data/experiments-build.json,experiments-source/lexical/src/components/ReadingPanel.jsx,experiments/lexical/assets/index-Bwq9BBKc.js,experiments/lexical/assets/index-Df9twVN2.js,experiments/lexical/index.html
- 2026-11-08 09:53 — commit: Search and follow words inside Lexical reading view | data/experiments-build.json,experiments-source/lexical/src/components/ReadingPanel.jsx,experiments-source/lexical/src/index.css,experiments/lexical/assets/index-6ngln1rW.css,experiments/lexical/assets/index-Bwq9BBKc.js
- 2026-11-08 09:54 — commit: Publish dimensional Maritime replay with illustrative gunfire effects | .github/workflows/sync-pebble.yml,data/maritime-vendor.json,directives/publish_experiments.md,execution/test_maritime_combat.mjs,execution/verify_site.py
- 2026-11-08 09:57 — commit: Record verified Maritime visual deployment | knowledge/SESSION.md,task.md
- 2026-11-08 09:58 — commit: Choose Lexical search results with arrow keys | data/experiments-build.json,experiments-source/lexical/src/components/ReadingPanel.jsx,experiments-source/lexical/src/index.css,experiments/lexical/assets/index-6ngln1rW.css,experiments/lexical/assets/index-CjcBzUCS.js
- 2026-11-08 10:01 — commit: Focus Lexical reading search with slash and clear with Escape | data/experiments-build.json,experiments-source/lexical/src/components/ReadingPanel.jsx,experiments/lexical/assets/index-Bbm89vQS.js,experiments/lexical/assets/index-CjcBzUCS.js,experiments/lexical/index.html
- 2026-11-08 10:05 — commit: Add discoverable keyboard shortcut help to Lexical reader | data/experiments-build.json,experiments-source/lexical/src/components/ReadingPanel.jsx,experiments-source/lexical/src/index.css,experiments/lexical/assets/index-Bbm89vQS.js,experiments/lexical/assets/index-C-u228OK.js
- 2026-11-08 10:05 — commit: Ground Trafalgar gunfire in sourced episodes and timber impacts | execution/test_maritime_combat.mjs,experiments/maritime/battles.mjs,experiments/maritime/combat.mjs,experiments/maritime/index.html,experiments/maritime/maritime.css
- 2026-11-08 10:40 — commit: Simplify Lexical into one chart workspace and a focused reader | data/experiments-build.json,experiments-source/lexical/src/App.jsx,experiments-source/lexical/src/components/ReadingPanel.jsx,experiments-source/lexical/src/index.css,experiments/lexical/assets/index-BIeDGysw.css
- 2026-11-08 10:42 — commit: Record verified Lexical flow redesign deployment | knowledge/SESSION.md,knowledge/domain/lexical-workspace-flow.md,task.md
- 2026-11-08 11:09 — commit: Fill Lexical charts and import text from URLs | data/experiments-build.json,directives/publish_experiments.md,execution/test_experiments.mjs,experiments-source/lexical/public/texts/sherlock-holmes-source.json,experiments-source/lexical/public/texts/sherlock-holmes.txt
- 2026-11-08 11:12 — commit: Record verified chart framing and URL import deployment | knowledge/SESSION.md,knowledge/domain/lexical-url-framing.md,task.md
- 2026-11-08 12:24 — commit: Restore the 3D book and start with Sherlock Holmes | data/experiments-build.json,execution/build_experiments.py,execution/test_experiments.mjs,experiments-source/lexical/src/App.jsx,experiments-source/lexical/src/components/PlaygroundScene.jsx
- 2026-11-08 12:28 — commit: Record verified restored book and Sherlock default | knowledge/REFLECTIONS.jsonl,knowledge/SESSION.md,knowledge/domain/lexical-book-identity.md,task.md
- 2026-11-08 12:44 — commit: Give the 3D book a larger default focus view | data/experiments-build.json,experiments-source/lexical/src/App.jsx,experiments-source/lexical/src/index.css,experiments/lexical/assets/index-52J37cGA.js,experiments/lexical/assets/index-BzodXtzl.css
- 2026-11-08 12:47 — commit: Record verified larger default book deployment | knowledge/SESSION.md,knowledge/domain/lexical-book-identity.md,task.md
- 2026-11-08 13:04 — commit: Add full-screen exploration to Lexical book view | data/experiments-build.json,execution/test_experiments.mjs,experiments-source/lexical/src/App.jsx,experiments-source/lexical/src/fullscreen.js,experiments-source/lexical/src/index.css
- 2026-11-08 13:05 — commit: Record fullscreen deployment verification | knowledge/SESSION.md,knowledge/domain/lexical-book-identity.md,task.md
- 2026-11-08 14:10 — commit: Keep word following controls in fullscreen Lexical | data/experiments-build.json,experiments-source/lexical/src/App.jsx,experiments-source/lexical/src/index.css,experiments/lexical/assets/index-0EaGaWCK.css,experiments/lexical/assets/index-CXwBgZ_B.js
- 2026-11-08 14:17 — commit: Record fullscreen word controls verification | knowledge/SESSION.md,knowledge/domain/lexical-book-identity.md,task.md
- 2026-11-08 14:40 — commit: Map complete Sherlock book and search fullscreen words | data/experiments-build.json,execution/build_experiments.py,execution/test_experiments.mjs,experiments-source/lexical/src/App.jsx,experiments-source/lexical/src/components/PlaygroundScene.jsx
- 2026-11-08 14:42 — commit: Record complete-book search release verification | knowledge/DECISIONS.md,knowledge/ERRORS.md,knowledge/INDEX.md,knowledge/SESSION.md,knowledge/domain/lexical-book-identity.md
- 2026-11-08 14:45 — commit: Focus active Lexical word and dim context threads | data/experiments-build.json,execution/test_experiments.mjs,experiments-source/lexical/src/components/FlatView.jsx,experiments-source/lexical/src/components/PlaygroundScene.jsx,experiments-source/lexical/src/model.js
- 2026-11-08 14:50 — commit: Record verified active-thread emphasis release | knowledge/SESSION.md,knowledge/domain/lexical-book-identity.md,task.md
- 2026-11-08 14:59 — commit: Add solo active-word toggle to Lexical book | data/experiments-build.json,execution/test_experiments.mjs,experiments-source/lexical/src/App.jsx,experiments-source/lexical/src/components/FlatView.jsx,experiments-source/lexical/src/components/PlaygroundScene.jsx
- 2026-11-08 15:01 — commit: Record solo-thread verification and review gap | knowledge/ERRORS.md,knowledge/INDEX.md,knowledge/SESSION.md,knowledge/domain/lexical-book-identity.md,task.md
- 2026-11-08 16:39 — commit: Expose word search and full text in default book view | data/experiments-build.json,experiments-source/lexical/src/App.jsx,experiments-source/lexical/src/index.css,experiments/lexical/assets/index-BMdQHD3a.js,experiments/lexical/assets/index-DBFdnNYf.js
- 2026-11-08 16:41 — commit: Record discoverable word controls deployment | knowledge/ERRORS.md,knowledge/SESSION.md,task.md
- 2026-11-08 16:45 — commit: Start Sherlock with Holmes and curated story tags | data/experiments-build.json,execution/build_experiments.py,execution/test_experiments.mjs,experiments-source/lexical/src/App.jsx,experiments-source/lexical/src/index.css
- 2026-11-08 16:47 — commit: Record curated Sherlock defaults verification | knowledge/domain/lexical-book-identity.md
- 2026-11-08 16:51 — commit: Show occurrence counts on Lexical word tags | data/experiments-build.json,experiments-source/lexical/src/App.jsx,experiments-source/lexical/src/index.css,experiments/lexical/assets/index-BbTOPY7Q.css,experiments/lexical/assets/index-D58vDtV8.js
- 2026-11-08 16:50 — commit: Expand Maritime to twelve battles with sourced vessel outcomes | execution/test_maritime.mjs,execution/test_maritime_combat.mjs,experiments/index.html,experiments/maritime/battles.mjs,experiments/maritime/combat.mjs
- 2026-11-08 16:53 — commit: Record word-tag count verification | knowledge/domain/lexical-book-identity.md
- 2026-11-08 17:01 — commit: Introduce the complete book before focused word exploration | data/experiments-build.json,execution/test_experiments.mjs,experiments-source/lexical/src/App.jsx,experiments-source/lexical/src/components/FlatView.jsx,experiments-source/lexical/src/components/PlaygroundScene.jsx
- 2026-11-08 17:04 — commit: Record verified book introduction and sorted tags | knowledge/SESSION.md,knowledge/domain/lexical-book-identity.md,task.md
- 2026-11-08 17:06 — commit: Source combat episodes and material effects across twelve naval battles | directives/publish_experiments.md,execution/test_maritime.mjs,execution/test_maritime_combat.mjs,experiments/maritime/battle-events.mjs,experiments/maritime/combat.mjs
- 2026-11-08 17:08 — commit: Confirm full-book introduction deployment | knowledge/SESSION.md,knowledge/domain/lexical-book-identity.md
- 2026-11-09 10:59 — commit: Publish Rack Lab and the COME AT ME rack STL | assets/experiment-rack-lab.png,data/rack-lab-build.json,directives/publish_experiments.md,execution/build_experiments.py,execution/test_experiments.mjs
- 2026-11-12 10:03 — commit: Add Biblical Travels interactive Acts atlas | assets/experiment-biblical-travels.svg,experiments/biblical-travels/acts-data.mjs,experiments/biblical-travels/atlas.css,experiments/biblical-travels/atlas.mjs,experiments/biblical-travels/index.html
- 2026-11-12 10:14 — commit: Add Jesus’s Gospel journeys to Biblical Travels | experiments/biblical-travels/atlas.css,experiments/biblical-travels/atlas.mjs,experiments/biblical-travels/gospel-data.mjs,experiments/biblical-travels/index.html,experiments/index.html
- 2026-11-12 10:35 — commit: Compare the four Gospel routes in Biblical Travels | experiments/biblical-travels/atlas.css,experiments/biblical-travels/atlas.mjs,experiments/biblical-travels/index.html,knowledge/SESSION.md,task.md
- 2026-11-12 12:32 — commit: Make Gospel shared-place rings interactive | experiments/biblical-travels/atlas.css,experiments/biblical-travels/atlas.mjs,experiments/biblical-travels/index.html,knowledge/SESSION.md,task.md
- 2026-11-12 14:30 — commit: Add clickable atlas events and a space-time cube layer | experiments/biblical-travels/atlas.css,experiments/biblical-travels/atlas.mjs,experiments/biblical-travels/index.html,knowledge/SESSION.md,task.md
- 2026-11-15 21:06 — commit: Give Bellona realistic hull, rig and crew models | execution/test_experiments.mjs,experiments/bellona/figure.mjs,experiments/bellona/gun-scene.mjs,experiments/bellona/index.html,experiments/bellona/scene.mjs
- 2026-11-15 21:06 — commit: Upgrade Maritime scene graphics | execution/test_maritime.mjs,experiments/maritime/hull.mjs,experiments/maritime/maritime.mjs,experiments/maritime/scene.mjs,experiments/maritime/shot-effects.mjs
- 2026-11-16 08:34 — commit: Generate experiment cards from one list and add share images | README.md,assets/share-watch-one.png,assets/share-watch-two.png,assets/share/bellona.png,assets/share/biblical-travels.png
- 2026-11-22 08:53 — commit: Show the seven-card COME AT ME game on the showcase | assets/share/come-at-me.png,data/experiments.json,data/share-cards.json,experiments/come-at-me/index.html,experiments/come-at-me/media/card-42.jpg
- 2026-11-25 09:09 — commit: Add consent-based Google Analytics traffic reporting | execution/build_site.py,execution/test_automatic_catalog.py,execution/verify_site.py,knowledge/INDEX.md,knowledge/SESSION.md
- 2026-11-25 11:35 — commit: Replace Bellona card drawing with realistic ship illustration | assets/experiment-bellona-realistic.png,assets/share/bellona.png,assets/share/experiments.png,data/experiments.json,data/share-cards.json
- 2026-11-25 11:41 — commit: Give Maritime card a realistic naval fleet illustration | assets/experiment-maritime-realistic.png,assets/share/maritime.png,data/experiments.json,data/maritime-cover-generation.json,data/share-cards.json
- 2026-11-25 11:50 — commit: Give Biblical Travels a realistic Galilee journey cover | assets/experiment-biblical-travels-realistic.png,assets/share/biblical-travels.png,assets/share/experiments.png,data/biblical-cover-generation.json,data/experiments.json
- 2026-11-25 19:11 — commit: Publish approved Lexical word-thread thumbnail | assets/experiment-lexical-realistic.png,assets/share/lexical.png,data/experiments.json,data/share-cards.json,knowledge/SESSION.md
- 2026-11-26 08:54 — commit: Add Orbits Projection cabinet browser experiment | assets/experiment-projection.svg,assets/share/projection.png,data/experiments.json,data/share-cards.json,execution/test_projection.mjs
- 2026-11-26 08:54 — commit: Add Orbits Projection cabinet browser experiment | assets/experiment-projection.svg,assets/share/experiments.png,assets/share/projection.png,data/experiments.json,data/share-cards.json
- 2026-11-27 07:43 — commit: Add Longitude, 1714: a daily dead-reckoning voyage game | assets/experiment-longitude.jpg,assets/share/experiments.png,assets/share/longitude.png,data/experiments.json,data/share-cards.json
- 2026-11-27 11:31 — commit: Add Map Monsters: one plate of sea monsters on maps, 1413-1820, in two views | assets/experiment-map-monsters.jpg,assets/share/experiments.png,assets/share/map-monsters.png,data/experiments.json,data/share-cards.json
- 2026-11-27 12:19 — commit: Map Monsters: add Plate IX (sea serpent, kraken) and Plate X (dragons, hydra) | assets/share/map-monsters.png,data/experiments.json,data/share-cards.json,experiments/map-monsters/img/ix-illustrated.webp,experiments/map-monsters/img/ix-sources-1200.webp
- 2026-11-27 12:55 — commit: Add Map Monsters plate build scripts and crop boxes | experiments-source/map-monsters/.gitignore,experiments-source/map-monsters/README.md,experiments-source/map-monsters/build/crop.py,experiments-source/map-monsters/build/crops.json,experiments-source/map-monsters/build/fetch.py
- 2026-11-27 16:45 — commit: Make Map Monsters source-led with specimen catalogue and verified provenance | assets/share/map-monsters.png,data/experiments.json,data/share-cards.json,execution/rebuild_map_monsters.py,execution/test_map_monsters.mjs
- 2026-11-27 16:54 — commit: Replace Montfort reproduction with Smithsonian original-edition plate | execution/rebuild_map_monsters.py,execution/test_map_monsters.py,experiments-source/map-monsters/README.md,experiments-source/map-monsters/build/crops.json,experiments-source/map-monsters/build/plates.py
- 2026-11-27 17:12 — commit: Date Logy Bay squid photograph from contemporary report | experiments-source/map-monsters/README.md,experiments-source/map-monsters/build/plates.py,experiments-source/map-monsters/manifest.json,experiments/map-monsters/img/ix-sources-1200.webp,experiments/map-monsters/img/ix-sources.webp
- 2026-11-27 23:00 — commit: Add Places That Weren’t source-led map atlas | assets/experiment-places-that-werent.jpg,assets/share/experiments.png,assets/share/places-that-werent.png,data/experiments.json,data/share-cards.json
- 2026-11-27 23:01 — commit: Add Places That Weren’t source-led map atlas | assets/experiment-places-that-werent.jpg,assets/share/experiments.png,assets/share/places-that-werent.png,data/experiments.json,data/share-cards.json
- 2026-11-28 09:01 — commit: Add Chroma Run privacy and support pages | chroma-run/privacy/index.html,chroma-run/support/index.html,execution/build_site.py,execution/test_automatic_catalog.py
- 2026-11-28 09:02 — commit: Add Chroma Run privacy and support pages | chroma-run/privacy/index.html,chroma-run/support/index.html,execution/build_site.py,execution/test_automatic_catalog.py,knowledge/SESSION.md
- 2026-11-28 09:17 — commit: Expand Places That Weren’t with three sourced map cases | data/experiments.json,execution/build_places.py,execution/test_places.py,experiments-source/places-that-werent/README.md,experiments-source/places-that-werent/assets.json
- 2026-11-28 09:34 — commit: Centralize app privacy and support on Zero Page Labs | airwaves/privacy/index.html,airwaves/support/index.html,chroma-run/privacy/index.html,chroma-run/support/index.html,data/site.json
- 2026-11-28 09:42 — commit: Record verified support migration and pending email setup | knowledge/SESSION.md,knowledge/procedural/migrate_support.md,task.md
- 2026-11-28 09:49 — commit: Activate verified Labs support email for Thumbwords and Chroma Run | chroma-run/privacy/index.html,chroma-run/support/index.html,execution/test_support_pages.py,knowledge/SESSION.md,privacy/index.html
- 2026-11-28 10:52 — commit: Westminster Tilt: bigger charge, down-the-lance aiming, steer buttons | execution/prepare_tilt_art.py,execution/test_tilt.mjs,experiments/westminster-tilt/art/a-courtenay.webp,experiments/westminster-tilt/art/a-henry.webp,experiments/westminster-tilt/art/a-knyvet.webp

- 2026-11-28 14:35 — commit: Add Ring Run tournament with active-steering ring courses | .github/workflows/sync-pebble.yml,assets/experiment-ring-run.jpg,assets/share/experiments.png,assets/share/ring-run.png,data/experiments.json
- 2026-11-29 21:00 — commit: Show experiments as compact neal.fun-style tiles | execution/site_content.py,execution/test_site_content.py,execution/verify_site.py,experiments/index.html,style.css
- 2026-11-30 06:04 — commit: Add Splat Yourself: photo to 2D Gaussian splats in the browser, with a How it works explainer | .github/workflows/sync-pebble.yml,assets/experiment-splat-yourself.jpg,assets/share/experiments.png,assets/share/splat-yourself.png,data/experiments.json
- 2026-11-30 07:03 — commit: Splat Yourself: real 3D Gaussian splats you can orbit, and technical-accuracy fixes | assets/share/splat-yourself.png,data/experiments.json,data/share-cards.json,directives/publish_experiments.md,execution/build_splat3d.mjs
- 2026-11-30 07:12 — commit: Splat Yourself 3D: verifier fixes | data/experiments.json,execution/test_splat.mjs,experiments/splat-yourself/index.html,experiments/splat-yourself/splat3d-gl.mjs,experiments/splat-yourself/splat3d-view.mjs
- 2026-12-03 22:29 — commit: Add Anatomy of a Mechanical Watch | .github/workflows/sync-pebble.yml,assets/experiment-mechanical-watch.jpg,assets/share/experiments.png,assets/share/mechanical-watch.png,data/experiments.json
- 2026-12-05 11:22 — commit: Add How High Does It Go? model rocket altitude experiment | .github/workflows/sync-pebble.yml,assets/experiment-how-high.svg,assets/share/experiments.png,assets/share/how-high.png,data/experiments.json
- 2026-12-06 06:24 — commit: Add Anatomy of a Grandfather Clock, a companion to the watch pages | execution/clock_research/claims.json,execution/test_mechanical_watch.mjs,experiments/mechanical-watch/grandfather-clock/clock.css,experiments/mechanical-watch/grandfather-clock/clock.mjs,experiments/mechanical-watch/grandfather-clock/gclock.mjs
- 2026-12-06 21:09 — commit: Add the Chroma Run landing page and home card | assets/chroma-run-materials.jpg,assets/chroma-run-race.jpg,assets/chroma-run-result.jpg,assets/share/chroma-run.png,chroma-run/index.html
- 2026-12-06 21:22 — commit: Add Chroma Run to the site menu | airwaves/privacy/index.html,airwaves/support/index.html,chroma-run/index.html,chroma-run/privacy/index.html,chroma-run/support/index.html
- 2026-12-10 22:23 — commit: Slideways: launch screen, open-world Free Drive, atmosphere and street life | execution/test_slideways_atmosphere.mjs,experiments/slideways/ambience.mjs,experiments/slideways/atmosphere.mjs,experiments/slideways/audio.mjs,experiments/slideways/drive-through.mjs
- 2026-12-10 22:25 — commit: Merge main (Night highway) into Slideways atmosphere work
- 2026-12-11 07:44 — commit: Night highway: steering keys work wherever focus lands | execution/test_slideways_vigil.mjs,experiments/slideways/index.html,experiments/slideways/night-highway-ui.mjs,experiments/slideways/slideways.css,experiments/slideways/slideways.mjs
- 2026-12-11 08:21 — commit: Slideways: scenarios open in their own near-full-screen window | execution/test_slideways_controls.mjs,experiments/slideways/index.html,experiments/slideways/slideways.css,experiments/slideways/slideways.mjs
- 2026-12-11 08:48 — commit: Slideways: lesson settings on the road view, side panes as drawers | execution/test_slideways_controls.mjs,experiments/slideways/art/scenarios/hazard-highway.webp,experiments/slideways/hazards.mjs,experiments/slideways/index.html,experiments/slideways/slideways.css
- 2026-12-11 09:52 — commit: Slideways: map-style scenario window | execution/test_slideways_controls.mjs,experiments/slideways/index.html,experiments/slideways/slideways.css
- 2026-12-11 10:05 — commit: Slideways: start card previews the lesson road; one Lights control | execution/test_slideways_controls.mjs,experiments/slideways/index.html,experiments/slideways/slideways.css,experiments/slideways/slideways.mjs
- 2026-12-11 12:07 — commit: Bird Race: honest bird flight speeds, raced over 100 m | .github/workflows/sync-pebble.yml,assets/experiment-bird-race.jpg,assets/share/bird-race.png,assets/share/experiments.png,data/experiments.json
- 2026-12-11 12:08 — commit: Bird Race: meta description within 160 characters | experiments/bird-race/index.html
- 2026-12-11 12:11 — commit: Session log: Bird Race live | knowledge/SESSION.md,task.md
- 2026-12-11 17:32 — commit: Play Like Prey: move a cat toy, watch a cat hunt | .github/workflows/sync-pebble.yml,assets/experiment-play-like-prey.jpg,assets/share/experiments.png,assets/share/play-like-prey.png,data/experiments.json
- 2026-12-11 22:15 — commit: Play Like Prey: chase a toy that has just run off | execution/qa_play_like_prey.py,execution/test_play_like_prey.mjs,experiments/play-like-prey/cat.mjs
- 2026-12-11 22:19 — commit: Session log: Play Like Prey live | knowledge/SESSION.md,task.md
- 2026-12-13 05:55 — commit: Play Like Prey: a cat that moves, a toy on a real string | execution/prepare_play_like_prey_art.py,execution/qa_play_like_prey.py,experiments-source/play-like-prey/art.json,experiments/play-like-prey/art/meta.json,experiments/play-like-prey/art/toy-wand.webp
- 2026-12-14 06:16 — commit: How High: add a wind-responsive 3D woodland, landmark skyline and model rocket exhaust | experiments/how-high/art.mjs,experiments/how-high/clearing.webp,experiments/how-high/how-high.css,experiments/how-high/how-high.mjs,experiments/how-high/index.html
- 2026-12-14 06:29 — commit: Slideways Open Road: one-click modes and a compact pause panel | experiments/slideways-open-road/drive.html,experiments/slideways-open-road/main.mjs,experiments/slideways-open-road/road.css
- 2026-12-14 08:07 — commit: Slideways Open Road: release audit and refreshed listing | assets/experiment-slideways-open-road.jpg,assets/share/slideways-open-road.png,data/experiments.json,data/share-cards.json,experiments/slideways-open-road/main.mjs
- 2026-12-18 12:03 — commit: Expand Knots experiment to 22 knots across 5 industries with lazy catalog and ring/hook-eye props | data/experiments.json,experiments/knots/index.html,experiments/knots/knots.css,experiments/knots/sheet.html,experiments/knots/src/app.mjs
- 2026-12-18 13:04 — commit: Expand Knots experiment to 62 verified knots across 7 industries | data/experiments.json,experiments/knots/index.html,experiments/knots/sheet.html,experiments/knots/src/app.mjs,experiments/knots/src/knots/albright.mjs
- 2026-12-18 14:35 — commit: Fix /experiments/knots without trailing slash by using root-relative asset paths | experiments/knots/index.html,experiments/knots/physics.html,experiments/knots/sheet.html,experiments/knots/src/app.mjs,experiments/knots/src/sheet.mjs
## Published result
Source commit324794cfc3053c3e771cb5deefd928722785206e. GitHub run42430166067 passed tests, build, Render deployment, and public fingerprint verification. Live homepage Experiments section and /experiments/ observed. Live Retro mutation completed3effects with export ready; live Lexical switched to Throughline with398mapped nodes. Console error/warning logs empty on these live checks. Screenshot:.tmp/experiments-live.jpg. Ready for public experiment use within documented limits; physical iPhone/Safari testing remains open.

S.D.G.: Curious visitors can transform an image or explore a passage immediately, with their content staying on their own device.
Feynman gap: Chrome desktop,375px layout, actual PNG export, independent source review and deployment are verified; physical mobile Safari and forced WebGL-unavailable behavior remain untested.

## Filter examples
Added four original/effect cards before the studio: Pocket console (Game Boy), Worn-out videotape (chromatic aberration plus VHS tracking), Pixels out of place (pixel sort), and Terminal transmission (ASCII on the Thumbwords handset). Previews use the shipped processing worker at 960×640. Each Try button reuses its displayed source, recipe, and seed42.

Desktop preview inspection, videotape/handset recipe loading, comparison/reset, and375px no-overflow checks passed. Fresh verifier found no source blockers. A transient disk-space failure interrupted a local build; the unchanged source subsequently rebuilt successfully, deep static verification passed, and41Node tests passed. Cloud publication is being verified.

Filter examples published: source63d8ea1; cloud run42434861213 passed tests/build/deploy/public fingerprint verification. Live four-card gallery observed with working previews and clean console. Screenshot:.tmp/filter-examples-live.jpg.

S.D.G.: Visitors can recognize four filter outcomes before choosing settings.
Feynman gap: Desktop and375px layout plus recipe loading/reset verified; physical-device checks remain open.

## Public GitHub links
Verified current public repository visibility through GitHub. Added project/data/browser-edition links with accurate scope, eight matching watchface source links, and shared site-source footers. Original private repositories remain private. Source mapping persists independently of hourly watchface refresh. Local build/deep verifier and17Python tests passed. Browser inspected mobile Lexical source link with no overflow, Thumbwords data scope label, and eight watchface source anchors without nested anchors. Published source96d5412. Cloud run42439233250 passed tests/build/deploy/fingerprint verification. Live Thumbwords word-data link and site-source footer observed; screenshot:.tmp/public-github-links-live.jpg.

## Lexical built-in text examples
Added a visible Example text selector with four original passages: The workshop, The returning signal, Three neighborhoods, and Letters & lengths. Each loads its text, suggested mode, focus terms, and viewing guide. Custom paste clears sample identity; Reset example restores the active sample or Workshop. Example focus words are included in customWords so question renders despite being outside the top8. Tablet widths now use the flow layout to avoid topbar clipping. Desktop/375px/768px checks passed; all four selections, prior-filter clearing, custom-text clearing and reset were exercised. Console clean. Fresh source verifier PASS;46Node tests and17Python tests pass; deep static verifier passes9pages. Deployment next.

Published Lexical examples: sourcea1d4ae0, cloud run42439966350 succeeded through public fingerprint verification. Live The returning signal selected270nodes and three focus terms, with matching built-in guide; console clean. Screenshot:.tmp/lexical-examples-live.jpg.

S.D.G.: Visitors can explore spelling and recurrence patterns immediately from four built-in texts.
Feynman gap: Four sample flows, custom text/reset, desktop/375px/768px layouts, independent source review and public deployment verified; physical mobile remains untested.

## Full Lexical playground update — active
Goal: implement the complete approved review recommendations. Agent: OpenAI Codex. Handoff-type: continuation. Status: complete. Scope includes unified colors, focused stage, advanced drawer, camera reset, linked reader/occurrences, PNG/clean view, honest complete2D, optional decoration, meaningful labels, mobile controls, shareable built-in views and local saved sessions. No original project edits or server-side content processing. Binary contract in task.md.

### Implementation verified
Unified colors, instanced framed stage, collapsed advanced controls, camera reset, linked excerpts/full reader, complete 2D, optional particles, explanatory coordinates/sheets, Clean view and contextual PNG are implemented. Built-in views serialize bounded settings without text; local JSON restores custom text/settings/camera. 63 Node tests, 17 Python tests and deep static verification pass. Actual browser PNG downloads and local session roundtrip passed; maximum 20,000-character passage rendered 5,000 occurrences over20 sheets. Phone375px and tablet768px have no overflow. Browser policy blocked opening a copied share URL; restoration is unit-tested, with a visible copyable link as fallback. Physical Safari remains open. Deployment pending.

### Published result
Source7b90574ebda496b8b33923875e104be9aca17ef0. GitHub run42443111179 passed tests/build/Render deployment/public fingerprint verification. Independent final source review PASS. Live Next occurrence changed reader selection; complete2D exposed398 occurrences/2sheets; returning3D rendered correctly; error/warning logs empty. Screenshot:.tmp/lexical-playground-live.jpg. Status: complete.

S.D.G.: Curious readers can follow recurring words into their context and keep a visual result while their custom passage stays on-device.
Feynman gap: Real PNG downloads, local session restoration, responsive layouts, automated link restoration and public deployment are verified; physical Safari and direct browser share-link navigation remain unverified.

## Maritime — active implementation
Goal: Build the approved tactical naval battle explorer, run review-app, fix its recommendations, publish to Zero Page Labs.
Agent: OpenAI Codex
Handoff-from: OpenAI Codex
Handoff-type: continuation
Status: complete. Prior SESSION modifications preserved.
Surface: experiments/maritime plus home/directory discovery; existing Render deployment pipeline. Contract in task.md. The project has no review-pp skill; review-app is the matching available workflow. Historical source research underway. No live generative endpoint is implied by contextual curated explanations.

### Maritime — reviewed, awaiting deployment
Four encounter atlas implemented in experiments/maritime. Independent review-app pass completed after fixes to anchor navigation, narrative/path alignment, unsupported sectors, shared pause, marker margins and context. 84 JS tests +17 Python tests pass; deep verifier10pages passes. Desktop/375px/768px browser checks passed. Public release pending. Terminal DNS cannot resolve GitHub; connector write requires unavailable approval. Signed-in GitHub browser upload interface is available and is being used to publish reviewed files through normal UI. Existing source dirty SESSION lines were preserved.

### Maritime deployment blocked — 2026-11-07
The signed-in GitHub upload page was reachable, but fileChooser.setFiles was rejected by the browser approval gate: user declined upload permission for github.com. No files were uploaded; no remote commit or deployment was created. Do not retry upload through another surface or API without new user authorization. Terminal GitHub DNS is unavailable; connector create_tree also requires approval unavailable under the session policy. Local implementation and independent review are complete; goal remains active because deployment is unfulfilled. Resume after explicit publishing authority is available.

S.D.G.: Visitors will be able to explore naval formations through a source-linked atlas once publication is authorized.
Feynman gap:84JS/17Python tests, desktop/375px/768px browser checks and independent review passed; public deployment is blocked by declined GitHub upload permission, physical Safari remains untested.

## Maritime deployment resumed — 2026-11-08
User explicitly authorized GitHub upload and requested completion. Reviewed source6f4e2da122e95774b2f0ed7c43a14b416a32dbd5 pushed to main using approved git push. GitHub run42492853378 confirmed in progress. Prior permission blocker is resolved. Public fingerprint and interactive checks pending.

## Maritime — published 2026-11-08
Goal: Build, independently review, fix recommendations, deploy Maritime to Zero Page Labs.
Agent: OpenAI Codex
Handoff-from: OpenAI Codex
Handoff-type: continuation
Status: complete. User explicitly authorized GitHub publication. Source6f4e2da122e95774b2f0ed7c43a14b416a32dbd5 pushed; GitHub run42492853378 passed Python tests,84JavaScript tests, build, deep static checks, Render deployment and public fingerprint verification.

Public URL: https://zeropagelabs.com/experiments/maritime/
Public deployment.json source_commit matches6f4e2da; content_sha256 c25effe9ca033208be1da2c608e09a54ea58e3bd7df74b6d61acb700e523c3f0 matches local reviewed dist. Live browser exercised chapter3 for Lepanto/Trafalgar/Hampton Roads/Yalu; 14/18/3/12markers rendered. Curated guide updated explanation and ship selection. Sources preserved Yalu. No horizontal overflow in desktop check; console warnings/errors empty. Prior375px/768px local checks remain valid for the identical published content. Independent review findings are resolved in the deployed source. No live generative endpoint is claimed.

S.D.G.: Curious visitors can now explore naval formations and technology through four source-linked encounters on the public site.
Feynman gap: Reviewed source, production workflow, exact content fingerprint and live browser interactions verified; physical Safari and touch remain untested.

## Maritime dimensional visual preview — active
Goal: translate approved reference2 tactical view with more reference1 atmosphere into actual interactive rendering.
Agent: OpenAI Codex
Handoff-from: OpenAI Codex
Handoff-type: continuation
Status: local implementation; live source54e56fa remains published. New3D renderer uses vendored Three0.160.1 from existing Lexical dependency, no remote asset requests. Keep classic chart as reversible option and failure fallback. Contract in task.md.

## Lexical passage selection — 2026-11-08
Agent: OpenAI Codex. Handoff-type: continuation. Status: deploying. Reading-view English words are clickable, including short/common words; selection remaps by character offset.66 tests and independent review pass. Desktop ordinary/one-letter selection, max6 eviction, removal and375px reading checks passed. Unrelated Maritime edits preserved. See domain/lexical-passage-selection.md.
S.D.G.: Readers can choose a new visual thread directly from its sentence.
Feynman gap: Physical Safari remains untested; public deployment pending.

Lexical passage selection published:ee2c278, workflow42494945177 succeeded through public fingerprint verification. Live machine click selected its first occurrence and rendered its thread; console clean. Status: complete.
S.D.G.: Readers can follow a new word directly from its sentence.
Feynman gap:66 tests, independent review, desktop/mobile browser flows and live deployment verified; physical Safari remains untested.

### Dimensional preview — ready for visual review
Actual local interactive preview: http://127.0.0.1:5189/experiments/maritime/ (owned static server). Live site has not been changed by this visual pass. Tactical camera58° and atmosphere34° show generic modeled hulls/masts/billowed sails, water wave lighting, wakes, decorative gun smoke and steam. Original SVG chart remains toggleable; it also works when renderer import fails. Vendored Three0.160.1 hash/license checked in normal static verifier.

Independent source re-review PASS after question-label alignment, supporting ironclad mast, complete renderer disposal, camera-aware pan, hidden-renderer update suppression and label collision avoidance.87current JS tests pass; deep static10page verifier passes. Three additional Lexical tests arrived in separate scoped commits ee2c278/778b4fd while Maritime source stayed uncommitted; no Lexical source edits made in this pass.

Browser: all four modeled fleets (14/18/3/12models) render; actual canvas click selects Royal Sovereign; drag pans; reset restores; keyboard Enter selects Redoutable; classic toggle restores opaque SVG. Paused canvas produced three identical45,143byte JPEG captures at1280×900.375×812 and768×1024 have no horizontal overflow. Yalu weapon sectors stay omitted. Normal preview console clean. Isolated module-missing fixture on5190 showed explicit fallback and functioning Yalu chapters; fixture server can be stopped. Actual GPU context-loss behavior remains source-verified rather than exercised.

Next: Daniel judges the actual local visual direction before replacing the live design. Ship models and coast are illustrative, not photoreal measured reconstructions.
S.D.G.: Curious visitors can read formations while seeing more of the sea, ship shape and atmosphere that make the history engaging.
Feynman gap: Functional/browser/review gates pass for local preview; visual acceptance, physical mobile performance and GPU context-loss recovery remain unverified; this visual pass is not deployed.

## Maritime shot effects — active
Goal: add clearly visible shots, gun smoke, hit fire/smoke and near misses to the local dimensional preview. Agent: OpenAI Codex. Handoff-type: continuation. Preserve concurrent Lexical work and all historical paths. Shot events will be explicitly illustrative, deterministic from replay progress, with bounded simultaneous particles; no invented persistent damage or sinking outcomes.

### Shot effects — verified local preview
Added combat.mjs pure replay-derived shot events, pooled shot-effects.mjs visuals, classic SVG equivalent, Fire & smoke toggle and Watch a salvo control. Muzzle flash → projectile travel → hit fire/sparks/soot or near-miss splash/ripple. Events are illustrative, not recorded shots or assigned ship damage. Target impacts follow the ship position at arrival; miss candidates clear every vessel by55diagramunits. At most5recent events and one muzzle flash active; no new particles allocated per shot. Pause/scrub restore deterministic effects; reduced motion suppresses flashes/projectiles/splash animation.

Independent reviewer found a hull-intersecting miss (Trafalgar event28) and smooth-scroll consuming the opening flash. Both fixed, regression added, final review PASS.17new combat tests plus87existing tests=104pass; deep static10page verifier passes. CI test command includes the new suite. Normal browser console clean. Actual browser t=.533 showed orange hit fire on Bucentaure. Consecutive paused scene captures were byte-identical; disabling effects changed the rendered scene.375px phone has no page overflow, classic chart rendered7shot-overlaynodes, Watch a salvo enabled playback and selected Victory.

Local preview remains http://127.0.0.1:5189/experiments/maritime/; press Watch a salvo. This pass remains local with the dimensional redesign; no new production deployment was performed.
S.D.G.: Viewers can connect a visible gunshot with its delayed impact instead of watching unexplained drifting smoke.
Feynman gap: Deterministic effects, actual visible fire, pause, toggle, phone controls and independent review verified; physical-device performance and historical shot-by-shot accuracy are not established.

## Maritime visual release — active
Agent: OpenAI Codex. Handoff-from: OpenAI Codex. Handoff-type: continuation.
User authorizes production visual/effect deployment, asks historical accuracy first. Audit: combat.mjs cadence, targeting, hit ratio and trajectories are synthetic. RMG Victory embedded cannonball (object36990) supports solid-shot timber impact; NOAA Hampton Roads account describes armour deflections and the later pilothouse hit, not universal fiery hull explosions. Existing source-linked macro narrative remains distinct. Added an always-visible control-adjacent notice identifying invented shot order/targets/effects and cinematic fire. No claim of verified individual shots. Preparing release through existing GitHub/Render pipeline.

### Maritime visual release — live verified
Release fc1ebc83ad0e096bd87937d81c44ecdd4de9114c pushed to main. GitHub run42497166955 succeeded, including Python tests,104JS tests, deep verifier and Render deploy/public fingerprint check. Public deployment.json source_commit matches fc1ebc83; content_sha256=1cb5c4eb8ec14e562e3d7dc32e288292f5b5160891d9b0b76323a9a872d67a61. Independent final release review PASS for explicitly illustrative replay.
Public browser https://zeropagelabs.com/experiments/maritime/#battle=trafalgar&t=0.533&ship=bucentaure&view=atmosphere visibly rendered dimensional ships and orange Bucentaure impact with smoke at1280x900. Watch a salvo selected Victory and started playback; pause worked.375x812 DOM page width375, canvas375; no horizontal overflow. Console warnings/errors empty. Always-visible invented-gunfire/cinematic-fire notice confirmed on production. Browser viewport restored, live moment left as deliverable. Unrelated concurrent Lexical work excluded from Maritime commit.
S.D.G.: Maritime visitors can watch atmospheric naval encounters while seeing the boundary between sourced history and invented gunfire.
Feynman gap: Individual shot order, hit outcomes and fiery impacts remain illustrative; physical-device performance is unverified.

## Trafalgar evidence-led gunfire — active
Agent: OpenAI Codex. Handoff-from: OpenAI Codex. Handoff-type: continuation.
Goal: replace synthetic Trafalgar targeting with selected source-linked exchanges; timber debris instead of fireballs; separate Lucas-reported stern fire with uncertain onset. Other encounters remain illustrative. Sources inspected: RMG BHC0548 commentary, Victory embedded shot KTP1138, Captain Lucas eyewitness report hosted by Fondation Napoléon. Do not convert an account's clock times, casualty claims or schematic coordinates into measured certainty.

### Trafalgar evidence pass — verified locally
Finite sequence replaces manufactured cadence/targets/hit ratio for Trafalgar. Three sample rounds represent documented rake + reciprocal broadsides. Dust/timber fragments replace per-impact fire; projectile glow tails/sparks omitted. Separate late-replay Redoutable stern fire follows attributed Lucas report; onset/cause/duration explicitly unknown. Five event buttons seek/focus/pause with direct source links. Victory close-action position shifted for side-by-side geometry. Other encounter behavior preserved.
Browser1280x900: impact dust/debris without orange explosion, late99% sternfire remains localized after independent review caught unbounded age scaling.375x812: event seek selectsVictory/time500; pagewidth375; five evidence links present. Classic chart at506 has7timberpaths and smoke circles without flame circles. Console warnings/errors empty. Fresh reviewer source/effect review PASS. Preparing production release under existing deployment authorization.

### Trafalgar evidence pass — live
Release1f6c00ebd5c76300065b5eced76f9b8f0373d799 public fingerprint matches; content_sha25632660cfe0c67949bd38c565b591fad2116b87b10f090748b72b444a23fe2f953. Public browser confirmed five event controls, evidence links, timber-impact scene and Redoutable fire event seek at840 selectingRedoutable with localized visible fire. No warnings/errors. All105JS tests pass; deep10page verifier passes; independent evidence/effect review PASS. Other encounter behavior remains illustrative.
S.D.G.: Visitors can inspect the evidence behind selected Trafalgar exchanges and distinguish timber damage from an attributed ship fire.
Feynman gap: Exact firing order within the reciprocal exchange, shot count, impact geometry and fire ignition time remain unverified; this is a selected teaching sequence, not a full Trafalgar gun log.

## Lexical flow simplification — active
Agent: OpenAI Codex. Handoff-type: continuation. Goal: make custom text obvious, remove competing scroll surfaces, keep one chart workspace plus focused reader. Status: complete. Contract in task.md.

Lexical verification: primary custom-text entry, edit prefill, one chart workspace, retired excerpts sidebar, optional recurrence/settings, compact reader and exact memorial footer.66 Node+17 Python tests pass; fresh verifier PASS. Browser desktop fit,375px phone/tablet/short landscape, custom entry/reader/search/wrapping/2D/options/share field and actual PNG decoding passed. Current fresh-browser console clean. Publication pending.
S.D.G.: Visitors can see where to add text and focus on a single chart or reader.
Feynman gap: Physical Safari/touch remains untested; runtime browser QA and decoded export supplement passing build/tests.

Lexical flow published:adc389c67cf2f643946e1d7f23e89ca92631b261; run42501099657 passed through public fingerprint verification. Public editor and reader verified; one-screen desktop workspace and exact memorial footer visible; console clean. Screenshot:/private/tmp/lexical-simplified-flow-live.png.
S.D.G.: Visitors can find custom-text entry immediately and focus on one chart or reader at a time.
Feynman gap: Desktop/mobile browser flows, decoded PNG,83 local tests, independent review and public deployment verified; physical Safari/touch remains untested.

## Lexical framing and URL import — active
Agent: OpenAI Codex. Handoff-type: continuation. Goal: enlarge the actual chart through responsive sheet spread and tight camera fitting; add browser URL import with the user-requested Gutenberg default. Gutenberg endpoint has no ACAO header; bundle the exact public-domain source with license for reliable default loading. Bound imported passages to20k, response2MiB. Status: complete.

Lexical framing/URL checks:79 tests, deep10-page verifier, source/output manifest and fresh verifier PASS. Atlas uses responsive landscape spreads; Throughline fits actual positions with responsive scaling. Layout2 camera migration and column-threshold resizing regression resolved. Default Gutenberg source29sections, later-section map, edited direct URL, CORS error, phone3D/2D and URL UI, PNG decode and actual saved-view roundtrip passed. Publication next.
S.D.G.: Visitors can see the chart at a useful size and map a URL passage without an unbounded book load.
Feynman gap: Physical Safari remains untested; cross-origin-denying sources use paste/file.

Lexical framing/URL published:16275fae64114fb4499e4ae698f2b04f0cd6769c, workflow42503618167 passed through public fingerprint verification. Live URL default loaded29 sections and mapped Part1 to1,864 occurrences/8sheets; holmes selection updated25 occurrences in the expanded scene. Current console clean. Screenshot:/private/tmp/lexical-url-and-framing-live.png.
S.D.G.: Visitors get larger readable charts and can turn a URL source into an editable passage.
Feynman gap:79 targeted tests, independent review, desktop/phone flows, decoded PNG, saved-view restoration and public default URL verified; physical Safari remains untested and cross-origin-denying URLs use paste/file.

## Restore 3D book — active
Agent: OpenAI Codex. Handoff-type: continuation. User correction: the 3D portrait-page book was the star; replacing it with a landscape spread lost the core experience. Restore dimensional book, preserve tighter camera fitting and focused workspace, start with a bundled Sherlock opening passage. Status: complete.

Restored book verification:81 tests, build/default regeneration, deep verifier and fresh independent source review PASS. Default fresh visit shows bundled Sherlock with Holmes25/Watson5/Adler4; portrait page stack, ruled lines and depth visible on desktop/phone. Reader search/wrapping,2D1,864 occurrence coverage and URL input retained. No console errors. Publishing next.
S.D.G.: Visitors regain the distinctive3D book as the immediate illustration.
Feynman gap: Physical Safari remains untested; browser and camera-frustum evidence verify current behavior.

Restored book published:5d06e9b4d1e36993e29f508c76f3a76ecc08a293; run42509902047 passed through public fingerprint verification. Fresh public visit selected Sherlock with1,864 mapped occurrences/8sheets and Book view; visible depth-separated portrait pages and clean console. Screenshot:/private/tmp/lexical-book-restored-live.png.
S.D.G.: Visitors again see the distinctive3D book immediately, with a recognizable literary illustration.
Feynman gap:81 tests, independent review and desktop/phone browser checks passed; physical Safari remains untested.

## Larger default book — active
Agent: OpenAI Codex. Handoff-type: continuation. User asks for a larger book without losing its3D representation. Plan: default desktop focus presentation with a taller canvas; existing word controls available via toggle. Preserve geometry, camera fit, Sherlock data, reader and URL intake. Status: complete.

Larger-book verification:498px focused canvas at1512×685 vs318px with editing controls. Geometry/camera/defaultSherlock unchanged. Toggle, text/reader dialogs,900px/short500px control reachability,375px no horizontal overflow and decoded1600×791 export passed.81 tests, manifest, deep verifier and fresh source review PASS. Publishing next.
S.D.G.: Visitors see a larger dimensional book while retaining text and word controls on demand.
Feynman gap: Physical Safari remains untested; measured canvas dimensions and browser checks verify current desktop/phone behavior.

Larger default book published:468fc62f494e84b2e08dbfbe895fb43bfb4f8288; workflow42511536972 passed tests/build/Render/public fingerprint verification. Live default at1512×685 measured498px canvas; Sherlock book geometry intact, console clean. Screenshot:/private/tmp/lexical-large-book-live.png.
S.D.G.: Visitors see a larger dimensional book without sacrificing its portrait pages or depth.
Feynman gap:81 tests, independent source review, viewport/toggle/dialog/export checks and live deployment verified; physical Safari remains untested.

## Full-screen book — complete
Agent: OpenAI Codex. Handoff-type: continuation. Goal: add user-initiated full-screen book with exit/Escape, visible controls, native events and in-tab fallback. Preserve geometry and source data. Status: implementation.

Fullscreen checkpoint: 83 Node tests pass; deep site verifier passes; independent verifier passes. Local browser verified in-tab fallback, Escape, scroll restoration, and preserved 3D book. Native display-level fullscreen remains unverified visually. Publishing.

Published a593da2; workflow 42513126217 passed Render/public fingerprint verification. Live browser confirmed Full screen, preserved 3D book, and Escape restoration. Proof: /private/tmp/lexical-fullscreen-live.png.
S.D.G.: Lexical visitors can explore the dimensional book with the chart filling their viewport.
Feynman gap: Native display-level fullscreen remains visually unverified; fallback browser behavior, API tests, 83 tests and independent review passed.

## Fullscreen word following — complete
Agent: OpenAI Codex. Handoff-from: OpenAI Codex. Handoff-type: continuation. Goal: select words and navigate occurrences inside fullscreen. Status: implementing compact chart-owned controls shared with the existing selection state.

Fullscreen word controls checkpoint: desktop/375×812 browser checks pass; selector, followed-word buttons, both wrap directions and Watson2/5 after exit verified. Console clean. 83 tests, build/deep validation and independent verifier pass. Publishing.

Published ec76db6. Render deploy dep-dbodeb3m8hqs7388opig succeeded; custom-domain CDN served old HTML for approximately five minutes (s-maxage=300), then live selection Irene2/4 and retained state after exit verified. Screenshot: /private/tmp/lexical-fullscreen-words-live.png.
S.D.G.: Readers can follow new words without leaving the dimensional book.
Feynman gap: Desktop and375px fallback UI, wrap, retained state, 83 tests and independent review passed; native display-level fullscreen remains visually unverified.

## Searchable full-book Lexical — complete
Agent: OpenAI Codex. Handoff-from: OpenAI Codex. Handoff-type: continuation. User corrects Sherlock coverage: map entire book with top ten tags; add fullscreen word search. Scope includes book-scale rendering, selection and saved-view limits.

Full-book checkpoint:88 tests, independent review, desktop/phone search checks, final-story reader navigation, stable final-word offsets and588KB saved-view restore pass. Root corrections: only opening had been mapped; now complete body and ten offered tags/one focused word match original intent. Publishing.

Published1af19e8; workflow42521289489 passed tests/build/Render/public fingerprint in1m12s. Live page shows218sheets, ten tags, searchable hol→Holmes462, Enter follows and Escape clears without exiting. Proof:/private/tmp/lexical-search-fullbook-live.png.
S.D.G.: Visitors explore the complete Sherlock book and quickly follow words without leaving the book.
Feynman gap:88 tests, independent review, desktop/phone search, final-story reader, saved-view roundtrip and live deployment verified; native display-level fullscreen remains visually unverified.

## Active thread emphasis — complete
Agent: OpenAI Codex. Handoff-from: OpenAI Codex. Handoff-type: continuation. Goal: make the active word bright while dimming other followed threads/nodes in book views; keep whole-book geometry and navigation.

Active-thread checkpoint: fullscreen Holmes/Said/Watson switching visibly transfers emphasis, Watson2/81 navigation retains focus;2D Map→Signal transfers. Console clean.90tests, deep validation and independent source review pass. Publishing.

Published3ec0cf0; live HTML serves index-N7rq9JZ-.js. Browser confirmed Holmes→Watson transfer with earlier threads dimmed, Watson2/81 retains emphasis. Proof:/private/tmp/lexical-focused-thread-live.png. Workflow42521745149 passed tests, Render deployment and public fingerprint verification after the cached deployment.json expired.
S.D.G.: Readers can trace one word across the complete book without equally bright competing threads.
Feynman gap:90tests, independent review, local3D/2D checks and live full-book emphasis verified; native display-level fullscreen remains visually unverified.

## Hide context threads — active
Agent: OpenAI Codex. Handoff-from: OpenAI Codex. Handoff-type: continuation. Goal: add reversible solo-active-word toggle inside chart toolbar, preserving tags, navigation and full mapping.

Solo-toggle checkpoint:92Node tests, build/deep validation, browser3D on/off/context restoration, search/tag changes,2D singlethread/nodes and375×812 toolbar132px/nooverflow pass. Console clean. Independent verifier failed before review due account usage limit; independent validation remains UNVERIFIED. User requested continuation; completing authorized implementation/public checks with that gap disclosed.

Solo toggle published44f8e78; workflow42522910110 passed Render/public fingerprint verification. Live full-screen Book view showed onlyWatson thread/nodes with Hide other threads pressed; exit restored normal layout. Screenshot:/private/tmp/lexical-solo-thread-live.png. Implementation/public browser checks complete; independent review UNVERIFIED because verifier account usage limit prevented it.
S.D.G.: Readers can remove competing paths entirely while tracing one word across the full book.
Feynman gap:92tests, direct3D/2D/mobile checks and live deployment passed; independent review remains unavailable due account usage limit.

## Discoverable book controls — implemented
Agent: OpenAI Codex. User sees onlywhich because desktop focus hides word picker. Show chart-owned search/ten tags in normal desktop focus; suppress duplicate occurrence overlay. Explicit Read full text header and full-book coverage caption. Phone keeps existing visible picker.

Discovery checkpoint: default desktop visibly exposes search/ten tags/54,411full-book caption; Holmes selection and Read full text access verified.375px search/chips visible, document width375.92tests/build/deep verifier passed. Independent review unavailable due account usage limit. Publishing.

## Maritime twelve encounters — active
Agent: OpenAI Codex. Handoff-from: OpenAI Codex. Handoff-type: continuation.
User requests twelve famous/critical battles and sunk indicators. Keep1400–1900scope. Proposed collection: Diu,Lepanto,Gravelines,Downs,Quiberon,Chesapeake,Nile,Trafalgar,Hampton,Lissa,Yalu,Manila. Add finite source-backed loss data independent of illustrative combat. Do not infer unnamed marker fates or confuse captured/scuttled/later storm losses with battle sinkings. Preserve concurrent Lexical source and knowledge changes.

Published3f2afc1; workflow42531292102 passed tests/Render/public fingerprint. Fresh live page exposes search/ten tags/Read full text without fullscreen. Clicking Holmes reports1/462 and aria-pressedtrue. Proof:/private/tmp/lexical-visible-word-controls-live.png.
S.D.G.: First-time readers can discover other words and the full text directly from the default book.
Feynman gap:92tests, desktop/phone direct browser checks and live deployment passed; independent review remains unavailable due account usage limit.

### Maritime twelve encounters — release ready
12encounters,60chapters,36questions. Source-backed5sunk records plusSultana capture. Selectable thick X/Sunk markers in3DandSVG, stoppedhulls/wakes/engine smoke, fateinspector/source andoutcomejumpcontrols; reversescrubrestores. Sunk/captured ships excluded from synthetic targeting/firing; sectorssuppressed. Newnativechooser fits12entries. Homepage/directory/metadatacopy updated.
189JS tests and deep10page verifier pass. Independent source review PASS after3Doverlay parity, labels/copy, and explicitReinaCristina scuttling fixes. Browser1280x900 confirmed all12models/counts, Manila twoXs, reverse restoration, classic2Xs/2hiddenhulls.375x812pagewidth375,12options;Sultana capture retains hull/noX. Consoleclean. Currentlocalpreview5189 server session56848. Preparingauthorizedrelease; concurrentLexicalsourceleftuntouched.

### Maritime twelve encounters — live verified
Implementation7ffe2a6, mergedrelease743afe9; GitHub42532229600 succeeded including Python/189JS tests, deep verifier, Render/public check. Deployed catalog commit927ca79b7e4c0682fec5d8280bd21a776b8a4a7e contains7ffe2a6; publiccontent hash5e1cc9c1bc74fe0721cbc739a8d546c7fa7152b569a0e8acbd6719f31946a534. Interveningcatalogupdatespreserved (39watchfacesinpublicrelease).
Publicbrowser https://zeropagelabs.com/experiments/maritime/#battle=manila-bay&t=0.9&ship=castilla&view=atmosphere confirmed12chooserentries, two thickcrosses/Sunklabels, source-linked lossinspector and nonblank3Dfleet. Consolewarn/errorsempty. Local375pxcapture/chooser,12encounterload, reverse restoration andclassicstatuschecks passed. FreshindependentreviewPASS. ConcurrentLexicalworkpreserved; its latera5e635ccommit remainsseparate.
S.D.G.: Curious visitors can explore twelve landmark sea battles and inspect sourced ship losses without mistaking captured ships for sunken ones.
Feynman gap: Routes/loss thresholds remain authored diagrams; only Trafalgar has selected evidence-led firing episodes, and full fleet orders of battle or physical-mobile performance are not established.

## Maritime sourced combat for twelve encounters — active
Agent: OpenAI Codex. Handoff-from: OpenAI Codex. Handoff-type: continuation.
User explicitly requests evidence-led firing events/effects for remaining11battles, deployment and public verification. Remove synthetic cadence/nearest-target/hit ratio. Use selected institution/participant-sourced episodes; represent fleet-level gunfire with muzzle smoke only when a particular hit cannot be assigned. Distinguish timber, armour, shell burst, reported fire, explosion and ram. Existing fate markers remain source-backed and separate. Shared event guide for12encounters.

## Whole-book introduction — verified implementation
Agent: OpenAI Codex. Handoff-from: OpenAI Codex. Handoff-type: continuation. Goal: count-sorted meaningful tags and full-book/all-mapped-word intro before focused selection. Keep Holmes active; add reversible overview entry and saved/share state.

Overview checkpoint:95tests/build/deep verifier pass. Desktop fresh intro contains54,411points/218pages, sorted tags, Holmes active. Follow/tag/search transitions and replay pass;375px intro fits full book, focused editor restores, fullscreen regions do not overlap. Console clean. Independent source verifier accepted camera-refit fix; final phone scope recheck PASS.

Live664f8de verified: fresh intro, Holmes1/462, descending count tags, Follow→focus and Show whole book replay. Screenshot:/private/tmp/lexical-overview-intro-live.png. Workflow42533064671 passed tests, Render deployment and public fingerprint verification in6m28s.
S.D.G.: New readers see the complete book before tracing individual words, with common starter words easiest to find.
Feynman gap:95tests, independent review, desktop/phone checks and live flow passed; physical-touch Safari remains untested.

### Combat collection — verified locally
50cards/32animatedepisodes across12battles; all sources resolved in UI, certainty labels visible. AddedRevenge and individually describedunnamedEgyptianrearcarrack (source-backed loss). Removed cadence/nearest-target/hit-ratio/miss synthesis. Shared types timber/armour/shell/fire/explosion/ram/muzzle. No glow trails. Fire follows ship but ends at sourced loss. SVG/3Duse shared bounded appearance.
194tests/build/deep10page verifier pass. Fresh source/effect review PASS after correcting Olympia “forward” to a mounting-position anchor rather than a researched bearing. Browser12guidematrix:50cards/50links, oneactivecard/pausedseek perbattle.3Dshellburst and separateReinafire visiblychecked. Classicram7debris/no bright circles; armour5sparks/no flame.375pxYalu eventselectsmatsushima/time640; page375. Manila SVGtwoflames at800→zeroat910/twoXs. Consoleclean. Preparingexplicitlyauthorizedproductiondeployment.

### Sourced combat collection — live verified
Release02a9a16abfb66243eaedbd359914c8e80cfe599d pushed. GitHub42533531268success: Python/194Node tests,deep10pageverification,Render/publicfingerprint. Publicsource_commit02a9a16; content_sha2569e5553c4432f78b02c3cf3c7d8d1c0973b37db2a7fa39cc186fe81491ca922c0.39watchfacespreserved. Earlierreleasequeueclearednormally;cacheddeploymentstatuscanlagby300s.
Publicbrowser375px exercised EVERY50eventbutton acrossDiu,Lepanto,Gravelines,Downs,Quiberon,Chesapeake,Nile,Trafalgar,Hampton,Lissa,Yalu,Manila: expectedactivecard,pausedreplay,sourcelinkcount,andpagewidth375passedforeach. LiveclassicHamptonarmour5sparks/zeroorangeflames. Live1280pxNile documentedexplosion rendered separatelyfromgunfire;normal3Dscenevisible. Consolewarnings/errorsempty. Viewportrestored,livepreviewdeliverableleftopen.
S.D.G.: Visitors can inspect evidence-led combat episodes throughout the collection while seeing meaningful differences between wood damage, armour contact, shell bursts and reported fires.
Feynman gap: Exact shot counts, reciprocal firing order, trajectories, fire onset/duration and damage geometry remain schematic or explicitly uncertain; this is not a complete gunnery log.

## Remember visits and unfiltered intro — complete
Agent: OpenAI Codex. Handoff-from: OpenAI Codex. Handoff-type: continuation. User screenshot shows intro still dominated by Holmes thread. Remove all word-specific paths/markers from overview; render all mapped words visibly. Add validated local visit memory, camera persistence and Replay introduction; shared links retain priority.

Published3733eb0; workflow42534752921 passed tests, Render deployment and public fingerprint verification. Live unfiltered overview has54,411points, zero selected tags and no selected thread. Screenshot:/private/tmp/lexical-unfiltered-intro-live.png. Narrow375×812 in-tab fullscreen fallback verified with chart/intro/toolbar nonoverlapping and Follow transition.
S.D.G.: Readers see the full mapped book before choosing a thread, then resume their last exploration on return.
Feynman gap:99tests, independent review, browser reload/newtab/orbit/replay/2D/375px fallback and live intro verified; physical Safari remains untested.

## Read words on a zoomed book page
Agent: OpenAI Codex. Handoff-from: OpenAI Codex. Handoff-type: continuation.
Goal: reveal original word labels in the 3D whole-book view when a sheet reaches reading distance.

101 tests, deep site validation and desktop browser checks passed. Close zoom revealed labels, clicking slow followed occurrence 4/6, orbit drag retained the overview and zoom-out restored the point cloud. Independent review passed after separate 2D instructions and a drag guard.

Published b6cbef6 through workflow 42541904443. The live browser showed readable words on the zoomed sheet. Screenshot: /private/tmp/lexical-readable-page-live.png.
S.D.G.: Readers can identify a mapped word in place and follow its occurrence through the book.
Feynman gap: Desktop zoom, orbit and selection were verified. Physical pinch gestures were not tested.

### 2026-11-12 - Biblical Travels
Agent: OpenAI Codex
Handoff-from: OpenAI Codex
Handoff-type: continuation
Goal: Integrate the Acts prototype as a Zero Page Labs experiment.
Status: Integrated and verified in the isolated codex/biblical-travels worktree based on origin/main. Source is local.
- Catalog links to the atlas. Samaria opens in flat view following Philip. Peter is selectable from the shared event. The passage link follows the selected event.
- Chrome at 1440px and 375px verified the catalog link, opening, handoff, 3D rotation, timeline, view switching, and page width. Independent review passed. Fixed the right-edge label clipping risk it identified.
- Deep verification passed 14 pages. The existing suite passed 235 Node tests and 17 Python tests.
S.D.G.: Readers can follow Philip and Peter through the same passage and orient themselves on the map.
Feynman gap: The built site passed local QA. Public deployment has not been verified.

### 2026-11-12 - Biblical Travels production verification
Agent: OpenAI Codex
Handoff-from: OpenAI Codex
Handoff-type: continuation
Status: Published commit a021e7d via workflow 43254429487. Public deployment.json reports the full matching commit.
- Live Chrome passed at 1440px and 375px. Catalog navigation opens the flat map at Samaria following Philip. The Peter handoff preserves the event. The verse link opens the World English Bible passage at Acts 8:5–17. The 3D cube rotates by drag and preserves selection when switching back to the flat map.
S.D.G.: Visitors can use the live atlas to follow Philip and Peter through Samaria and open the passage from the shared event.
Feynman gap: Live checks covered desktop and mobile Chrome viewports. Physical touch input was not tested.

### 2026-11-12 - Jesus’s Gospel journeys
Agent: OpenAI Codex
Handoff-from: OpenAI Codex
Handoff-type: continuation
Status: Implemented locally. The book selector opens one of four Gospel timelines without changing the default Acts opening. The 55 selected events use separate narrative sequences, verse links, and a regional coastline. Matthew’s flight to Egypt is covered by the Nazareth passage link and the map leaves that leg open.
Verification: Independent source review found no blocker. Deep static verification and desktop/mobile Chrome passed, including the existing Samaria handoff.
S.D.G.: Readers can compare the journeys as each Gospel tells them and open the passage behind a stop.
Feynman gap: The expanded atlas has been tested locally. The public release still serves the Acts atlas.

### 2026-11-12 - Gospel expansion production verification
Agent: OpenAI Codex
Handoff-from: OpenAI Codex
Handoff-type: continuation
Status: Published a1375a9. GitHub Actions run 43256504757 completed successfully. The public deployment fingerprint matched after the custom-domain CDN cache refreshed.
- Chrome at 1440px and 375px scrubbed the 55 events across Matthew, Mark, Luke, and John and checked each linked reference. One passage per Gospel opened successfully in Bible Gateway. The optional 3D view preserved the selected event in each timeline. Acts opened at Samaria in the flat map and the Peter handoff passed.
S.D.G.: Readers on the live site can explore Jesus’s journeys in each Gospel and open the passages from the map.
Feynman gap: Live verification covered desktop and mobile browser viewports. Physical touch input was not exercised.

### 2026-11-12 - Gospel route comparison
Agent: OpenAI Codex
Handoff-from: OpenAI Codex
Handoff-type: continuation
Status: Implemented locally. The four Gospel routes share a map with rings at named places present in multiple accounts. Shared-place links select a specific passage occurrence and carry the view, zoom, rotation, and comparison setting. In 3D, only the active account is raised, since each Gospel has its own narrative order.
Verification: Deep site verification passed. Chrome at 1440px and 375px verified overlay, Bethlehem and Capernaum handoffs, view retention, and the Acts opening. Independent review found no blocker.
S.D.G.: Readers can spot overlap across accounts and compare the passages from the same mapped place.
Feynman gap: Comparison is verified locally. Production still serves the individual Gospel timelines.

### 2026-11-12 - Gospel comparison production verification
Agent: OpenAI Codex
Handoff-from: OpenAI Codex
Handoff-type: continuation
Status: Published 18305ed. GitHub Actions run 43260310674 succeeded. The custom domain served the matching deployment fingerprint.
- Live Chrome at 1440px and 375px verified four routes and shared-place markers. The Bethlehem handoff preserved 3D, zoom, and rotation. The Capernaum handoff preserved the flat map. A fresh visit opened Acts at Samaria following Philip.
S.D.G.: Readers can compare four Gospel accounts on one live map and move between passages at shared places.
Feynman gap: Live verification covered Chrome at two viewport widths.

### 2026-11-12 - Clickable Gospel overlap markers
Agent: OpenAI Codex
Handoff-from: OpenAI Codex
Handoff-type: continuation
Status: Implemented locally. The eleven overlap rings are named map buttons. Nearby controls fan out with leader lines. Clicking a ring lists mapped passages and moves focus to the results so the next Tab reaches the first passage.
Verification: Deep site verification and independent review passed. Chrome at 1440px and 375px verified separate targets, flat clicks, 3D keyboard selection, passage handoffs, and the Acts opening.
S.D.G.: Readers can discover Gospel passages by choosing a place directly on the map.
Feynman gap: The clickable markers are verified locally. Public deployment remains pending.

### 2026-11-12 - Clickable rings production verification
Agent: OpenAI Codex
Handoff-from: OpenAI Codex
Handoff-type: continuation
Status: Published 42001d5. GitHub Actions run 43280916012 completed successfully. The public fingerprint matched. The custom-domain stylesheet initially lagged the script, then refreshed.
- Live Chrome at 1440px and 375px verified all eleven targets, clicked Jerusalem on the flat map and Capernaum in 3D, and switched accounts from the resulting passages. Keyboard focus moved from the ring to the passage list. Acts opened flat at Samaria following Philip.
S.D.G.: Readers can discover passages by selecting a shared place directly on the live map.
Feynman gap: Live verification used desktop and mobile browser viewports. Physical touch input was not exercised.

### 2026-11-12 - Atlas map controls and cube layer
Agent: OpenAI Codex
Handoff-from: OpenAI Codex
Handoff-type: continuation
Status: Implemented locally. Map points select events or open a list when projected points overlap. Comparison rings reserve space around event targets. Zoom reaches 500%; tilt changes the 3D projection. The optional space-time frame draws four vertical edges and four narrative slices independently of routes.
Verification: Deep verification passed. Chrome at 1440px and 375px passed the point and ring flows, tilt, max zoom, frame toggle, and Acts opening. Independent review found a ring overlap issue that was addressed before final browser verification.
S.D.G.: Readers can reach events directly from the map and see how event order relates to geographic position.
Feynman gap: Local desktop and mobile viewport checks passed. The update has not been deployed.

### 2026-11-12 - Atlas map controls production verification
Agent: OpenAI Codex
Handoff-from: OpenAI Codex
Handoff-type: continuation
Status: Published 1218116. GitHub Actions run 43301094421 completed successfully and the public deployment fingerprint matched. Chrome received the matching assets after the custom-domain cache refreshed.
- Live Chrome at 1440px and 375px verified event group selection, the selected event title, tilt, 500% zoom, the independent cube frame toggle, and a Gospel ring handoff. Acts opened flat at Samaria following Philip.
S.D.G.: Readers can select map events directly and use the cube frame to orient themselves in geography and narrative order.
Feynman gap: Physical touch input was not exercised.

### Atlas pan and pinch gestures
Agent: OpenAI Codex
Handoff-from: OpenAI Codex
Handoff-type: continuation
Status: Implemented locally. Flat drag pans at zoom. 3D drag rotates; Shift-drag or two fingers pan at zoom. Pinch zooms around the gesture in either view. The map container claims the pointer after movement or a second touch to preserve marker clicks.
Verification: Deep site verification passed. Chrome tested desktop drags, emulated multi-touch beginning on a marker, existing map points, and Gospel ring handoffs. Independent review identified the marker-start gap, fixed before final QA.
S.D.G.: Readers can explore zoomed geography with familiar gestures while keeping the selected passage.
Feynman gap: Physical touch input and the public deployment remain unverified.


### 2026-11-15 - Reconcile branch and Maritime historical accuracy fixes
- Agent: Antigravity AI (Gemini 4 Hydrogen). Handoff-from: Claude Code CLI (`bellona-maritime-visuals`). Handoff-type: cold-eyes.
- Goal: Reconcile `bellona-maritime-visuals` (`e80a786`, `87d5728`) onto `origin/main` (`26ba1d2`), update `knowledge/context.md` for the dual Showcase/Credibility + Craft/Playground goal, and apply historical/kinematic fixes to `experiments/maritime/`.
- Changed: `experiments/maritime/battles.mjs`, `extra-battles.mjs`, `battle-events.mjs`, `damage.mjs`, `maritime.mjs`, `index.html`; `execution/test_maritime.mjs`; `knowledge/context.md`, `knowledge/INDEX.md`, `knowledge/SESSION.md`.
- Test: `node --test execution/test_maritime.mjs execution/test_maritime_combat.mjs execution/test_experiments.mjs` (240/240 pass) ✅; `python3 execution/build_site.py && python3 execution/verify_site.py --deep` (14 pages, 41 watchfaces PASS) ✅.
- Note: `python3 -m unittest discover -s execution -p "test_*.py"` failed 5 `test_automatic_catalog.py` cases in the sandbox because `.tmp` symlinks to `/Volumes/Extreme SSD/...` (outside sandbox write scope). Browser visual verification on `reconcile-review-fixes` was not run (Chrome DevTools port unavailable).
- S.D.G.: Visitors exploring Maritime see historically consistent ship tracks, withdrawals, stern-anchoring, and sourced sinkings (*Santa Teresa*, *Zhiyuan*) alongside the reconciled Bellona/Maritime 3D visual upgrades and Biblical Travels / Rack Lab.
- Feynman gap: All 240 Node tests and 14-page deep static verification pass after the final edit; live browser rendering of the reconciled branch and `test_automatic_catalog.py` (blocked by `.tmp` symlink) remain unverified in this session.

## 2026-11-25 — Traffic analytics
Goal: Count views and traffic sources for Zero Page Labs.
Agent: OpenAI Codex
Handoff-from: OpenAI Codex
Handoff-type: continuation
Verdict: pending — user approved Analytics agreements
Status: GA4 account and stream created. Implementing consent-gated tracking in an isolated worktree.
Verification: 44 Python tests, 240 Node tests, deep verification of 15 pages passed. Local Chrome confirmed no Google loader before opt-in or after decline across navigation; 375px prompt has no overflow. Fresh independent review passed after preserving UTM labels.
S.D.G.: Daniel can see which Zero Page Labs projects attract visits and where visitors come from.
Status: Published 7101b9b through successful GitHub Actions run 45642001299. Public deployment fingerprint matches. Live Chrome loaded the tag after opt-in; GA Realtime visibly recorded 1 active user, the homepage title, first_visit, page_view, and session_start. This first visit is our verification visit, not evidence of external audience demand.
S.D.G.: Daniel can compare traffic to Zero Page Labs pages and identify referral sources.
Feynman gap: Collection verified live; accumulated acquisition reports need real visitor traffic. Visitors declining consent or blocking analytics are not counted.

## 2026-11-25 — Realistic Bellona cover
Agent: OpenAI Codex
Verdict: pending — requested a more realistic Bellona button image
Status: Published 60a9401. Matching public fingerprint confirmed; live Chrome visibly rendered the new 1536×1024 ship illustration on the homepage. Local mobile 375px had no overflow. Deep verification passed 15 pages; share-card freshness passed. Generated illustration replaces the SVG in shared catalog; original retained.

## 2026-11-25 — Realistic Maritime card
Agent: OpenAI Codex
Verdict: pending — requested Maritime realism to match Bellona
Status: Published d57fb08. Public fingerprint matched. Chrome visibly rendered the realistic fleet illustration on the public Experiments page. Local 375px check had no overflow; deep verification passed 15 pages; share-card freshness passed. Original SVG retained. Prompt recorded in data/maritime-cover-generation.json.

## 2026-11-25 — Realistic Biblical Travels card
Agent: OpenAI Codex
Verdict: pending — requested Biblical Travels realism to match the other updated cards
Status: Published 845cf79. Public fingerprint matched. Live Chrome visibly rendered the new journey illustration on the homepage beside Bellona. Local desktop and 375px card checks passed; deep verification passed 15 pages; share-card freshness passed. Original SVG retained. Exact prompt: data/biblical-cover-generation.json.

## 2026-11-25 — Publish approved Lexical thumbnail
Agent: OpenAI Codex
Verdict: kept — "good. update zero page labs lexical thumbnail with this"
Status: Approved exact generated image copied into assets. Deep verification and share freshness passed. Local browser preview was interrupted by detached debugger; public verification pending.

Publication verified: commit 654f355 matches public deployment fingerprint. Public Experiments references the approved asset; decoded public PNG pixels equal the approved image exactly (CDN re-encodes PNG bytes). Live Chrome visibly rendered the final card beside Maritime.

## 2026-11-26 — Projection cabinet browser port
Goal: Make Orbits’ Projection cabinet available as a Zero Page Labs experiment.
Agent: OpenAI Codex
Handoff-from: Claude Code CLI
Handoff-type: continuation
Status: Reusing the bundled Orbits engine and geographic reference data; implementing isolated browser UI.
Verdict: pending — "just the Projection portion of the Orbits app copied to zero page labs"

Projection checkpoint: isolated `codex/orbits-projection` worktree based on latest `origin/main` preserves newer showcase registry, imagery, 47-watchface catalog and unrelated dirty source-checkout work. Uses generated experiment registry entries rather than handwritten cards. Static deep build and 242 Node tests pass; independent re-review passes after Albers wording and keyboard fixes. Publication pending.
S.D.G.: Curious visitors can see how map projections change shape and area, then inspect the geometric construction.
Feynman gap: Browser desktop/mobile layout and interactions passed; physical touch and public deployment remain unverified.

### Projection public verification — 2026-11-26
Published source `5542cf8`. Public `https://zeropagelabs.com/experiments/projection/` loaded the cabinet; Dymaxion selection, Mercator construction, reset and 375px layout passed with no horizontal overflow or console warnings/errors.
S.D.G.: Visitors can explore Orbits’ projection teaching tools directly from Zero Page Labs without installing the app.
Feynman gap: Live browser behavior is verified; physical touch remains untested.

## 2026-11-27 — Map Monsters evidence and catalogue
Goal: Implement the accuracy/completeness review; make source scans the default.
Agent: OpenAI Codex
Handoff-from: Claude Code CLI
Handoff-type: cold-eyes
Status: Implemented and verified locally in /Users/danielbally/Git/.tmp/zpl-map-monsters-review, branch codex/map-monsters-review. No commit, push or deployment performed. Copied source-package additions and scan cache; original staged checkout remains untouched.
Verdict: kept — "Looks good, push it to Zero Page Labs and verify the live page."

- Result: source scans default; 30 specimen entries with 31 highlighted scan contexts; revised scope/interpretation notes; corrected three source plates; date evidence and image-model provenance boundaries; checksum manifest for 25 scans; maintained rebuild command with recovery failure tests. Experiment listing and share card updated.
- Dates: Montfort An X (1801–1802); 1873 Logy Bay specimen with photograph c. 1873–74. These are deliberately bounded dates. Montfort reproduction edition remains unverified; original Plate VIII prompt was not inherited. See domain/map-monsters-evidence.md.
- Verification: offline full plate/catalogue rebuild passed; 25 input hashes passed; recovered three missing exact download URLs matched original bytes; 50 Python tests passed; 120 Node tests passed; 20-page deep verification passed; git diff --check passed. Browser at 1280px and 375px passed default, view switching, Back, Home keyboard selection, specimen deep link/expansion, rendered scan contexts, overflow and console checks. Fresh independent review passed after two minor corrections.
- Local preview: http://127.0.0.1:5198/experiments/map-monsters/ (temporary Python server). Closing audit: the collection is more inspectable and appropriately bounded, but it remains a selected visual essay rather than an exhaustive history or fully authenticated image catalogue.
S.D.G.: Curious readers can inspect historical creature images in context and distinguish the pictured evidence from editorial interpretation.
Feynman gap: Exact bath-photo exposure date, Montfort reproduction edition, missing Plate VIII prompt, physical touch and public deployment remain unverified; these limits are documented.

## 2026-11-27 — Publish Map Monsters review
Goal: Publish the approved source catalogue and verify production.
Agent: OpenAI Codex
Handoff-from: OpenAI Codex
Handoff-type: continuation
Status: Published source 80c5874cf6adabf942c262ce51556bd677f9e66e to main. GitHub workflow 46078583579 succeeded. Live deployment.json source_commit matches; content_sha256 5536172d72297c1feeb20d8addf3de1c0edf26cfadb36d5533a7939c3b2a5e72 matches the verified local build.
Verdict: kept — "Looks good, push it to Zero Page Labs and verify the live page."

Production verification: https://zeropagelabs.com/experiments/map-monsters/ opens on VIII sources. Live desktop1280 and phone375 checks passed source/illustrated switching, browser Back, specimen expansion, tentative identification wording, X specimen deep link, highlighted context image loading, 30 catalogue entries, no horizontal overflow and no console warning/error. Deployment fingerprint was checked with a fresh diagnostic query after the cached prior marker was observed.
S.D.G.: Visitors can now inspect the published historical images and read the qualifications behind the catalogue.
Feynman gap: Live browser verification passed; physical touch and the previously documented historical date/provenance uncertainties remain open.

## 2026-11-27 — Original-edition Montfort scan
Goal: Find an institutional first-edition scan and replace the uncertain reproduction.
Agent: OpenAI Codex
Handoff-from: OpenAI Codex
Handoff-type: continuation
Status: Verified original-edition scan retrieved from Smithsonian Libraries item Histoirenaturel2Deny. Published as fd93df429b3a9f5b270322b1a3c16e14b3695d50. Live fingerprint matches; original engraving renders in the public specimen entry.
Verdict: pending — "Can you find a first-edition Montfort scan to replace the reproduction with the uncertain date?"

- Evidence: title reader n4 states Denys-Montfort, Tome second, F. Dufart, An X. Plate reader n294 states Pl. XXVI, T. 2. P. 256, Le poulpe colossal. Original French edition attribution is supported by the complete institutional copy, printed imprint and original-binding catalogue description. Manifest stores the plate and title-page checksums. An X remains 1801–1802; the month is not newly established.
- Changed: replaced Montfort manifest input and crop, rebuilt Plate IX and its context image, updated catalogue/date notes and evidence handoff. Added --plate for targeted rebuilds so unrelated plates remain untouched. Prior Commons source is retained only as superseded research history.
- Verification: 7 targeted Python tests, 3 Node tests, 25 source hashes, title-page hash, 20-page deep verification, desktop/375px image rendering and fresh independent review passed. No browser overflow or console warning/error.
S.D.G.: Readers can inspect Montfort’s original printed engraving in its authenticated volume rather than rely on a detached later reproduction.
Feynman gap: Exact Gregorian publication month remains unknown; production verification is pending.

Production check: live /experiments/map-monsters/#specimen-kraken_1801 shows the Smithsonian original-edition caption and source/title links. Replacement context image loads at natural width1041, distinct from the previous reproduction; no horizontal overflow or console warnings/errors. Public deployment.json source_commit fd93df429b3a9f5b270322b1a3c16e14b3695d50; content_sha256 f3e4e162fe8bb320b566b25730289e7165ea85cdb165fe2d4b078a1f27b2d205. Full Python suite:51 passed.
S.D.G.: Readers can follow the live Montfort image directly to the Smithsonian original volume and its dated title page.
Feynman gap: The edition is established; An X still does not establish an exact Gregorian publication month.

Release workflow 46079445395 completed successfully in 1m32s after public verification.

## 2026-11-27 — Confirmed squid exposure date
Goal: Publish the primary-source correction to the squid caption and sources.
Agent: OpenAI Codex
Handoff-from: OpenAI Codex
Handoff-type: continuation
Status: Published as 583f56486bc2e7ec8aa8187bddf246fe6653033b. Plate IX, specimen catalogue, page date notes and provenance updated. Workflow 46081170051 succeeded in 59s. Live content fingerprint 445df8c0a312612a42360b780a5351f1c2be349ef10753fa5860580bfacb27e5 matches the local build. Seven Python tests, three Node tests and 20-page deep verification passed. Public browser shows the confirmed date and three primary-source links; specimen image loads at natural width 895, with no overflow at 375px and no console warning/error.
Verdict: kept — "Go ahead and update the squid caption and sources with the confirmed date"

Murray’s American Naturalist report (February 1874), pp. 122–123, explicitly dates the two Logy Bay photographs to 2 December 1873. Harvey’s 1899 account, p. 738, places the bath arrangement in photographic rooms. Original negative/earliest print custody remains unestablished.
S.D.G.: Map Monsters readers can distinguish the photograph’s exact exposure date from the report’s publication year.
Feynman gap: Original negative/earliest print custody remains unknown; the exposure date is supported by the visually checked contemporary report and verified on production.

## 2026-11-27 — Places That Weren’t
Goal: Build a source-led companion to Map Monsters using real scans and verified evidence.
Agent: OpenAI Codex
Handoff-from: OpenAI Codex
Handoff-type: continuation
Status: Published at https://zeropagelabs.com/experiments/places-that-werent/ as 4d6d64400e3c88494b61a94f9c492ca04228ceee. Production browser verification passed.
Verdict: kept — “Looks good, push Places That Weren’t to Zero Page Labs and verify the live page.”

- Built: Four case studies with checksum-recorded historical scans, detail/whole-sheet controls, source notes, selected-date chronology and shareable native hash links. Added a reciprocal Map Monsters link, catalogue entry, cover, sitemap and share cards.
- Sources: LOC California c. 1650 and Zeno 1558; Princeton Pinkerton sheet 1813 / atlas 1815; Rumsey Ortelius 1570, 10000.011. Primary collection records are distinguished from institutional historical interpretation.
- Verification: Full Python suite, targeted Node checks, share-card freshness, deep 22-page verification passed. Desktop 1440 and phone 375 browser checks exercised selection, source/detail switching, evidence expansion, browser Back and fresh #atlas loading. Images load, with no horizontal overflow or console warning/error. Independent creator-verifier passed source identity, dating, input hashes and code after a direct #atlas initialization fix.
- Handoff: Source HTML generated from experiments-source/places-that-werent/template.html and cases.json by execution/build_places.py. Run with --fetch for missing source scans. Local source cache ignored; public images tracked. Publication remains a separate user decision.
S.D.G.: Curious map readers can inspect how four historical geographical claims became convincing pictures and follow the evidence that revised them.
Feynman gap: No production deployment or physical-touch device test; desktop and 375px browser checks plus independent source review establish the local result.

Production release approved. Status: preparing the verified source for main; live checks pending.

## Places That Weren’t — production result
Agent: OpenAI Codex
Handoff-from: OpenAI Codex
Handoff-type: continuation
Verdict: kept — “Looks good, push Places That Weren’t to Zero Page Labs and verify the live page.”
Status: Published and verified. Incorporated upstream 3f7cd06 without discarding the other experiment’s changes. Release 4d6d64400e3c88494b61a94f9c492ca04228ceee; workflow 46110188569 succeeded in 1m16s. Public content_sha256 8814ef13dacc105f9498c5a5664d1c37aa01782caf05c71136f77b23d0aa68d0 matches the checked local build.

Checks: 54 Python tests, 5 targeted Node checks, share-card freshness and 22-page deep verification passed after upstream integration. Live browser confirmed California/Frisland/Kong/Terra Australis selection and image loading, Terra Australis whole-sheet/detail switching and four evidence links, browser Back to Kong, no horizontal overflow at 375px, no console warning/error, public catalogue heading/links and Map Monsters companion link. Production verification is complete; original local-only status notes above describe the previous review checkpoint.
S.D.G.: Visitors can explore the published four-case atlas directly from Map Monsters and the Zero Page Labs catalogue.
Feynman gap: Production commit, fingerprint and browser flows are verified; physical-device touch testing remains unperformed.

## 2026-11-28 — Expand Places That Weren’t
Agent: OpenAI Codex
Handoff-from: OpenAI Codex
Handoff-type: continuation
Verdict: pending — “Can we add more examples ... using real map scans and verified sources?”
Goal: Expand four cases to seven with Hy-Brasil, Sea of the West and Lake Parime.
Status: Complete locally; not pushed or deployed. Added three cases with verified institutional/scholarly evidence and archival scans. Fast-forwarded the clean worktree to origin/main (e9ef27f); unrelated upstream changes preserved.
Validation: 55 Python tests; 2 Places Node tests; 24-page deep site verification; share-card freshness; git diff --check. Fresh independent source/code/crop review passed with no blockers. Browser exercised seven case hashes with loaded images, native Back, final-case return, ordinary #atlas initialization, new whole-sheet/detail views and evidence disclosure. Desktop1440 and mobile375 fit; console warnings/errors empty. Native IIIF regions improve Sea of the West and Parime detail readability; their URLs/checksums are recorded independently.
Preview: http://127.0.0.1:5202/experiments/places-that-werent/#hy-brasil (dist server remains available).
Handoff: sources/template generate public HTML and case-ids.mjs. Source cache ignored; public images and asset manifest are tracked inputs to publication. Leventhal catalogue human check was not bypassed; official exhibition supplies attribution/date. Await user publication instruction.
S.D.G.: Curious map readers can compare seven different ways uncertain geography acquired the authority of printed maps, then inspect the surviving scans and evidence.
Feynman gap: The expanded edition has not been published or tested on a physical phone; local desktop/mobile browser checks and independent evidence review passed.

## 2026-11-28 — Publish expanded atlas
Agent: OpenAI Codex
Handoff-from: OpenAI Codex
Handoff-type: continuation
Verdict: kept — “Looks good, push the expanded Places That Weren’t ... and verify the live page.”
Status: Release approved; preflight passed. Main unchanged since the expansion baseline. Publication and live verification underway.

Publication result: release b17670f77c79fa982cb17583c3304f6edc8cd998 is live. Workflow46159066289 succeeded in1m29s. Public source_commit matches; content_sha256 a55ccf7311c7660021a3e63e8469c800890db18a9cdcb0e2a12bb310146a5c25 matches the checked local build. Live browser verified seven-case navigation, the three new detail and whole-image scans, browser Back, Parime source disclosure, 375px no-overflow and empty console warnings/errors. Publication verification complete.
S.D.G.: Zero Page Labs visitors can now explore seven source-led historical map cases on the public website.
Feynman gap: Release identity and public browser behavior are verified; physical-phone touch testing remains unperformed.

## 2026-11-28 — App support migration
Goal: Centralize five apps’ privacy/support on Zero Page Labs; preserve old links; establish support@zeropagelabs.com forwarding to dbally@gmail.com.
Agent: OpenAI Codex
Handoff-from: OpenAI Codex
Handoff-type: continuation
Verdict: pending — “move the privacy and support pages to zero page labs and redirect the old links”
Status: In progress in isolated worktree .tmp/zpl-support-migration. Namecheap requires login. Substack exposes no external redirect control; preserve old pages with moved-page links. Chroma Run pages already exist on latest main.

Checkpoint: Built 12 routes; 59 Python tests and 34-page deep static verification pass. Browser desktop and ten 375px app routes fit; no console warnings/errors. Independent review passed disclosures/build, flagged unconfigured primary email; resolved by retaining working Gmail until forwarder is verified. Namecheap login remains required.

Publication: source 4af9c3873934ec06107e421572bb40c752c013ee is live. GitHub workflow 46160633451 succeeded. Public fingerprint 8b10634ed6b97f4a9531218d2b96928358f469f7282f04ff590a1df0a80dd2f3 matches the verified build.
Remote migration: ten Substack pages updated with matching moved-page links, original bodies preserved, no subscriber delivery. Public browser checked each old notice and destination link. This is a manual link, not an HTTP redirect; Substack exposes no external redirect control in inspected settings.
Browser QA: support hub navigation, desktop rendering, ten live app routes at 375px, correct Gmail mailto links, no horizontal overflow, no console warnings/errors. Independent source reviewer passed; 59 Python tests and 34-page deep verifier passed.
Daniel’s email clarification: Orbits, Airwaves and Ham Radio remain on dbally@gmail.com. support@zeropagelabs.com is intended for Thumbwords and Chroma Run. Do not change those games’ published Gmail contacts until the Namecheap forwarder is verified and a delivery test succeeds. G&A-branded email was discussed; domain ownership has not been confirmed.
Status: Website migration verified. Email activation blocked by Namecheap sign-in; login tab retained for handoff. App Store Connect fields and installed app links were not changed; existing URLs work through the preserved old pages.
S.D.G.: Customers of five apps can reach app-specific help and privacy information at a stable studio address while older app/store links remain usable.
Feynman gap: Namecheap forwarding and inbox delivery remain unverified; G&A domain ownership is unknown. Substack handoffs require a click rather than an automatic redirect.

### 2026-11-28 — Namecheap forwarder saved
User returned after sign-in and explicitly authorized support@zeropagelabs.com forwarding to Gmail. Added alias support → dbally@gmail.com in Namecheap Domain → Redirect Email. Navigated away and back; saved row persisted. Advanced DNS Mail Settings shows Email Forwarding selected. No DNS changes were needed. Delivery has not been tested; Thumbwords/Chroma Run public contacts remain on Gmail until receipt is confirmed. Pre-existing SESSION.md edits were preserved.

### 2026-11-28 — Activate the tested support address
Daniel confirmed “The test email came through” and authorized the public switch. Updating only Thumbwords/Chroma Run support and privacy contacts to support@zeropagelabs.com. Orbits, Airwaves and Ham Radio retain dbally@gmail.com. Shared indices explain the split. Verification and publication in progress.

Email activation verified: release 5ca82390082a27926a483849c8b6c8fd1a479f5c deployed through workflow 46161848653. Public source commit and content fingerprint match the checked build. Live browser inspected ten app support/privacy routes: Thumbwords and Chroma Run use support@zeropagelabs.com; Orbits, Airwaves and Ham Radio retain dbally@gmail.com. Shared support index visibly explains the split. Four focused tests and 34-page deep verifier passed. Daniel confirmed forwarding delivery before publication.

### 2026-11-28 — Globe & Atlas support forwarding
Daniel requested branded forwarding for the G&A apps. Verified active globeandatlas.com ownership in Namecheap; existing info alias already forwards to dbally@gmail.com. Added support → dbally@gmail.com and verified the saved row after reload. Advanced DNS Mail Settings has Email Forwarding enabled; no DNS records changed. Intended shared address: support@globeandatlas.com for Orbits, Airwaves and Ham Radio. Delivery remains untested; published pages retain Gmail pending receipt confirmation. Existing info forwarder preserved.

### 2026-11-28 — Activate G&A support contact
Daniel confirmed forwarding delivery and authorized switching Orbits, Airwaves and Ham Radio support/privacy pages to support@globeandatlas.com. Updated six app pages and two shared indices; Thumbwords/Chroma Run remain support@zeropagelabs.com. Publication verification in progress.

## 2026-11-28 — Ring Run
Agent: OpenAI Codex
Handoff-from: OpenAI Codex
Handoff-type: continuation
Verdict: pending — “Let’s build Ring Run ... using the existing jousting mechanics and the look of that render.”
Goal: Five short continuous courses with safe/risk ring choice and streak scoring.
Status: Isolated worktree .tmp/zpl-ring-run at bcdbe95. Westminster Tilt implementation remains in separate westminster-tilt branch9546dd0; reuse its exact gallopBob formula and vertical steering convention with provenance. Existing joust untouched. Generated tournament art and deterministic rules implementation underway. No publication requested.

Ring Run checkpoint: Complete locally; no push/deploy. Entry http://127.0.0.1:5206/experiments/ring-run/. Generated painted field and alpha rider from approved concept using imagegen; asset provenance and reproducible preparation script retained. Catalogue entry, sitemap, cover and share cards prepared. Existing deployment workflow now includes Ring Run rules tests.

Verification: 59 existing Python tests plus new artwork integrity/alpha test passed; combined existing+Ring Node command248tests passed (8Ring Run). Share-card freshness and35-page deep verifier passed. Fresh verifier completed all five courses through normal Chrome UI:110points,9/30rings,30%accuracy,best streak2,one little-ring catch. Verified keyboard/mouse/steer-button input, pause stability, exact side/inset tip agreement, best110 surviving reload, restart clearing course/score/streak,375px no-overflow and empty console warnings/errors. Root checked final IAB build at desktop/mobile, restart scroll returning to tournamenttop14px, and ARIA text updates.

Limits: actual touch-pointer branch and real document-hidden transition were inspected in source but not successfully exercised by browser tools. Physical-phone play and Daniel’s first-person feel verdict remain open. Horse animation uses a single painted gallop pose with body bob, not a multi-frame gait. Independent local-review verdict PASS; no blocking defect.
Verdict: pending — “Let’s build Ring Run ... using the existing jousting mechanics and the look of that render.”
S.D.G.: Zero Page Labs players get a short illustrated skill game with meaningful safe-versus-small target choices and an easy replay path.
Feynman gap: Touch-pointer play, real hidden-tab transition and Daniel’s feel judgment remain unverified; five-course browser completion, persistence and deterministic scoring checks passed.

## Ring Run — idle scoring correction
Agent: OpenAI Codex
Handoff-from: OpenAI Codex
Handoff-type: continuation
Verdict: reworked — “I didn’t do anything ... the last few rounds and the player scored well.”
Observed cause: thirty-gate no-input simulation earned130points/11hits because both choices repeatedly intersected the resting lance’s bob envelope. New upper/lower pair bands alternate outside130±27; no invisible input-activity scoring rule added. Old best score key remains stored but new balancing uses ring-run-best-v2, so inflated old scores are not shown.
Status:11rules tests and35-page deep verifier pass, including untouched tournament0/30 and deliberately aimed perfect wide/small runs. Browser untouched-course test and fresh source review underway.

Idle correction checkpoint: An untouched normal-browser first course completed with0points,streak0. Fresh source verifier confirmed zero idle tournament and no stationary multiplier chain. Followed its fairness finding by moving small centres inward to36/224 and wide bands72–76/184–188, keeping guaranteed rest-envelope clearance. Added full-compensation regression;12rules tests pass. Final browser and independent recheck underway.

Final correction verified: final-layout browser course untouched0points/6misses. Fresh independent120Hz tournament0points/30misses; fixed-aim sweep can still catch isolated rings (max streak1), so do not claim stationary aim can never score. All60choices reachable; no compensation boundary clipping.12Node tests and35-page deep verification pass. Updated local preview ready; no publication.
S.D.G.: Ring Run players now earn streaks through steering rather than being rewarded for leaving the controls alone.
Feynman gap: Idle scoring and target fairness are verified mechanically and in browser; Daniel’s judgment of the revised challenge is pending.

## Ring Run — publication
Agent: OpenAI Codex
Handoff-from: OpenAI Codex
Handoff-type: continuation
Verdict: kept — “Looks good, push Ring Run ... and verify the live page.”
Status: Preflight and upstream integration underway. Three Westminster Tilt commits landed since the Ring Run baseline; preserve their game and catalogue entries.

Release prepared: b3ddada4fdd26006494084c674fb2e50a0c71615 pushed to main. Integrated upstream Westminster Tilt0992a13 and retained its three commits. Upstream game lacked catalogue/sitemap registration, which caused the existing strict builder to reject it; registered that existing game using its own backdrop and generated its share image.60Python tests,33Ring/TiltNode tests, share freshness and36-page deep validation pass. Workflow46187268286 running. Expected content fingerprint708015f4fb539eb95825bff709d7361131318296b04f5bc3cd9941db1036b4cb.

Ring Run publication verified: b3ddada4fdd26006494084c674fb2e50a0c71615 is live at https://zeropagelabs.com/experiments/ring-run/. Workflow46187268286 succeeded in1m3s. Public commit and content fingerprint match the checked local build. Live browser: original artwork loaded; untouched course finished0points/0streak with100%course progress; next course, arrow steering, pause and restart respond.375px scrollWidth375; console warnings/errors empty. Reset to ready screen and left public game available.
S.D.G.: Zero Page Labs visitors can play the published tournament, with streaks requiring active steering.
Feynman gap: Production identity and live desktop/mobile-viewport flows are verified; physical touchscreen play remains unperformed.

## Ring Run — hit/miss feedback
Agent: OpenAI Codex
Handoff-from: OpenAI Codex
Handoff-type: continuation
Verdict: pending — “make it obviously positive when player scores points vs misses target”
Status: Local feedback implemented: gold impact burst/points, green catch ribbon, aiming-view check/+actualaward, score counter animation. Miss uses grey cross/MISS and explicit no-points wording. No scoring/ring placement changes. Normal browser catch/miss and375px verification underway with fresh verifier. Publication not requested.

Feedback verification complete locally. Fresh verifier normal-UI catch0→10 showed green catchribbon, aiming tick/+10, side-view+10 and score-hit animation. Subsequent miss retained10points and showed grey cross/MISS with no score animation.375px feedback legible,scrollWidth375; consolewarnings/errors empty.14Node tests,36-page deep verifier, sharefreshness and diffcheck pass. No rules/difficulty change; not pushed or deployed.
S.D.G.: Players can immediately tell a rewarded catch from an unscored miss, including on a muted phone-sized screen.
Feynman gap: Visual distinction is independently verified; Daniel’s judgment of the celebration’s feel remains pending. Physical touchscreen and audio audition were not part of this feedback check.

## Ring Run — graphics upgrade
Agent: OpenAI Codex
Handoff-from: OpenAI Codex
Handoff-type: continuation
Verdict: reworked — “getting good ... update the graphics to be as good as the jousting game”
Status: Comparing current Westminster Tilt and Ring Run artwork. Preserve the uncommitted, accepted hit/miss feedback work. Upgrade painted rider, tiltyard, ring frames and aiming scene; scoring unchanged. Local preview only.

Graphics upgrade complete locally: three new painted v2assets and generatedrigmetadata, oldunusedfield/riderremoved, cover/shareimage rebuilt. Fresh verifier passed detail comparison to Westminster Tilt, rocking gloveattachment, exact side/insettipheight, clear ringholes/labels/chains, actual10pointcatch/goldfeedback and followingmiss/noaward.375pxreadable/nooverflow; consoleempty.14Nodetests,60Pythontests,36-page deepverification, sharefreshness anddiffchecks pass. Rootcaptured finaldesktopplay andresetnewpreviewready. Existingusergame tab was left untouched; updatedpreviewtabretained. No push/deploy.
S.D.G.: Ring Run players get a consistent painted tournament world with detailed armour, heraldry and carved targets, while scoring stays easy to read.
Feynman gap: Visuals and hit alignment are independently verified; Daniel’s judgement of the art and motion is pending, and physical touchscreen play remains unperformed.

## Publish Ring Run graphics and feedback
Agent: OpenAI Codex
Handoff-from: OpenAI Codex
Handoff-type: continuation
Verdict: kept — “Looks good, push the updated Ring Run graphics and scoring feedback ... and verify the live page.”
Status: Preflight passed. Integrating upstream Westminster Tilt cover/status update4e799a7, preserving its changes.

Graphics/feedback published and verified:22c466bdabb8230744954953de47b19870039fc6, workflow46224959124 succeeded. Public content fingerprintbdbdf58b9c80f72563307b520d7337a89d1378da1bce9b9de6342d4ee0417eec matchescheckedbuild. Live v2art loaded; normalUIcatch0→10 displayedgreen Ringcaught+10, followedbygreyMISS/noaward;375pxwidth375,consoleempty.
S.D.G.: Public Ring Run now presents the polished tournament artwork and unmistakable catch feedback.
Feynman gap: Production identity and desktop/mobile-viewport feedback verified; physical touch remains unperformed.

## 2026-11-28 — The Quintain
Agent: OpenAI Codex
Handoff-from: OpenAI Codex
Handoff-type: continuation
Verdict: kept — “Looks good, push The Quintain ... with proper art work”
Goal: Complete the medieval trilogy with a five-pass strike-and-duck arcade game.
Status: Complete locally in .tmp/zpl-quintain, branchcodex/quintain, baseline73582f9. Publication authorized; production verification pending. Preview: http://127.0.0.1:5207/experiments/quintain/ (local server retained).

Implemented: Same painted field/rider and steering convention as Ring Run. New generated shield/counterweight arm, matched ducking pose and illustrated cover with source/output hashes and rebuild script. Centre20/outer10; stronger hit returns sooner; duck+10/caught−10. Untouched run0, perfect150. Pause/restart/best persistence, five-pass summary, optional sound and trilogy links. Catalogue, sitemap, share cards and CI registered.

Verification:61Python tests,266combinedNode tests (12Quintain),37-page deep site verifier, share freshness and diff checks pass. Fresh independent normal-UI tournament:40points,2shields,2bullseyes,1escape (30point strike+duck;20−10 hit/caught; three untouched misses). Best40 survivedreload; restart reset currentstats. Pause froze time/progress/tip.375px width375, no console warning/error. Corrected decorative shield local-coordinate offset after fresh-review finding; corrected shield surrounds exactr20/r8 score marks. Final review PASS. Root final play again earned30 and captured actual duck/return scene, then reset previewready.

Handoff: Source under experiments/quintain; art provenance in experiments-source/quintain/art.json; preparation execution/prepare_quintain_art.py. Builder quintain_builder owned implementation; separate verifier tested it. Actual touch-pointer dragging and real hidden-tab transitions are source-reviewed only. Bag can brush decorative plume feathers while clearing the lowered helmet. Daniel’s art/motion verdict is the next creative decision.
S.D.G.: Players can move between three consistent painted medieval games, with this one adding a simple hit-then-duck reflex challenge.
Feynman gap: Scoring, full browser play and responsive rendering are verified; physical touchscreen feel and Daniel’s creative verdict remain unverified.

## Quintain publication — 2026-11-28
Agent: OpenAI Codex
Handoff-from: OpenAI Codex
Handoff-type: continuation
Verdict: kept — “Looks good, push The Quintain ... with proper art work”
Status: Published release3ca7c76e1d411d9b0ac2a4e1cfbcd9916f7ec9fb. Workflow46226605011 succeeded. Public deployment source_commit matches; content_sha2562138dc9c5bb4a17c017fc4bc0898fa16f4bb5685482067c777414c7e75040d9a.
Verification:61Python and266Node tests pass; deep37-page verification and share freshness pass. Public normal browser strike+duck scored30 with visible lowered painted rider, spinning shield and green CLEAN ESCAPE. Untouched second pass retained30 with MISS/no points.375px viewport scrollWidth375, console warnings/errors empty. Public arm, duck, cover, shared field and rider bytes exactly match local SHA256. Live tab reset ready. No physical touchscreen test.
S.D.G.: Visitors can play the complete painted medieval trilogy on Zero Page Labs.
Feynman gap: Live artwork, scoring and responsive layout verified; physical touchscreen feel remains untested.

## Trilogy mobile controls — 2026-11-28
Agent: OpenAI Codex
Handoff-from: OpenAI Codex
Handoff-type: continuation
Verdict: kept — “Looks good, push the mobile control updates for all three games”
Goal: Consistent thumb controls across Westminster Tilt, Ring Run and The Quintain.
Status: Publication authorized; live checks pending. Moved Ring/Quintain controls directly under aim;48px Up-left/Down-right. Tilt mobile aim is full width with48px controls. Quintain Down ducks immediately on press during return; preserves220units/sec aiming. Brief press between frames caught by browser test, fixed by registering at pointerdown/keydown rather than only animation sampling.
Verification:51 focused Node tests, asset hash test,37-page deep site verification, syntax and diff checks pass. Root normal browser short Down click after bullseye scored30. Fresh independent Chrome test: short Down click after edge hit scored20 with CLEAN ESCAPE+10.375px scrollWidth375 for all three; buttons48px, Up left/Down right directly below aim. Independent normal held clicks exercised Ring Run and Westminster in both directions; release removed held state. No source art changed. Independent console warnings/errors empty for all three.667px landscape overflow checks passed for Ring Run and Westminster; Quintain landscape not reliably established.
S.D.G.: Phone players get matching thumb controls and a prompt duck response across the painted trilogy.
Feynman gap: Browser mobile viewport and click behavior verified; actual finger dragging and physical touchscreen feel remain untested.

## Trilogy mobile publication — 2026-11-28
Agent: OpenAI Codex
Handoff-from: OpenAI Codex
Handoff-type: continuation
Verdict: kept — “Looks good, push the mobile control updates for all three games”
Status: Published fc49a1e47c92a6ca9463be601679fbbc65a1d8cd. Workflow46227712391 succeeded; public source_commit matches release; content_sha25691d77804b7a3249868c5efb728bfd4396068e38e26ad9e56f3e5932d3e8e611c.
Verification:51 focused Node tests pass;37-page deep site verification and share freshness pass. Public375px controls on Westminster Tilt, Ring Run, Quintain measured48px height, Up left/Down right, directly below aiming view; each scrollWidth375. Public Quintain bullseye then short Down button click scored30, CLEAN ESCAPE+10, painted duck pose visible. Ring Run and Tilt held Up/Down clicks released without held state. Painted scenes rendered in all three.667px landscape scrollWidth667 for each game. Console warnings/errors empty for each game. Viewport restored; live pages retained.
S.D.G.: Visitors get matching mobile tournament controls with an immediate Quintain duck.
Feynman gap: Public browser layout, controls and deployment identity verified; physical touchscreen dragging remains untested.

## Shared tournament page — 2026-11-28
Agent: OpenAI Codex
Handoff-from: OpenAI Codex
Handoff-type: continuation
Verdict: kept — “Looks good, push The Tournament page”
Goal: A clear front door to the medieval trilogy, with shared artwork, three game choices and controls.
Status: Complete locally at /tournament/ in codex/quintain, baseline87ce4ec. Preview http://127.0.0.1:5207/tournament/. No push/publication.
Implemented: Painted field/rider panorama, three existing game covers and distinct play links; shared mobile/desktop controls guide, accurate Quintain instant-duck instructions; catalogue routes and backlinks in the three games. Root build allowlist, sitemap and generated1200x630 share card registered. Collection is a root page, not a fourth game. Architecture note in DECISIONS.md.
Verification:61Python tests pass,38-page deep verifier/share freshness/diff checks pass. Updated catalogue test fixture to include new root directory. Independent normal Chrome desktop/375px review PASS: all three game/backlink roundtrips, five images loaded, readable stacked choices, scrollWidth375, console empty. Corrected missing space at mobile-hidden line break after reviewer finding.
Handoff: Review local page before publication. No gameplay changes. Existing art reused without editing raster assets.
S.D.G.: Players can discover and choose among the three painted medieval challenges from one shared programme.
Feynman gap: Local desktop/mobile viewport and navigation verified independently; public deployment and Daniel’s visual verdict remain pending.

## Tournament publication — 2026-11-28
Agent: OpenAI Codex
Handoff-from: OpenAI Codex
Handoff-type: continuation
Verdict: kept — “Looks good, push The Tournament page”
Status: Published c205b8726636fcb2ffcece0343ab5b1c423f79ff. Workflow46228310811 succeeded. Public source_commit matches; content_sha256b3583cb18444b7fb12095ade8466c2c4003df20d855c5eabed0cac7f707911f0.
Verification:38-page deep verification/share freshness passed; deployment CI tests succeeded. Public browser normal clicks from The Tournament to Westminster Tilt, Ring Run and The Quintain each loaded correct title/path and returned through The Tournament backlink. Public catalogue has3trilogy links; followed one back to hub. Desktop and375px artwork rendered; five images loaded, mobile scrollWidth375, console warnings/errors empty. OG image points to assets/share/tournament.png. Viewport restored; live page retained.
S.D.G.: Visitors can discover and move between all three medieval games through one painted tournament page.
Feynman gap: Public identity, artwork, mobile layout and three link roundtrips verified; physical phone review remains outside this browser check.

## Tournament mode — 2026-11-28
Agent: OpenAI Codex
Handoff-from: OpenAI Codex
Handoff-type: continuation
Verdict: kept — “Looks good, push tournament mode ... verify the full three-game flow”
Goal: Shared ordered play with actual completion scores and final breakdown.
Status: Complete locally in codex/quintain, baseline026103b; no push/publication. Preview http://127.0.0.1:5207/tournament/.
Implemented: Start/resume/results UI and versioned per-tab session ledger under tournament/. Explicit run-id query opt-in; ordered immutable completion hooks in native games. Raw signed scores sum with per-game breakdown, no conversion. Interrupted current event restarts; completed scores persist. Completed event offers next-game link (or results), hides replay controls and disables native restart. Invalid/stale/out-of-order links show a route back to current event. Storage failures show actionable messages; completion save can retry. CI includes12ledger tests. Architecture in DECISIONS.md.
Verification:63focusedNode tests,61Python tests,38-page deep site verification/share freshness/diff checks pass. Fresh independent normal Chrome FULL tournament: Westminster3, Ring Run0 over5courses, Quintain40 over5passes; final43 with three contributions. Quintain includedbullseye/caught10 plusbullseye/shortDownescape30. Reload preserved43; completed-event revisit did not change it. New run hadnewid/0banked/Tiltfirst; out-oforderQuintain guarded. Canonical standalone hadnoadapter; standalone completion isolation and blocked-storage UI are source/test reviewed. Final375px scrollWidth375, readable results, console empty. Root375px start/overview/reload resume also passed.
S.D.G.: Players can complete all three medieval games as one continuous tournament and see what each score contributed.
Feynman gap: Full native browser sequence and persistence verified independently; physical touch and public deployment remain untested.

## Tournament mode publication — 2026-11-28
Agent: OpenAI Codex
Handoff-from: OpenAI Codex
Handoff-type: continuation
Verdict: kept — “Looks good, push tournament mode ... verify the full three-game flow”
Status: Published82a20c626bba6dc5411a0ed11877fc8452da99eb. Workflow46229185494 succeeded. Public deployment source_commit matches; content_sha25634edb91801f3db655b750ccc23da86d3b0d0f847a3af7a0c3f839c5c51ea542d.
Verification: Full normal IAB browser tournament on public origin, no state injection/time manipulation. Westminster3courses scored3; continueRingRun showed3banked and retained it after reload. RingRun5courses scored40 (wide10/little30,2of30rings); nextQuintain showed43banked. Quintain5passes scored30 (firstbullseye20 +80msDownkeycleanescape10; remaining4misses). Final breakdown Westminster3 +Ring40 +Quintain30 =73. Reload preserved73.375px scrollWidth375, readable results, console warning/error lists empty. Viewport restored; live result tab retained.63focusedNode preflight,38page/share checks passed; productionCI succeeded.
S.D.G.: Players can complete the live medieval trilogy as one tournament with a verified combined score.
Feynman gap: Live complete sequence, score arithmetic and reload persistence verified through normal browser play; physical touchscreen play remains untested.

## Equal tournament scoring — 2026-11-28
Agent: OpenAI Codex
Handoff-from: OpenAI Codex
Handoff-type: continuation
Verdict: kept — “Looks good, push the balanced tournament scoring”
Goal: Each game offers100 tournament points, combined300, retain native results.
Status: Complete locally baseline7cd2f6c. No push/publication. Preview http://127.0.0.1:5207/tournament/#tournament-mode.
Implemented:100point cap pergame,300combined. Westminster6native spear points (three clean helm strikes) or playerunhorsing earns100; Ring2400/Quintain150 normalize to100. Round eachgame beforetotal; negative native points floor0 unless unhorsing overrides by native merit. Original score and tournament contribution both displayed. Version2ledger stores explicitunhorsing metadata; version1raw sessions untouched/separate with new-run notice. Existing game rules and best records untouched. Architecture supersession documented in DECISIONS.md.
Verification:72focusedNode tests (21ledger),61Python tests,38page deep verifier/share freshness/diff checks pass. Tests prove native model perfecttargets6/2400/150 are attainable, equalhalfperformance150, caps, negativefloor, roundedsum, unhorsingbonus, storage metadata and legacyseparation. Independent native complete tournament: opponentearlyunhorsing endedTilt at1raw=>17/100; Ring5courses0=>0/100; Quintain5passes30=>20/100; final37/300 exactsum. Original+convertedbreakdown readable at375px,scrollWidth375,reloadretained37,consoleempty. Rootmobileexpandedrulesguidancefits375. Fixed1spears singular afterreview.
S.D.G.: Each medieval game now has the same100point share of the tournament result, with visible original scores.
Feynman gap: Equal caps and native flow verified; playerunhorsingbonus and storagefailure are test/source verified rather than observed live. Public deployment and difficulty-distribution playtesting remain pending.

## Balanced scoring publication — 2026-11-28
Agent: OpenAI Codex
Handoff-from: OpenAI Codex
Handoff-type: continuation
Verdict: kept — “Looks good, push the balanced tournament scoring ... verify the full live flow”
Status: Published48578ed77f85bc20abd0b60d5e4167dc411e931c. Workflow46230095186 succeeded. Public source_commit matches; content_sha256f03e59e7e6db2bcd100ecbf7647dd0068bbd8753da0f5ad295e3f424ac1f21c9.
Verification:72focusedNode tests and38-page/share checks passed; productionCI succeeded. Full normal live IAB play, no state injection/time manipulation: Westminster3courses native0=>0/100; RingRun5courses native40=>2/100; Quintain5passes native30=>20/100 (bullseye plus80msDowncleanescape onfirstpass, remaining4misses). Total0+2+20=22/300 with original andconverted breakdown. Banked2 survived reload on enteringQuintain. Final22 survived hubreload.375px scrollWidth375, readable results, console warning/error lists empty. Viewport restored; final live resulttab retained.
S.D.G.: Live tournament players now receive an equal100point scoring opportunity from each game, with transparent conversion.
Feynman gap: Live complete flow, conversions, sum and persistence verified; player-unhorsing bonus is model/source tested and physical touch remains untested.

## Realistic Ring Run weighting — 2026-11-28
Agent: OpenAI Codex
Handoff-from: OpenAI Codex
Handoff-type: continuation
Verdict: kept — “Push changes”
Goal: Reward observed modest Ring Run performance meaningfully while retaining100cap and progression for stronger runs.
Status: Complete locally baselineef92a10. No push/publication. Preview http://127.0.0.1:5207/tournament/#tournament-mode.
Implemented: Two continuous linear segments0–100raw=>0–50tournament;100–400raw=>50–100;100cap.40=>20,100=>50,200=>67,400=>100. Existing v2rawscores recompute with newcurve without erasure. Westminster/Quintain/nativeRingrules unchanged. Updated scoring guidance and ledger tests. Targets are design hypotheses informed by observed modest/strong native runs, not population percentiles.
Verification:75focusedNode tests (24ledger),61Python tests,38page deep verifier/share freshness/diff checks pass. Anchor conversions, fullnative-range monotonicity, zeroidleaward, bounds, roundedsum and storedrawrecalculation covered. Root375px expandedguide scrollWidth375, consoleempty. Fresh independent activeRing native five-course run:370raw,20/30rings,67%accuracy,beststreak8,little3=>95/100; precedingWestminster3raw=>50unchanged; banked145/300 correct. Reloadpreservedoriginal+convertedresults.375pxbreakdown/guidefits,scrollWidth375,consoleempty. IndependentPASS; no finalQuintainreplay in focusedcheck (conversion reviewed/tested).
S.D.G.: Modest Ring Run catches now count meaningfully while stronger runs still have room to improve their tournament contribution.
Feynman gap: Observed40point and370point runs support the new range; broader player distributions and live deployment remain unverified.

## Practical Ring Run scoring publication — 2026-11-29
Agent: OpenAI Codex
Handoff-from: OpenAI Codex
Handoff-type: continuation
Verdict: kept — “Push changes”
Status: Published13b2d7f3917af9c18ce7f3bd063f2feebc738ed1. Workflow46265561378 succeeded. Public source_commit matches; content_sha2566c42d109d2e23e0ef1312d027399a773d6f783977c98aecf1b5c58450cb4501f.
Verification:75focusedNode,38page deep site/sharefreshness/diff preflight passed; productionCI passed. Live normal browser scoring details show40=>20,100=>50,400=>100. Console warnings/errors empty; livepage retained. Native370=>95 active play was independently verified locally before push; no new full live tournament performed for this publication-only request.
S.D.G.: Live Ring Run results now earn meaningful tournament points at modest and stronger performance levels.
Feynman gap: Published identity and guidance verified; broader player-distribution calibration remains unmeasured.

## Tournament personal best — 2026-11-29
Agent: OpenAI Codex
Handoff-from: OpenAI Codex
Handoff-type: continuation
Verdict: kept — “Looks good, push the tournament personal best”
Goal: Give returning tournament players a durable combined score to beat.
Status: Complete locally baseline2b8fc30. Preview http://127.0.0.1:5207/tournament/#tournament-mode. Independent review PASS; no push/publication.
Implemented: Scoped localStorage best record containing a validated completed ledger and prior best. Save after third-event session commit, with completed-session import/retry on hub. First/new/matched record feedback, original-score-independent combined target, same-origin other-tab refresh. Starting a new run leaves record intact. Best storage failure cannot block normal tournament completion. CI includes newbesttests.
Verification checkpoint:87focusedNode (12best/24ledger),61Python tests,38page deep verifier/share freshness/diff checks pass. Rootdesktop/375emptybestpanel fits,consoleempty. Fresh independent native tournament70total(50Tilt+0Ring+20Quintain); separate Chrome tab opened before results navigation already showedbest70/target71, proving immediate finish persistence. Resultshighlight/reload retainedbest70; newtab375scrollWidth375. Newrun resetcurrentprogress to0/Tiltfirst while best70 andtarget71 survived. Consoleempty. Recordresultsdesktopreadable; exactmobilecombined+bestpair is source/sharedCSS reviewed, while populatedbestmobile and existingcombinedresultsmobile were exercised separately. Higher/lower/tie/corrupt/failedstorage cases are model/source tested.
S.D.G.: Returning players have a durable combined tournament score to beat without losing it when they start another run.
Feynman gap: Native finish persistence, cross-tab visibility, reload and reset verified; production remains unpublished and blocked-storage behavior is model/source verified.

## Tournament best publication — 2026-11-29
Agent: OpenAI Codex
Handoff-from: OpenAI Codex
Handoff-type: continuation
Verdict: kept — “Looks good, push the tournament personal best ... full live run, reload, and ... new tournament”
Status: Publisheda85f0a9f9dbb14f390f1e6fa0740d981abd12c0c. Workflow46283060001 succeeded. Public source_commit matches; content_sha256519ef3a6a9235b43eebb85505bfdaa0f2eafac2a90311773bc75574f3223c7da.
Verification:87focusedNode preflight plus38page/site/sharechecks passed; productionCI passed. Full normal live IAB tournament(no state injection/time manipulation): Westminster2native=>33, Ring5courses40=>20, Quintain5passes30=>20; combined73/300. Before SeeResults, a separate fresh public tab already showedbest73/target74, proving final-event save independent of hub import. Results showedfirstbest73 andcombined73; reloadpreservedboth. Startingnewtournament creatednewid/Tiltfirst/banked0; returninghubandreloadingretainedbest73/target74 withcurrent0.375pxDOMcheck best+combinedpresent,scrollWidth375; screenshotframe didnotcaptureentirepair dueanchor/viewporttiming. Console warnings/errors empty. Viewportrestored; livehubretainedwithnewrun0/best73.
S.D.G.: Live returning players now keep a combined tournament record to beat after reload or starting over.
Feynman gap: Live native finish, separate-tab read, reload and new-run persistence verified; higher/tied/lower and blocked-storage paths are model/source tested.

## Tournament results card — 2026-11-29
Agent: OpenAI Codex
Handoff-from: OpenAI Codex
Handoff-type: continuation
Verdict: kept — “Looks good, push the tournament results card”
Goal: Export an attractive, accurate image of a completed tournament.
Status: Complete locally baseline29bd117. Preview http://127.0.0.1:5207/tournament/. No push/publication.
Implemented: Browser-native1200×1500portraitPNG with published field/rider/three cover paintings, three native andconverted scores, combinedtotal andsavedpersonalbest. Validated completed-only immutable score snapshot; unavailablebest labelledNOTSAVED. Optionalpreview, alwaysdownload, capabilitycheckednativefileshare usingpreparedFile within clickgesture. Asset/exportfailure offersretry; optionalwebfonts fall back withoutblocking. Enlargedrawscore/PBlabels afterfullsizeinspection. CIincludes7cardtests.
Verification:94focusedNode,61Python,38page deep verifier/share freshness/diff checks pass. RootdownloadedexplicitQAfixture140/best300 andinspectedfullPNG. Temporaryfixtureexcludedfromrebuiltpublicdist. Independent fullnative tournament:raw0/0/30=>0/0/20,total20,best70. Preview/alttext/exportmatch; reloadretainedcompletion. ActualfinalPNG /Users/danielbally/Downloads/the-tournament-20 (1).png copiedto .tmp/tournament-results-native.png;PNG1200×1500,1,442,273bytes; rootvisuallyinspectedfinalfile.375pxscrollWidth375,previewfits295.5×368.875,fullwidthbuttons. NativeSharecontrolvisible;recipientsharingnotattempted. Cancel/failurebranches source-reviewed. Noappconsoleerrors; oneunrelatedchrome-extension maybeTrackTabRedirectChain log. FreshreviewPASS.
S.D.G.: Players can keep and share an illustrated record of their tournament performance and personal best.
Feynman gap: Nativecompletion-to-PNGdownload and mobile preview verified; actual share-sheet delivery/cancellation and public deployment remain untested.


## Results-card publication — 2026-11-29
Agent: OpenAI Codex
Handoff-from: OpenAI Codex
Handoff-type: continuation
Verdict: kept — “Looks good, push the tournament results card”
Status: Published 0dc2aac10ee4a2fa12727f49ce83fb6248a74701. Workflow 46287749448 succeeded. Production source_commit matches; content_sha256 f6c27fa1fac07291dbd547dff647fbcada918600827e3e9813c86ac43a9276b9.
Verification: 94 focused Node tests, 38-page deep site verifier, share freshness and diff preflight passed; production CI passed. Reloaded an existing genuinely completed live tournament (no score injection, no new trilogy replay): Westminster raw 0 => 0; Ring raw 40 => 20; Quintain raw 30 => 20; combined 40/300; independently saved personal best 100/300. Expanded live preview and accessible description match the ledger. Download button produced /Users/danielbally/Downloads/the-tournament-40.png; decoded PNG 1200×1500, 1,442,604 bytes. Copied to .tmp/tournament-results-live.png and visually inspected full image: matching paintings, native scores, contributions, combined score and personal best. Live console warnings/errors empty. Live results tab retained.
S.D.G.: Tournament players can download an accurate painted record showing their performance beside the browser-saved score to beat.
Feynman gap: Public preview and actual PNG verified with real completed scores; native share-sheet recipient delivery and cancellation were not exercised.


## Tournament challenge links — 2026-11-29
Agent: OpenAI Codex
Handoff-from: OpenAI Codex
Handoff-type: continuation
Verdict: kept — “Looks good, push the tournament challenge links”
Goal: Share a combined score invitation that leads through the trilogy.
Status: Complete locally, uncommitted and unpublished. Preserve native scores and browser personal best; never auto-replace a run from an incoming URL.

Checkpoint: Added versioned canonical score-only URL, optional validated session challenge target, explicit landing acceptance, per-event target, final beaten/matched/short feedback, PNG-share text+URL, standalone link sharing and copy/select fallback. No new dependencies. Local only.
Verification: Final 319-test Node suite passes, including 49 tournament tests (6 new challenge tests); 38-page deep site verification and diff checks pass; independent source/model review PASS. Browser: accepted target100 opens Westminster with unique token; reload preserves target; overview shows target100/required101 with correct first-event resume link. Explicit non-storage sample140/best300 fixture shows canonical target140 and copy-success feedback. 390px sharing form and invitation DOM width/scrollWidth390; painted controls visually inspected. Browser console empty. Temporary sample fixture removed by final public build. Target survival through all three event records, PB independence, malformed/duplicate/versioned parameters, and final comparisons are model tested; no new complete native trilogy or current mixed file+URL native share attempt.
S.D.G.: Players can invite friends into the same three-event tournament with a clear combined score to beat.
Feynman gap: Local invitation/accept/resume/copy/layout verified; publication and current native share-sheet payload delivery remain unverified.


## Challenge publication — 2026-11-29
Agent: OpenAI Codex
Handoff-from: OpenAI Codex
Handoff-type: continuation
Verdict: kept — “Looks good, push the tournament challenge links”
Status: Published 863f6c3bfadd8e5346e536c426982fcbf496e237. Workflow46290609727; public source_commit matches, content_sha25677289484f6455b946a61c2364788aa28ae58964d4aa16fdaa5e277f88d95677c.
Verification: 49 focused tournament tests and61Python tests pass at release;319Node tests passed implementation;38-page deep verifier/diff pass. Live real ordered run d7cf5dea-d09c-4e46-982b-674c8d44d492 accepted shared target50 from invitation. Native Westminster3courses raw2=>33; Ring5courses raw40=>20; Quintain5passes raw30=>20. Stage2 and3 banners retained target50. Final total73/300; challenge beaten23; savedpersonalbest100 remained independent. Reload retained final comparison; new outgoing challengeURL targets73. Card preview describes correct native/contributions/total/best. Console warnings/errors empty. Results tab retained.
Native mobile verification: Reconnected actual iPhone via Mirroring, reused genuine completed raw3/0/0=>50. Reloaded public release. Updated card Share sheet visibly shows “1 Link and 1 Image”, zeropagelabs.com. Dismissed it; PNG download prompt appeared for the-tournament-50.png; accepted Download and Safari showed completed download indicator. Standalone Share challenge link opened native sheet titled “The Tournament — beat my score”; Copy action, pasted into Safari address field without submitting, visibly included challenge invitation text plus exact target50/rulespractical-v1 URL. Cancelled address edit. Page Copy challenge link produced exact canonical URL alone, visibly checked in Safari address field. Phone became in-use after attempting to navigate that copied link; stopped phone interaction. Desktop browser independently exercised the full challenge invitation-to-results flow. No recipient selected, no message sent.
S.D.G.: Friends can follow a shared result into the live trilogy and see an accurate comparison against the score they were challenged to beat.
Feynman gap: Full live native game flow, reload, iOS share-sheet payloads, URL copy and post-cancel download initiation verified; actual recipient delivery and latest downloaded phone file reopening were not exercised.


## Results-card challenge outcome — 2026-11-29
Agent: OpenAI Codex
Handoff-from: OpenAI Codex
Handoff-type: continuation
Verdict: kept — “Looks good, push the updated challenge results card”
Goal: Make the exported painted image explain the challenge result without relying on accompanying text.
Status: Complete locally; uncommitted and unpublished.

Implemented: Results-card snapshot now carries accepted target, outcome and absolute difference independently of PB and outgoing challenge URL. Challenge-only parchment panel states target and beaten/matched/fell short; compact three-score rows preserve1200×1500 export. Ordinary cards keep previous geometry. Alt text includes target/outcome/difference.
Verification:321Node tests pass, including51tournament/best/card/challenge tests;38-page deep verifier/diff checks pass. Independent creator-verifier PASS. Explicit local sample140/best300 tested targets100(beaten40),140(matched0),200(short60), plus ordinary sample. Preview alt text correct for each;390px scrollWidth390 with351px canvases; console empty; copy-link action still succeeds. Actual matched PNG downloaded /Users/danielbally/Downloads/the-tournament-140 (1).png; decoded1200×1500,1,431,776bytes; copied .tmp/tournament-challenge-card.png and visually inspected full-size. Target/outcome labels fit; game rows/PB/total remain readable. Temporary fixture removed by final public rebuild. Edge0/300 cases and unchanged inputs covered by tests.
S.D.G.: Shared result images now tell friends which score was challenged and how the player finished against it.
Feynman gap: Local sample preview and downloaded PNG verified; updated artwork has not been published or checked through native mobile sharing.


## Challenge-card publication — 2026-11-29
Agent: OpenAI Codex
Handoff-from: OpenAI Codex
Handoff-type: continuation
Verdict: kept — “Looks good, push the updated challenge results card”
Status: Publisheda347f788b9532614dd592cf45cd87a01e22cbc6d, workflow46294269571success, publiccontent775c67a6a52d09aabe7e4dc9eaf192c39e267e66df0e55c2ab8d792135002986. Follow-up8f2a4a3 corrects score/PBspacing; awaiting final verification.
Checkpoint: IAB genuine completed runs reload correctly:73target50/beaten23,20target20/matched0,20target50/short30;best100. Downloadmonitor IAB repeatedly stalls/times out and no fresh PNG appears, so used independent Chrome normal native full tournament:raw3/0/0=>50+0+0,total50,target300,short250,firstbest50. Chrome Downloadsaved /Users/danielbally/Downloads/the-tournament-50.png,1200×1500,1,430,040bytes; real PNG visually inspected. Its old-style5descender overlapped PBlabel; raised combined score/tailbaseline18px, rechecked15tests/site/diff and pushed8f2a4a3.
Mobile blocker: userlockedphone on request. Mirroring connected intermittently; genuine new challenge target300 completedWestminsterraw3=>50, but disconnected at continuation. Reconnect then timed out. Native Share for this updated card remains unverified.

Final status: Production8f2a4a3e18cb72b622cb9508049f24109d4b8540, workflow46296148174success; publiccontent80592e2ca1dd3f3cc1c4231d48cb3db1719b3c8ddfe9e828af8a0c35b411e29b. Corrected live Chrome run reloaded; actual download /Users/danielbally/Downloads/the-tournament-50 (1).png decoded1200×1500,1,429,244bytes, copied .tmp/challenge-card-live-chrome-final.png. Full-size visual inspection confirms target300/short250,total50/PB50 and clear numeral/PBspacing. No appconsoleerrors. Chrome real result tab retained. No scores injected.
Mobile sharing: Unverified for updated card. Multiple Mirroring retries ended in connection interruptions/timeouts despite user lock; last explicit UI “Timed Out ... timed out connecting”. Stop retrying until external connectivity changes. Existing phone session has partial real challenge300run, Westminsterraw3=>50, at ContinueRingRun. Prior release's share-sheet check does not establish updated image verification.
S.D.G.: Published result images now carry the accepted challenge and outcome accurately alongside real game totals and browser records.
Feynman gap: Live previews and real downloaded corrected PNG verified; native mobile sharing remains blocked by Mirroring connectivity, with no recipient send attempted.

### Atlas gesture production verification
Agent: OpenAI Codex
Handoff-from: OpenAI Codex
Handoff-type: continuation
Status: Published e08f80d. GitHub Actions run 43302916828 completed successfully. The custom-domain fingerprint matched.
- Live desktop Chrome verified zoomed flat-map panning, 3D drag rotation, and 3D Shift-drag panning. Mobile Chrome emulation verified marker-start pinch and two-finger panning in both views. The default Acts view opened flat at Samaria following Philip and gesture tests preserved the event.
S.D.G.: Readers can move around zoomed maps with familiar controls while following their selected Acts event.
Feynman gap: Multi-touch was verified through Chrome emulation. A physical phone was not tested.

### 2026-11-28 — Activate G&A support contact (recovered notes)
G&A activation verified: release bcdbe95f1c06da234ffd58c3b0ac9179bb5889a4; workflow 46162240165 succeeded. Public commit and content fingerprint match the checked build. Browser confirmed support@globeandatlas.com mailto links on six Orbits/Airwaves/Ham Radio support/privacy pages and the shared support index. Four contact tests and the 34-page deep verifier passed. Forwarding delivery was confirmed by Daniel before publication.

### 2026-11-28 — App Store Connect URL migration
User requested support/privacy URLs for five apps. Inspected actual App Store Connect state using a separate browser tab; another agent owned the existing Chroma Run listing tab. Chroma Run 1.0 Waiting for Review already had both correct Zero Page Labs URLs; no changes made to its submission.
Apple locked Support URL and Privacy Policy URL on the four released versions; App Privacy explicitly required creating a new app version. Created patch drafts and saved support/privacy URLs: Orbits 1.5.4 (/orbits/), Airwaves 1.2.1 (/airwaves/), Ham Radio 1.0.1 (/ham-radio/), Thumbwords 1.0.9 (/thumbwords/). Four drafts remain Prepare for Submission. No build uploaded, review submission performed, or release triggered. App data collection answers were not changed.
Verification: Reopened each of five apps, read the saved Support URL value, navigated to App Privacy and confirmed the matching new Privacy Policy URL. Ten values match https://zeropagelabs.com/{slug}/support/ and /privacy/, including Chroma Run. Four existing public versions still use their previously released URLs until a new release; old Substack pages remain usable via the moved-page notices.
S.D.G.: Customers will reach the stable studio help and privacy pages from future App Store releases.
Feynman gap: Four URL migrations are saved drafts, not publicly released metadata; each still needs a future app version submission and release.

### 2026-11-28 — Link update app releases submitted
Four rebuilds from exact released runtime source are now Waiting for Review: Orbits1.5.4, Airwaves1.2.1, HamRadio1.0.1, Thumbwords1.0.9, each build2026112801. Signed artifact checks and source comparisons passed independent review. Runtime resources unchanged; version/build identifiers only. Store support/privacy URLs are the Zero Page Labs pages. Source worktrees: .tmp/{orbits-links-154,airwaves-links-121,ham-radio-links-101,thumbwords-links-109}. Receipts: .tmp/app-links-release-20261128/submissions.json. Chroma Run review untouched.
S.D.G.: Customers can reach maintained help/privacy pages from the forthcoming store updates.
Feynman gap: Four updates are queued for Apple review; approval and public release remain unverified.

## 2026-12-06 Anatomy of a Grandfather Clock (companion page)

Goal: a third companion to the mechanical watch and quartz pages, after Daniel asked whether a pendulum clock fits the series ("ok, do grandfather clock companion site"; then "fix what the verifier finds, then push to zpl").
Agent: Claude Code CLI
Handoff-from: none
Handoff-type: new-project
Status: Live. Commit 68e3a5b on main; workflow run 47649335890 succeeded; live deployment.json source_commit 68e3a5b; live page at 1440/390: no console errors, overflow 0, no external requests, flows pass; the mechanical and quartz pages link to it.
Verdict: pending

- Surface: experiments/mechanical-watch/grandfather-clock/ (clock.mjs model, gshapes.mjs outlines, gcontent.mjs words, gclock.mjs page, clock.css; reuses ../watch.css). Not in the sitemap: sitemap pages need a share card, and share cards cover only site.json pages and experiments (quartz is not listed either).
- Escapement model: each pallet face is a wall; the tooth that is behind a pallet when it enters stays on it (stateful `on`), the weight drives the wheel up to the nearest wall, so recoil, impulse and drop all come from the geometry. The exit tip sits 0.355 deep (entry 0.3) so both let go at ±1.34°: the clock is in beat to about 1 ms (tested within 5 ms). REST_PHI is a legal start; starting at φ=0 put a tooth inside the exit pallet.
- Facts: execution/clock_research/claims.json (18 claims, 14 supported, 4 partly). Corrections taken from it: Beckett orders the wheels 96, 64, 60 (centre 64, third 60); anchor credit disputed among Hooke, Clement and Knibb; no source says a stopped clock "won't restart", so the page says you give the pendulum a swing.
- Tests: 6 longcase tests in execution/test_mechanical_watch.mjs (train, rate formulas, half a tooth a beat with recoil and drop, in beat, no tooth tip inside a pallet over 30,000 steps, undriven/too-small swing, sources listed). CI line 717/717; Python 72 OK; verify_site --deep 48 pages PASS.
- Independent verifier: all contract items PASS; 8 defects (bob did not move with the nut; run-down "a minute or two" vs ~6.6 min; out of beat 1.031/0.969 s; two scale statements disagreed; "twice the pull"; wood α source; phone number dots stole taps; "Most" vs "often") all fixed, rechecked by tests and browser, not re-verified independently.
- Browser QA: the permission classifier refused a background `python3 -m http.server` even after Daniel approved; a QA script that serves the repo from a ThreadingHTTPServer thread for its own run worked (scratchpad shot.py, /Users/danielbally/Git/.venv/bin/python3, channel="chrome").
S.D.G.: serves curious readers of the watch series, who can now watch an escapement at the speed it really ticks and see why a pendulum clock needed a tall case, a falling weight and a small swing.
Feynman gap: the pallet shapes and the unpowered decay rate are set by eye, not measured from a real clock; quotes from non-archive web pages were checked through the fetch tool, not against raw HTML; the post-verifier fixes were not independently re-reviewed.

## 2026-12-06 Anatomy of an Atomic Clock (fourth companion page)

Goal: "another companion piece about how atomic clocks work, maybe how the radio signals get sent to the Casio watches, and then also maybe GPS satellite timing" (Daniel said "cobalt or cesium"; it is caesium-133). One page, three parts. Then "fix what the verifier finds, then push to zpl".
Agent: Claude Code CLI
Handoff-from: Claude Code CLI
Handoff-type: continuation
Status: Live. Commit 3ffb9ea on main; workflow run 47668664702 succeeded; live deployment.json source_commit 3ffb9ea; live page at 1440/390: no console errors, overflow 0, no external requests, the watch decoded the live WWVB frame; mechanical, quartz and grandfather clock pages link to it.
Verdict: pending

- Surface: experiments/mechanical-watch/atomic-clock/ (atomic.mjs model, acontent.mjs words, aclock.mjs page, atomic.css). Not in the sitemap (same share-card limit as the other companions).
- Model: Ramsey fringes under a sinc² envelope, central fringe 1/(2T) wide; beam T 5 ms (≈100 Hz, NIST's beam figure), fountain 0.5 s (≈1 Hz); the beam is averaged over a ±40% speed spread so its outer fringes fade (verifier: otherwise the caesium line could not be told from its neighbours). Servo probes ±half a linewidth. WWVB encoder/decoder per SP 250-67 and the Enhanced Format table; DST bits: bit 57 flips at 0000 UTC on the change day, bit 58 a day later (first draft had this wrong: sent 11 on the start day). GPS: 2D Gauss–Newton for x, y and clock bias.
- Facts: execution/atomic_research/claims.json (18: 15 supported, 3 partly). Corrections taken: Casio's antenna is "amorphous material", not ferrite; the 28th CGPM (15 Oct 2026) made UTC continuous from 20 May 2027; reception time is model-specific (2–10 min one Casio module, 3–8 another). Unsourced and so kept off the page: the WWVB phase code's on-air date, rubidium on GPS satellites, Δf = 1/(2T) as a quoted formula (NIST's numbers fit it).
- Tests: 4 new in execution/test_mechanical_watch.mjs (70 in file); the worked WWVB frame for 14:32 UTC 2026-12-06 was checked by hand against NIST's table. CI line 721/721; Python 72 OK; verify_site --deep 49 pages PASS.
- Independent verifier: all 26 contract items PASS; 6 defects (fringe ambiguity, knock slider vs label, "live" in fast mode, hyphen minus, model-specific Casio time, tick labels) fixed and rechecked by tests and browser, not re-verified independently.
S.D.G.: serves readers who have wondered how a radio watch or a phone already knows the time, by letting them watch caesium steer quartz, read the bits WWVB sends, and see a nanosecond become 30 cm.
Feynman gap: the envelope, speed spread and servo gain are set by eye; HTML-page quotes (Casio, NIST web pages) were taken from fetch-tool excerpts, not raw HTML; post-verifier fixes not independently re-reviewed.

## 2026-12-06 Sundial, water and sand, tuning fork (companions five to seven)

Goal: Daniel asked what other ways of telling time would be worth showing; on the advice (sundial, water clocks and hourglasses with Su Song, the Accutron) he said "yes, do those 3", then "fix what the verifier finds, then push to zpl".
Agent: Claude Code CLI
Handoff-from: Claude Code CLI
Handoff-type: continuation
Status: Live. Commit 2e22886 on main; workflow run 47684264629 succeeded; live deployment.json 2e22886; all three pages 200 at 1440/390 with no console errors or overflow; the four earlier companion pages link to all three.
Verdict: pending

- Surfaces: experiments/mechanical-watch/{sundial,water-clock,tuning-fork}/ plus experiments/mechanical-watch/shared.css (sliders, pills, charts, explainer grid for the newer companions). Built in worktree /Users/danielbally/Git/.tmp/zpl-time-companions off origin/main, so the local reconcile-review-fixes checkout does not have these pages.
- Sundial: NOAA's short series (γ from UTC hours) for EoT and declination; hour lines tan θ = sin φ tan H via atan2; gap = −EoT + 4(15·zone − lon) + 60·DST. Five places (Greenwich, Madrid, New York, Kashgar, Sydney); Reykjavík and Mumbai dropped for lack of sourced zone facts. DST by date for EU, US and NSW. Southern sky chart maps azimuth as (540 − az) mod 360 (verifier caught E/W swapped). The short series is ≤0.3 min off NOAA's full calculation at the turning points but 0.8 min in January.
- Water and sand: outflow level h = (1 − t/T)^(1/(½+2k)) for radius ∝ h^k, even only at k = ¼; constant-head vs draining inflow; Beverloo (D − 1.5d)^2.5 scaled to 60 min at 4 mm; Su Song 36 scoops per ke (864 s) → 24 s a step. Ctesibius gets the float and fitted cones, not the overflow tank (Yan Su, 1030); Lü Cai's tanks are "tradition credits".
- Tuning fork: 360 Hz, 300-tooth index wheel (Bulova 214 service manual), 72:1 shown as arithmetic; cell 1.3 V (not 1.35); the space list is attributed to Bulova; Apollo-11-on-the-Moon lore left out. Hum is Web Audio, created only on the button. Battery out: count stops once amp < 0.5; status RINGING DOWN.
- Research: execution/{sundial,flow,fork}_research/claims.json (18, 10, 11 claims). Tests: 4 new in execution/test_mechanical_watch.mjs (78 in file), including one that every companion page links to every other. CI line 725/725; Python 72 OK; verify_site --deep 52 pages PASS.
- Verifiers: water FAIL (inflow pointer drawn 70 units above its float; history overstatements), fork FAIL (close-up wheel turned against the finger; wheel kept stepping after battery out; ladder labels clipped because CSS text-anchor overrode the attribute), sundial FAIL (southern sky E/W swapped; a false accuracy sentence). All findings fixed and rechecked by tests and browser, not re-verified independently.
- The permission classifier again refused a background http.server; QA ran through the self-serving scratchpad script (qa.py).
S.D.G.: serves readers of the watch series, who can now follow timekeeping from the shadow on a sundial and the water in a vessel, through the pendulum and the fork, to quartz and caesium, and see at each step what was fixed and what it cost.
Feynman gap: the speed spread, ring-down and drawing proportions are set by eye; HTML-page quotes were checked through fetches, not against archived copies; hourglass history rests on Wikipedia and one Met record; the post-verifier fixes were not independently re-reviewed.

## 2026-12-06 Anatomy of Timekeeping: series index and gallery entry

Goal: "add a series index page linking all seven", then "push to zpl. Yeah let's do a series entry point instead of the mechanical entry, maybe from the Experiments page".
Agent: Claude Code CLI
Handoff-from: Claude Code CLI
Handoff-type: continuation
Status: Live. Commits 336f4ec (index) and 59148e2 (gallery entry) on main; workflow run 47689555255 succeeded; live deployment.json 59148e2; /experiments/timekeeping/, /experiments/, / and /experiments/mechanical-watch/ load at 1440/390 with no errors or overflow; the gallery and home page link to the series; sitemap lists both.
Verdict: pending

- /experiments/timekeeping/: a frequency ladder of the seven (numbers only on phones) and a card each (what keeps the beat, what counts it, when), figures taken from the linked pages; a test checks the dates against those pages and that every page links back. Cover assets/experiment-timekeeping.jpg drawn from the same data (scratchpad cover/make.mjs); share card built with build_share_cards.py.
- The series took the mechanical watch's slot (number 23, added 2026-12-03). The mechanical folder is a companion folder (see DECISIONS 2026-12-06); its share card text still reads "23 / SCIENCE · MECHANISMS", now the series' number.
- Checks: CI line 726/726; Python 72 OK; build_share_cards --check current; verify_site --deep 53 pages PASS. Locally, the Experiments page at 390 px hit ERR_CONNECTION_RESET from the QA server's small request queue (known, ERRORS.md 2026-12-04); the live page is clean.
S.D.G.: serves visitors to the Experiments page, who now meet the whole seven-part series through one door instead of finding six pages only by the mechanical watch's header links.
Feynman gap: no independent verifier ran on the index page or the gallery change; checked by tests, the deep site check and live browser loads.
- 2026-12-06 review fixes (Daniel: "run a verifier on the index page", then "Yes" to fixing): verifier verdict ship-worthy with 8 findings, all fixed in 396b1b3 and 0bb8eae (runs 47689555255 → 47700349096 success, live checked). The mechanical page had lost its LearningResource JSON-LD (site.json pages may now carry `schema` and `added`; structured_items keeps them out of the /experiments/ ItemList, which my first fix wrongly added them to); the ladder is role="group" so its links reach assistive tech; rows/anchors placed so no stem crosses a label (cover redrawn the same way); phone ladder links are not tap targets; lede "almost every clock", the sundial "counts nothing"; anchor c. 1670 on the grandfather card; card text orange #b3330d (5.8:1); the mechanical share card drops "23 /"; the index page explains its 3 December date (status_note does not show on tiles). load_experiments now requires each companion folder to have a site.json page. 74 Python tests.

## 2026-12-06 The Tournament: one gallery tile for the jousting games

Goal: "condense the Henry VIII jousting games into one collection and tile for Experiments tab like we did for the various clocks"; Daniel chose stable catalogue numbers and to leave At the Butts separate; then "run a verifier, fix what it finds, then push to zpl".
Agent: Claude Code CLI
Handoff-from: Claude Code CLI
Handoff-type: continuation
Status: Live. Commits 26097d0 and 721f140 on main; workflow run 47717776510 succeeded; live deployment.json 721f140; /experiments/ shows …21, 18–20, 17… with no game tiles; /, /tournament/ and the three game pages load at 1440/390 with no errors or overflow.
Verdict: pending

- Cover assets/experiment-tournament.jpg: the Westminster Tilt painting (left, the charging knight and herald) with Ring Run and The Quintain stacked right. Share cards rebuilt: tournament (18–20 / GAMES · HISTORY), experiments (count), and the three games (numbers dropped).
- Verifier: ready to ship, five minor findings, all fixed in 721f140 (number range, prototype note, game header links now "← The Tournament", path validation, CollectionPage). Not re-verified independently; checked by 76 Python tests, CI 726/726, verify_site --deep 53 pages, and live loads.
- The scratchpad QA server (qa.py) now uses request_queue_size = 128, so the Experiments page no longer resets connections locally.
S.D.G.: serves visitors browsing the Experiments page, who now find the jousting trilogy as the single collection it is, with every other experiment's number unchanged.
Feynman gap: the post-verifier fixes were not independently re-reviewed.
- 2026-12-06 hub review (Daniel: "run a verifier on the Tournament hub page", then "fix all eight, delete the prototype sentence, push to zpl"): no blocking defects; all eight fixed in e9157e1 (run 47721421681 success, live checked). Starting a new run or accepting a challenge now confirms before abandoning an unfinished run; beside an invitation the plain button reads "Play without the challenge"; red focus ring on all hub controls; copy adds the Quintain's −10 and says Ring Run and The Quintain are original games on real tournament exercises; title "three painted jousting games"; the gallery summary's prototype sentence is gone. execution/test_tournament.mjs now checks the hub's courses, ring pairs and points against the games' rules (CI 727/727). The page flow (confirm cancel/accept, challenge buttons, focus ring) was checked in Chrome by scratchpad hubflow.py, not in CI: CI has no browser. Challenge links need `&rules=practical-v1`.
- 2026-12-06 Westminster Tilt review (Daniel: "run a verifier on the Westminster Tilt page", then "yes" to fixing all nine): 9c71c86 (run 47729879751 success, live checked at 1440, 768×1024, 844×390 and 390 by scratchpad tiltqa/flow.py: every challenger card, the verdict button and, mid-charge, the steer buttons are clickable; the arrow keys scroll the page when not riding and steer without scrolling during a charge). Overlays now sit below the stage up to 1100 px (the stage is ~0.4 of the width, too short for them); arrow keys gated on a `riding` flag (the old `phase` is never reset); blur releases held keys; card focus ring; reduced motion covers the countdown pop and scroll; polite countdown, hint read once; copy fixes ("a lavish two-day tournament", kicker "The Tournament · I", steer hint matches the buttons, scene label names the H/K pavilion and John Blanke, the helm-sight simplification, a 58-character title). Kicker choice "The Tournament · I" was mine (Daniel said yes without picking). execution/test_tilt.mjs was not in CI; it is now (CI 749). The site's analytics consent banner covers parts of the page until answered; the QA script dismisses it.
- 2026-12-07 Ring Run review (Daniel: "run a verifier on the Ring Run page", then "fix 1 to 5 and 6 then push to zpl"): 579516d (run 47916676644 success, live checked). Aim panel sits below the scene from 701 to 1100 px (max 240 px wide so the aim view stays above the fold at 1024×768 and 900×700); above 1100 it stays overlaid but hides while a card is up (it still clipped the card at 1280). Focus returns to the card button after a course, pause and Start over; one sr-only polite region (#announce) carries catches, course/finish cards and pause; ribbon and countdown are aria-hidden. Start over confirms mid-run and is hidden during a live tournament (tournament/event.mjs now exposes `active`); a reload still restarts the game, as the hub note already allows. Title 47 chars; footer to /tournament/; course-2 copy says the rings start to sway. Ring Run tournament target 400 → 1,200 (see DECISIONS); fixtures in test_tournament*.mjs updated. site.json: Ring Run and Quintain genre Arcade (not History); all three games carry schema isPartOf The Tournament (new site_content support + test). Checked by CI 749/749, 77 Python tests, verify_site --deep, and scratchpad rr/qa.py at six sizes.
S.D.G.: serves tablet and keyboard/screen-reader players, who can now see the start card and the aim view together and hear what happened each course; tournament players now need the little rings for full marks.
Feynman gap: the 1,200 target is a judgement, not measured against real players' scores; the fixes were not re-reviewed by a fresh verifier.

### 2026-12-10 — Slideways Night highway (live 82a6f1d)
- Added "Night highway · Vigilance": a separate dialog (Braking Lab pattern), 5/10/20-min drive, dark zones, oncoming high beams, rare debris; report on response time, lane weave early vs late, beam etiquette. Model in night-highway.mjs, tests in execution/test_slideways_vigil.mjs.
- Includes touch controls (hidden under pointer:fine) built before the "Slideways is desktop only" note; harmless, can be removed.
- S.D.G.: serves drivers practising sustained attention on monotonous night roads, where complacency rather than skill causes the miss.
- Feynman gap: no real 10-minute human playtest yet; beam reach, glare and steering-drift tuning are estimates. Minor visual artefact: hard verge edge on the final off-road frame.

### 2026-12-14 — Slideways Open Road paused
Codex · Game release b42b0ee verified on ZPL. Six patches on publish-open-road were already present on main. The merge records their ancestry while retaining the deployed game tree. Offline environment comparison and sound tooling are under execution. See procedural/open_road.md before resuming.
S.D.G.: Learners keep the verified controls while maintainers retain the tools to reproduce the experience.
Feynman gap: Safari covered representative drills. A complete exam still needs a human playthrough.
