"""Check the generated dummy and duck artwork shipped by The Quintain."""
from pathlib import Path
import hashlib
import json
import unittest
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]

class QuintainArtTests(unittest.TestCase):
    def test_verified_cutouts_and_measured_anchors(self):
        data = json.loads((ROOT / 'experiments-source/quintain/art.json').read_text())
        for entry in data['inputs']:
            target = ROOT / entry['destination'] if 'destination' in entry else ROOT / 'experiments/quintain/art' / entry['output']
            self.assertEqual(hashlib.sha256(target.read_bytes()).hexdigest(), entry['output_sha256'])
            with Image.open(target) as image:
                if target.suffix == '.webp':
                    self.assertEqual(image.mode, 'RGBA')
                    self.assertEqual(image.getchannel('A').getextrema(), (0,255))
        for name in ['shield','pivot','bag']:
            self.assertTrue(all(0<v<1 for v in data['anchors']['arm'][name]))
        self.assertLess(data['anchors']['arm']['shield'][0],data['anchors']['arm']['pivot'][0])
        self.assertGreater(data['anchors']['arm']['bag'][0],data['anchors']['arm']['pivot'][0])

if __name__ == '__main__':
    unittest.main()
