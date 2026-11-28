"""Convert Ring Run's generated PNG assets to web images; verify source hashes."""
from pathlib import Path
import argparse
import hashlib
import json
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[1]

def prepare(source: Path) -> None:
    manifest = json.loads((ROOT / 'experiments-source/ring-run/art.json').read_text())
    output = ROOT / 'experiments/ring-run/art'
    output.mkdir(parents=True, exist_ok=True)
    assets = []
    for entry in manifest['inputs']:
        path = source / entry['file']
        if hashlib.sha256(path.read_bytes()).hexdigest() != entry['sha256']:
            raise ValueError(f'Changed source: {path.name}')
        with Image.open(path) as image:
            image.thumbnail(tuple(entry['maximum']))
            target = output / entry['output']
            image.save(target, 'WEBP', quality=90, method=6)
            record = {'file': target.name, 'size': list(image.size), 'mode': image.mode,
                      'sha256': hashlib.sha256(target.read_bytes()).hexdigest()}
            if image.mode == 'RGBA':
                record['alpha_range'] = list(image.getchannel('A').getextrema())
            assets.append(record)
    (ROOT / 'experiments-source/ring-run/assets.json').write_text(json.dumps(assets, indent=2)+'\n')
    with Image.open(output / 'field.webp') as field:
        cover = ImageOps.fit(field.convert('RGB'), (960,640), method=Image.Resampling.LANCZOS)
        cover.save(ROOT / 'assets/experiment-ring-run.jpg', quality=92)

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--source', type=Path, required=True)
    try:
        prepare(parser.parse_args().source)
    except (OSError, ValueError) as exc:
        raise SystemExit(str(exc)) from exc
