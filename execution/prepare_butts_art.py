"""Prepare the painted art for experiments/at-the-butts from imagegen renders.

Inputs (in --src): 01-range-clean.png, 01-range-night.png (the same scene at night), 02-butt.png, k-draw.png and
k-brace.png (archer on magenta, full frame), r-<rival>-draw.png and r-<rival>-brace.png
(each rival edited from the archer renders, same pose and frame), p-<rival>.png (square
woodcut portraits in a round medallion), s-arrows.png (two arrows on magenta),
s-pennant.png and s-smoke.png (on magenta).
Outputs (in --out): webp files plus meta.mjs with the measurements scene.mjs needs.

    /Users/danielbally/Git/.venv/bin/python3 execution/prepare_butts_art.py \
        --src "/Volumes/Extreme SSD/AI_Workspace_Temp/zero-page-labs/.tmp/butts-art" \
        --out experiments/at-the-butts/art
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

VIEW_W, VIEW_H = 1600, 900  # scene viewBox, same 16:9 as the renders


def chroma_key(path: Path) -> np.ndarray:
    """RGBA array with the magenta background keyed out and a soft edge band."""
    a = np.asarray(Image.open(path).convert("RGB")).astype(np.int32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    hard = (r > 170) & (b > 150) & (g < 120) & (np.abs(r - b) < 90)
    hard = ndimage.binary_opening(hard, iterations=1)
    edge = ndimage.binary_dilation(hard, iterations=3) & ~hard
    magenta = np.clip(((r + b) / 2 - g - 60) / 80, 0, 1)
    alpha = np.where(hard, 0, np.where(edge, (1 - magenta) * 255, 255))
    # Smoke is translucent: everything not near-magenta keeps its own pull toward grey
    r = np.where(edge, np.minimum(r, g + 60), r)
    b = np.where(edge, np.minimum(b, g + 60), b)
    # Despill: thin lines (the bowstring) are tinted magenta right through, not only at the edge.
    # Pull back whatever red and blue both rise above green together; reds (low blue) are untouched.
    spill = np.clip(np.minimum(r, b) - g - 25, 0, None)
    r, b = r - spill, b - spill
    return np.dstack([r, g, b, alpha]).clip(0, 255).astype(np.uint8)


def smoke_key(path: Path) -> np.ndarray:
    """Smoke is a translucent grey over magenta: alpha from how far green has risen toward red."""
    a = np.asarray(Image.open(path).convert("RGB")).astype(np.float64)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    alpha = np.clip((g - 20) / 200, 0, 1)            # magenta has g≈0; pale smoke g≈220
    alpha = np.where(alpha < 0.08, 0, alpha)
    grey = np.clip(g / np.maximum(alpha, 1e-3), 0, 255)  # unpremultiply roughly toward the smoke's grey
    grey = np.where(alpha > 0, np.minimum(grey, 245), 0)
    return np.dstack([grey, grey, grey * 1.02, alpha * 255]).clip(0, 255).astype(np.uint8)


def bbox(alpha: np.ndarray, thresh: int = 40, pad: int = 4) -> tuple[int, int, int, int]:
    ys, xs = np.where(alpha > thresh)
    return max(xs.min() - pad, 0), max(ys.min() - pad, 0), min(xs.max() + pad + 1, alpha.shape[1]), min(ys.max() + pad + 1, alpha.shape[0])


def save_webp(arr: np.ndarray, path: Path, width: int | None = None, quality: int = 82) -> tuple[int, int]:
    im = Image.fromarray(arr)
    if width and width != im.width:
        im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    im.save(path, "WEBP", quality=quality, method=6)
    return im.width, im.height


# Measured by hand on a 50-unit grid over the renders (2026-12-03), in viewBox units.
# Detection was unreliable: the butt's mark is parchment-coloured like the turf highlights.
RANGE = {"mark": [422.5, 430.5], "markR": 3.5, "poleTop": [605.5, 312.5], "poleBase": [592.0, 475.0],
         "chimney": [143.0, 272.0], "mid": [470.0, 520.0]}
BUTT = {"mark": [798.0, 413.0], "markR": 150.0, "centreX": 805.0, "base": 750.0,
        # half-width of the turf mound at heights (y in viewBox units), top to bottom
        "profile": [[45, 250], [100, 325], [250, 500], [413, 590], [600, 670], [750, 710]]}


RIVALS = ("walter", "hugh", "richard")
PORTRAIT_R = 0.495   # the medallion's outer ring as a fraction of the square's side, measured on the renders


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--src", type=Path, required=True)
    ap.add_argument("--out", type=Path, required=True)
    args = ap.parse_args()
    s = args.src
    rng_src = s / "01-range-clean.png"  # 01-range.png with the chimney smoke patched from 01-range-v2.png
    need = [rng_src, s / "01-range-night.png", s / "02-butt.png", s / "k-draw.png", s / "k-brace.png", s / "s-arrows.png", s / "s-pennant.png", s / "s-smoke.png"]
    need += [s / f"r-{n}-{pose}.png" for n in RIVALS for pose in ("draw", "brace")] + [s / f"p-{n}.png" for n in RIVALS]
    missing = [p.name for p in need if not p.exists()]
    if missing:
        raise SystemExit(f"Missing renders in {s}: {', '.join(missing)}")
    out = args.out
    out.mkdir(parents=True, exist_ok=True)
    meta: dict = {"view": [VIEW_W, VIEW_H]}

    save_webp(np.asarray(Image.open(rng_src).convert("RGB")), out / "range.webp", 1920, 80)
    # The night painting is an edit of the day one at the same framing; size it to match exactly
    night = Image.open(s / "01-range-night.png").convert("RGB").resize(Image.open(rng_src).size, Image.LANCZOS)
    save_webp(np.asarray(night), out / "range-night.webp", 1920, 80)
    save_webp(np.asarray(Image.open(s / "02-butt.png").convert("RGB")), out / "butt.webp", 1600, 70)  # woodcut hatching is heavy; 1600 matches the viewBox
    meta["range"], meta["butt"] = RANGE, BUTT

    figures = [("archer", "k")] + [(f"rival-{n}", f"r-{n}") for n in RIVALS]
    for fig, prefix in figures:
        for pose in ("draw", "brace"):
            k = chroma_key(s / f"{prefix}-{pose}.png")
            # Keep only the archer: the largest connected opaque piece plus anything big touching it (the bow)
            solid = k[..., 3] > 128
            labels, n = ndimage.label(ndimage.binary_dilation(solid, iterations=4))
            sizes = ndimage.sum(solid, labels, range(1, n + 1))
            keep = np.isin(labels, 1 + np.where(sizes >= sizes.max() * 0.02)[0])
            k[..., 3] = np.where(keep, k[..., 3], 0)
            x0, y0, x1, y1 = bbox(k[..., 3])
            H, W = k.shape[:2]
            crop = k[y0:y1, x0:x1]
            save_webp(crop, out / f"{fig}-{pose}.webp", min(crop.shape[1], 1100))
            # Placement in the viewBox (the render is 16:9 like the viewBox, drawn edge to edge)
            meta[f"{fig.replace('-', '_')}_{pose}"] = {"x": round(x0 / W * VIEW_W, 1), "y": round(y0 / H * VIEW_H, 1),
                                      "w": round((x1 - x0) / W * VIEW_W, 1), "h": round((y1 - y0) / H * VIEW_H, 1)}

        # Arrow tip in the full-draw pose: leftmost opaque pixel of the thin horizontal shaft
        k = chroma_key(s / f"{prefix}-draw.png")
        H, W = k.shape[:2]
        solid = k[..., 3] > 128
        rows = np.arange(int(H * 0.25), int(H * 0.6))
        best = None
        for y in rows:
            xs = np.where(solid[y])[0]
            if len(xs) and (best is None or xs.min() < best[0]):
                best = (xs.min(), y)
        meta[f"{fig.replace('-', '_')}_draw"]["tip"] = [round(best[0] / W * VIEW_W, 1), round(best[1] / H * VIEW_H, 1)]

    # Portraits: the woodcut medallion, cut to its circle
    for n in RIVALS:
        im = Image.open(s / f"p-{n}.png").convert("RGB")
        side = min(im.size)
        im = im.crop(((im.width - side) // 2, (im.height - side) // 2, (im.width + side) // 2, (im.height + side) // 2)).resize((360, 360), Image.LANCZOS)
        yy, xx = np.mgrid[0:360, 0:360]
        d = np.hypot(xx - 179.5, yy - 179.5)
        alpha = np.clip((PORTRAIT_R * 360 - d) * 1.5 + 0.5, 0, 1) * 255   # 1 px soft edge
        save_webp(np.dstack([np.asarray(im), alpha.astype(np.uint8)]), out / f"portrait-{n}.webp", None, 84)

    # Two arrows on one sheet: split by the empty column between them
    arr = chroma_key(s / "s-arrows.png")
    cols = (arr[..., 3] > 40).any(axis=0)
    xs = np.where(cols)[0]
    gaps = np.where(np.diff(xs) > 20)[0]
    split = (xs[gaps[0]] + xs[gaps[0] + 1]) // 2 if len(gaps) else arr.shape[1] // 2
    for name, part in (("arrow-red", arr[:, :split]), ("arrow-blue", arr[:, split:])):
        x0, y0, x1, y1 = bbox(part[..., 3])
        crop = part[y0:y1, x0:x1]
        save_webp(crop, out / f"{name}.webp", min(crop.shape[1], 120))
        # The shaft ends (the point, buried in turf) at the bottom: record where, as a fraction of width
        bottom = np.where(crop[-6:, :, 3].max(axis=0) > 128)[0]
        meta[name] = {"aspect": round(crop.shape[1] / crop.shape[0], 4), "foot": round(float(bottom.mean()) / crop.shape[1], 4)}

    pen = chroma_key(s / "s-pennant.png")
    x0, y0, x1, y1 = bbox(pen[..., 3])
    crop = pen[y0:y1, x0:x1]
    save_webp(crop, out / "pennant.webp", min(crop.shape[1], 600))
    meta["pennant"] = {"aspect": round(crop.shape[1] / crop.shape[0], 4)}

    smk = smoke_key(s / "s-smoke.png")
    x0, y0, x1, y1 = bbox(smk[..., 3], thresh=20)
    crop = smk[y0:y1, x0:x1]
    save_webp(crop, out / "smoke.webp", min(crop.shape[1], 500))
    meta["smoke"] = {"aspect": round(crop.shape[1] / crop.shape[0], 4)}

    (out / "meta.mjs").write_text(
        "// Generated by execution/prepare_butts_art.py; do not edit by hand.\n"
        f"export const art = {json.dumps(meta, indent=2)};\n", encoding="utf-8")
    total = sum(p.stat().st_size for p in out.glob("*.webp"))
    print(json.dumps({"files": len(list(out.glob('*.webp'))), "kb": round(total / 1024), **meta}, indent=1))


if __name__ == "__main__":
    main()
