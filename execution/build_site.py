#!/usr/bin/env python3
"""Build the public static site using only explicitly allowlisted inputs."""
from pathlib import Path
from html import escape
import json
import shutil

ROOT = Path(__file__).resolve().parents[1]

def build() -> None:
    """Package source and expand the watchface catalog without runtime requests."""
    from build_experiments import verify as verify_experiments
    verify_experiments(ROOT)
    output = ROOT / 'dist'
    if output.exists():
        shutil.rmtree(output)
    output.mkdir()
    for file in ('index.html', 'style.css', 'robots.txt', 'sitemap.xml', '404.html', 'privacy.html'):
        shutil.copyfile(ROOT / file, output / file)
    for directory in ('assets', 'src', 'thumbwords', 'watchfaces', 'gridcore', 'experiments', 'chroma-run', 'orbits', 'ham-radio', 'airwaves', 'support', 'privacy', 'tournament', 'notes'):
        shutil.copytree(ROOT / directory, output / directory)
    # Ship only the unlisted TRIAXIS builds and their own launch manifests.
    for slug in ('triaxis', 'triaxis-xv', 'triaxis-xvi', 'triaxis-xvii', 'triaxis-xviii', 'triaxis-xix', 'triaxis-xx', 'triaxis-xxi', 'triaxis-xxii'):
        playtest = Path('playtest') / slug
        (output / playtest).mkdir(parents=True, exist_ok=True)
        for name in ('index.html', 'app.webmanifest'):
            shutil.copyfile(ROOT / playtest / name, output / playtest / name)
    # The three-game bundle has per-game subfolders and launcher thumbnails, so copy it whole.
    shutil.copytree(ROOT / 'playtest/triaxis-bundle', output / 'playtest/triaxis-bundle')
    faces = json.loads((ROOT / 'data/watchfaces.json').read_text())
    if not faces:
        raise ValueError('Cannot build an empty face catalog')
    by_name = {face['name']: face for face in faces}
    featured_one = by_name.get('Hi-Fi', faces[0])
    featured_two = by_name.get('PBL-2500', faces[min(1, len(faces)-1)])
    styles = list(dict.fromkeys(face['style'] for face in faces))
    order = ['Analog', 'Digital', 'Minimal', 'Illustrated', 'Other']
    styles.sort(key=lambda style: order.index(style) if style in order else len(order))
    filters = '<button type="button" data-filter="All" aria-pressed="true">All faces</button>' + ''.join(f'<button type="button" data-filter="{escape(style, quote=True)}" aria-pressed="false">{escape(style)}</button>' for style in styles)
    substitutions = {'{{WATCH_COUNT}}': str(len(faces)), '{{FEATURE_ONE_IMAGE}}': featured_one['image'], '{{FEATURE_ONE_NAME}}': escape(featured_one['name']), '{{FEATURE_TWO_IMAGE}}': featured_two['image'], '{{FEATURE_TWO_NAME}}': escape(featured_two['name']), '{{WATCH_FILTERS}}': filters}
    import site_content
    substitutions.update(site_content.substitutions(ROOT))
    for page in output.rglob('*.html'):
        content = page.read_text()
        for marker, value in substitutions.items():
            content = content.replace(marker, value)
        page.write_text(content)
    public_sources = json.loads((ROOT / 'data/public-repositories.json').read_text())['watchfaces']
    cards = []
    for face in faces:
        d = {key: escape(value, quote=True) for key, value in face.items()}
        source_url = public_sources.get(face['slug'])
        source_link = f'<a class="watch-source-link" href="{escape(source_url, quote=True)}" aria-label="{d["name"]} source on GitHub">Source on GitHub ↗</a>' if source_url else ''
        cards.append(f'''<article class="watch-card" data-style="{d['style']}"><a href="{d['url']}" aria-label="{d['name']} — view in the Pebble appstore"><div class="watch-image"><span class="pebble-device"><span class="pebble-glass" aria-hidden="true"></span><img class="pebble-screen" src="{d['image']}" alt="{d['name']} watchface shown on Pebble Time 2" width="200" height="228" loading="lazy"><img class="pebble-hardware" src="/assets/pebble-time-2-frame.png" alt="" width="488" height="700" loading="lazy"></span></div><div class="watch-info"><h2>{d['name']}</h2><span>{d['style'].upper()}</span></div><p>{d['description']}</p><span class="store-link">Pebble appstore ↗</span></a>{source_link}</article>''')
    gallery = output / 'watchfaces/index.html'
    gallery.write_text(gallery.read_text().replace('{{WATCH_CARDS}}', '\n'.join(cards)))
    site_content.finish_pages(ROOT, output)
    # Inject analytics, trailing-slash canonicalizer, and root-relative preload-safe asset URLs.
    import re
    from urllib.parse import urljoin
    slash_guard = "<script>if(!location.pathname.endsWith('/')&&!location.pathname.endsWith('.html'))location.replace(location.pathname+'/'+location.search+location.hash);</script>"
    asset_tag_re = re.compile(r'(<(?:link|script|img|source|video)\b[^>]*?\b(?:href|src|poster)=)(["\'])([^"\']+)\2', re.IGNORECASE)
    srcset_re = re.compile(r'(<(?:img|source)\b[^>]*?\bsrcset=)(["\'])([^"\']+)\2', re.IGNORECASE)

    def absolutize_ref(val: str, base_dir_url: str) -> str:
        if not val or val.startswith(('/', '#', '?', 'http://', 'https://', 'data:', 'mailto:', 'blob:')):
            return val
        return urljoin(base_dir_url, val)

    def absolutize_assets(html_text: str, base_dir_url: str) -> str:
        def repl(m: re.Match[str]) -> str:
            return f"{m.group(1)}{m.group(2)}{absolutize_ref(m.group(3), base_dir_url)}{m.group(2)}"

        def repl_srcset(m: re.Match[str]) -> str:
            parts = []
            for entry in m.group(3).split(','):
                tokens = entry.strip().split()
                if tokens:
                    tokens[0] = absolutize_ref(tokens[0], base_dir_url)
                    parts.append(' '.join(tokens))
            return f"{m.group(1)}{m.group(2)}{', '.join(parts)}{m.group(2)}"

        html_text = asset_tag_re.sub(repl, html_text)
        return srcset_re.sub(repl_srcset, html_text)

    for page in output.rglob('*.html'):
        html = page.read_text()
        if '<head>' not in html:
            raise ValueError(f'Missing head in {page.relative_to(output)}')
        rel = page.relative_to(output)
        if rel.name == 'index.html' and rel.parent != Path('.'):
            base_url = f"/{rel.parent.as_posix()}/"
            html = absolutize_assets(html, base_url)
            prefix = slash_guard
        else:
            prefix = ''
        html = html.replace('<head>', f'<head>{prefix}<script src="/src/analytics.js" defer></script>', 1)
        page.write_text(html)
    import os
    import subprocess
    import hashlib
    content = hashlib.sha256()
    for artifact in sorted(output.rglob('*')):
        if artifact.is_file():
            content.update(artifact.relative_to(output).as_posix().encode() + b'\0' + artifact.read_bytes() + b'\0')
    source_commit = os.environ.get('RENDER_GIT_COMMIT') or subprocess.check_output(['git', 'rev-parse', 'HEAD'], cwd=ROOT, text=True).strip()
    (output / 'deployment.json').write_text(json.dumps({'source_commit': source_commit, 'content_sha256': content.hexdigest(), 'watchfaces': len(faces)}, sort_keys=True) + '\n')
    print(f'Built dist with {len(faces)} watchfaces; only public website files included.')

if __name__ == '__main__':
    build()
