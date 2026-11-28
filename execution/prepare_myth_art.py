"""Prepare engraving-style illustrations for the Myth or Record? experiment.

Each source PNG has a parchment-coloured background. This divides every pixel
by the background tone (the median of the image border), so the paper becomes
white and the ink keeps its strength; on the page the image is drawn with
mix-blend-mode: multiply and sits directly on the page's own paper colour.

Usage:
    python3 execution/prepare_myth_art.py SRC.png OUT.webp [--size 800x600] [--crop-x 0.2,0.8] [--bg-from top]
    Crown: crop 110 px of sky off .tmp/dungeons/crown-wide.png, then --size 1200x446 --bg-from top
"""
from __future__ import annotations

import argparse
import sys
from pathlib import Path

try:
    import numpy as np
    from PIL import Image
except ImportError:  # pragma: no cover
    print("Needs Pillow and numpy: use /Users/danielbally/Git/.venv/bin/python3", file=sys.stderr)
    raise SystemExit(1)


QUALITY = 84  # fine engraving lines smear below about 80
GAMMA = 1.18                       # deepens midtones lost when the paper is divided out
STOPS = [0.0, 0.45, 0.8, 1.0]      # ink amount -> colour, from full ink to bare paper
TONES = [(52, 32, 18), (150, 108, 70), (222, 196, 160), (255, 255, 255)]


def whiten(im: Image.Image, bg_from: str = "border") -> Image.Image:
    arr = np.asarray(im.convert("RGB")).astype(float)
    h, w, _ = arr.shape
    band = max(4, min(h, w) // 40)
    if bg_from == "top":  # for art whose sides are drawn to the edge, e.g. walls
        border = arr[:band].reshape(-1, 3)
    else:
        border = np.concatenate([arr[:band].reshape(-1, 3), arr[-band:].reshape(-1, 3), arr[:, :band].reshape(-1, 3), arr[:, -band:].reshape(-1, 3)])
    bg = np.median(border, axis=0)
    norm = np.clip(arr / np.maximum(bg, 1), 0, 1)                # paper -> white, per channel
    lum = norm @ np.array([0.299, 0.587, 0.114])                  # how much ink, 0..1
    lum = np.clip(lum / 0.90, 0, 1)                               # near-white is paper: drops grain and bytes
    # Re-tint through a sepia gradient: paper stays white (so nothing shows as a box on
    # the page), midtones keep the warm wash of the original, full ink is a deep brown.
    lum = lum ** GAMMA
    out = np.stack([np.interp(lum, STOPS, [c[i] for c in TONES]) for i in range(3)], axis=-1)
    return Image.fromarray(np.clip(out, 0, 255).astype("uint8"), "RGB")


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("src", type=Path)
    ap.add_argument("out", type=Path)
    ap.add_argument("--size", default="1000x750", help="WxH; the image is cropped to this ratio, then resized")
    ap.add_argument("--crop-x", default="", help="keep this horizontal fraction range first, e.g. 0.2,0.8")
    ap.add_argument("--bg-from", choices=["border", "top"], default="border", help="where to sample the paper colour")
    args = ap.parse_args()
    if not args.src.exists():
        print(f"Missing {args.src}", file=sys.stderr)
        return 1
    im = Image.open(args.src)
    if args.crop_x:
        a, b = (float(x) for x in args.crop_x.split(","))
        im = im.crop((int(im.width * a), 0, int(im.width * b), im.height))
    tw, th = (int(x) for x in args.size.split("x"))
    ratio = tw / th
    if im.width / im.height > ratio:
        nw = int(im.height * ratio)
        x0 = (im.width - nw) // 2
        im = im.crop((x0, 0, x0 + nw, im.height))
    else:
        nh = int(im.width / ratio)
        y0 = (im.height - nh) // 2
        im = im.crop((0, y0, im.width, y0 + nh))
    im = whiten(im.resize((tw, th), Image.LANCZOS), args.bg_from)
    args.out.parent.mkdir(parents=True, exist_ok=True)
    im.save(args.out, quality=QUALITY, method=6)
    print(f"{args.out} {im.size} {args.out.stat().st_size // 1024} KB")
    return 0


if __name__ == "__main__":
    sys.exit(main())
