#!/usr/bin/env python3
"""Cut out and record the generated Play Like Prey illustrations.

    /Users/danielbally/Git/.venv/bin/python3 execution/prepare_play_like_prey_art.py --source .tmp/cat-toys-art

Cat poses keep their whole 3:2 canvas (scaled to 768x512) so every pose shares one scale; the subject's
bounding box is measured and written to art/meta.json so the page can stand each pose on the floor.
Toys are cropped to the subject. Provenance (source and output SHA-256) goes to experiments-source/play-like-prey/art.json.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import sys
from datetime import date
from pathlib import Path

from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))
from prepare_bird_race_art import cutout, paper_alpha  # noqa: E402  (flood-fill paper removal, keeps pale fur)

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'experiments/play-like-prey/art'
RECORD = ROOT / 'experiments-source/play-like-prey/art.json'
COATS = {'tabby': '', 'tuxedo': 'tuxedo-', 'ragdoll': 'ragdoll-'}  # tabby sources have no prefix
POSES = ['idle', 'alert', 'stalk', 'run', 'wiggle', 'pounce', 'catch', 'catch-wand', 'catch-ribbon', 'bored', 'frustrated']
TOYS = ['wand', 'mouse', 'ribbon']
CANVAS = (768, 512)
WAND_TUFT = (700, 505, 1160, 885)  # source pixels: the feather tuft and its tie, below the stick


def sha(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('--source', type=Path, required=True)
    src_dir = parser.parse_args().source
    OUT.mkdir(parents=True, exist_ok=True)
    entries, meta = [], {'canvas': list(CANVAS), 'poses': {}, 'toys': {}}
    jobs = [(f'{prefix}{pose}.png', f'{coat}-{pose}.webp', 'pose', coat, pose) for coat, prefix in COATS.items() for pose in POSES]
    jobs += [(f'toy-{toy}.png', f'toy-{toy}.webp', 'toy', None, toy) for toy in TOYS]
    for src_name, out_name, kind, coat, name in jobs:
        src = src_dir / src_name
        if not src.exists():
            print(f'missing {src}')
            return 1
        with Image.open(src) as image:
            full = image.convert('RGB')
        if kind == 'pose':  # keep the whole canvas so every pose shares one scale
            canvas = full.convert('RGBA')
            canvas.putalpha(paper_alpha(full))
            canvas = canvas.resize(CANVAS, Image.LANCZOS)
            bbox = canvas.getchannel('A').point(lambda v: 255 if v > 60 else 0).getbbox()
            meta['poses'].setdefault(coat, {})[name] = [round(bbox[0] / CANVAS[0], 4), round(bbox[1] / CANVAS[1], 4),
                                                       round(bbox[2] / CANVAS[0], 4), round(bbox[3] / CANVAS[1], 4)]
            art = canvas
        else:
            if name == 'wand':  # on a string, only the feather tuft shows: cut it out and hang it straight down from its tie
                tuft = full.convert('RGBA')
                tuft.putalpha(paper_alpha(full))
                tuft = tuft.crop(WAND_TUFT).rotate(45, resample=Image.BICUBIC, expand=True)
                art = tuft.crop(tuft.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox())
            else:
                art = cutout(full)
            art.thumbnail((360, 240))
            meta['toys'][name] = list(art.size)
        target = OUT / out_name
        art.save(target, 'WEBP', quality=86, method=6, exact=False)
        entries.append({'output': f'art/{out_name}', 'output_sha256': sha(target), 'source': src_name, 'sha256': sha(src)})
        print(f'{out_name}: {art.size[0]}x{art.size[1]}, {target.stat().st_size // 1024} KB')
    (OUT / 'meta.json').write_text(json.dumps(meta, indent=1) + '\n')
    RECORD.parent.mkdir(parents=True, exist_ok=True)
    RECORD.write_text(json.dumps({
        'generator': 'OpenAI image generation via Codex (generate_image.py)', 'generated': str(date.today()),
        'style': 'Naturalist gouache and fine ink on warm paper (#f4efe4); tabby poses generated from the Bird Race peregrine as style reference, '
                 'tuxedo and ragdoll poses from the matching tabby pose plus that coat\'s idle image.',
        'rejected': 'First tabby "bored" (looked attentive) and "frustrated" (tail held high, which reads as a friendly greeting) were regenerated.',
        'wand': 'toy-wand.webp is the feather tuft only, cropped from the wand image and rotated 45 degrees to hang from its tie (2026-12-13).',
        'added': 'run (chase) and catch-wand / catch-ribbon poses for each coat after review: each from that coat\'s idle and catch images plus the toy image.',
        'inputs': entries}, indent=2) + '\n')
    print(f'Wrote {RECORD.relative_to(ROOT)}')
    return 0


if __name__ == '__main__':
    sys.exit(main())
