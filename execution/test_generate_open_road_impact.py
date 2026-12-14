"""Exercise the impact sound installer without making billed requests."""
from pathlib import Path
import unittest
from unittest.mock import patch

from execution import generate_open_road_impact as generator


class ImpactTakes(unittest.TestCase):
    @patch.object(generator, 'normalize', return_value=b'audio')
    @patch.object(generator.subprocess, 'run')
    @patch.object(Path, 'exists', return_value=True)
    def test_saved_take_is_reused(self, exists, run, normalize):
        cue = dict(name='saved', duration=1.0)
        self.assertEqual(generator.render(cue, Path('recordings')), b'audio')
        run.assert_not_called()

    @patch.object(generator.subprocess, 'check_output', side_effect=[b'audio', bytes([128])*8000])
    def test_silent_file_is_rejected(self, output):
        with self.assertRaises(ValueError):
            generator.normalize(Path('silent.mp3'), 1.)

    @patch.object(generator.subprocess, 'check_output', side_effect=[b'audio', bytes([0, 255])*100])
    def test_short_file_is_rejected(self, output):
        with self.assertRaises(ValueError):
            generator.normalize(Path('short.mp3'), 1.)
