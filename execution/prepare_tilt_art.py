"""Prepare the painted art for experiments/westminster-tilt from imagegen renders.

Inputs (in --src): 01-backdrop.png, c-<id>.png (challenger-card portraits), a-<id>.png
(down-the-lance aiming close-ups), k-<id>.png (knight on magenta), h-<id>.png (same horse,
rider removed, on magenta, pixel-aligned with k-).
Outputs (in --out): webp files plus meta.mjs with the measurements scene.mjs needs.

    /Users/danielbally/Git/.venv/bin/python3 execution/prepare_tilt_art.py \
        --src "/Volumes/Extreme SSD/AI_Workspace_Temp/zero-page-labs/.tmp/tilt-art" \
        --out experiments/westminster-tilt/art
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

KNIGHTS = {"player": "right", "henry": "left", "knyvet": "left", "courtenay": "left", "neville": "left"}
SPRITE_W = 1000      # px; the near knight is ~585 viewBox units wide, ~1.1 px/unit on a 2x desktop
CLOSEUP_W = 960
BACKDROP_W = 1920
VIEW_W, VIEW_H = 1600, 640  # scene viewBox
AIM_W, AIM_H = 400, 260     # aim viewBox; rules.ZONES: helm 34-96, body 96-172, saddle 172-200, tilt 200+
AIM_TILT, AIM_RING_X = 200, 200
AIM_PX = 1200
# Lances carry the jouster's colours. Two renders came out wrong: your lance matched Courtenay's
# red and white, and Henry's close-up lance was red, not the purple of his side view. Red stripe
# pixels inside each band are repainted, keeping their shading. Points are fractions of (W, H);
# half-width is a fraction of H.
LANCE_RECOLOR = {
    "k-player": {"p0": (0.44, 0.348), "p1": (0.93, 0.255), "hw": 0.016, "to": (58, 44, 28)},   # PLAYER trim, dark brown
    "a-henry": {"p0": (-0.05, -0.05), "p1": (0.31, 0.43), "hw": 0.055, "to": (111, 42, 140)},  # Henry's purple
}


def recolor_lance(rgb: np.ndarray, name: str) -> np.ndarray:
    spec = LANCE_RECOLOR.get(name)
    if not spec:
        return rgb
    H, W = rgb.shape[:2]
    yy, xx = np.mgrid[0:H, 0:W]
    (x0, y0), (x1, y1) = [(a * W, b * H) for a, b in (spec["p0"], spec["p1"])]
    dx, dy = x1 - x0, y1 - y0
    t = ((xx - x0) * dx + (yy - y0) * dy) / (dx * dx + dy * dy)
    dist = np.abs((xx - x0) * dy - (yy - y0) * dx) / np.hypot(dx, dy)
    r, g, b = (rgb[..., i].astype(float) for i in range(3))
    red = (r > g + 50) & (r > b + 40) & (g < 120)   # saturated red only; the cream stripes stay cream
    band = (t >= 0) & (t <= 1) & (dist <= spec["hw"] * H) & red
    shade = np.clip(r / 170.0, 0.35, 1.4)[..., None]
    out = rgb.copy()
    out[band, :3] = np.clip(np.array(spec["to"])[None, None, :] * shade, 0, 255)[band]
    return out


def chroma_key(path: Path) -> np.ndarray:
    """RGBA array with the magenta background keyed out; soft alpha only in a thin edge band.

    Purple and red cloth sit close to magenta, so the soft key must not touch the interior.
    """
    a = np.asarray(Image.open(path).convert("RGB")).astype(np.int32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    hard = (r > 170) & (b > 170) & (g < 120) & (np.abs(r - b) < 70)
    hard = ndimage.binary_opening(hard, iterations=1)  # isolated magenta-ish pixels inside cloth stay opaque
    edge = ndimage.binary_dilation(hard, iterations=3) & ~hard
    magenta = np.clip(((r + b) / 2 - g - 60) / 80, 0, 1)
    alpha = np.where(hard, 0, np.where(edge, (1 - magenta) * 255, 255))
    r = np.where(edge, np.minimum(r, g + 60), r)
    b = np.where(edge, np.minimum(b, g + 60), b)
    return np.dstack([r, g, b, alpha]).clip(0, 255).astype(np.uint8)


def rider_mask(k: np.ndarray, h: np.ndarray) -> np.ndarray:
    """Pixels of the knight image that the riderless horse does not have: rider and lance."""
    diff = np.abs(k[..., :3].astype(int) - h[..., :3].astype(int)).sum(axis=2)
    m = (k[..., 3] > 128) & ((diff > 90) | (h[..., 3] < 128))
    m = ndimage.binary_opening(m, iterations=2)       # drop speckle where the repaint differs slightly
    labels, n = ndimage.label(m)
    if n == 0:
        return m
    sizes = ndimage.sum(m, labels, range(1, n + 1))
    keep = np.isin(labels, 1 + np.where(sizes >= sizes.max() * 0.08)[0])  # rider+lance, plus big pieces like the plume
    return ndimage.binary_dilation(keep, iterations=3) & (k[..., 3] > 0)


def save_webp(arr: np.ndarray, path: Path, width: int, quality: int = 82) -> tuple[int, int]:
    im = Image.fromarray(arr)
    h = round(im.height * width / im.width)
    im.resize((width, h), Image.LANCZOS).save(path, "WEBP", quality=quality, method=6)
    return width, h


def prepare_knight(src: Path, out: Path, kid: str, facing: str) -> dict:
    k = recolor_lance(chroma_key(src / f"k-{kid}.png"), f"k-{kid}")
    h = chroma_key(src / f"h-{kid}.png")
    rider = rider_mask(k, h)
    r = k.copy()
    r[..., 3] = np.where(rider, k[..., 3], 0)

    ys, xs = np.where(k[..., 3] > 40)
    pad = 6
    x0, y0, x1, y1 = xs.min() - pad, ys.min() - pad, xs.max() + pad, ys.max() + 1
    crop = lambda a: a[y0:y1, x0:x1]
    kc, hc, rc = crop(k), crop(h), crop(r)
    w_px, h_px = kc.shape[1], kc.shape[0]

    solid = kc[..., 3] > 128
    cols = solid.sum(axis=0)
    thick = np.where(cols > 60)[0]          # the lance is thin; horse and rider are thick
    lance_cols = np.where(cols > 0)[0]
    if facing == "right":
        tip_x, nose_x = lance_cols.max(), thick.max()
    else:
        tip_x, nose_x = lance_cols.min(), thick.min()
    tip_y = np.where(solid[:, tip_x - 3 if facing == "right" else tip_x + 3])[0].mean()
    rys, rxs = np.where(crop(rider))
    seat = (float(np.median(rxs)) / w_px, float(rys.max()) / h_px) if len(rxs) else (0.5, 0.5)

    for name, arr in (("k", kc), ("h", hc), ("r", rc)):
        save_webp(arr, out / f"{name}-{kid}.webp", SPRITE_W)
    return {
        "aspect": round(w_px / h_px, 4),
        "tip": [round(tip_x / w_px, 4), round(float(tip_y) / h_px, 4)],
        "nose": round(nose_x / w_px, 4),
        "seat": [round(seat[0], 4), round(seat[1], 4)],
    }


def barrier_band(img: Image.Image) -> tuple[float, float]:
    """Rows of the green-and-white tilt barrier, as fractions of image height."""
    a = np.asarray(img.convert("RGB")).astype(int)
    green = (a[..., 1] > a[..., 0] + 10) & (a[..., 1] > a[..., 2] + 5)  # painted green is dull olive
    rows = np.where(green.mean(axis=1) > 0.12)[0]
    if not len(rows):
        raise SystemExit("Could not find the green tilt barrier in the backdrop")
    rail = round(a.shape[0] * 0.015)  # the wooden top rail sits just above the stripes
    return (rows.min() - rail) / a.shape[0], rows.max() / a.shape[0]


def prepare_aim(src: Path, out: Path, kid: str) -> dict:
    """Place a down-the-lance close-up so its barrier rail starts the TILT band (y 200).

    The painting is scaled to at least cover the 400x260 view; the visor slit and the
    chest are then checked against the HELM and BODY bands.
    """
    img = Image.open(src / f"a-{kid}.png").convert("RGB")
    a = recolor_lance(np.asarray(img), f"a-{kid}").astype(int)
    H, W = a.shape[:2]
    green = (a[..., 1] > a[..., 0] + 10) & (a[..., 1] > a[..., 2] + 5)
    gfrac = green.mean(axis=1)
    lo = int(H * 0.6)
    stripes = lo + int(np.argmax(np.convolve(gfrac[lo:] > 0.25, np.ones(5), "same") >= 5))
    rail = (stripes - round(H * 0.02)) / H              # wooden rail with gold knobs above the stripes
    lum = a.mean(axis=2)
    # the visor slit is the darkest thin line in the helm column; a row mean is swamped by shading
    xs0, xs1 = int(W * 0.41), int(W * 0.53)
    helm = lum[int(H * 0.15):int(H * 0.36), xs0:xs1]
    visor = (int(H * 0.15) + int(np.argmin(np.percentile(helm, 10, axis=1)))) / H
    xs0, xs1 = int(W * 0.36), int(W * 0.58)
    row = lum[int(visor * H), xs0:xs1]
    dark = np.where(row < np.percentile(row, 15))[0]
    cx = (xs0 + float(np.median(dark))) / W
    dh = max(AIM_H * 1.0, AIM_W / (W / H))
    y0 = AIM_TILT - rail * dh
    dw = dh * W / H
    x0 = min(0.0, max(AIM_W - dw, AIM_RING_X - cx * dw))
    if y0 > 0 or y0 + dh < AIM_H:
        dh = max(dh, (AIM_TILT) / rail)                 # grow until the top is covered too
        y0 = AIM_TILT - rail * dh
        dw = dh * W / H
        x0 = min(0.0, max(AIM_W - dw, AIM_RING_X - cx * dw))
    # nudge down so the visor sits mid-HELM band (65): the top stays covered and the rail moves at most 15 into TILT
    shift = max(0.0, min(-y0, 65 - (y0 + visor * dh), 15.0))
    y0 += shift
    visor_y = y0 + visor * dh
    chest_y = y0 + 0.52 * dh
    if not 40 <= visor_y <= 90 or not 96 <= chest_y <= 172:
        raise SystemExit(f"a-{kid}: visor at {visor_y:.0f} or chest at {chest_y:.0f} misses the HELM/BODY bands")
    save_webp(a.astype(np.uint8), out / f"a-{kid}.webp", AIM_PX, 80)
    return {"x": round(x0, 1), "y": round(y0, 1), "w": round(dw, 1), "h": round(dh, 1),
            "visor": round(visor_y, 1), "rail": round(AIM_TILT + shift, 1), "helmX": round(x0 + cx * dw, 1)}


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--src", type=Path, required=True)
    ap.add_argument("--out", type=Path, required=True)
    args = ap.parse_args()
    missing = [p for p in ["01-backdrop.png"] + [f"{t}-{k}.png" for k in KNIGHTS for t in "kh"]
               + [f"{t}-{k}.png" for k in KNIGHTS if k != "player" for t in "ca"] if not (args.src / p).exists()]
    if missing:
        raise SystemExit(f"Missing renders in {args.src}: {', '.join(missing)}")
    args.out.mkdir(parents=True, exist_ok=True)

    meta: dict = {"knights": {}, "aim": {}}
    bd = Image.open(args.src / "01-backdrop.png").convert("RGB")
    top, bottom = barrier_band(bd)
    # The backdrop is drawn with preserveAspectRatio slice into the 1600x640 viewBox
    scale = max(VIEW_W / bd.width, VIEW_H / bd.height)
    off_y = (VIEW_H - bd.height * scale) / 2
    meta["barrier"] = [round(top * bd.height * scale + off_y, 1), round(bottom * bd.height * scale + off_y, 1)]
    save_webp(np.asarray(bd), args.out / "backdrop.webp", BACKDROP_W, quality=80)

    for kid in KNIGHTS:
        if kid != "player":
            save_webp(np.asarray(Image.open(args.src / f"c-{kid}.png").convert("RGB")), args.out / f"c-{kid}.webp", CLOSEUP_W, 80)
    for kid, facing in KNIGHTS.items():
        meta["knights"][kid] = prepare_knight(args.src, args.out, kid, facing)
        if kid != "player":
            meta["aim"][kid] = prepare_aim(args.src, args.out, kid)

    (args.out / "meta.mjs").write_text(
        "// Generated by execution/prepare_tilt_art.py; do not edit by hand.\n"
        f"export const art = {json.dumps(meta, indent=2)};\n", encoding="utf-8")
    total = sum(p.stat().st_size for p in args.out.glob("*.webp"))
    print(json.dumps({"files": len(list(args.out.glob('*.webp'))), "kb": round(total / 1024), **meta}, indent=1))


if __name__ == "__main__":
    main()
