"""Browser QA for experiments/play-like-prey: a full 60 s round with stop-start mouse play, coats, toys, keyboard,
overflow at 1440/390 and console errors. Serves the repo in-process for this run only (no detached server).

    /Users/danielbally/Git/.venv/bin/python3 execution/qa_play_like_prey.py [root] [--quick]

--quick plays a 6 s partial round instead of the full minute (skips the end-card checks).
"""
import functools
import http.server
import math
import sys
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

args = [a for a in sys.argv[1:] if not a.startswith('--')]
QUICK = '--quick' in sys.argv
ROOT = Path(args[0] if args else '.').resolve()
OUT = Path('.tmp/disposable/play-like-prey')
OUT.mkdir(parents=True, exist_ok=True)


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(ROOT)))
threading.Thread(target=server.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{server.server_port}/experiments/play-like-prey/'
problems = []


def play(page, seconds):
    """Stop-start play: move the toy away from the cat for a moment, then hold still."""
    box = page.locator('#stage').bounding_box()
    poses = set()
    t = 0.0
    while t < seconds:
        cat_x = page.evaluate("(() => { const m = document.getElementById('cat').style.transform.match(/translate\\(([-\\d.]+)px/); return m ? +m[1] : 0; })()")
        k = int(t / 1.3)
        side = 1 if (k % 4 != 3 or k % 5 == 4) else -1  # long runs always go away from the cat
        long_run = k % 5 == 4
        offset = box['width'] * (((0.45 if box['width'] > 600 else 0.65) if long_run else 0.12 + 0.05 * (k % 3)) * side)  # short dashes ahead, now and then a long run or a dash back
        target = box['x'] + min(box['width'] - 20, max(20, cat_x + box['width'] * 0.14 + offset))
        y = box['y'] + box['height'] - 40
        page.mouse.move(target, y, steps=20)  # about a third of a second: a dash a cat can follow
        page.wait_for_timeout(800)  # a stop, long enough to invite a pounce
        poses.add(page.evaluate("document.getElementById('cat').src.split('/').pop()"))
        t += 1.3
    return poses


with sync_playwright() as p:
    browser = p.chromium.launch(channel='chrome', headless=True)
    for width, height in ((1440, 1000), (390, 844)):
        page = browser.new_page(viewport={'width': width, 'height': height})
        errors = []
        page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('requestfailed', lambda r: print('  request failed:', r.url.split('/')[-1], r.failure))
        page.goto(URL)
        page.wait_for_selector('#facts .fact')
        page.evaluate('localStorage.clear()')
        page.reload()
        page.wait_for_selector('#facts .fact')
        # coats
        for coat in ('tuxedo', 'ragdoll', 'tabby'):
            page.click(f'.choice[data-coat="{coat}"]')
            src = page.get_attribute('#cat', 'src')
            if f'{coat}-' not in src:
                problems.append(f'{width}px: coat {coat} not shown ({src})')
        page.evaluate("""window.__poses = new Set(); new MutationObserver(() => window.__poses.add(document.getElementById('cat').src.split('/').pop()))
            .observe(document.getElementById('cat'), { attributes: true, attributeFilter: ['src'] });""")
        page.evaluate("""window.__motion = { swing: 0, leap: 0 };
            (function watch() {
              const l = document.getElementById('string-line'), c = document.getElementById('cat');
              window.__motion.swing = Math.max(window.__motion.swing, Math.abs(+l.getAttribute('x1') - +l.getAttribute('x2')));
              const m = c.style.transform.match(/translate\\([-\\d.]+px, ([-\\d.]+)px\\)/);
              if (c.src.includes('pounce') && m) window.__motion.leapY = Math.min(window.__motion.leapY ?? 1e9, +m[1]);
              if (!c.src.includes('pounce') && m) window.__motion.groundY = Math.max(window.__motion.groundY ?? -1e9, +m[1]);
              requestAnimationFrame(watch);
            })();""")
        page.click('#start')
        poses = play(page, 6 if QUICK else 20)
        page.focus('#stage')
        page.click('.toybar .choice[data-toy="mouse"]')
        if page.evaluate('document.activeElement.id') != 'stage':
            problems.append(f'{width}px: clicking a toy took focus off the play area')
        page.keyboard.press('3')
        if 'toy-ribbon' not in page.get_attribute('#toy', 'src'):
            problems.append(f'{width}px: key 3 did not switch to the ribbon')
        page.keyboard.press('2')
        if 'toy-mouse' not in page.get_attribute('#toy', 'src'):
            problems.append(f'{width}px: key 2 did not switch to the mouse')
        page.keyboard.down('ArrowLeft'); page.wait_for_timeout(400); page.keyboard.up('ArrowLeft')
        if not QUICK:
            poses |= play(page, 18)
            page.wait_for_selector('#end:not([hidden])', timeout=40000)
            raised = page.eval_on_selector_all('#e-raised li', 'l => l.map(x => x.textContent)')
            bored = page.eval_on_selector_all('#e-bored li', 'l => l.map(x => x.textContent)')
            pounces = int(page.text_content('#e-pounces'))
            print(width, 'pounces', pounces, 'catches', page.text_content('#e-catches'), 'toys', page.text_content('#e-toys'))
            if page.text_content('#e-toys').strip() != '2':
                problems.append(f"{width}px: toys used shows {page.text_content('#e-toys')}, expected 2 (wand and mouse)")
            if page.locator('#e-score').count() or 'average interest' in page.text_content('#end').lower():
                problems.append(f'{width}px: the end card shows a score')
            print('  raised:', raised)
            print('  bored:', bored)
            if not any('switched to a fresher toy' in x for x in raised):
                problems.append(f'{width}px: switching toys in the UI did not reach the model')
            if not raised or not bored:
                problems.append(f'{width}px: empty end-card list')
            if any(tok in x for x in raised + bored for tok in ('{n}', '{times}', '{misses}', ' 1 times')):
                problems.append(f'{width}px: unfilled {{n}} in end card')
            if not page.is_visible('#end'):
                problems.append(f'{width}px: end card not visible after 60 s')
        poses |= set(page.evaluate('[...window.__poses]'))
        motion = page.evaluate('window.__motion')
        print(width, 'motion', motion)
        if motion['swing'] < 3:
            problems.append(f'{width}px: the toy never swung on its string')
        print(width, 'poses seen', sorted(poses))
        for want in ('stalk', 'wiggle', 'pounce'):
            if not any(f'-{want}' in x for x in poses):
                problems.append(f'{width}px: never saw the {want} pose')
        if not QUICK and not any('-run' in x for x in poses):
            problems.append(f'{width}px: never saw the run (chase) pose')
        if not QUICK and pounces < 8:
            problems.append(f'{width}px: prey-like play drew only {pounces} pounces')
        overflow = page.evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth')
        if overflow > 0:
            problems.append(f'{width}px: horizontal overflow {overflow}px')
        page.screenshot(path=str(OUT / f'shot-{width}.png'))
        if width == 1440:
            page.screenshot(path=str(OUT / f'full-{width}.png'), full_page=True)
        if errors:
            problems.append(f'{width}px console: {errors}')
        page.close()
    browser.close()
server.shutdown()
print('PROBLEMS' if problems else 'OK', *problems, sep='\n')
sys.exit(1 if problems else 0)
