#!/usr/bin/env python3
"""Build experiments/how-high/data/flight.json from sourced claims and ThrustCurve motor data.

    python3 execution/build_how_high.py            # build from the committed research files
    python3 execution/build_how_high.py --verify   # also re-fetch every claim URL and find its quote
    python3 execution/build_how_high.py --check    # exit 1 if flight.json is stale

Inputs (execution/how_high_research/): claims.json (id, claim, url, verbatim quote),
thrustcurve_search.json and thrustcurve_download.json (ThrustCurve.org API responses, 2026-12-04).
"""
from __future__ import annotations

import argparse
import html
import json
import re
import sys
import time
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RESEARCH = ROOT / 'execution/how_high_research'
OUT = ROOT / 'experiments/how-high/data/flight.json'
UA = 'zpl-how-high-source-check/1.0 (static research script)'
try:  # macOS Python often lacks a CA bundle; certifi supplies one
    import ssl
    import certifi
    SSL_CTX = ssl.create_default_context(cafile=certifi.where())
except ImportError:
    SSL_CTX = None

# One certified (or, for none, user-submitted) curve per engine; each integrates to within 8 % of its listed impulse (A8: 2.32 of 2.5 N·s).
MOTORS = {
    'A8': '5f4294d20002e900000004e3',
    'B6': '5f4294d20002e90000000414',
    'C6': '69eb2379c7d63000021d8c29',
}
OZ = 28.349523125
IN = 0.0254
KITS = [  # name, claim id, weight (oz), diameter (in), length (in), recovery, engines we model (from its recommended list), projected ft, parachute (in)
    ('Hi-Flier', 'kit-hi-flier', 1.1, 0.74, 12, 'streamer', ['A8-3', 'A8-5', 'B6-4', 'B6-6', 'C6-5', 'C6-7'], 1500, None),
    ('Alpha III', 'kit-alpha-iii', 1.2, 0.98, 12.1, 'parachute', ['A8-3', 'A8-5', 'B6-4', 'B6-6', 'C6-5', 'C6-7'], 1150, 12),
    ('Big Bertha', 'kit-big-bertha', 2.5, 1.64, 24, 'parachute', ['B6-2', 'B6-4', 'C6-5'], 500, 18),
]
LANDMARKS = [  # label, feet, claim id
    ('Statue of Liberty, without its pedestal', 151 + 1 / 12, 'landmark-liberty'),
    ('Statue of Liberty, ground to torch', 305 + 1 / 12, 'landmark-liberty'),
    ('Saturn V moon rocket', 363, 'landmark-saturn-v'),
    ('Hyperion, a coast redwood', 116.07 / 0.3048, 'landmark-hyperion'),
    ('Washington Monument', 555 + 5.125 / 12, 'landmark-washington'),
    ('Gateway Arch', 630, 'landmark-gateway-arch'),
    ('Empire State Building, top floor', 1250, 'landmark-empire-state'),
    ('Empire State Building, antenna tip', 1454, 'landmark-empire-state'),
]

# Wind game: limits and field sizes from the NAR Model Rocket Safety Code, and NASA on weathercocking.
FIELDS = {'A': ('1.26', '2.50', 100), 'B': ('2.51', '5.00', 200), 'C': ('5.01', '10.00', 400)}
WIND_SOURCES = ('safety-launcher', 'safety-wind', 'safety-site', 'nasa-weathercock', 'nasa-wind-landing')


def norm(text: str) -> str:
    text = html.unescape(text).replace('’', "'").replace('“', '"').replace('”', '"').replace('″', '"')
    return re.sub(r'\s+', ' ', text).strip().lower()


def page_text(url: str) -> str:
    time.sleep(3)  # be gentle with the sources
    req = urllib.request.Request(url, headers={'User-Agent': UA})
    with urllib.request.urlopen(req, timeout=30, context=SSL_CTX) as response:
        raw = response.read().decode('utf-8', 'replace')
    raw = re.sub(r'<script.*?</script>|<style.*?</style>', ' ', raw, flags=re.S | re.I)
    return norm(re.sub(r'<[^>]+>', ' ', raw))


def verify(claims: list[dict]) -> bool:
    ok = True
    cache: dict[str, str] = {}
    for claim in claims:
        try:
            text = cache.setdefault(claim['url'], page_text(claim['url']))
        except OSError as error:
            print(f"UNREACHABLE {claim['id']}: {error}")
            ok = False
            continue
        for fragment in re.split(r'\[\.\.\.\]|\[…\]', claim['quote']):
            if norm(fragment) and norm(fragment) not in text:
                print(f"MISSING {claim['id']}: {fragment.strip()[:80]}")
                ok = False
        print(f"checked {claim['id']}")
    return ok


def build() -> dict:
    claims = {c['id']: c for c in json.loads((RESEARCH / 'claims.json').read_text())}
    search = {m['motorId']: m for m in json.loads((RESEARCH / 'thrustcurve_search.json').read_text())['results']}
    files = {r['simfileId']: r for r in json.loads((RESEARCH / 'thrustcurve_download.json').read_text())['results']}
    motors = {}
    for name, simfile in MOTORS.items():
        curve = files[simfile]
        info = search[curve['motorId']]
        motors[name] = {
            'name': name,
            'impulseNs': info['totImpulseNs'],
            'avgThrustN': info['avgThrustN'],
            'burnS': info['burnTimeS'],
            'totalMassKg': info['totalWeightG'] / 1000,
            'propMassKg': info['propWeightG'] / 1000,
            'samples': [{'time': s['time'], 'thrust': s['thrust']} for s in curve['samples']],
            'curveSource': curve['source'],
            'url': f"https://www.thrustcurve.org/simfiles/{simfile}/",
        }
    kits = []
    for name, claim, oz, dia, length, recovery, engines, projected, chute in KITS:
        quote = claims[claim]['quote']
        tokens = [f'{oz} oz', f'{dia} in', f'Length {length} in', f'{projected} ft']
        tokens.append(f'Recovery System {chute} in.' if chute else 'Recovery System Streamer')
        for token in tokens:
            if token not in quote:
                raise ValueError(f'{claim}: {token} is not in its quote')
        for engine in engines:
            if engine not in quote:
                raise ValueError(f'{claim}: {engine} is not recommended in its quote')
        kits.append({'name': name, 'massKg': round(oz * OZ / 1000, 5), 'diameterM': round(dia * IN, 5), 'lengthIn': length,
                     'recovery': recovery, 'chuteIn': chute, 'engines': engines, 'projectedFt': projected, 'source': claim})
    landmarks = [{'label': label, 'ft': round(ft, 1), 'source': claim} for label, ft, claim in LANDMARKS]
    landmarks.sort(key=lambda item: item['ft'])
    wind = {'maxTiltDeg': 30, 'maxWindMph': 20, 'fieldFt': {}, 'sources': list(WIND_SOURCES)}
    if '30 degrees' not in claims['safety-launcher']['quote'] or '20 miles per hour' not in claims['safety-wind']['quote']:
        raise ValueError('safety-code limits are not in their quotes')
    for letter, (low, high, ft) in FIELDS.items():
        if not re.search(rf'{re.escape(low)}–{re.escape(high)} {letter} {ft}(?!\d)', claims['safety-site']['quote']):
            raise ValueError(f'safety-site: the {letter} row is not in its quote')
        wind['fieldFt'][letter] = ft
    used = {k['source'] for k in kits} | {l['source'] for l in landmarks} | {'engine-code'} | set(WIND_SOURCES)
    sources = [{k: claims[i][k] for k in ('id', 'claim', 'url', 'quote')} for i in claims if i in used]
    return {'kits': kits, 'motors': motors, 'landmarks': landmarks, 'wind': wind, 'sources': sources}


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('--verify', action='store_true')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    data = json.dumps(build(), indent=1, ensure_ascii=False) + '\n'
    if args.verify and not verify(json.loads((RESEARCH / 'claims.json').read_text())):
        return 1
    if args.check:
        stale = not OUT.exists() or OUT.read_text() != data
        print('flight.json is stale' if stale else 'flight.json is current')
        return 1 if stale else 0
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(data)
    print(f'Wrote {OUT.relative_to(ROOT)}')
    return 0


if __name__ == '__main__':
    sys.exit(main())
