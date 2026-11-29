---
generated_by: "OpenAI Codex (exact model variant not exposed)"
timestamp: "2026-11-28T22:38:34-06:00"
---

# The Quintain

Entry: experiments/quintain/. Baseline73582f9 in isolatedcodex/quintain worktree. Third medieval arcade game; native trilogy links join Westminster Tilt, Ring Run and Quintain. Published2026-11-28; catalogue retains the playable lab prototype classification.

Rules are deterministic in rules.mjs. Five passes, automatic shield contact at3seconds, centre20/edge10/miss0. Successful contact starts a counterweight return: bullseye1.1seconds vs edge1.45seconds, later passes shorten by0.025seconds per pass. Aim205orlower onscreen ducks at the exact return deadline for+10; remaining upright−10. Misses never award dodge points. Untouched play0; perfect play150.

Reuses Ring Run field, normal rider and lance bob. Root-suppliedarm/duckart and anchors live under experiments/quintain/art; avoid changing those without rebuilding provenance. Artwork is an original arcade illustration. It does not reconstruct a named historical match.

Node test_quintain.mjs is included in deployment workflow. Browser completion, pause, actual duck input, mobile viewport and physical touch evidence are recorded separately in SESSION.md by root.

## Art preparation and visible judgement

`execution/prepare_quintain_art.py --source <generated-image-folder>` verifies source checksums, converts the two transparent sprites and the960×640cover, and writes normalizedanchors. Inputs/outputs are recorded in experiments-source/quintain/art.json; originals remain in Codex generated_images. The main arm uses measured shield/pivot/bag anchors. Marked aiming targets (radius20/8) match scoring; decorative shield shape is not a scoring boundary. Final returnangle175degrees provides helmet clearance for the duck pose. Parent first normal-UIpass earned30points by striking then holdingDown.

## Mobile controls — 2026-11-28
Shared convention: Up left, Down right,48px minimum button height directly under aiming view. Hold to aim at220units/second or drag vertically. After a successful Quintain strike, Down is a direct duck command registered at press time, including taps shorter than a frame. Position remains low after release until the player steers again; no need to hold while the weight passes. Dragging into the green zone remains valid. Never grant dodge points on a missed shield.
