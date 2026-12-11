#!/usr/bin/env python3
"""Crop, shrink and record the generated Bird Race illustrations.

    /Users/danielbally/Git/.venv/bin/python3 execution/prepare_bird_race_art.py --source .tmp/bird-race-art

Each source PNG (Codex image generation, warm-paper background) has its paper made transparent, is cropped,
scaled to at most 640 px wide, and saved as experiments/bird-race/art/<name>.webp. The source and output
SHA-256 and the prompt go into experiments-source/bird-race/art.json, which is the provenance record.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import sys
from datetime import date
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'experiments/bird-race/art'
RECORD = ROOT / 'experiments-source/bird-race/art.json'
PAPER = (244, 239, 228)  # #f4efe4, also the page's --paper
THRESHOLD = 9  # per-channel distance still counted as paper
STYLE = ('Naturalist field-guide gouache and fine ink, strict side profile facing right, plain warm off-white paper '
         'background (#f4efe4), no text; generated with the peregrine image as the style reference.')
NAMES = ['peregrine', 'peregrine-stoop', 'gyrfalcon', 'annas-hummingbird', 'golden-eagle', 'common-swift', 'needletail',
         'homing-pigeon', 'merganser', 'mallard', 'common-eider', 'mute-swan', 'chaffinch', 'frigatebird', 'sprinter', 'car']


def sha(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def paper_alpha(rgb: Image.Image) -> Image.Image:
    """Alpha mask that is transparent where the paper shows: paper-coloured pixels reachable from the border,
    by largest single-channel distance, so pale subjects (a white swan) keep their colour."""
    r, g, b = ImageChops.difference(rgb, Image.new('RGB', rgb.size, PAPER)).split()
    near = ImageChops.lighter(ImageChops.lighter(r, g), b).point(lambda v: 0 if v <= THRESHOLD else 255)
    for x, y in ((0, 0), (rgb.width - 1, 0), (0, rgb.height - 1), (rgb.width - 1, rgb.height - 1)):
        if near.getpixel((x, y)) == 0:
            ImageDraw.floodfill(near, (x, y), 128)
    return near.point(lambda v: 0 if v == 128 else 255).filter(ImageFilter.GaussianBlur(1.2))


def cutout(image: Image.Image) -> Image.Image:
    """The image with its paper made transparent, cropped to the subject plus a margin."""
    rgb = image.convert('RGB')
    alpha = paper_alpha(rgb)
    out = rgb.convert('RGBA')
    out.putalpha(alpha)
    box = alpha.point(lambda v: 255 if v > 40 else 0).getbbox()
    if not box:
        raise ValueError('blank image')
    pad = 12
    return out.crop((max(0, box[0] - pad), max(0, box[1] - pad), min(rgb.width, box[2] + pad), min(rgb.height, box[3] + pad)))


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('--source', type=Path, required=True)
    args = parser.parse_args()
    prompts = {}
    listing = args.source / 'list.tsv'
    if listing.exists():
        for line in listing.read_text().splitlines():
            if '\t' in line:
                name, desc = line.split('\t', 1)
                prompts[name] = desc
    prompts.setdefault('peregrine', 'a peregrine falcon in level flapping flight (the style reference)')
    prompts.setdefault('sprinter', 'a generic male sprinter mid-stride in a plain vest, not a likeness of any real person')
    prompts.setdefault('car', 'a generic family sedan with no brand, badges or plate text')
    OUT.mkdir(parents=True, exist_ok=True)
    entries = []
    for name in NAMES:
        src = args.source / f'{name}.png'
        if not src.exists():
            print(f'missing {src}')
            return 1
        with Image.open(src) as image:
            art = cutout(image)
        art.thumbnail((640, 400))
        target = OUT / f'{name}.webp'
        art.save(target, 'WEBP', quality=86, method=6, exact=False)
        entries.append({'output': f'art/{name}.webp', 'output_sha256': sha(target), 'source': src.name, 'sha256': sha(src),
                        'subject': prompts.get(name, ''), 'size': list(art.size)})
        print(f'{name}: {art.size[0]}x{art.size[1]}, {target.stat().st_size // 1024} KB')
    RECORD.parent.mkdir(parents=True, exist_ok=True)
    RECORD.write_text(json.dumps({'generator': 'OpenAI image generation via Codex (generate_image.py)', 'generated': str(date.today()),
                                  'style': STYLE, 'inputs': entries}, indent=2) + '\n')
    print(f'Wrote {RECORD.relative_to(ROOT)}')
    return 0


if __name__ == '__main__':
    sys.exit(main())
