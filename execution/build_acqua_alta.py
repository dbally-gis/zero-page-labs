"""Build the data and art for experiments/acqua-alta.

  /Users/danielbally/Git/.venv/bin/python3 execution/build_acqua_alta.py [--osm PATH] [--art PATH] [--check]

- city.json: land outlines and the public walkway network of the historic centre, from an
  OpenStreetMap Overpass export (© OpenStreetMap contributors, ODbL), in metres around 45.4375 N 12.335 E.
  Walkways carry no heights: no public street-level elevation data exists (see knowledge/SESSION.md).
- sources.json: every claims_*.json in execution/venice_research merged, validated (unique ids,
  https url, non-empty verbatim quote). The page reads its numbers from here.
- art/piazzetta.webp: the painted view from the Bacino.

--check only validates the claims and exits non-zero on a problem.
"""
from __future__ import annotations

import argparse
import json
import math
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "experiments" / "acqua-alta"
RESEARCH = ROOT / "execution" / "venice_research"
SSD = Path("/Volumes/Extreme SSD/AI_Workspace_Temp/zero-page-labs/.tmp")
DEFAULT_OSM = SSD / "acqua-alta-src" / "osm-venice.json"
DEFAULT_ART = SSD / "venice-concepts" / "molo-v2.png"

LAT0, LON0 = 45.4375, 12.335
KX = math.cos(math.radians(LAT0)) * 111320
KY = 110540
# Frame of the map, metres (x east, y south): the historic centre with Giudecca and San Giorgio.
FRAME = (-2600, -1500, 2900, 1450)


def xy(p: dict) -> list[int]:
    return [round((p["lon"] - LON0) * KX), round(-(p["lat"] - LAT0) * KY)]


def simplify(pts: list[list[int]], tol: float) -> list[list[int]]:
    """Douglas–Peucker."""
    if len(pts) < 3:
        return pts
    a, b = pts[0], pts[-1]
    dx, dy = b[0] - a[0], b[1] - a[1]
    n = math.hypot(dx, dy) or 1e-9
    best, idx = -1.0, 0
    for i in range(1, len(pts) - 1):
        d = abs(dy * (pts[i][0] - a[0]) - dx * (pts[i][1] - a[1])) / n if n > 1e-9 else math.dist(pts[i], a)
        if d > best:
            best, idx = d, i
    if best <= tol:
        return [a, b]
    return simplify(pts[: idx + 1], tol)[:-1] + simplify(pts[idx:], tol)


def in_frame(pts) -> bool:
    x0, y0, x1, y1 = FRAME
    return any(x0 - 300 <= x <= x1 + 300 and y0 - 300 <= y <= y1 + 300 for x, y in pts)


def build_city(osm_path: Path) -> dict:
    d = json.loads(osm_path.read_text())
    land, walks, squares = [], [], []
    for e in d["elements"]:
        t = e.get("tags", {})
        if t.get("place") in ("island", "islet"):
            rings = [e["geometry"]] if e["type"] == "way" else [m["geometry"] for m in e.get("members", []) if m.get("role") == "outer" and m.get("geometry")]
            for g in rings:
                r = simplify([xy(p) for p in g], 1.5)
                if len(r) > 3 and in_frame(r):
                    land.append(r)
        elif "geometry" in e and (t.get("highway") in ("pedestrian", "footway") or t.get("place") == "square"):
            if t.get("bridge") == "yes" or t.get("tunnel"):
                continue
            pts = simplify([xy(p) for p in e["geometry"]], 1.2)
            if len(pts) < 2 or not in_frame(pts):
                continue
            closed = pts[0] == pts[-1] and len(pts) > 3
            if t.get("area") == "yes" or t.get("place") == "square" or (closed and t.get("highway") == "pedestrian"):
                squares.append(pts)
            else:
                walks.append(pts)
    if len(land) < 10 or len(walks) < 3000:
        sys.exit(f"OSM export looks incomplete: {len(land)} land rings, {len(walks)} walkways")
    return {
        "attribution": "© OpenStreetMap contributors (ODbL)",
        "origin": [LAT0, LON0],
        "frame": FRAME,
        "land": land,
        "squares": squares,
        "walks": walks,
    }


def load_claims() -> list[dict]:
    claims, problems, seen = [], [], set()
    files = sorted(RESEARCH.glob("claims_*.json"))
    if not files:
        sys.exit("no claims_*.json in execution/venice_research")
    for f in files:
        try:
            items = json.loads(f.read_text())
        except json.JSONDecodeError as err:
            problems.append(f"{f.name}: invalid JSON ({err})")
            continue
        for c in items:
            cid = c.get("id", "")
            where = f"{f.name}:{cid or '?'}"
            if not cid:
                problems.append(f"{where}: missing id")
            elif cid in seen:
                problems.append(f"{where}: duplicate id")
            seen.add(cid)
            if not str(c.get("url", "")).startswith("https://"):
                problems.append(f"{where}: url is not https")
            if len(str(c.get("quote", "")).strip()) < 12:
                problems.append(f"{where}: missing verbatim quote")
            if not c.get("claim"):
                problems.append(f"{where}: missing claim text")
            c["file"] = f.name
            claims.append(c)
    if problems:
        sys.exit("claims problems:\n  " + "\n  ".join(problems))
    return claims


def build_art(src: Path) -> None:
    from PIL import Image
    im = Image.open(src).convert("RGB")
    (OUT / "art").mkdir(exist_ok=True)
    for width, name in ((1600, "piazzetta.webp"), (900, "piazzetta-900.webp")):
        copy = im.copy()
        copy.thumbnail((width, width))
        copy.save(OUT / "art" / name, quality=80, method=6)


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--osm", type=Path, default=DEFAULT_OSM)
    ap.add_argument("--art", type=Path, default=DEFAULT_ART)
    ap.add_argument("--check", action="store_true")
    args = ap.parse_args()

    claims = load_claims()
    print(f"claims: {len(claims)} ok")
    if args.check:
        return
    (OUT / "data").mkdir(parents=True, exist_ok=True)
    (OUT / "data" / "sources.json").write_text(json.dumps(claims, ensure_ascii=False, indent=1))
    if args.osm.exists():
        city = build_city(args.osm)
        (OUT / "data" / "city.json").write_text(json.dumps(city, separators=(",", ":")))
        print(f"city: {len(city['land'])} land, {len(city['walks'])} walkways, {len(city['squares'])} squares, "
              f"{(OUT / 'data' / 'city.json').stat().st_size // 1024} KB")
    else:
        print(f"skip city: {args.osm} not found (kept existing city.json)")
    if args.art.exists():
        build_art(args.art)
        print("art: piazzetta.webp, piazzetta-900.webp")
    else:
        print(f"skip art: {args.art} not found")


if __name__ == "__main__":
    main()
