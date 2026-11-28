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
