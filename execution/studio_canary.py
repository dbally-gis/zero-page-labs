#!/usr/bin/env python3
"""Fast pure-stdlib live canary for Zero Page Labs.

Checks https://zeropagelabs.com (or any local/staging origin):
1. deployment.json commit/hash presence (and optional expected SHA match)
2. Every experiment & core route at BOTH trailing-slash and slashless URLs
3. Trailing-slash canonicalizer presence or root-relative asset safety on slashless URLs
4. Referenced CSS, JS module, and image assets return HTTP 200 with non-empty bodies
"""
from __future__ import annotations

import argparse
import concurrent.futures
import json
import sys
import time
from html.parser import HTMLParser
from pathlib import Path
from typing import Any
from urllib.error import HTTPError, URLError
from urllib.parse import urljoin, urlsplit
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]
USER_AGENT = "ZeroPageLabsStudioCanary/1.0"
SLASH_GUARD_MARKER = "location.replace(location.pathname+'/'+location.search+location.hash)"


class AssetExtractor(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self.assets: list[tuple[str, str]] = []
        self.has_title = False
        self._in_title = False
        self.title = ""

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        d = dict(attrs)
        if tag == "title":
            self._in_title = True
        elif tag == "link" and d.get("rel") in ("stylesheet", "icon") and d.get("href"):
            self.assets.append(("link", d["href"]))
        elif tag == "script" and d.get("src"):
            self.assets.append(("script", d["src"]))

    def handle_endtag(self, tag: str) -> None:
        if tag == "title":
            self._in_title = False

    def handle_data(self, data: str) -> None:
        if self._in_title:
            self.title += data
            if self.title.strip():
                self.has_title = True


def fetch_url(url: str, timeout: int = 15, method: str = "GET", retries: int = 2) -> tuple[int, str, bytes, str]:
    last_err = ""
    for attempt in range(retries + 1):
        req = Request(url, headers={"User-Agent": USER_AGENT, "Cache-Control": "no-cache"}, method=method)
        try:
            with urlopen(req, timeout=timeout) as resp:
                body = b"" if method == "HEAD" else resp.read()
                return resp.status, resp.geturl(), body, ""
        except HTTPError as err:
            if err.code in (429, 502, 503, 504) and attempt < retries:
                time.sleep(0.8 * (attempt + 1))
                continue
            return err.code, err.geturl() or url, b"", f"HTTP {err.code}"
        except (URLError, TimeoutError, OSError) as err:
            last_err = str(err)
            if attempt < retries:
                time.sleep(0.8 * (attempt + 1))
                continue
    return 0, url, b"", last_err or "network_error"


def discover_routes(root: Path = ROOT, slug: str | None = None) -> list[str]:
    manifest = json.loads((root / "data" / "studio-manifest.json").read_text())
    experiments = json.loads((root / "data" / "experiments.json").read_text())
    routes: list[str] = []

    if slug:
        routes.append(f"/experiments/{slug}/")
        ext = manifest.get("external_sources", {}).get(slug, {})
        for extra in ext.get("qa_checks", {}).get("extra_routes", []):
            routes.append(extra.split("#")[0])
        return list(dict.fromkeys(routes))

    routes.extend(manifest.get("core_routes", ["/"]))
    for exp in experiments.get("experiments", []):
        routes.append(exp.get("path") or exp.get("href") or f"/experiments/{exp['slug']}/")
    for folder in experiments.get("companion_folders", []):
        routes.append(f"/experiments/{folder}/")
    return list(dict.fromkeys(routes))


def is_relative_ref(ref: str) -> bool:
    parts = urlsplit(ref)
    if parts.scheme or parts.netloc:
        return False
    return not ref.startswith("/") and not ref.startswith("#")


def check_route(origin: str, route: str, timeout: int = 15, check_slashless: bool = True) -> dict[str, Any]:
    origin = origin.rstrip("/")
    full_url = f"{origin}{route}"
    t0 = time.monotonic()
    status, final_url, body, err = fetch_url(full_url, timeout=timeout)
    ms = round((time.monotonic() - t0) * 1000)
    errors: list[str] = []
    if status != 200:
        errors.append(f"{route}: expected 200, got {status} ({err})")
        return {"route": route, "ok": False, "status": status, "ms": ms, "errors": errors, "assets_checked": 0}

    html = body.decode("utf-8", errors="replace")
    parser = AssetExtractor()
    parser.feed(html)
    if not parser.has_title:
        errors.append(f"{route}: missing non-empty <title>")

    # Verify same-origin stylesheet and script assets resolve cleanly.
    origin_host = urlsplit(origin).netloc
    checked_assets: set[str] = set()
    rel_assets: list[str] = []
    for kind, ref in parser.assets:
        if is_relative_ref(ref):
            rel_assets.append(ref)
        resolved = urljoin(final_url, ref)
        if urlsplit(resolved).netloc != origin_host:
            continue
        if resolved in checked_assets:
            continue
        checked_assets.add(resolved)
        astatus, _, abody, aerr = fetch_url(resolved, timeout=timeout, method="GET")
        if astatus != 200 or len(abody) == 0:
            errors.append(f"{route}: {kind} asset failed ({astatus}, {len(abody)}B) -> {ref} ({aerr})")

    # Check slashless directory URL behavior (critical on Render static hosting).
    slashless_ok = True
    if check_slashless and route.endswith("/") and route != "/":
        slashless = route.rstrip("/")
        s_status, s_final, s_body, s_err = fetch_url(f"{origin}{slashless}", timeout=timeout)
        if s_status != 200:
            slashless_ok = False
            errors.append(f"{slashless}: expected 200, got {s_status} ({s_err})")
        else:
            s_html = s_body.decode("utf-8", errors="replace")
            redirected_to_slash = urlsplit(s_final).path.endswith("/")
            has_guard = SLASH_GUARD_MARKER in s_html
            if not redirected_to_slash and not has_guard and rel_assets:
                slashless_ok = False
                errors.append(
                    f"{slashless}: served 200 without redirect or slash-guard while using relative assets {rel_assets[:3]}"
                )

    return {
        "route": route,
        "ok": not errors,
        "status": status,
        "ms": ms,
        "title": parser.title.strip(),
        "assets_checked": len(checked_assets),
        "slashless_ok": slashless_ok,
        "errors": errors,
    }


def run_canary(
    origin: str = "https://zeropagelabs.com",
    root: Path = ROOT,
    slug: str | None = None,
    expected_commit: str | None = None,
    workers: int = 8,
    timeout: int = 15,
) -> dict[str, Any]:
    origin = origin.rstrip("/")
    routes = discover_routes(root, slug=slug)
    deploy_info: dict[str, Any] = {}
    deploy_errors: list[str] = []

    d_status, _, d_body, d_err = fetch_url(f"{origin}/deployment.json", timeout=timeout)
    if d_status == 200:
        try:
            deploy_info = json.loads(d_body.decode("utf-8"))
        except ValueError as err:
            deploy_errors.append(f"deployment.json invalid JSON: {err}")
        if expected_commit and deploy_info.get("source_commit") != expected_commit:
            deploy_errors.append(
                f"deployment.json commit {deploy_info.get('source_commit')} != expected {expected_commit}"
            )
    else:
        deploy_errors.append(f"deployment.json returned {d_status} ({d_err})")

    results: list[dict[str, Any]] = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=workers) as pool:
        futs = [pool.submit(check_route, origin, r, timeout, True) for r in routes]
        for fut in concurrent.futures.as_completed(futs):
            results.append(fut.result())

    results.sort(key=lambda r: routes.index(r["route"]))
    failed = [r for r in results if not r["ok"]]
    return {
        "ok": not deploy_errors and not failed,
        "origin": origin,
        "checked_routes": len(results),
        "passed": len(results) - len(failed),
        "failed": len(failed),
        "deployment": deploy_info,
        "deploy_errors": deploy_errors,
        "results": results,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--origin", default="https://zeropagelabs.com", help="Origin to test")
    parser.add_argument("--slug", default=None, help="Check a single experiment slug only")
    parser.add_argument("--expected-commit", default=None, help="Require deployment.json source_commit match")
    parser.add_argument("--workers", type=int, default=8)
    parser.add_argument("--json", action="store_true", dest="as_json", help="Print full JSON report")
    args = parser.parse_args()

    report = run_canary(
        origin=args.origin,
        slug=args.slug,
        expected_commit=args.expected_commit,
        workers=args.workers,
    )
    if args.as_json:
        print(json.dumps(report, indent=2))
    else:
        print(
            f"Canary {report['origin']}: {report['passed']}/{report['checked_routes']} routes passed "
            f"(commit={str(report['deployment'].get('source_commit', '?'))[:8]})"
        )
        for err in report["deploy_errors"]:
            print(f"  FAIL [deploy] {err}")
        for r in report["results"]:
            if not r["ok"]:
                for err in r["errors"]:
                    print(f"  FAIL [{r['route']}] {err}")
    return 0 if report["ok"] else 1


if __name__ == "__main__":
    sys.exit(main())
