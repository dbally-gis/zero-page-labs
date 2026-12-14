"""Package the Cedar County environment comparison for offline desktop review."""
import argparse
from base64 import b64encode
from pathlib import Path
import shutil
import subprocess

ROOT = Path(__file__).resolve().parents[1]
REVIEW = ROOT / "execution/open_road_review"
ROAD = ROOT / "experiments/slideways-open-road"


def bundle(esbuild: str) -> str:
    js = subprocess.check_output([
        esbuild, str(REVIEW / "habitat.mjs"), "--bundle", "--minify", "--legal-comments=inline",
    ], text=True)
    images = []
    for name in ("bark", "grass", "ground", "hardwood", "hardwood-relief", "pine-relief", "ground-relief"):
        data = b64encode((ROAD / f"{name}.webp").read_bytes()).decode()
        images.append(f'<img hidden id="{name}" src="data:image/webp;base64,{data}">')
    html = (REVIEW / "habitat.html").read_text()
    tag = '<script type="module" src="habitat.mjs"></script>'
    if html.count(tag) != 1:
        raise ValueError("Expected one Cedar County entry")
    attribution = (ROAD.parent / "maritime/vendor/THREE-LICENSE.txt").read_text() + (ROAD / "textures.txt").read_text()
    return html.replace(tag, "".join(images) + "<script>" + js + "</script>") + "<!--" + attribution + "-->"


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    parser.add_argument("--esbuild", default=shutil.which("esbuild"))
    args = parser.parse_args()
    if not args.esbuild or args.output.suffix != ".html" or args.output.resolve().parent == ROAD:
        parser.error("Provide esbuild and a separate HTML output outside the source folder")
    try:
        args.output.write_text(bundle(args.esbuild))
        print(args.output.resolve().as_uri(), args.output.stat().st_size)
    except (OSError, ValueError, subprocess.CalledProcessError) as exc:
        parser.error(str(exc))
