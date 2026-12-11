#!/usr/bin/env python3
"""Build experiments/bird-race/data/racers.json from sourced speed claims.

    python3 execution/build_bird_race.py            # build from execution/bird_speed_research/claims.json
    python3 execution/build_bird_race.py --check    # exit 1 if racers.json is stale
    /Users/danielbally/Git/.venv/bin/python3 execution/build_bird_race.py --verify
        # also re-fetch every cited URL and find each quote (PDF sources need pypdf)

Every racer speed names the claim it comes from and the number as written in that claim's quote;
the build fails if that number is not in the quote, so a speed cannot drift from its source.
"""
from __future__ import annotations

import argparse
import html
import io
import json
import re
import sys
import time
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RESEARCH = ROOT / 'execution/bird_speed_research'
OUT = ROOT / 'experiments/bird-race/data/racers.json'
UA = 'zpl-bird-race-source-check/1.0 (static research script)'
try:  # macOS Python often lacks a CA bundle; certifi supplies one
    import ssl
    import certifi
    SSL_CTX = ssl.create_default_context(cafile=certifi.where())
except ImportError:
    SSL_CTX = None

UNIT_TO_KMH = {'m/s': 3.6, 'km/h': 1.0, 'mph': 1.609344}
MODES = ('level', 'dive')


def speed(claim: str, value: float | tuple[float, float], unit: str, token: str | None = None, label: str | None = None,
          kind_text: str | None = None) -> dict:
    """A sourced speed. `token` is the text that must appear in the quote (defaults to the number).
    A km/h or mph token must carry its unit, so a speed cannot be read in the wrong unit."""
    return {'claim': claim, 'value': value, 'unit': unit, 'token': token, 'label': label, 'kindText': kind_text}


def racer(rid, name, latin, art, kind, speeds, blurb, blurb_sources=(), none=None) -> dict:
    """kind: bird (measured or estimated), ghost (a chart number: myth or disputed), reference (people and cars).
    `none` overrides the text shown when the racer has no speed in a mode."""
    return {'id': rid, 'name': name, 'latin': latin, 'art': art, 'kind': kind, 'speeds': speeds, 'blurb': blurb,
            'blurbSources': list(blurb_sources), 'none': none or {}}


RADAR = 'Cruising, tracked by radar'
RACERS = [
    racer('peregrine', 'Peregrine falcon', 'Falco peregrinus', 'peregrine', 'bird',
          {'level': speed('peregrine-level-radar', 12.1, 'm/s', label=RADAR), 'dive': None},
          'Cruising, a peregrine is about as fast as Usain Bolt at full sprint. Its fame comes from the dive (switch to Dives).',
          none={'dive': ('No top dive speed we could confirm',
                         'Peregrine dives have been timed. The one we could read in full was a 60 m dive along a dam wall that peaked at 81 km/h, '
                         'too short to reach top speed. Faster wild dives have been reported in studies we could not read in full, and a Stanford birding essay says 100 mph (161 km/h) "may be nearer the norm". '
                         'With no top-speed figure we could confirm, this lane stays at the start. See the 389 lane and the card below.',
                         ['peregrine-dive-ponitz-measured', 'peregrine-dive-stanford-essay-200mph'])}),
    racer('peregrine-389', 'Peregrine falcon, the famous 389', 'Falco peregrinus', 'peregrine-stoop', 'ghost',
          {'level': None, 'dive': speed('peregrine-dive-guinness-389', 389.46, 'km/h', '389.46 km/h', 'One falcon, one altimeter chip, 1999')},
          'The 389 in Guinness World Records: one falconer\'s falcon diving after a lure, with skydivers falling alongside. Guinness says "reportedly".'),
    racer('gyrfalcon', 'Gyrfalcon', 'Falco rusticolus', 'gyrfalcon', 'bird',
          {'level': None, 'dive': speed('gyrfalcon-dive-optical-tracker', (52, 58), 'm/s', '52 and 58', 'Dive, tracked optically')},
          'The researchers call these the fastest speeds ever measured with known accuracy in animals. The falcon could have gone faster; it chose to brake.'),
    racer('annas-hummingbird', "Anna's hummingbird", 'Calypte anna', 'annas-hummingbird', 'bird',
          {'level': speed('annas-hummingbird-wind-tunnel', 15, 'm/s', '15 m s −1', 'Top forward speed, wind tunnel'), 'dive': speed('annas-hummingbird-courtship-dive', 27.3, 'm/s', label='Courtship dive, filmed')},
          'Under 100 km/h, but that is 385 of its own body lengths a second, a record for any vertebrate.',
          ['annas-hummingbird-body-lengths']),
    racer('golden-eagle', 'Golden eagle, the zoo factsheet figure', 'Aquila chrysaetos', 'golden-eagle', 'ghost',
          {'level': speed('golden-eagle-glide-claim', 190, 'km/h', '190 km/hr', 'Fast gliding, no method given'),
           'dive': speed('golden-eagle-dive-claim', (240, 320), 'km/h', '240-320 km/h', 'Dive, no measurement found')},
          'Popular lists repeat the dive figure, but we found no study that measured it.', ['needletail-169-discover-wildlife']),
    racer('common-swift', 'Common swift, cruising', 'Apus apus', 'common-swift', 'bird',
          {'level': speed('common-swift-cruise-radar', 9.7, 'm/s', label=RADAR), 'dive': None},
          'Radar\'s average for migrating swifts. A different kind of speed from the display-flight record below, but the gap is large.'),
    racer('common-swift-burst', 'Common swift, display burst', 'Apus apus', 'common-swift', 'bird',
          {'level': speed('common-swift-screaming-party-max', 31.1, 'm/s', label='Screaming-party burst, filmed', kind_text='Level flight · horizontal speed'), 'dive': None},
          'In 2010 the researchers called this the highest speed yet measured for a swift in self-powered flight, filmed during "screaming parties".'),
    racer('needletail', 'White-throated needletail, the claim', 'Hirundapus caudacutus', 'needletail', 'ghost',
          {'level': speed('needletail-170-claim', 170, 'km/h', '170 kph', 'Popular claim, no method given')},
          'Called the fastest flying bird, or one of the fastest level fliers. None of the sources we found says how 170 km/h was measured.',
          ['needletail-169-discover-wildlife']),
    racer('homing-pigeon', 'Homing pigeon', 'Columba livia', 'homing-pigeon', 'bird',
          {'level': speed('homing-pigeon-gps-airspeed', 19.9, 'm/s', label='Airspeed, GPS with wind correction'), 'dive': None},
          'A racing pigeon cruises about as fast as the merganser, the fastest duck in this race.'),
    racer('merganser', 'Red-breasted merganser', 'Mergus serrator', 'merganser', 'bird',
          {'level': speed('red-breasted-merganser-radar', 20.0, 'm/s', label=RADAR), 'dive': None},
          'The average of 33 radar tracks of migrating birds. A merganser in a hurry may fly faster; we found no measurement of how much.'),
    racer('merganser-130', 'Red-breasted merganser, the chart figure', 'Mergus serrator', 'merganser', 'ghost',
          {'level': speed('red-breasted-merganser-chart-130', 130, 'km/h', '130 km/h', 'Popular list, no source given')},
          'A popular list gives a "maximum airspeed" of 130 km/h with no source. The only measurement we found is an average cruise of 72 km/h.'),
    racer('mallard', 'Mallard', 'Anas platyrhynchos', 'mallard', 'bird',
          {'level': speed('mallard-radar', 18.5, 'm/s', label=RADAR), 'dive': None},
          'The everyday park duck, timed on 22 radar tracks of migrating birds.'),
    racer('common-eider', 'Common eider', 'Somateria mollissima', 'common-eider', 'bird',
          {'level': speed('common-eider-radar', 17.9, 'm/s', label=RADAR), 'dive': None},
          'The biggest sample in the radar study: 240 tracks.'),
    racer('mute-swan', 'Mute swan', 'Cygnus olor', 'mute-swan', 'bird',
          {'level': speed('mute-swan-radar', 16.2, 'm/s', label=RADAR), 'dive': None},
          'A swan cruising faster than Usain Bolt\'s top speed.'),
    racer('chaffinch', 'Chaffinch', 'Fringilla coelebs', 'chaffinch', 'bird',
          {'level': speed('chaffinch-radar', 12.8, 'm/s', label=RADAR), 'dive': None},
          'A small songbird that migrates at about Usain Bolt\'s top speed.'),
    racer('frigatebird', 'Frigatebird, the chart figure', 'Fregata', 'frigatebird', 'ghost',
          {'level': speed('frigatebird-153-claim', 153, 'km/h', '153 km/h', 'Popular list, no source given')},
          'A popular list gives 153 km/h with no source, and we found no measurement behind it.'),
    racer('sprinter', 'Usain Bolt, top speed', 'Homo sapiens', 'sprinter', 'reference',
          {'level': speed('usain-bolt-100m-top-speed', 12.32, 'm/s', label='Peak speed, laser-measured, Berlin 2009', kind_text='Running · ground speed'),
           'dive': 'same'},
          'His peak, not his average: from the blocks he ran the 100 m in 9.58 s.', ['usain-bolt-world-record-9-58']),
    racer('car', "Car at Texas's 85 mph limit", '', 'car', 'reference',
          {'level': speed('texas-sh130-85mph', 85, 'mph', '85 mph', 'Posted limit, Texas SH 130', kind_text='Driving · posted speed limit'),
           'dive': 'same'},
          'State Highway 130 near Austin, the highest speed limit in the US when it opened in 2012.'),
]

DEFAULT_PICKS = {
    'level': ['peregrine', 'homing-pigeon', 'needletail', 'mallard', 'sprinter', 'car'],
    'dive': ['peregrine', 'peregrine-389', 'gyrfalcon', 'annas-hummingbird', 'golden-eagle', 'car'],
}

MYTHS = [  # title, chart says, what the record shows, claim ids
    ('The peregrine\'s 389 km/h',
     'Peregrines dive at 389 km/h (242 mph).',
     'That is one falconer\'s falcon diving after a lure in 1999, with skydivers falling alongside, logged by an altimeter chip. We found no journal paper reporting it. '
     'Guinness says "reportedly". A 2014 paper repeats "more than 320 km/h", and one of the papers it cites for that is by a different Franklin, about seed-eating birds in Australian savannas. '
     'The fastest falcon dives measured with known accuracy are a gyrfalcon\'s 187–209 km/h. A physics model says an ideal falcon could reach 320–403 km/h (more if its body were more streamlined), so the big number is possible; what is missing is a measurement of it published with its accuracy.',
     ['peregrine-dive-guinness-389', 'peregrine-dive-ponitz-claim-320', 'gyrfalcon-dive-optical-tracker', 'peregrine-dive-tucker-ideal-model']),
    ('The needletail\'s 170 km/h',
     'The white-throated needletail is the fastest flying bird, at 170 km/h.',
     'None of the sources we found says how that was measured. The highest measured level speed for a swift that we found is 112 km/h, '
     'a common swift in a short display burst, and the same species cruises at 35 km/h.',
     ['needletail-170-claim', 'needletail-169-discover-wildlife', 'common-swift-screaming-party-max', 'common-swift-cruise-radar']),
    ('The merganser\'s 130 km/h',
     'The red-breasted merganser has a maximum airspeed of 130 km/h.',
     'The list gives no source, and we found no measurement anywhere near it. The only one we found is tracking radar on 33 migrating flights, '
     'which averaged 72 km/h. A merganser in a hurry may well fly faster than it cruises, but we found no measurement of 130. '
     'The same list ranks dives and level flight in one column.',
     ['red-breasted-merganser-chart-130', 'red-breasted-merganser-radar']),
]


def to_kmh(value, unit):
    k = UNIT_TO_KMH[unit]
    if isinstance(value, (tuple, list)):
        return [round(value[0] * k, 2), round(value[1] * k, 2)]
    return round(value * k, 2)


def build() -> dict:
    claims = {c['id']: c for c in json.loads((RESEARCH / 'claims.json').read_text())}
    racers = []
    used: set[str] = set()
    for r in RACERS:
        rid, kind = r['id'], r['kind']
        none = {m: {'lane': v[0], 'card': v[1], 'sources': list(v[2]) if len(v) > 2 else []} for m, v in r['none'].items()}
        out = {'id': rid, 'name': r['name'], 'latin': r['latin'], 'art': f"art/{r['art']}.webp", 'kind': kind,
               'blurb': r['blurb'], 'blurbSources': r['blurbSources'], 'none': none, 'speeds': {}}
        for i in r['blurbSources'] + [s for v in none.values() for s in v['sources']]:
            if i not in claims:
                raise ValueError(f'{rid}: unknown blurb source {i}')
            used.add(i)
        for mode in MODES:
            s = r['speeds'].get(mode)
            if s == 'same':
                out['speeds'][mode] = dict(out['speeds']['level'])
                continue
            if s is None:
                out['speeds'][mode] = None
                continue
            c = claims[s['claim']]
            token = s['token'] or str(s['value'])
            if token not in c['quote']:
                raise ValueError(f"{rid}: '{token}' is not in the quote of {s['claim']}")
            if s['unit'] in ('km/h', 'mph') and not re.search(r'km/h|kph|mph', token):
                raise ValueError(f"{rid}: a {s['unit']} speed must quote its unit, got '{token}'")
            kmh = to_kmh(s['value'], s['unit'])
            out['speeds'][mode] = {
                'kmh': kmh if not isinstance(kmh, list) else kmh[1],  # a range races at its top
                'range': kmh if isinstance(kmh, list) else None,
                'quoted': token, 'unit': s['unit'], 'kindText': s['kindText'],
                'label': s['label'], 'status': c['status'], 'mode': c['mode'], 'method': c['method'], 'source': s['claim'],
            }
            if kind == 'ghost' and c['status'] not in ('myth', 'disputed'):
                raise ValueError(f'{rid}: a ghost lane must carry a myth or disputed claim')
            if kind == 'bird' and c['status'] in ('myth', 'disputed'):
                raise ValueError(f'{rid}: a solid lane cannot carry a {c["status"]} claim')
            if r['speeds'].get(mode) and mode in none:
                raise ValueError(f'{rid}: has a {mode} speed and a none-text for it')
            if kind == 'reference' and c['status'] not in ('measured', 'limit'):
                raise ValueError(f'{rid}: a reference lane must be measured or a posted limit')
            used.add(s['claim'])
        if kind == 'ghost':
            statuses = {v['status'] for v in out['speeds'].values() if v}
            out['stamp'] = 'myth' if statuses == {'myth'} else 'disputed'
        racers.append(out)
    myths = []
    for title, says, truth, ids in MYTHS:
        for i in ids:
            if i not in claims:
                raise ValueError(f'myth {title}: unknown claim {i}')
        used.update(ids)
        myths.append({'title': title, 'says': says, 'truth': truth, 'sources': ids})
    ids = {r['id'] for r in racers}
    if missing := set(DEFAULT_PICKS['level'] + DEFAULT_PICKS['dive']) - ids:
        raise ValueError(f'default picks not racers: {missing}')
    keep = ('id', 'bird', 'mode', 'method', 'status', 'url', 'quote', 'note')
    sources = [{k: claims[i].get(k, '') for k in keep} for i in claims if i in used]
    return {'distanceM': 100, 'defaultPicks': DEFAULT_PICKS, 'racers': racers, 'myths': myths, 'sources': sources}


def norm(text: str) -> str:
    text = html.unescape(text)
    for a, b in (('’', "'"), ('‘', "'"), ('“', '"'), ('”', '"'), ('–', '-'), ('−', '-'), ('ﬁ', 'fi'), ('ﬂ', 'fl'), (' ', ' ')):
        text = text.replace(a, b)
    return re.sub(r'\s+', ' ', text).strip().lower()


def page_text(url: str) -> str:
    time.sleep(2)  # be gentle with the sources
    req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (Macintosh) ' + UA})
    with urllib.request.urlopen(req, timeout=60, context=SSL_CTX) as response:
        body = response.read()
        kind = response.headers.get('Content-Type', '')
    if 'pdf' in kind or body[:5] == b'%PDF-':
        import pypdf  # only needed for --verify
        return norm(' '.join(p.extract_text() or '' for p in pypdf.PdfReader(io.BytesIO(body)).pages))
    raw = body.decode('utf-8', 'replace')
    if 'json' in kind:
        raw = json.dumps(json.loads(raw), ensure_ascii=False)
    raw = re.sub(r'<script.*?</script>|<style.*?</style>', ' ', raw, flags=re.S | re.I) if 'json' not in kind else raw
    return norm(re.sub(r'<[^>]+>', ' ', raw))


def verify(claims: list[dict]) -> bool:
    ok = True
    cache: dict[str, str] = {}
    for claim in claims:
        try:
            if claim['url'] not in cache:
                cache[claim['url']] = page_text(claim['url'])
        except OSError as error:
            print(f"UNREACHABLE {claim['id']}: {error}")
            ok = False
            continue
        if norm(claim['quote']) not in cache[claim['url']]:
            print(f"MISSING {claim['id']}: {claim['quote'][:80]}")
            ok = False
        else:
            print(f"found   {claim['id']}")
    return ok


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('--verify', action='store_true')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    try:
        data = json.dumps(build(), indent=1, ensure_ascii=False) + '\n'
    except (KeyError, ValueError) as error:
        print(f'build failed: {error}')
        return 1
    if args.verify:
        built = json.loads(data)
        if not verify(built['sources']):
            return 1
    if args.check:
        stale = not OUT.exists() or OUT.read_text() != data
        print('racers.json is stale' if stale else 'racers.json is current')
        return 1 if stale else 0
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(data)
    print(f'Wrote {OUT.relative_to(ROOT)}')
    return 0


if __name__ == '__main__':
    sys.exit(main())
