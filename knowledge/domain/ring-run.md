---
generated_by: "OpenAI Codex (exact model variant not exposed)"
timestamp: "2026-11-28T14:18:44-06:00"
---

# Ring Run

Static browser game under `experiments/ring-run/`, baseline bcdbe95 in isolated codex/ring-run worktree. Build uses the established site allowlist and catalogue generation. Local launch: `python3 -m http.server 5206 --bind 127.0.0.1 --directory dist`.

Reuses the exact Westminster Tilt9546dd0 gallop-bob function, vertical aim convention and steering speed. Ring-specific judgement, streaks and deterministic courses are isolated in rules.mjs; scene and UI own no scoring authority. Game has five courses × six pairs; each pair offers wide10/small30, max one catch, multiplier2 at4 successive catches and3 at8. Continuous within each course; intermission waits for Next course.

Approved look: painted tournament concept from current chat. Field/rider generated separately, spear/targets rendered in SVG. Source asset hashes and generator provenance are under experiments-source/ring-run. Horse pose is a single sprite with bob. Desktop aiming view overlays the field; mobile aiming view appears below it. This avoids losing sight of the approach while moving the pointer.

Root and fresh verifier checks are recorded in SESSION.md. Physical touch, first-time human comprehension and Daniel’s feel/art verdict remain separate from browser and deterministic rules evidence. No publication authorization in the build request.

## 2026-11-28 — Idle-score balance

Original passive baseline:130points/11of30rings. Both options now alternate between upper and lower bands outside the resting lance’s complete130±27bob envelope. Untouched run is0/30; aimed wide and small targets remain reachable for perfect runs. Best records use ring-run-best-v2 after this rebalance; the earlier stored value is preserved but not compared.

## Hit/miss feedback

Feedback consumes judged events and actual awarded points; presentation never awards points itself. A catch produces gold impact rays/halo and floating points in the side view, a tick/+points card in the aiming view, green scored ribbon and score-counter emphasis. A miss shows grey cross/MISS with explicit no-points text. Effects last1.6course-seconds, so pause freezes the SVG result; restart/new course clear the DOM feedback state. Reduced-motion preference removes burst expansion and score scaling while retaining static positive cues.

## Painted graphics upgrade

Replaced the original field/rider with three v2 imagegen assets, using actual Westminster Tilt art as reference. Metadata generation records measured glove[0.605,0.31] and rider pivot; the lance root follows body translation/rotation, while its tip still uses the exact existing judged aim. A carved stand image replaces flat timber paths. Lower chains route beside the upper ring, and score tags sit to the side rather than covering a hole. Illustrated aim background is faded for legibility; rings/lance have metal/wood shading. Scoring and catch/miss logic are unchanged.
