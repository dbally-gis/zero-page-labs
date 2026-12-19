#!/usr/bin/env python3
"""Real-browser multi-viewport QA & pixel visual-regression lab for Zero Page Labs.

Runs Playwright Chromium against either:
  - A local Render-accurate static server serving dist/ (serves slashless directory
    URLs with HTTP 200 without auto-redirecting, matching Render production behavior), or
  - Any live origin via --live https://zeropagelabs.com.

Produces JSON metrics, pixel diff PNGs against saved baselines, and a standalone
interactive HTML report (qa-report.html).
"""
from __future__ import annotations

import argparse
import html as html_lib
import http.server
import json
import os
import shutil
import socket
import sys
import threading
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Any
from urllib.parse import urlsplit

from PIL import Image, ImageChops

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_BASELINES = ROOT / ".tmp" / "studio" / "baselines"
DEFAULT_OUT = ROOT / "reports" / "qa" / "latest"


class RenderStaticHandler(http.server.SimpleHTTPRequestHandler):
    """Serve static dist/ the way Render does: slashless directory URLs return 200 index.html."""

    def translate_path(self, path: str) -> str:
        raw = super().translate_path(path)
        p = Path(raw)
        if p.is_dir() and (p / "index.html").is_file():
            return str(p / "index.html")
        return raw

    def send_head(self):
        # Bypass SimpleHTTPRequestHandler's automatic 301 redirect on directories
        # so our tests faithfully exercise Render's 200-without-redirect behavior!
        path = self.translate_path(self.path)
        p = Path(path)
        if p.is_file():
            ctype = self.guess_type(path)
            try:
                f = p.open("rb")
            except OSError:
                self.send_error(404, "File not found")
                return None
            stat = os.fstat(f.fileno())
            self.send_response(200)
            self.send_header("Content-type", ctype)
            self.send_header("Content-Length", str(stat.st_size))
            self.send_header("Cache-Control", "no-store, must-revalidate")
            self.end_headers()
            return f
        return super().send_head()

    def copyfile(self, source, outputfile) -> None:
        try:
            super().copyfile(source, outputfile)
        except (BrokenPipeError, ConnectionResetError):
            return

    def log_message(self, format: str, *args: Any) -> None:
        return


class HighBacklogHTTPServer(http.server.ThreadingHTTPServer):
    allow_reuse_address = True
    request_queue_size = 128

    def handle_error(self, request: Any, client_address: Any) -> None:
        exc = sys.exc_info()[1]
        if isinstance(exc, (BrokenPipeError, ConnectionResetError)):
            return
        super().handle_error(request, client_address)


class LocalDistServer:
    def __init__(self, directory: Path) -> None:
        self.directory = directory
        self.server: http.server.ThreadingHTTPServer | None = None
        self.thread: threading.Thread | None = None
        self.origin = ""

    def __enter__(self) -> "LocalDistServer":
        directory = str(self.directory)

        class BoundHandler(RenderStaticHandler):
            def __init__(self, *args: Any, **kwargs: Any) -> None:
                super().__init__(*args, directory=directory, **kwargs)

        self.server = HighBacklogHTTPServer(("127.0.0.1", 0), BoundHandler)
        port = self.server.server_address[1]
        self.origin = f"http://127.0.0.1:{port}"
        self.thread = threading.Thread(target=self.server.serve_forever, daemon=True)
        self.thread.start()
        return self

    def __exit__(self, *args: Any) -> None:
        if self.server:
            self.server.shutdown()
            self.server.server_close()


def compare_screenshots(baseline_path: Path, current_path: Path, diff_out: Path) -> dict[str, Any]:
    """Compute exact pixel diff percentage and write a visual diff PNG when changed."""
    if not baseline_path.is_file():
        return {"status": "new_baseline", "diff_pct": 0.0, "diff_image": None}

    base_img = Image.open(baseline_path).convert("RGB")
    curr_img = Image.open(current_path).convert("RGB")
    if base_img.size != curr_img.size:
        curr_resized = curr_img.resize(base_img.size, Image.Resampling.BILINEAR)
    else:
        curr_resized = curr_img

    diff_img = ImageChops.difference(base_img, curr_resized)
    r, g, b = diff_img.split()
    mask = ImageChops.lighter(ImageChops.lighter(r, g), b).point(lambda v: 255 if v > 10 else 0)
    changed_px = mask.histogram()[255]
    total_px = base_img.width * base_img.height
    diff_pct = round((changed_px / total_px) * 100.0, 3)

    diff_rel = None
    if diff_pct > 0.05:
        orange_layer = Image.new("RGB", base_img.size, (250, 76, 37))  # ZPL orange highlight
        overlay = Image.composite(orange_layer, curr_resized, mask)
        w, h = base_img.size
        canvas = Image.new("RGB", (w * 3 + 24, h), (244, 241, 233))
        canvas.paste(base_img, (0, 0))
        canvas.paste(curr_resized, (w + 12, 0))
        canvas.paste(overlay, (w * 2 + 24, 0))
        diff_out.parent.mkdir(parents=True, exist_ok=True)
        canvas.save(diff_out, optimize=True)
        diff_rel = diff_out.name

    return {"status": "compared", "diff_pct": diff_pct, "diff_image": diff_rel}


def slug_for_route(route: str) -> str:
    clean = route.strip("/").replace("/", "__").replace(".html", "").replace("#", "_")
    return clean or "home"


def launch_browser(pw: Any):
    """Use system Chrome on macOS when present, falling back to Playwright Chromium (CI Linux)."""
    try:
        return pw.chromium.launch(channel="chrome", headless=True)
    except Exception:
        return pw.chromium.launch(headless=True)


def build_route_plan(root: Path, slug: str | None = None, include_core: bool = True) -> list[dict[str, Any]]:
    manifest = json.loads((root / "data" / "studio-manifest.json").read_text())
    experiments = json.loads((root / "data" / "experiments.json").read_text())
    defaults = manifest["qa_defaults"]
    overrides = manifest.get("experiment_overrides", {})
    externals = manifest.get("external_sources", {})
    exp_by_slug = {e["slug"]: e for e in experiments.get("experiments", [])}

    plan: list[dict[str, Any]] = []

    def add_experiment(exp_slug: str, custom_href: str | None = None) -> None:
        meta = exp_by_slug.get(exp_slug, {})
        ext_qa = externals.get(exp_slug, {}).get("qa_checks", {})
        ov = overrides.get(exp_slug, {})
        route = custom_href or meta.get("path") or meta.get("href") or f"/experiments/{exp_slug}/"
        plan.append(
            {
                "id": exp_slug,
                "label": meta.get("title", exp_slug),
                "kind": "experiment",
                "route": route,
                "test_slashless": True,
                "settle_ms": ov.get("settle_ms", defaults["settle_ms"]),
                "wait_selector": ext_qa.get("wait_selector") or ov.get("wait_selector"),
                "min_selector_count": ext_qa.get("min_selector_count", {}),
                "desktop_fit_selector": ext_qa.get("desktop_fit_selector"),
                "hero_hash": ext_qa.get("hero_hash", ""),
            }
        )
        for extra in ext_qa.get("extra_routes", []):
            plan.append(
                {
                    "id": f"{exp_slug}_{slug_for_route(extra)}",
                    "label": f"{meta.get('title', exp_slug)} ({extra.split('/')[-1]})",
                    "kind": "subpage",
                    "route": extra,
                    "test_slashless": False,
                    "settle_ms": defaults["settle_ms"],
                    "wait_selector": None,
                    "min_selector_count": {},
                    "desktop_fit_selector": None,
                    "hero_hash": "",
                }
            )

    if slug:
        add_experiment(slug)
        return plan

    if include_core:
        for route in manifest.get("core_routes", []):
            plan.append(
                {
                    "id": f"core_{slug_for_route(route)}",
                    "label": route,
                    "kind": "core",
                    "route": route,
                    "test_slashless": route != "/",
                    "settle_ms": 300,
                    "wait_selector": None,
                    "min_selector_count": {},
                    "desktop_fit_selector": None,
                    "hero_hash": "",
                }
            )

    seen: set[str] = set()
    for exp in experiments.get("experiments", []):
        seen.add(exp["slug"])
        add_experiment(exp["slug"])
    for comp in experiments.get("companion_folders", []):
        if comp not in seen:
            seen.add(comp)
            add_experiment(comp)
    return plan


def audit_page_once(
    browser: Any,
    origin: str,
    item: dict[str, Any],
    viewport: dict[str, Any],
    ignore_substrings: list[str],
    timeout_ms: int,
    shot_path: Path,
    use_slashless: bool = False,
) -> dict[str, Any]:
    origin_host = urlsplit(origin).netloc
    route = item["route"]
    if use_slashless and route.endswith("/") and route != "/":
        target_path = route.rstrip("/")
    else:
        target_path = route
    url = f"{origin.rstrip('/')}{target_path}"

    context = browser.new_context(viewport={"width": viewport["width"], "height": viewport["height"]})
    page = context.new_page()

    console_errors: list[str] = []
    page_errors: list[str] = []
    failed_requests: list[str] = []

    def is_ignored(text: str) -> bool:
        return any(sub in text for sub in ignore_substrings)

    page.on(
        "console",
        lambda msg: console_errors.append(msg.text)
        if msg.type == "error" and not is_ignored(msg.text)
        else None,
    )
    page.on("pageerror", lambda err: page_errors.append(str(err)))

    def on_response(resp: Any) -> None:
        if resp.status >= 400:
            rhost = urlsplit(resp.url).netloc
            if rhost == origin_host and not is_ignored(resp.url):
                failed_requests.append(f"HTTP {resp.status} {resp.url}")

    def on_req_failed(req: Any) -> None:
        rhost = urlsplit(req.url).netloc
        if rhost == origin_host and not is_ignored(req.url):
            failure = req.failure or "failed"
            # Ignore intentional navigation aborts caused by the trailing-slash canonicalizer
            if "ERR_ABORTED" in str(failure):
                return
            failed_requests.append(f"FAIL {failure} {req.url}")

    page.on("response", on_response)
    page.on("requestfailed", on_req_failed)

    nav_status = 0
    nav_error = ""
    t0 = time.monotonic()
    try:
        resp = page.goto(url, wait_until="load", timeout=timeout_ms)
        nav_status = resp.status if resp else 0
        if item.get("wait_selector"):
            page.wait_for_selector(item["wait_selector"], timeout=min(timeout_ms, 8000))
        page.wait_for_timeout(item.get("settle_ms", 450))
    except Exception as err:
        nav_error = str(err)
    elapsed_ms = round((time.monotonic() - t0) * 1000)

    final_url = page.url
    metrics: dict[str, Any] = {}
    issues: list[str] = []

    if nav_error:
        issues.append(f"navigation error: {nav_error}")
    if nav_status >= 400 or nav_status == 0:
        issues.append(f"HTTP status {nav_status}")

    if not nav_error:
        try:
            metrics = page.evaluate(
                """(fitSel) => {
                  const nav = performance.getEntriesByType('navigation')[0];
                  const imgs = [...document.images];
                  const brokenImgs = imgs.filter(i => (i.getAttribute('src') || '').trim() && i.complete && i.naturalWidth === 0).map(i => i.getAttribute('src') || '');
                  const missingAlt = imgs.filter(i => !i.hasAttribute('alt')).length;
                  const h1Count = document.querySelectorAll('h1').length;
                  const overflow = Math.max(0, Math.round(document.documentElement.scrollWidth - document.documentElement.clientWidth));
                  const bodyBg = getComputedStyle(document.body).backgroundColor;
                  const hasVisual = document.querySelectorAll('canvas, svg, img').length > 0 || (document.body.innerText || '').trim().length > 40;
                  const fitEl = fitSel ? document.querySelector(fitSel) : null;
                  const fitBottom = fitEl ? Math.round(fitEl.getBoundingClientRect().bottom) : null;
                  return {
                    title: document.title || '',
                    lang: document.documentElement.getAttribute('lang') || '',
                    h1Count,
                    overflow,
                    brokenImgs,
                    missingAlt,
                    bodyBg,
                    hasVisual,
                    fitBottom,
                    dclMs: nav ? Math.round(nav.domContentLoadedEventEnd) : null,
                    loadMs: nav ? Math.round(nav.loadEventEnd) : null,
                  };
                }""",
                item.get("desktop_fit_selector") if viewport["name"] == "desktop" else None,
            )
            # Optional selector minimum count checks
            for sel, min_n in (item.get("min_selector_count") or {}).items():
                got = page.locator(sel).count()
                if got < min_n:
                    issues.append(f"selector '{sel}' count {got} < expected {min_n}")
            shot_path.parent.mkdir(parents=True, exist_ok=True)
            page.screenshot(path=str(shot_path), full_page=False)
        except Exception as err:
            issues.append(f"eval/screenshot error: {err}")

    context.close()

    if use_slashless and route.endswith("/") and route != "/":
        if not urlsplit(final_url).path.endswith("/"):
            issues.append(f"slashless URL did not canonicalize to trailing slash (final: {final_url})")

    if metrics:
        if metrics.get("overflow", 0) > 1:
            issues.append(f"horizontal overflow {metrics['overflow']}px at {viewport['width']}px")
        if metrics.get("brokenImgs"):
            issues.append(f"broken images: {metrics['brokenImgs'][:3]}")
        if not metrics.get("hasVisual"):
            issues.append("blank page (no visual elements or text)")
        if not metrics.get("title"):
            issues.append("missing <title>")
        if viewport["name"] == "desktop" and metrics.get("fitBottom") is not None:
            if metrics["fitBottom"] > viewport["height"]:
                issues.append(f"desktop fit exceeded viewport ({metrics['fitBottom']}px > {viewport['height']}px)")

    if console_errors:
        issues.append(f"{len(console_errors)} console error(s): {console_errors[0][:140]}")
    if page_errors:
        issues.append(f"{len(page_errors)} page error(s): {page_errors[0][:140]}")
    if failed_requests:
        issues.append(f"{len(failed_requests)} failed request(s): {failed_requests[0][:140]}")

    return {
        "viewport": viewport["name"],
        "width": viewport["width"],
        "height": viewport["height"],
        "tested_url": url,
        "final_url": final_url,
        "slashless": use_slashless,
        "status": nav_status,
        "elapsed_ms": elapsed_ms,
        "metrics": metrics,
        "console_errors": console_errors,
        "page_errors": page_errors,
        "failed_requests": failed_requests,
        "issues": issues,
        "ok": not issues,
        "screenshot": shot_path.name if shot_path.is_file() else None,
    }


def render_html_report(report: dict[str, Any], out_dir: Path) -> Path:
    """Generate a self-contained, ZPL-styled interactive QA & visual-diff dashboard."""
    summary = report["summary"]
    cards_html: list[str] = []

    for entry in report["entries"]:
        status_cls = "pass" if entry["ok"] else "fail"
        has_diff = any((c.get("visual_diff", {}).get("diff_pct", 0) > report["threshold_pct"]) for c in entry["checks"])
        has_overflow = any((c.get("metrics", {}).get("overflow", 0) > 1) for c in entry["checks"])
        tags = ["all", status_cls]
        if has_diff:
            tags.append("diff")
        if has_overflow:
            tags.append("overflow")

        thumbs: list[str] = []
        issue_lines: list[str] = []
        meta_bits: list[str] = []

        for c in entry["checks"]:
            lbl = f"{c['viewport']}{' (slashless)' if c['slashless'] else ''}"
            diff_info = c.get("visual_diff") or {}
            diff_pct = diff_info.get("diff_pct", 0.0)
            ov = c.get("metrics", {}).get("overflow", 0)
            load_ms = c.get("metrics", {}).get("loadMs") or c["elapsed_ms"]
            meta_bits.append(f"{lbl}: {load_ms}ms · ov {ov}px · diff {diff_pct}%")
            if c.get("screenshot") and not c["slashless"]:
                thumbs.append(
                    f'<figure class="thumb {c["viewport"]}"><a href="shots/{html_lib.escape(c["screenshot"])}" target="_blank">'
                    f'<img src="shots/{html_lib.escape(c["screenshot"])}" loading="lazy" alt="{html_lib.escape(entry["label"])} {c["viewport"]}"></a>'
                    f'<figcaption>{html_lib.escape(c["viewport"])} {c["width"]}×{c["height"]} · diff {diff_pct}%</figcaption></figure>'
                )
            if diff_info.get("diff_image") and diff_pct > report["threshold_pct"]:
                thumbs.append(
                    f'<figure class="thumb diff-thumb"><a href="diffs/{html_lib.escape(diff_info["diff_image"])}" target="_blank">'
                    f'<img src="diffs/{html_lib.escape(diff_info["diff_image"])}" loading="lazy" alt="Diff {html_lib.escape(entry["label"])}"></a>'
                    f'<figcaption>Visual diff ({diff_pct}% changed)</figcaption></figure>'
                )
            for iss in c["issues"]:
                issue_lines.append(f"<li><strong>{html_lib.escape(lbl)}:</strong> {html_lib.escape(iss)}</li>")

        issues_block = f'<ul class="issues">{"".join(issue_lines)}</ul>' if issue_lines else '<p class="clean">All checks green: 0 console errors, 0 broken assets, 0 overflow.</p>'
        badge = "PASS" if entry["ok"] else "FAIL"
        cards_html.append(
            f"""<article class="card {status_cls}" data-tags="{' '.join(tags)}">
              <div class="card-head">
                <div>
                  <span class="kind">{html_lib.escape(entry['kind'].upper())}</span>
                  <h2>{html_lib.escape(entry['label'])}</h2>
                  <code>{html_lib.escape(entry['route'])}</code>
                </div>
                <span class="badge {status_cls}">{badge}</span>
              </div>
              <p class="meta">{' · '.join(html_lib.escape(m) for m in meta_bits)}</p>
              {issues_block}
              <div class="thumbs">{''.join(thumbs)}</div>
            </article>"""
        )

    page_html = f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Zero Page Labs — Studio QA & Visual-Diff Report</title>
<style>
  :root {{ --paper:#f4f1e9; --ink:#20211e; --orange:#fa4c25; --line:#ccc9bf; --muted:#5c5e56; --ok:#0b6b4c; --bad:#b42318; }}
  * {{ box-sizing:border-box; }}
  body {{ margin:0; background:var(--paper); color:var(--ink); font:14px/1.5 -apple-system,BlinkMacSystemFont,'DM Sans',sans-serif; padding:24px 28px 60px; }}
  header {{ max-width:1360px; margin:0 auto 18px; border-bottom:2px solid var(--ink); padding-bottom:14px; display:flex; flex-wrap:wrap; justify-content:space-between; gap:12px; align-items:flex-end; }}
  h1 {{ margin:0; font-size:28px; letter-spacing:-.04em; }}
  h1 em {{ font-family:Georgia,serif; font-weight:400; color:var(--orange); }}
  .sub {{ margin:4px 0 0; color:var(--muted); font:12px/1.4 ui-monospace,monospace; }}
  .kpis {{ max-width:1360px; margin:0 auto 16px; display:grid; grid-template-columns:repeat(auto-fit,minmax(160px,1fr)); gap:10px; }}
  .kpi {{ background:#faf7f0; border:1px solid var(--line); padding:12px 14px; }}
  .kpi b {{ display:block; font-size:26px; letter-spacing:-.03em; line-height:1.1; }}
  .kpi span {{ font:11px ui-monospace,monospace; text-transform:uppercase; color:var(--muted); letter-spacing:.05em; }}
  .kpi.ok b {{ color:var(--ok); }} .kpi.bad b {{ color:var(--bad); }}
  .filters {{ max-width:1360px; margin:0 auto 18px; display:flex; flex-wrap:wrap; gap:6px; }}
  .filters button {{ border:1px solid var(--ink); background:transparent; padding:5px 12px; font:600 12px ui-monospace,monospace; text-transform:uppercase; cursor:pointer; }}
  .filters button[aria-pressed=true] {{ background:var(--ink); color:var(--paper); }}
  .grid {{ max-width:1360px; margin:0 auto; display:grid; grid-template-columns:repeat(auto-fit,minmax(460px,1fr)); gap:14px; }}
  .card {{ background:#faf7f0; border:1px solid var(--line); border-top:3px solid var(--ok); padding:14px 16px; }}
  .card.fail {{ border-top-color:var(--bad); }}
  .card-head {{ display:flex; justify-content:space-between; align-items:flex-start; gap:10px; }}
  .kind {{ font:10px ui-monospace,monospace; letter-spacing:.08em; color:var(--orange); }}
  .card h2 {{ margin:2px 0; font-size:18px; letter-spacing:-.02em; }}
  .card code {{ font:12px ui-monospace,monospace; color:var(--muted); }}
  .badge {{ font:700 11px ui-monospace,monospace; padding:3px 8px; border-radius:2px; }}
  .badge.pass {{ background:#d8f3e8; color:var(--ok); }}
  .badge.fail {{ background:#fde2df; color:var(--bad); }}
  .meta {{ font:11.5px ui-monospace,monospace; color:var(--muted); margin:8px 0; }}
  .clean {{ margin:6px 0 10px; color:var(--ok); font-size:12.5px; }}
  .issues {{ margin:6px 0 10px; padding-left:18px; color:var(--bad); font-size:12.5px; }}
  .thumbs {{ display:flex; gap:10px; align-items:flex-start; flex-wrap:wrap; }}
  .thumb {{ margin:0; }}
  .thumb.desktop img {{ width:240px; height:150px; object-fit:cover; border:1px solid var(--line); display:block; }}
  .thumb.mobile img {{ width:82px; height:150px; object-fit:cover; border:1px solid var(--line); display:block; }}
  .thumb.diff-thumb img {{ width:100%; max-width:420px; border:1px solid var(--orange); display:block; }}
  figcaption {{ font:10.5px ui-monospace,monospace; color:var(--muted); margin-top:4px; }}
  @media (max-width:560px) {{ .grid {{ grid-template-columns:1fr; }} }}
</style>
</head>
<body>
<header>
  <div>
    <h1>Zero Page Labs <em>Studio QA</em></h1>
    <p class="sub">Origin: {html_lib.escape(report['origin'])} · Generated: {html_lib.escape(report['generated_at'])} · Visual threshold: {report['threshold_pct']}%</p>
  </div>
</header>
<section class="kpis">
  <div class="kpi"><span>Routes audited</span><b>{summary['total_routes']}</b></div>
  <div class="kpi ok"><span>Passed</span><b>{summary['passed']}</b></div>
  <div class="kpi {'bad' if summary['failed'] else 'ok'}"><span>Failed</span><b>{summary['failed']}</b></div>
  <div class="kpi {'bad' if summary['visual_diffs'] else 'ok'}"><span>Visual diffs</span><b>{summary['visual_diffs']}</b></div>
  <div class="kpi {'bad' if summary['mobile_overflows'] else 'ok'}"><span>Mobile overflows</span><b>{summary['mobile_overflows']}</b></div>
</section>
<nav class="filters" role="group" aria-label="Filter results">
  <button type="button" data-f="all" aria-pressed="true">All ({summary['total_routes']})</button>
  <button type="button" data-f="fail" aria-pressed="false">Failed ({summary['failed']})</button>
  <button type="button" data-f="diff" aria-pressed="false">Visual Diff ({summary['visual_diffs']})</button>
  <button type="button" data-f="overflow" aria-pressed="false">Overflow ({summary['mobile_overflows']})</button>
</nav>
<main class="grid">
  {''.join(cards_html)}
</main>
<script>
document.querySelectorAll('.filters button').forEach(btn => {{
  btn.addEventListener('click', () => {{
    const f = btn.dataset.f;
    document.querySelectorAll('.filters button').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
    document.querySelectorAll('.card').forEach(c => {{
      c.hidden = !c.dataset.tags.split(' ').includes(f);
    }});
  }});
}});
</script>
</body>
</html>"""

    report_path = out_dir / "qa-report.html"
    report_path.write_text(page_html)
    return report_path


def run_qa(
    root: Path = ROOT,
    slug: str | None = None,
    live_origin: str | None = None,
    out_dir: Path = DEFAULT_OUT,
    baselines_dir: Path = DEFAULT_BASELINES,
    update_baselines: bool = False,
    include_core: bool = True,
    fail_on_visual_diff: bool = False,
) -> dict[str, Any]:
    from playwright.sync_api import sync_playwright

    manifest = json.loads((root / "data" / "studio-manifest.json").read_text())
    defaults = manifest["qa_defaults"]
    viewports = defaults["viewports"]
    ignore_substrings = defaults.get("ignore_console_substrings", [])
    timeout_ms = defaults.get("timeout_ms", 20000)
    threshold_pct = defaults.get("visual_diff_threshold_pct", 1.5)

    plan = build_route_plan(root, slug=slug, include_core=include_core)
    shots_dir = out_dir / "shots"
    diffs_dir = out_dir / "diffs"
    shots_dir.mkdir(parents=True, exist_ok=True)
    diffs_dir.mkdir(parents=True, exist_ok=True)
    baselines_dir.mkdir(parents=True, exist_ok=True)

    entries: list[dict[str, Any]] = []

    def execute(origin: str) -> None:
        with sync_playwright() as pw:
            browser = launch_browser(pw)
            try:
                for idx, item in enumerate(plan, 1):
                    checks: list[dict[str, Any]] = []
                    for vp in viewports:
                        shot_name = f"{item['id']}__{vp['name']}.png"
                        shot_path = shots_dir / shot_name
                        res = audit_page_once(
                            browser, origin, item, vp, ignore_substrings, timeout_ms, shot_path, use_slashless=False
                        )
                        base_path = baselines_dir / shot_name
                        if res["screenshot"]:
                            diff_info = compare_screenshots(base_path, shot_path, diffs_dir / f"diff__{shot_name}")
                            res["visual_diff"] = diff_info
                            if update_baselines or not base_path.is_file():
                                shutil.copy2(shot_path, base_path)
                            if fail_on_visual_diff and diff_info["diff_pct"] > threshold_pct:
                                res["issues"].append(f"visual regression {diff_info['diff_pct']}% > {threshold_pct}%")
                                res["ok"] = False
                        checks.append(res)

                    if item.get("test_slashless"):
                        slash_shot = shots_dir / f"{item['id']}__slashless.png"
                        s_res = audit_page_once(
                            browser, origin, item, viewports[0], ignore_substrings, timeout_ms, slash_shot, use_slashless=True
                        )
                        # Remove scratch slashless screenshot once verified to keep report compact
                        if slash_shot.is_file():
                            slash_shot.unlink()
                            s_res["screenshot"] = None
                        checks.append(s_res)

                    entry_ok = all(c["ok"] for c in checks)
                    entries.append(
                        {
                            "id": item["id"],
                            "label": item["label"],
                            "kind": item["kind"],
                            "route": item["route"],
                            "ok": entry_ok,
                            "checks": checks,
                        }
                    )
                    tag = "PASS" if entry_ok else "FAIL"
                    print(f"[{idx:02d}/{len(plan):02d}] {tag} {item['route']}", flush=True)
            finally:
                browser.close()

    if live_origin:
        origin = live_origin.rstrip("/")
        execute(origin)
    else:
        dist_dir = root / "dist"
        if not dist_dir.is_dir():
            raise FileNotFoundError("dist/ not found. Run python3 execution/build_site.py first.")
        with LocalDistServer(dist_dir) as srv:
            origin = srv.origin
            execute(origin)

    failed_entries = [e for e in entries if not e["ok"]]
    visual_diffs = sum(
        1
        for e in entries
        if any((c.get("visual_diff", {}).get("diff_pct", 0.0) > threshold_pct) for c in e["checks"])
    )
    mobile_overflows = sum(
        1
        for e in entries
        if any(c["viewport"] == "mobile" and c.get("metrics", {}).get("overflow", 0) > 1 for c in e["checks"])
    )

    report = {
        "ok": len(failed_entries) == 0,
        "origin": origin,
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "threshold_pct": threshold_pct,
        "summary": {
            "total_routes": len(entries),
            "passed": len(entries) - len(failed_entries),
            "failed": len(failed_entries),
            "visual_diffs": visual_diffs,
            "mobile_overflows": mobile_overflows,
        },
        "entries": entries,
    }
    (out_dir / "qa-report.json").write_text(json.dumps(report, indent=2) + "\n")
    report_html = render_html_report(report, out_dir)
    report["report_html"] = str(report_html)
    report["report_json"] = str(out_dir / "qa-report.json")
    return report


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--slug", default=None, help="Audit a single experiment slug (plus its extra routes)")
    parser.add_argument("--live", default=None, help="Audit a live origin instead of local dist/ (e.g. https://zeropagelabs.com)")
    parser.add_argument("--out", type=Path, default=DEFAULT_OUT, help="Directory for report and screenshots")
    parser.add_argument("--baselines", type=Path, default=DEFAULT_BASELINES, help="Visual baseline PNG directory")
    parser.add_argument("--update-baselines", action="store_true", help="Refresh saved baselines with current screenshots")
    parser.add_argument("--no-core", action="store_true", help="Skip core site routes (experiments only)")
    parser.add_argument("--fail-on-diff", action="store_true", help="Fail exit code when visual diff exceeds threshold")
    args = parser.parse_args()

    report = run_qa(
        slug=args.slug,
        live_origin=args.live,
        out_dir=args.out,
        baselines_dir=args.baselines,
        update_baselines=args.update_baselines,
        include_core=not args.no_core,
        fail_on_visual_diff=args.fail_on_diff,
    )
    s = report["summary"]
    print(
        f"\nStudio QA complete: {s['passed']}/{s['total_routes']} passed | "
        f"{s['failed']} failed | {s['visual_diffs']} visual diffs | {s['mobile_overflows']} mobile overflows"
    )
    print(f"HTML report: {report['report_html']}")
    return 0 if report["ok"] else 1


if __name__ == "__main__":
    sys.exit(main())
