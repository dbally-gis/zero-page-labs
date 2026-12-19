#!/usr/bin/env python3
"""Sync external experiment repositories into Zero Page Labs safely.

Enforces declarative include/exclude rules from data/studio-manifest.json,
blocks parked/forbidden files from leaking into public experiments/,
bumps cache-busting ?v= query strings on HTML entrypoints, and preserves
Zero Page Labs canonical/header markup.
"""
from __future__ import annotations

import argparse
import fnmatch
import hashlib
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
MANIFEST_PATH = ROOT / "data" / "studio-manifest.json"


def load_manifest(root: Path = ROOT) -> dict[str, Any]:
    return json.loads((root / "data" / "studio-manifest.json").read_text())


def resolve_source_dir(entry: dict[str, Any], override: Path | None = None) -> Path:
    if override is not None:
        if not override.is_dir():
            raise FileNotFoundError(f"Source override does not exist: {override}")
        return override.resolve()
    for candidate in entry.get("source_candidates", []):
        path = Path(candidate)
        if path.is_dir():
            return path.resolve()
    raise FileNotFoundError(
        f"No source directory found for {entry['slug']}. Checked: {entry.get('source_candidates', [])}"
    )


def sha256_file(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def collect_sync_pairs(source_dir: Path, target_dir: Path, rules: list[dict[str, Any]]) -> list[tuple[Path, Path]]:
    pairs: list[tuple[Path, Path]] = []
    for rule in rules:
        src = source_dir / rule["from"]
        dst = target_dir / rule["to"]
        includes = rule.get("include") or ["*"]
        excludes = rule.get("exclude") or []
        if src.is_file():
            pairs.append((src, dst))
            continue
        if not src.is_dir():
            raise FileNotFoundError(f"Sync rule source missing: {src}")
        for item in sorted(src.rglob("*")):
            if not item.is_file():
                continue
            rel = item.relative_to(src)
            rel_posix = rel.as_posix()
            name = item.name
            if not any(fnmatch.fnmatch(name, pat) or fnmatch.fnmatch(rel_posix, pat) for pat in includes):
                continue
            if any(fnmatch.fnmatch(name, pat) or fnmatch.fnmatch(rel_posix, pat) for pat in excludes):
                continue
            pairs.append((item, dst / rel))
    return pairs


def bump_cache_buster(html_path: Path, dry_run: bool = False) -> tuple[int, int] | None:
    """Increment ?v=N query strings inside an HTML entrypoint."""
    if not html_path.is_file():
        return None
    text = html_path.read_text()
    versions = [int(m.group(1)) for m in re.finditer(r"\?v=(\d+)", text)]
    if not versions:
        return None
    old_v = max(versions)
    new_v = old_v + 1
    updated = re.sub(r"\?v=\d+", f"?v={new_v}", text)
    if not dry_run and updated != text:
        html_path.write_text(updated)
    return old_v, new_v


def check_forbidden_files(target_dir: Path, forbidden: list[str]) -> list[str]:
    leaked = []
    for rel in forbidden:
        candidate = target_dir / rel
        if candidate.exists():
            leaked.append(rel)
    return leaked


def verify_zpl_headers(target_dir: Path, slug: str) -> list[str]:
    errors: list[str] = []
    index = target_dir / "index.html"
    if not index.is_file():
        return [f"Missing {index}"]
    html = index.read_text()
    expected_canonical = f'href="https://zeropagelabs.com/experiments/{slug}/"'
    if expected_canonical not in html:
        errors.append(f"{slug}/index.html missing canonical {expected_canonical}")
    if 'href="/assets/favicon.svg"' not in html:
        errors.append(f"{slug}/index.html missing /assets/favicon.svg")
    if 'property="og:' in html or 'name="twitter:card"' in html:
        errors.append(f"{slug}/index.html contains manual og:/twitter tags (build_site.py injects these)")
    return errors


def sync_experiment(
    slug: str,
    root: Path = ROOT,
    source_override: Path | None = None,
    dry_run: bool = False,
    check_only: bool = False,
    bump_version: bool = False,
    run_source_tests: bool = False,
) -> dict[str, Any]:
    manifest = load_manifest(root)
    entry = manifest.get("external_sources", {}).get(slug)
    if not entry:
        raise KeyError(f"Slug '{slug}' is not registered under external_sources in studio-manifest.json")

    source_dir = resolve_source_dir(entry, override=source_override)
    target_dir = root / entry["target_dir"]

    test_result = None
    if run_source_tests and entry.get("source_test_cmd"):
        proc = subprocess.run(entry["source_test_cmd"], cwd=source_dir, capture_output=True, text=True)
        test_result = {"returncode": proc.returncode, "tail": proc.stdout.splitlines()[-10:]}
        if proc.returncode != 0:
            raise RuntimeError(f"Source tests failed for {slug}:\n{proc.stdout}\n{proc.stderr}")

    pairs = collect_sync_pairs(source_dir, target_dir, entry.get("sync_rules", []))
    copied: list[str] = []
    unchanged = 0
    drifted: list[str] = []

    for src, dst in pairs:
        same = dst.is_file() and sha256_file(src) == sha256_file(dst)
        rel = dst.relative_to(root).as_posix()
        if same:
            unchanged += 1
            continue
        drifted.append(rel)
        if not dry_run and not check_only:
            dst.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(src, dst)
            copied.append(rel)

    leaked = check_forbidden_files(target_dir, entry.get("forbidden_files", []))
    header_errors = verify_zpl_headers(target_dir, slug)

    bumped: dict[str, str] = {}
    if bump_version and drifted and not check_only:
        for rel_html in entry.get("cache_bust_files", []):
            res = bump_cache_buster(target_dir / rel_html, dry_run=dry_run)
            if res:
                bumped[rel_html] = f"v={res[0]} -> v={res[1]}"

    ok = not leaked and not header_errors and (not check_only or not drifted)
    return {
        "ok": ok,
        "slug": slug,
        "source_dir": str(source_dir),
        "target_dir": str(target_dir),
        "total_files": len(pairs),
        "unchanged": unchanged,
        "drifted": drifted,
        "copied": copied,
        "bumped": bumped,
        "leaked_forbidden": leaked,
        "header_errors": header_errors,
        "source_tests": test_result,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--slug", default="knots", help="Registered external source slug")
    parser.add_argument("--source", type=Path, default=None, help="Override source repo directory")
    parser.add_argument("--dry-run", action="store_true", help="Report what would change without writing")
    parser.add_argument("--check", action="store_true", help="Fail if drifted, leaked, or header errors exist")
    parser.add_argument("--bump", action="store_true", help="Increment ?v= cache-busters when files change")
    parser.add_argument("--test-source", action="store_true", help="Run the source repo test suite before syncing")
    args = parser.parse_args()

    result = sync_experiment(
        args.slug,
        source_override=args.source,
        dry_run=args.dry_run,
        check_only=args.check,
        bump_version=args.bump,
        run_source_tests=args.test_source,
    )
    print(json.dumps(result, indent=2))
    return 0 if result["ok"] else 1


if __name__ == "__main__":
    sys.exit(main())
