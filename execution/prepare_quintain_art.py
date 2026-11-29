"""Prepare checksum-verified generated Quintain artwork and normalized rig anchors."""
from pathlib import Path
import argparse
import hashlib
import json
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]

def prepare(source: Path) -> None:
    record_path = ROOT / 'experiments-source/quintain/art.json'
    record = json.loads(record_path.read_text())
    output = ROOT / 'experiments/quintain/art'
    output.mkdir(parents=True, exist_ok=True)
    for entry in record['inputs']:
        path = source / entry['source']
        if hashlib.sha256(path.read_bytes()).hexdigest() != entry['sha256']:
            raise ValueError(f'Changed image input: {path.name}')
        target = ROOT / entry['destination'] if 'destination' in entry else output / entry['output']
        target.parent.mkdir(parents=True, exist_ok=True)
        with Image.open(path) as image:
            image.thumbnail(tuple(entry.get('maximum', (1800,1100))))
            if target.suffix == '.jpg':
                image.convert('RGB').save(target, quality=92)
            else:
                image.save(target, 'WEBP', quality=90, method=6)
        entry['output_sha256'] = hashlib.sha256(target.read_bytes()).hexdigest()
    (output / 'meta.mjs').write_text('// Measured normalized anchors for generated artwork.\nexport const quintainArt = '+json.dumps(record['anchors'])+';\n')
    record_path.write_text(json.dumps(record, indent=2)+'\n')

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--source', type=Path, required=True)
    try:
        prepare(parser.parse_args().source)
    except (OSError, ValueError) as exc:
        raise SystemExit(str(exc)) from exc
