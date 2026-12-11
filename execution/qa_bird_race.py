"""Browser QA for experiments/bird-race: overflow at 1440/390, console errors, races in both modes, screenshots.

Run from the repo root: /Users/danielbally/Git/.venv/bin/python3 execution/qa_bird_race.py [root]
Serves `root` (default: repo root) on a throwaway port for this run only.
"""
import functools
import http.server
import sys
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(sys.argv[1] if len(sys.argv) > 1 else '.').resolve()
OUT = Path('.tmp/disposable/bird-race'); OUT.mkdir(parents=True, exist_ok=True)
handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(ROOT))
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
handler = functools.partial(Quiet, directory=str(ROOT))
server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), handler)
threading.Thread(target=server.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{server.server_port}/experiments/bird-race/'
problems = []

with sync_playwright() as p:
    browser = p.chromium.launch(channel='chrome', headless=True)
    for width, height in ((1440, 1000), (390, 844)):
        page = browser.new_page(viewport={'width': width, 'height': height})
        errors = []
        page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto(URL)
        page.wait_for_selector('.lane')
        page.evaluate("localStorage.clear()")
        page.reload()
        page.wait_for_selector('.lane')
        page.wait_for_function("[...document.images].every(i => i.complete)")
        for mode in ('level', 'dive'):
            page.click(f'.mode[data-mode="{mode}"]')
            page.select_option('#slow', '1')
            page.click('#go')
            page.wait_for_function("document.querySelector('#go').textContent.includes('Race')", timeout=30000)
            caption = page.text_content('#caption')
            lanes = page.eval_on_selector_all('.lane', 'ls => ls.map(l => [l.dataset.id, getComputedStyle(l).getPropertyValue("--p")])')
            print(width, mode, caption, lanes)
            data = page.evaluate("fetch('data/racers.json').then(r => r.json())")
            by = {r['id']: r for r in data['racers']}
            for rid, tag in page.eval_on_selector_all('.lane', 'ls => ls.map(l => [l.dataset.id, l.querySelector(".lane-speed .tag")?.textContent ?? null])'):
                sp = by[rid]['speeds'][mode]
                if (sp['status'] if sp else None) != tag:
                    problems.append(f'{width}px {mode}: {rid} lane tag {tag} vs data {sp and sp["status"]}')
            if 'Fastest measured bird' not in caption:
                problems.append(f'{width}px {mode}: ghost-win caption missing the measured bird')
            if mode == 'dive':
                lane = page.text_content('.lane[data-id="peregrine"] .lane-speed')
                if 'could confirm' not in lane:
                    problems.append(f'{width}px: peregrine dive lane text wrong: {lane}')
            overflow = page.evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth')
            if overflow > 0:
                problems.append(f'{width}px {mode}: horizontal overflow {overflow}px')
            page.screenshot(path=str(OUT / f'shot-{width}-{mode}.png'), full_page=False)
            if width == 1440:
                page.screenshot(path=str(OUT / f'full-{width}-{mode}.png'), full_page=True)
        # pick limits
        page.click('.mode[data-mode="level"]')
        n = page.eval_on_selector_all('.chip[aria-pressed="true"]', 'c => c.length')
        for chip in page.query_selector_all('.chip[aria-pressed="false"]')[:3]:
            chip.click()
        n2 = page.eval_on_selector_all('.chip[aria-pressed="true"]', 'c => c.length')
        print(width, 'picks', n, '->', n2, page.text_content('#caption'))
        if n2 > 6:
            problems.append(f'{width}px: {n2} picks allowed')
        # keyboard: arrow switches mode; focus stays on a toggled chip
        page.focus('.mode[data-mode="level"]')
        page.keyboard.press('ArrowRight')
        mode_now = page.get_attribute('.mode[data-mode="dive"]', 'aria-checked')
        focused = page.evaluate('document.activeElement.dataset.mode')
        if mode_now != 'true' or focused != 'dive':
            problems.append(f'{width}px: arrow key mode switch failed ({mode_now}, {focused})')
        page.focus('.chip[aria-pressed="false"]')
        cid = page.evaluate('document.activeElement.dataset.id')
        page.keyboard.press('Enter')
        if page.evaluate('document.activeElement.dataset.id') != cid:
            problems.append(f'{width}px: focus lost after toggling a chip')
        # corrupt storage
        page.evaluate('''localStorage.setItem('zpl-bird-race-v1', JSON.stringify({mode:'dive', picks:{dive:['peregrine','peregrine','peregrine']}}))''')
        page.reload(); page.wait_for_selector('.lane')
        if page.eval_on_selector_all('.lane', 'l => l.length') != 6:
            problems.append(f'{width}px: duplicate stored picks were used')
        page.evaluate("localStorage.clear()")
        if errors:
            problems.append(f'{width}px console: {errors}')
        page.close()
    ctx = browser.new_context(reduced_motion='reduce', viewport={'width': 1440, 'height': 900})
    page = ctx.new_page(); page.goto(URL); page.wait_for_selector('.lane')
    page.click('#go'); page.wait_for_timeout(300)
    if page.text_content('#clock') != '8.26':
        problems.append(f"reduced motion did not jump to the end: {page.text_content('#clock')}")
    ctx.close()
    browser.close()
server.shutdown()
print('PROBLEMS' if problems else 'OK', *problems, sep='\n')
sys.exit(1 if problems else 0)
