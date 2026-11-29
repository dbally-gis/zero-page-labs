"""Ensure Ring Run's deployed artwork retains its verified image data and cutout."""
from pathlib import Path
import hashlib
import json
import unittest
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]

class RingArtTests(unittest.TestCase):
    def test_deployed_art_matches_manifest_and_rider_is_transparent(self):
        manifest = json.loads((ROOT / 'experiments-source/ring-run/assets.json').read_text())
        self.assertEqual({a['file'] for a in manifest}, {'field-v2.webp', 'rider-v2.webp', 'stand-v2.webp'})
        for asset in manifest:
            path = ROOT / 'experiments/ring-run/art' / asset['file']
            self.assertEqual(hashlib.sha256(path.read_bytes()).hexdigest(), asset['sha256'])
            with Image.open(path) as image:
                self.assertEqual(list(image.size), asset['size'])
                if asset['file'] in {'rider-v2.webp','stand-v2.webp'}:
                    self.assertEqual(image.mode, 'RGBA')
                    self.assertEqual(image.getchannel('A').getextrema(), (0,255))

if __name__ == '__main__':
    unittest.main()
