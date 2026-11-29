---
generated_by: "OpenAI Codex (exact model variant not exposed)"
timestamp: "2026-11-28T22:38:34-06:00"
---

# The Quintain

Five-pass arcade training game completing the Westminster Tilt / Ring Run / Quintain trilogy. Source entry: `experiments/quintain/index.html`. Static browser modules, no new runtime dependency. Root provides matching generated art and preparation provenance.

## Controls and rules

Reuse Ring Run’s vertical aim0–260, arrow speed220units/sec, mouse positioning, touch-relative dragging and exact gallopBob. At3seconds the lance is judged once against an upper shield. Centre±8 gives20points; outer±20 gives10points. A miss earns0 and produces no counterweight bonus opportunity. Upper target heights stay outside the idle130±27envelope, so an untouched tournament earns0.

A hit starts the return. A bullseye returns after1.1seconds, an edge hit after1.45seconds; each later pass shortens that by0.025seconds. At the exact deadline aim≥205 counts as ducking and awards10more points; otherwise the weight subtracts10. Arrow travel from each ideal bullseye aim to duck is achievable with at least0.15seconds of reaction margin. A perfect tournament is150points.

The main scene uses the same measured rider glove and painted field as Ring Run. After impact the target rotates175degrees while moving from shield contactx600 to returnx330, bringing the counterweight back toward the knight. Ducking swaps the standing rider for a matching crouched sprite. The aiming view marks the duck zone and shows the return countdown. It is an arcade representation, not historical reconstruction.

## State

Pause freezes course time. Blur and document visibility interruptions call pause. Restart clears the current run. Best completed score uses guarded localStorage under `quintain-best-v1`. Sound starts off; enabled cues follow actual judged events. No debug score injection or autoplay is shipped.

## Verification

`node --test execution/test_quintain.mjs` checks strike categories, one-shot judging, return timing, deadline ducking, no miss/dodge exploit, a perfect150point run, zero-idle run, frame partitioning and keyboard return reachability. Existing deployment workflow includes these tests. Root performs normal browser and independent verification; physical touchscreen and hidden-tab observations must remain separate from source inspection.

Build through `python3 execution/build_site.py` and `python3 execution/verify_site.py --deep`. Catalogue and sitemap are registered. Root regenerates share cards after final art. No push/deployment has been requested.

## Rebuild artwork

Run `python3 execution/prepare_quintain_art.py --source /Users/danielbally/.codex/generated_images/01a21e52-ce5c-7022-b87d-9a23b1ec8bab`. Source PNG filenames and checksums, output checksums and measured rig anchors are in `art.json`. Published WebP/JPEG files are self-contained; playing the game does not require the original generation folder. The new cover is an illustrative near-miss scene, not a captured gameplay screenshot.
