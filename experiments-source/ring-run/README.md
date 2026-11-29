---
generated_by: "OpenAI Codex (exact model variant not exposed)"
timestamp: "2026-11-28T14:18:44-06:00"
---

# Ring Run

Playable static experiment: `experiments/ring-run/index.html`. Local preview: http://127.0.0.1:5206/experiments/ring-run/. No build framework or new browser dependency.

## Rules and reuse

Five courses, six gate pairs per course. One wide ring (10 points) and one small ring (30 points) per pair. A catch is judged once at the exact crossing time. The aperture excludes two aim units for the lance tip. The fourth catch raises the multiplier to ×2; the eighth raises it to ×3. A missed pair resets the streak. A streak carries across courses. The course schedule and sway are deterministic.

`rules.mjs` reuses Westminster Tilt revision9546dd0’s exact `gallopBob` formula, aim range0–260 and arrow steering speed220units/second. The original joust lives in the separate `westminster-tilt` branch; this experiment does not alter it or require its unpublished files. Historical combat scoring is intentionally replaced by arcade ring scoring.

`scene.mjs` draws the lance from the rider’s glove to the judged tip position. The side view and down-lance view share the model’s exact target height and bob. The measured glove anchor rotates with the painted rider; the code-drawn lance starts at that transformed point. Painted field/rider are separate assets; moving stands, rings, spear, foreground and dust are drawn by code. The horse is a single painted galloping pose with body bob, not a multi-frame skeletal animation.

## Artwork

Three OpenAI-generated replacement assets reference the actual Westminster Tilt rider and backdrop: field-v2.webp, rider-v2.webp and stand-v2.webp. They upgrade the original concept-derived artwork to the joust’s detailed painted treatment. Superseded input records remain in art.json. They are original illustrative artwork, not historical scans. `art.json` records generator, source PNG names, input hashes and conversion dimensions. Published assets are local WebP files; the knight retains alpha.

Rebuild images using `python3 execution/prepare_ring_art.py --source <folder-containing-the-three-recorded-PNGs>`. Original generation folder: `/Users/danielbally/.codex/generated_images/01a21e52-ce5c-7022-b87d-9a23b1ec8bab`. The script verifies hashes before converting and regenerates the catalogue cover. Generated originals are not required to play the committed WebP build.

## Verify

`node --test execution/test_ring_run.mjs` checks choices, scoring, aperture boundaries, crossing interpolation, streak reset and a full30-hit tournament. The existing deployment workflow includes the Ring Run rules tests. Run site Python tests, share-card freshness, static build and deep verifier through the existing scripts. Browser checks must cover start, course transitions, completion, restart, pause/resume, interrupted input, mobile375 and saved best score. No debug auto-player or score-injection surface is shipped.

Best completed score uses localStorage with guarded reads/writes. Storage refusal does not prevent play. Sound is off by default and created only after the player enables it. Hidden tab/window blur pauses without consuming gates. Publication remains a separate user instruction.

## 2026-11-28 — Idle-score balance

Original passive baseline:130points/11of30rings. Both options now alternate between upper and lower bands outside the resting lance’s complete130±27bob envelope. Untouched run is0/30; aimed wide and small targets remain reachable for perfect runs. Best records use ring-run-best-v2 after this rebalance; the earlier stored value is preserved but not compared.

## Feedback

`feedback.mjs` presents actual judged awards, including the current multiplier. Catch-only effects: gold impact burst, floating points, aiming-view check/+points card, green banner and score emphasis. Misses use a grey cross/MISS card and no-points message. Sound is optional; the result remains explicit when muted. Scoring and idle-baseline rules are unchanged.

## 2026-11-28 graphics upgrade

Painted silver armour, feathered helm, lion caparison, tournament pavilion and carved oak/brass ring supports match the detail of Westminster Tilt. Background and prop images are locally served; model-driven chains avoid the upper ring’s opening. Points labels sit beside the hoops. The aiming view reuses a faded painted field behind bevelled brass hoops and a shaded striped lance. Score feedback remains above the art. Game geometry and difficulty are unchanged.
