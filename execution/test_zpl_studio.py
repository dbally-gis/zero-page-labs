#!/usr/bin/env python3
"""Refutation and unit tests for the Zero Page Labs Release, QA & Launch Studio."""
from __future__ import annotations

import json
import sys
import tempfile
import unittest
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT / "execution") not in sys.path:
    sys.path.insert(0, str(ROOT / "execution"))

import studio_canary
import studio_launch
import studio_qa
import studio_sync


class StudioRefutationTests(unittest.TestCase):
    def test_canary_catches_slashless_relative_asset_trap(self) -> None:
        """Popper's Shield: a page served 200 on slashless URL with relative CSS and no guard MUST fail."""
        with tempfile.TemporaryDirectory() as tmp:
            site = Path(tmp)
            exp = site / "experiments" / "broken"
            exp.mkdir(parents=True)
            (exp / "style.css").write_text("body { background: #f4f1e9; }\n")
            (exp / "index.html").write_text(
                '<!doctype html><html><head><title>Broken</title><link rel="stylesheet" href="style.css"></head><body><h1>Hi</h1></body></html>'
            )
            with studio_qa.LocalDistServer(site) as srv:
                bad = studio_canary.check_route(srv.origin, "/experiments/broken/", timeout=5, check_slashless=True)
                self.assertFalse(bad["ok"], "Canary failed to catch unguarded relative CSS on slashless URL")
                self.assertFalse(bad["slashless_ok"])

                # Now add the build_site.py trailing-slash canonicalizer -> MUST pass!
                (exp / "index.html").write_text(
                    '<!doctype html><html><head>'
                    f'<script>if(!location.pathname.endsWith(\'/\')&&!location.pathname.endsWith(\'.html\')){studio_canary.SLASH_GUARD_MARKER};</script>'
                    '<title>Fixed</title><link rel="stylesheet" href="style.css"></head><body><h1>Hi</h1></body></html>'
                )
                good = studio_canary.check_route(srv.origin, "/experiments/broken/", timeout=5, check_slashless=True)
                self.assertTrue(good["ok"], f"Expected guarded route to pass, got {good['errors']}")
                self.assertTrue(good["slashless_ok"])

    def test_sync_blocks_parked_files_and_bumps_cache_buster(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            t = Path(tmp)
            src = t / "src-repo"
            zpl = t / "zpl-repo"
            (src / "src").mkdir(parents=True)
            (src / "src" / "app.mjs").write_text("export const ok = true;\n")
            (src / "src" / "quiz.mjs").write_text("// parked!\n")
            (src / "src" / "quiz-rounds.mjs").write_text("// parked!\n")
            (src / "knots.css").write_text("body{}\n")

            (zpl / "data").mkdir(parents=True)
            (zpl / "experiments" / "knots").mkdir(parents=True)
            (zpl / "experiments" / "knots" / "index.html").write_text(
                '<link rel="canonical" href="https://zeropagelabs.com/experiments/knots/">'
                '<link rel="icon" href="/assets/favicon.svg">'
                '<link rel="stylesheet" href="/experiments/knots/knots.css?v=16">'
            )
            manifest = {
                "origin": "https://zeropagelabs.com",
                "external_sources": {
                    "knots": {
                        "slug": "knots",
                        "source_candidates": [str(src)],
                        "target_dir": "experiments/knots",
                        "sync_rules": [
                            {"from": "src", "to": "src", "include": ["*.mjs"], "exclude": ["quiz.mjs", "quiz-rounds.mjs"]},
                            {"from": "knots.css", "to": "knots.css"},
                        ],
                        "forbidden_files": ["src/quiz.mjs", "src/quiz-rounds.mjs"],
                        "cache_bust_files": ["index.html"],
                    }
                },
            }
            (zpl / "data" / "studio-manifest.json").write_text(json.dumps(manifest))

            res = studio_sync.sync_experiment("knots", root=zpl, bump_version=True)
            self.assertTrue(res["ok"], res)
            self.assertTrue((zpl / "experiments" / "knots" / "src" / "app.mjs").is_file())
            self.assertFalse((zpl / "experiments" / "knots" / "src" / "quiz.mjs").exists())
            self.assertFalse((zpl / "experiments" / "knots" / "src" / "quiz-rounds.mjs").exists())
            self.assertIn("?v=17", (zpl / "experiments" / "knots" / "index.html").read_text())

            # Refutation: plant a forbidden file -> sync MUST report ok=False!
            (zpl / "experiments" / "knots" / "src" / "quiz.mjs").write_text("oops")
            res2 = studio_sync.sync_experiment("knots", root=zpl, check_only=True)
            self.assertFalse(res2["ok"])
            self.assertEqual(res2["leaked_forbidden"], ["src/quiz.mjs"])

    def test_visual_diff_detects_real_pixel_mutation(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            t = Path(tmp)
            a = t / "base.png"
            b = t / "same.png"
            c = t / "mutated.png"
            diff_out = t / "diff.png"

            img = Image.new("RGB", (200, 100), (244, 241, 233))
            img.save(a)
            img.save(b)

            same = studio_qa.compare_screenshots(a, b, diff_out)
            self.assertEqual(same["diff_pct"], 0.0)
            self.assertIsNone(same["diff_image"])

            mut = img.copy()
            ImageDraw.Draw(mut).rectangle([0, 0, 99, 19], fill=(250, 76, 37))  # 10% of pixels
            mut.save(c)

            changed = studio_qa.compare_screenshots(a, c, diff_out)
            self.assertGreaterEqual(changed["diff_pct"], 9.5)
            self.assertEqual(changed["diff_image"], "diff.png")
            self.assertTrue(diff_out.is_file())
            with Image.open(diff_out) as im:
                self.assertEqual(im.size, (624, 100))

    def test_hero_pair_composer_outputs_editorial_card(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            t = Path(tmp)
            d = t / "desktop.png"
            m = t / "mobile.png"
            out = t / "hero.png"
            Image.new("RGB", (1280, 800), (232, 227, 214)).save(d)
            Image.new("RGB", (390, 844), (244, 241, 233)).save(m)
            studio_launch.compose_hero_pair(
                d, m, out,
                title="Knots You Can Turn Over",
                eyebrow="CRAFT · 3D ROPE",
                note="62 KNOTS · 7 INDUSTRIES",
                live_url="zeropagelabs.com/experiments/knots/",
            )
            self.assertTrue(out.is_file())
            with Image.open(out) as im:
                self.assertEqual(im.size, (1600, 940))
                self.assertEqual(im.getpixel((10, 10)), (244, 241, 233))

    def test_dist_injects_slash_guard_before_stylesheets(self) -> None:
        """Verify built dist/ places the trailing-slash canonicalizer before any relative stylesheet."""
        maritime = ROOT / "dist" / "experiments" / "maritime" / "index.html"
        if not maritime.is_file():
            self.skipTest("dist/ not built yet")
        html = maritime.read_text()
        guard_pos = html.find(studio_canary.SLASH_GUARD_MARKER)
        css_pos = html.find("maritime.css")
        self.assertGreater(guard_pos, 0)
        self.assertGreater(css_pos, guard_pos)


if __name__ == "__main__":
    unittest.main()
