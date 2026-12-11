#!/usr/bin/env python3
"""Build experiments/play-like-prey/data/page.json from sourced cat-play claims.

    python3 execution/build_play_like_prey.py            # build
    python3 execution/build_play_like_prey.py --check    # exit 1 if page.json is stale
    /Users/danielbally/Git/.venv/bin/python3 execution/build_play_like_prey.py --verify
        # also re-fetch every cited source and find each quote (PDF sources need pypdf)

All visible prose for the end card and the fact cards lives here, each line naming the claims behind it.
Rule and toy sources are read from experiments/play-like-prey/cat.mjs, so every claim the model cites ships too.
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from build_bird_race import verify  # noqa: E402  (same quote checker)

ROOT = Path(__file__).resolve().parents[1]
RESEARCH = ROOT / 'execution/cat_play_research'
MODEL = ROOT / 'experiments/play-like-prey/cat.mjs'
OUT = ROOT / 'experiments/play-like-prey/data/page.json'

# End-card lines, keyed by summary() keys in cat.mjs. The page fills {n} (seconds), {times} (once, twice, 3 times) and {misses}.
END_CARD = {
    'away': ('You darted the toy away from the cat {times}. A review of the research says movement away from a cat appears to be a particularly strong trigger for a chase.',
             ['movement-away-triggers-chase']),
    'pauses': ('You ended a dash where the cat could reach it {times}. Cats stalk, wait for the movement to stop, then pounce.',
               ['pause-then-pounce']),
    'switch': ('You switched to a fresher toy {times}. Play bounces back when a new toy appears.',
               ['novel-toy-rebound', 'habituation-repeat-toy']),
    'catch': ('Your cat caught the toy {times}. Letting a cat catch and "kill" the toy now and then stops it getting frustrated.',
              ['let-cat-catch']),
    'steady': ('The toy once kept moving for {n} s without a stop. Welfare guidance is to move it in jerky, random movements.',
               ['jerky-random-movement']),
    'toward': ('The toy came toward the cat {times}. In our model a dash toward the cat earns half as much as one away from it; that rule is our assumption.',
               ['movement-away-triggers-chase']),
    'still': ('The toy once sat still or barely moved for {n} s. In a preference test, cats chose toys that moved over toys that did not.',
              ['moving-toys-preferred']),
    'high': ('The toy was out of reach for {n} s. In our model a pounce reaches 0.9 m; play up there earns nothing, and after 3 s it starts to frustrate the cat.',
             ['laser-no-catch-frustration']),
    'sameToy': ('You played with one toy for {n} s of the round. Cats get used to a toy quickly; swapping brings play back.',
                ['habituation-repeat-toy', 'novel-toy-rebound']),
    'noCatch': ('Your cat never caught the toy ({misses}). Games without a catch can frustrate a cat; end with a toy it can catch.',
                ['laser-no-catch-frustration', 'let-cat-catch']),
    'noPounce': ('Your cat never pounced. Cats wait for the movement to stop, then pounce: bring the toy down near the cat and hold it still.',
                 ['pause-then-pounce']),
}

FACTS = [  # title, text, claim ids
    ('Play cut prey brought home by a quarter',
     'In a trial with real households, adding 5 to 10 minutes of daily object play cut the number of animals cats captured and brought home by 25 %. '
     'A high-meat, grain-free food cut it by 36 %. Owners ended each "hunt" with a toy mouse for the cat to play with.',
     ['play-reduces-predation', 'predation-trial-play-protocol']),
    ('Short bursts are normal',
     'Cats are sprinters, not marathon runners: one minute of frenzied play is a good result. Short, frequent sessions match how cats hunt.',
     ['sprinters-one-minute', 'short-frequent-sessions']),
    ('Most hunts fail',
     'It is estimated that each hunting attempt has a less than 50 % chance of success, so our cat catches the toy on a bit under half of the pounces that land on it.',
     ['hunt-success-under-half']),
    ('The laser-pointer problem',
     'Some games can frustrate a cat when the pounce or the catch is missing. In two owner surveys, the more often owners used laser pointers, the more likely they were to report '
     'abnormal repetitive behaviours in their cats. Surveys show a link, not a cause.',
     ['laser-no-catch-frustration', 'laser-arb-association', 'laser-arb-replication']),
    ('Few owners rotate toys',
     'Only 22 % of owners in one survey said they rotate their cat\'s toys, though novelty, like size and likeness to prey, predicts how a cat plays with a toy.',
     ['few-owners-rotate-toys', 'toy-features-predict-play']),
    ('Myth: catnip works on every cat',
     'About one cat in three does not respond to catnip.',
     ['myth-catnip-universal']),
    ('Myth: cats toy with prey to be cruel',
     '"Toying" comes from the conflict between needing to kill the prey and fearing injury from it.',
     ['myth-toying-is-cruelty']),
    ('Cats and motion',
     'In bright light, people are 10 to 12 times better than cats at detecting motion. Most cats ignore still things at the edge of their vision but chase them on reflex once they move.',
     ['vision-motion-myth', 'vision-reflexive-chase']),
    ('People first',
     'In one preference study, interacting with people was the favourite for most cats, followed by food.',
     ['social-interaction-preferred']),
    ('Hungry cats play harder',
     'The hungrier a cat was, the more intense and longer its play. Cats still hunt when they are not hungry.',
     ['hunger-more-intense-play', 'hunting-not-hunger-driven']),
    ('Play is not a cure-all',
     'A survey of cat owners found no significant link between play and problem behaviours.',
     ['play-problem-behaviour-null']),
]


def model_sources() -> list[str]:
    return sorted(set(re.findall(r"source: '([a-z0-9-]+)'", MODEL.read_text())))


def build() -> dict:
    claims = {c['id']: c for c in json.loads((RESEARCH / 'claims.json').read_text())}
    used: set[str] = set(model_sources())
    end = {}
    for key, (text, ids) in END_CARD.items():
        used.update(ids)
        end[key] = {'text': text, 'sources': ids}
    facts = []
    for title, text, ids in FACTS:
        used.update(ids)
        facts.append({'title': title, 'text': text, 'sources': ids})
    if missing := sorted(i for i in used if i not in claims):
        raise ValueError(f'unknown claims: {missing}')
    keep = ('id', 'kind', 'url', 'quote')  # the page shows quotes only, never our paraphrase of them
    sources = [{k: claims[i].get(k, '') for k in keep} for i in claims if i in used]
    return {'endCard': end, 'facts': facts, 'sources': sources}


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
    if args.verify and not verify(json.loads(data)['sources']):
        return 1
    if args.check:
        stale = not OUT.exists() or OUT.read_text() != data
        print('page.json is stale' if stale else 'page.json is current')
        return 1 if stale else 0
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(data)
    print(f'Wrote {OUT.relative_to(ROOT)}')
    return 0


if __name__ == '__main__':
    sys.exit(main())
