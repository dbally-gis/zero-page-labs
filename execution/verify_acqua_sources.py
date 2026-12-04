"""Check that every claim's quote really appears in its source.

  /Users/danielbally/Git/.venv/bin/python3 -I execution/verify_acqua_sources.py [--only id,id] [--refresh]

Downloads each source once into the SSD cache (or .tmp/ when the drive is absent), extracts text
(PDF via pypdf with oldstyle-digit glyphs mapped back to digits; HTML with tags stripped), normalises
case, quotes and whitespace, and looks for each quote fragment (fragments split at "[…]" / "…").
Writes execution/venice_research/quote_check.json and exits 1 if any fragment is missing.
Unreachable sources are reported separately and do not fail the run (they need a manual check).
"""
from __future__ import annotations

import argparse
import hashlib
import html
import io
import json
import re
import sys
import time
import unicodedata
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RESEARCH = ROOT / "execution" / "venice_research"
SSD = Path("/Volumes/Extreme SSD/AI_Workspace_Temp/zero-page-labs/.tmp/acqua-alta-sources")
CACHE = SSD if SSD.parent.exists() else ROOT / ".tmp" / "acqua-alta-sources"
UA = "zpl-acqua-alta-source-check/1.0 (static research script)"
try:  # macOS Python often lacks a CA bundle; certifi supplies one
    import ssl
    import certifi
    SSL_CTX = ssl.create_default_context(cafile=certifi.where())
except ImportError:
    SSL_CTX = None
DIGITS = "zero one two three four five six seven eight nine".split()


COPIES = json.loads((RESEARCH / "source_copies.json").read_text()) if (RESEARCH / "source_copies.json").exists() else {}


def blocked(data: bytes) -> bool:
    """Bot-check pages (Incapsula, Cloudflare) are not the source."""
    head = data[:2000].lower()
    return b"_incapsula_resource" in head or b"cf-chl" in head or (len(data) < 600 and b"<script" in head)


def fetch(url: str, refresh: bool) -> bytes | None:
    CACHE.mkdir(parents=True, exist_ok=True)
    if url in COPIES:
        copy = CACHE / "copies" / COPIES[url]["file"]
        if not copy.exists():
            print(f"  copy missing: {copy}", file=sys.stderr)
            return None
        data = copy.read_bytes()
        if hashlib.sha256(data).hexdigest() != COPIES[url]["sha256"]:
            print(f"  copy hash mismatch: {copy}", file=sys.stderr)
            return None
        return data
    path = CACHE / hashlib.sha1(url.encode()).hexdigest()
    if path.exists() and not refresh and not blocked(path.read_bytes()):
        return path.read_bytes()
    for attempt in range(3):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=60, context=SSL_CTX) as r:
                data = r.read()
            if blocked(data):
                print(f"  bot check: {url} (add a checked copy to source_copies.json)", file=sys.stderr)
                return None
            path.write_bytes(data)
            return data
        except Exception as err:  # noqa: BLE001 - report any network failure as unreachable
            last = err
            time.sleep(2 * (attempt + 1))
    print(f"  unreachable: {url} ({last})", file=sys.stderr)
    return None


def xlsx_text(data: bytes) -> str:
    """Modern Excel (zip): the shared strings and sheet XML hold every cell's text."""
    import zipfile
    with zipfile.ZipFile(io.BytesIO(data)) as z:
        parts = [z.read(n).decode("utf-8", "ignore") for n in z.namelist() if n.startswith("xl/") and n.endswith(".xml")]
    return html.unescape(re.sub(r"<[^>]+>", " ", "\n".join(parts)))


def pdf_text(data: bytes) -> str:
    from pypdf import PdfReader
    text = "\n".join(p.extract_text() or "" for p in PdfReader(io.BytesIO(data)).pages)
    for i, n in enumerate(DIGITS):
        text = text.replace(f"/{n}.oldstyle", str(i))
    for i in range(10):  # some tables use private-use digit glyphs U+F730–U+F739
        text = text.replace(chr(0xF730 + i), str(i))
    text = text.replace("/uniF642", "%").replace("/unif642", "%")
    text = text.replace("/percent.oldstyle", "%").replace("/quoteright.fr", "'").replace("/f_i  ", "fi")
    text = text.replace("/z.sc/m.sc/p.sc/s.sc", "ZMPS")
    return re.sub(r"/([a-z])\.sc", lambda m: m.group(1).upper(), text)


def html_text(data: bytes) -> str:
    s = data.decode("utf-8", "replace")
    s = re.sub(r"(?is)<(script|style)[^>]*>.*?</\1>", " ", s)
    s = re.sub(r"(?s)<[^>]+>", " ", s)
    return html.unescape(s)


def xls_text(data: bytes) -> str:
    """Old Excel files keep their strings as UTF-16LE runs; good enough to find a quoted note."""
    return "\n".join((data.decode("utf-16le", "ignore"), data[1:].decode("utf-16le", "ignore"), data.decode("latin-1", "ignore")))


def compact(s: str) -> str:
    """Fallback comparison: PDF extraction splits words ("del le") and drops dashes ("21:3021:35")."""
    return re.sub(r"[\s\-–—]+", "", s)


def norm(s: str) -> str:
    s = unicodedata.normalize("NFKC", s)
    s = s.replace("’", "'").replace("‘", "'").replace("“", '"').replace("”", '"').replace("«", '"').replace("»", '"')
    s = s.replace("­", "").replace("ﬁ", "fi").replace("ﬂ", "fl")
    s = re.sub(r"-\s*\n\s*", "", s)          # hyphenated line breaks
    s = re.sub(r"\s+", " ", s)
    s = re.sub(r"(\w)- (?=[a-zà-ù])", r"\1", s)  # "mil- lion" (a PDF line-break hyphen kept in a quote)
    s = re.sub(r"\b([B-DF-HJ-NP-TV-Zb-df-hj-np-tv-z]) (?=[a-zà-ù]{2,})", r"\1", s)  # kerning splits: "T ra", "V enezia"
    s = re.sub(r"\s*([,.;:%])", r"\1", s)    # PDF text often spaces before punctuation
    return s.lower().strip()


def fragments(quote: str) -> list[str]:
    parts = re.split(r"\[\s*(?:…|\.\.\.)\s*\]|…|\.\.\.", quote)
    return [p.strip(" \"'") for p in parts if len(p.strip(" \"'")) >= 12]


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--only", default="")
    ap.add_argument("--refresh", action="store_true")
    args = ap.parse_args()
    only = set(filter(None, args.only.split(",")))
    claims = []
    for f in sorted(RESEARCH.glob("claims_*.json")):
        claims += [dict(c, file=f.name) for c in json.loads(f.read_text())]
    texts: dict[str, str | None] = {}
    report, missing, unreachable = [], 0, 0
    for c in claims:
        if only and c["id"] not in only:
            continue
        url = c["url"]
        if url not in texts:
            data = fetch(url, args.refresh)
            if data is None:
                texts[url] = None
            else:
                try:
                    if data[:4] == b"%PDF":
                        raw = pdf_text(data)
                    elif data[:2] == b"PK":  # zip: .xlsx
                        raw = xlsx_text(data)
                    elif data[:8] == b"\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1":  # OLE2: legacy .xls
                        raw = xls_text(data)
                    else:
                        raw = html_text(data)
                    texts[url] = norm(raw)
                except Exception as err:  # noqa: BLE001
                    print(f"  unreadable: {url} ({err})", file=sys.stderr)
                    texts[url] = None
        text = texts[url]
        if text is None:
            unreachable += 1
            report.append({"id": c["id"], "file": c["file"], "status": "unreachable", "url": url})
            continue
        frs = fragments(c["quote"])
        lost = [fr for fr in frs if norm(fr) not in text]
        loose = [fr for fr in lost if compact(norm(fr)) in compact(text)]
        lost = [fr for fr in lost if fr not in loose]
        status = "missing" if lost else ("ok-spacing" if loose else "ok")
        missing += bool(lost)
        report.append({"id": c["id"], "file": c["file"], "status": status, "url": url, "missing": lost})
        print(f"{status:8} {c['file']}:{c['id']}" + (f"  ← {lost[0][:70]!r}" if lost else ""))
    (RESEARCH / "quote_check.json").write_text(json.dumps(report, ensure_ascii=False, indent=1))
    ok = sum(r["status"].startswith("ok") for r in report)
    print(f"\n{ok} ok, {missing} missing, {unreachable} unreachable (cache: {CACHE})")
    sys.exit(1 if missing else 0)


if __name__ == "__main__":
    main()
