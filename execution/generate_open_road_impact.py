"""Render missing ElevenLabs takes and rebuild the desktop preview. Reruns reuse saved takes."""
import base64
import json
from pathlib import Path
import shutil
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
ROAD = ROOT / 'experiments/slideways-open-road'
CUES = Path(__file__).with_name('open_road_impact_cues.json')
GENERATOR = ROOT.parent / 'execution/generate_sfx.py'
MODEL = 'eleven_text_to_sound_v3'


def render(cue: dict, originals: Path) -> bytes:
    path = originals / (cue['name'] + '.mp3')
    if not path.exists():
        subprocess.run([sys.executable, str(GENERATOR), '--model', MODEL,
                        '--prompt', cue['prompt'], '--out', str(path),
                        '--duration', str(cue['duration']), '--influence', str(cue['influence'])],
                       check=True)
    return normalize(path, cue['duration'])


def normalize(path: Path, seconds: float) -> bytes:
    audio = subprocess.check_output([
        'ffmpeg', '-v', 'error', '-xerror', '-i', str(path), '-t', str(seconds),
        '-af', 'loudnorm=I=-19:TP=-4:LRA=8,afade=t=out:st=' + str(seconds-.09) + ':d=0.08',
        '-ac', '1', '-ar', '44100', '-b:a', '128k', '-f', 'mp3', 'pipe:1'])
    pcm = subprocess.check_output(['ffmpeg', '-v', 'error', '-i', 'pipe:0', '-ar', '8000',
                                   '-ac', '1', '-f', 'u8', 'pipe:1'], input=audio)
    if len(pcm) < seconds*6400 or max(pcm)-min(pcm) < 8:
        raise ValueError(f'Check the short or silent recording at {path}')
    return audio


def main() -> None:
    esbuild = shutil.which('esbuild') or str(ROOT.parent / 'bandcraft/node_modules/.bin/esbuild')
    if not Path(esbuild).is_file() or not shutil.which('ffmpeg') or not GENERATOR.is_file():
        raise SystemExit('Need esbuild, ffmpeg and the workspace ElevenLabs generator.')
    originals = ROOT / 'experiments-source/open-road-witness'
    originals.mkdir(parents=True, exist_ok=True)
    clips = {cue['name']: base64.b64encode(render(cue, originals)).decode('ascii')
             for cue in json.loads(CUES.read_text())}
    module = ROAD / 'witness-takes.mjs'
    content = '// ElevenLabs ' + MODEL + ' via execution/open_road_impact_cues.json\n'
    module.with_suffix('.new').write_text(content + 'export const takes=' + json.dumps(clips) + '\n')
    module.with_suffix('.new').replace(module)
    preview = originals / 'Open-Road-Impact.html'
    args = [sys.executable, str(ROOT / 'execution/build_open_road.py'), str(preview), '--esbuild', esbuild]
    if not (ROAD.parent / 'slideways/audio/driver-gasp-v1.mp3').exists():
        args.extend(['--audio-revision', 'origin/main'])
    subprocess.run(args, check=True)
    print('Preview ready at', preview)


if __name__ == '__main__':
    try:
        main()
    except (OSError, ValueError, subprocess.CalledProcessError) as error:
        raise SystemExit(str(error)) from error
