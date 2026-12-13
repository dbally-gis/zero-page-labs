"""Bundle the Open Road experiment as one offline desktop HTML file."""
from argparse import ArgumentParser
from base64 import b64encode
from pathlib import Path
import shutil
import subprocess

ROOT = Path(__file__).resolve().parents[1]
ROAD = ROOT / "experiments/slideways-open-road"
SOUNDS = (
    "critter-yell-v2", "armadillo-yell-v1", "opossum-yell-v1", "duck-yell-v1",
    "raccoon-yell-v1", "driver-gasp-v1", "driver-whoops-v1", "cartoon-yell-v2", "debris-hit-v1",
)


def sound(name: str, revision: str | None) -> bytes:
    path = Path("experiments/slideways/audio") / f"{name}.mp3"
    if not revision:
        return (ROOT / path).read_bytes()
    return subprocess.check_output(["git", "show", f"{revision}:{path}"], cwd=ROOT)


def build(esbuild: str, revision: str | None) -> str:
    js = subprocess.check_output([
        esbuild, str(ROAD / "main.mjs"), "--bundle", "--minify", "--legal-comments=inline",
    ], text=True)
    markup = (ROAD / "drive.html").read_text()
    # A relative directory link would expose a local folder in a standalone copy.
    markup = markup.replace('<a href="./" style="color:inherit;text-decoration:none" aria-label="Back to Open Road">',
                            '<a href="https://zeropagelabs.com/experiments/slideways-open-road/" style="color:inherit;text-decoration:none" aria-label="Open the ZPL landing page">')
    css = (ROAD / "road.css").read_text()
    media = []
    for path in sorted(ROAD.glob("*.webp")):
        data = b64encode(path.read_bytes()).decode()
        media.append(f'<img hidden id="{path.stem}" src="data:image/webp;base64,{data}">')
    for name in SOUNDS:
        data = b64encode(sound(name, revision)).decode()
        media.append(f'<audio hidden preload="none" id="{name}" src="data:audio/mpeg;base64,{data}"></audio>')
    for src, replacement in [
        ('<link rel="stylesheet" href="landing.css">', "<style>" + (ROAD / "landing.css").read_text() + "</style>"),
        ('<link rel="stylesheet" href="road.css">', f"<style>{css}</style>"),
        ('<script type="module" src="main.mjs"></script>', "".join(media) + f"<script>{js}</script>"),
    ]:
        if markup.count(src) != 1:
            raise ValueError(f"Expected one bundle entry for {src}")
        markup = markup.replace(src, replacement)
    license_text = (ROOT / "experiments/maritime/vendor/THREE-LICENSE.txt").read_text()
    return markup + "<!--" + license_text + (ROAD / "textures.txt").read_text() + (
        "\nSound effects from Slideways. See experiments/slideways/audio/provenance.json. -->"
    )


def main() -> None:
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    parser.add_argument("--esbuild", default=shutil.which("esbuild"))
    parser.add_argument("--audio-revision", help="Git revision containing the original Slideways sounds")
    args = parser.parse_args()
    if not args.esbuild:
        parser.error("Install esbuild or supply --esbuild PATH")
    if args.output.suffix.lower() != ".html" or args.output.resolve() == ROAD / "drive.html":
        parser.error("Choose a separate HTML output path")
    try:
        content = build(args.esbuild, args.audio_revision)
        args.output.write_text(content)
        print(args.output.resolve().as_uri(), args.output.stat().st_size)
    except (OSError, subprocess.CalledProcessError, ValueError) as error:
        parser.error(str(error))


if __name__ == "__main__":
    main()
