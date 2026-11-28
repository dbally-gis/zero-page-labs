---
generated_by: "OpenAI Codex (exact model variant not exposed)"
timestamp: "2026-11-28T14:18:44-06:00"
---

# Ring Run

Playable static experiment: `experiments/ring-run/index.html`. Local preview: http://127.0.0.1:5206/experiments/ring-run/. No build framework or new browser dependency.

## Rules and reuse

Five courses, six gate pairs per course. One wide ring (10 points) and one small ring (30 points) per pair. A catch is judged once at the exact crossing time. The aperture excludes two aim units for the lance tip. The fourth catch raises the multiplier to ×2; the eighth raises it to ×3. A missed pair resets the streak. A streak carries across courses. The course schedule and sway are deterministic.

`rules.mjs` reuses Westminster Tilt revision9546dd0’s exact `gallopBob` formula, aim range0–260 and arrow steering speed220units/second. The original joust lives in the separate `westminster-tilt` branch; this experiment does not alter it or require its unpublished files. Historical combat scoring is intentionally replaced by arcade ring scoring.

`scene.mjs` draws the lance from the rider’s glove to the judged tip position. The side view and down-lance view share the model’s exact target height and bob. Painted field/rider are separate assets; moving stands, rings, spear, foreground and dust are drawn by code. The horse is a single painted galloping pose with body bob, not a multi-frame skeletal animation.

## Artwork

Two OpenAI-generated assets derived from Daniel’s selected Ring Run concept (`exec-936d78c9-e3d1-45e3-bdd5-0e291e5edefa.png`). They are original illustrative artwork, not historical scans. `art.json` records generator, source PNG names, input hashes and conversion dimensions. Published assets are local WebP files; the knight retains alpha.

Rebuild images using `python3 execution/prepare_ring_art.py --source <folder-containing-the-two-recorded-PNGs>`. Original generation folder: `/Users/danielbally/.codex/generated_images/01a21e52-ce5c-7022-b87d-9a23b1ec8bab`. The script verifies hashes before converting and regenerates the catalogue cover. Generated originals are not required to play the committed WebP build.

## Verify

`node --test execution/test_ring_run.mjs` checks choices, scoring, aperture boundaries, crossing interpolation, streak reset and a full30-hit tournament. The existing deployment workflow includes the Ring Run rules tests. Run site Python tests, share-card freshness, static build and deep verifier through the existing scripts. Browser checks must cover start, course transitions, completion, restart, pause/resume, interrupted input, mobile375 and saved best score. No debug auto-player or score-injection surface is shipped.

Best completed score uses localStorage with guarded reads/writes. Storage refusal does not prevent play. Sound is off by default and created only after the player enables it. Hidden tab/window blur pauses without consuming gates. Publication remains a separate user instruction.

## 2026-11-28 — Idle-score balance

Original passive baseline:130points/11of30rings. Both options now alternate between upper and lower bands outside the resting lance’s complete130±27bob envelope. Untouched run is0/30; aimed wide and small targets remain reachable for perfect runs. Best records use ring-run-best-v2 after this rebalance; the earlier stored value is preserved but not compared.
