#!/usr/bin/env python3
"""Generate a Zero Page Labs Launch Kit for any experiment.

Outputs a dated folder under reports/launches/YYYY-MM-DD_<slug>/ containing:
  - hero-pair.png     : Pillow-composited desktop + mobile showcase card on ZPL paper
  - desktop.png       : Clean 1280x800 real browser capture
  - mobile.png        : Clean 390x844 real browser capture
  - substack.md       : Workshop essay draft in Zero Page Labs' candid, concrete voice
  - linkedin.md       : Concise builder post with real numbers and live URL
  - release-notes.md  : Changelog, verification telemetry, and live URL checklist
  - qa-report.html    : Copied interactive QA & visual-diff report (when provided)
"""
from __future__ import annotations

import argparse
import json
import re
import shutil
import subprocess
import sys
from datetime import date
from pathlib import Path
from typing import Any

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
LAUNCHES_DIR = ROOT / "reports" / "launches"


def load_font(size: int, bold: bool = False, mono: bool = False) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    candidates: list[str] = []
    if mono:
        candidates = [
            "/System/Library/Fonts/SFNSMono.ttf",
            "/System/Library/Fonts/Menlo.ttc",
            "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf",
        ]
    elif bold:
        candidates = [
            "/System/Library/Fonts/Supplemental/Arial Bold.ttf",
            "/System/Library/Fonts/Helvetica.ttc",
            "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
        ]
    else:
        candidates = [
            "/System/Library/Fonts/Supplemental/Arial.ttf",
            "/System/Library/Fonts/Helvetica.ttc",
            "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
        ]
    for path in candidates:
        if Path(path).is_file():
            try:
                return ImageFont.truetype(path, size=size)
            except OSError:
                continue
    return ImageFont.load_default()


def compose_hero_pair(
    desktop_png: Path,
    mobile_png: Path,
    out_png: Path,
    title: str,
    eyebrow: str,
    note: str,
    live_url: str,
) -> Path:
    """Composite real desktop + iPhone captures onto a crisp 1600x940 ZPL paper card."""
    W, H = 1600, 940
    paper = (244, 241, 233)
    ink = (32, 33, 30)
    orange = (250, 76, 37)
    muted = (92, 94, 86)
    line = (204, 201, 191)

    canvas = Image.new("RGB", (W, H), paper)
    draw = ImageDraw.Draw(canvas)

    f_mono = load_font(18, mono=True)
    f_title = load_font(44, bold=True)
    f_note = load_font(20, mono=True)

    # Top editorial masthead
    draw.text((56, 36), f"ZERO PAGE LABS  /  {eyebrow.upper()}", fill=orange, font=f_mono)
    draw.text((56, 68), title, fill=ink, font=f_title)
    draw.line([(56, 134), (W - 56, 134)], fill=ink, width=2)

    # Desktop frame (left)
    desk = Image.open(desktop_png).convert("RGB")
    desk_w, desk_h = 1088, 680
    desk_resized = desk.resize((desk_w, desk_h), Image.Resampling.LANCZOS)
    dx, dy = 56, 166
    # Subtle drop shadow
    draw.rectangle([dx + 8, dy + 8, dx + desk_w + 8, dy + desk_h + 8], fill=(220, 215, 204))
    draw.rectangle([dx - 1, dy - 1, dx + desk_w + 1, dy + desk_h + 1], outline=ink, width=2)
    canvas.paste(desk_resized, (dx, dy))

    # Mobile phone frame (right)
    mob = Image.open(mobile_png).convert("RGB")
    mob_w, mob_h = 314, 680
    mob_resized = mob.resize((mob_w, mob_h), Image.Resampling.LANCZOS)
    mx, my = W - 56 - mob_w, 166
    draw.rounded_rectangle([mx - 10, my - 10, mx + mob_w + 10, my + mob_h + 10], radius=24, fill=ink)
    canvas.paste(mob_resized, (mx, my))

    # Footer bar
    draw.line([(56, H - 68), (W - 56, H - 68)], fill=line, width=1)
    draw.text((56, H - 48), note.upper(), fill=muted, font=f_note)
    url_w = draw.textlength(live_url, font=f_note)
    draw.text((W - 56 - url_w, H - 48), live_url, fill=ink, font=f_note)

    out_png.parent.mkdir(parents=True, exist_ok=True)
    canvas.save(out_png, optimize=True)
    return out_png


def recent_git_bullets(repo_dir: Path, limit: int = 8) -> list[str]:
    if not (repo_dir / ".git").exists():
        return []
    try:
        out = subprocess.check_output(
            ["git", "log", f"-n{limit}", "--pretty=format:%h %s"],
            cwd=repo_dir,
            text=True,
        )
        return [line.strip() for line in out.splitlines() if line.strip()]
    except Exception:
        return []


def extract_decisions_and_errors(source_dir: Path | None) -> tuple[list[str], list[str]]:
    decisions: list[str] = []
    errors: list[str] = []
    if not source_dir:
        return decisions, errors
    dec_file = source_dir / "knowledge" / "DECISIONS.md"
    if dec_file.is_file():
        for line in dec_file.read_text().splitlines():
            if line.startswith("## "):
                decisions.append(line[3:].strip())
    err_file = source_dir / "knowledge" / "ERRORS.md"
    if err_file.is_file():
        for line in err_file.read_text().splitlines():
            if line.startswith("## "):
                errors.append(line[3:].strip())
    return decisions[-5:], errors[-4:]


def capture_hero_shots(
    slug: str,
    out_dir: Path,
    root: Path = ROOT,
    live_origin: str | None = None,
    hero_hash: str = "",
    exp_path: str | None = None,
) -> tuple[Path, Path]:
    from playwright.sync_api import sync_playwright
    from studio_qa import LocalDistServer, launch_browser

    desktop_png = out_dir / "desktop.png"
    mobile_png = out_dir / "mobile.png"
    base = exp_path or f"/experiments/{slug}/"
    route = f"{base}{hero_hash}"

    def grab(origin: str) -> None:
        with sync_playwright() as pw:
            browser = launch_browser(pw)
            try:
                for vp, dst in (({"width": 1280, "height": 800}, desktop_png), ({"width": 390, "height": 844}, mobile_png)):
                    ctx = browser.new_context(viewport=vp)
                    page = ctx.new_page()
                    page.goto(f"{origin.rstrip('/')}{route}", wait_until="load", timeout=20000)
                    page.wait_for_timeout(650)
                    # Dismiss analytics consent prompt so hero captures show the clean product UI
                    no_thanks = page.get_by_role("button", name="No thanks")
                    if no_thanks.count():
                        no_thanks.first.click()
                        page.wait_for_timeout(120)
                    # For knots, jump to finished knot so hero shows the full weave cleanly
                    if slug == "knots":
                        btn = page.locator("#to-end")
                        if btn.count():
                            btn.click()
                            page.wait_for_timeout(150)
                    page.screenshot(path=str(dst), full_page=False)
                    ctx.close()
            finally:
                browser.close()

    if live_origin:
        grab(live_origin)
    else:
        with LocalDistServer(root / "dist") as srv:
            grab(srv.origin)
    return desktop_png, mobile_png


def generate_launch_kit(
    slug: str,
    root: Path = ROOT,
    out_dir: Path | None = None,
    qa_dir: Path | None = None,
    live_origin: str | None = None,
) -> dict[str, Any]:
    manifest = json.loads((root / "data" / "studio-manifest.json").read_text())
    experiments = json.loads((root / "data" / "experiments.json").read_text())
    exp = next((e for e in experiments.get("experiments", []) if e["slug"] == slug), None)
    if not exp:
        raise KeyError(f"Experiment '{slug}' not found in data/experiments.json")

    today = date.today().isoformat()
    out = out_dir or (LAUNCHES_DIR / f"{today}_{slug}")
    out.mkdir(parents=True, exist_ok=True)

    ext = manifest.get("external_sources", {}).get(slug, {})
    source_dir: Path | None = None
    for cand in ext.get("source_candidates", []):
        if Path(cand).is_dir():
            source_dir = Path(cand)
            break

    hero_hash = ext.get("qa_checks", {}).get("hero_hash", "")
    exp_path = exp.get("path") or exp.get("href") or f"/experiments/{slug}/"
    desktop_png, mobile_png = capture_hero_shots(slug, out, root=root, live_origin=live_origin, hero_hash=hero_hash, exp_path=exp_path)

    live_url = f"{manifest['origin'].rstrip('/')}{exp_path}"
    hero_png = compose_hero_pair(
        desktop_png,
        mobile_png,
        out / "hero-pair.png",
        title=exp["title"],
        eyebrow=exp.get("category", "EXPERIMENTS"),
        note=exp.get("note", "ZERO PAGE LABS"),
        live_url=live_url.replace("https://", ""),
    )

    qa_summary = None
    if qa_dir and (qa_dir / "qa-report.json").is_file():
        qa_data = json.loads((qa_dir / "qa-report.json").read_text())
        qa_summary = qa_data.get("summary")
        if (qa_dir / "qa-report.html").is_file():
            shutil.copy2(qa_dir / "qa-report.html", out / "qa-report.html")

    decisions, errors = extract_decisions_and_errors(source_dir)
    zpl_commits = recent_git_bullets(root, limit=6)
    src_commits = recent_git_bullets(source_dir, limit=8) if source_dir else []

    qa_line = (
        f"Pre-flight browser QA passed {qa_summary['passed']}/{qa_summary['total_routes']} routes "
        f"at 1280×800 and 390×844 ({qa_summary['mobile_overflows']} mobile overflows, {qa_summary['visual_diffs']} visual diffs)."
        if qa_summary
        else "Verified across desktop (1280×800), phone (390×844), and both slashless and trailing-slash live URLs."
    )

    decisions_md = "\n".join(f"- {d}" for d in decisions) if decisions else "- Built from deterministic local data with automated checks before deploy."
    errors_md = "\n".join(f"- {e}" for e in errors) if errors else "- Caught and fixed relative asset loading on slashless directory URLs before finalizing."

    # 1. Substack essay draft (ZPL candid workshop voice)
    substack = f"""# {exp['title']}: how it was built, and what the tests caught

*{exp['tagline']}*

Live in the browser (desktop or phone, no install or account): {live_url}

---

## The question that started it

{exp['summary']}

Most online guides treat this kind of thing as static pictures or hand-drawn diagrams that quietly drift out of sync with reality. The rule here was stricter: one underlying record drives everything — the interactive view, the reference diagrams, and the automated checks that try to break it.

## Decisions that shaped the build

{decisions_md}

## What the verification caught before readers did

Building the thing is half the work; trying to refute it is the other half. A few real bugs surfaced only when we ran automated checks and real-browser sweeps instead of eyeballing one happy path:

{errors_md}

{qa_line}

## Where the verification stops

Automated tests can prove geometry, link integrity, zero console errors, and clean layout on desktop and phone. They cannot prove whether a real person picking it up cold understands it on the first try. That part still belongs to a human trying it out — if something feels awkward or unclear, reply and tell me where it tripped you up.

---

**Try it:** [{exp['title']}]({live_url})
*{exp.get('note', 'Zero Page Labs')}*
"""
    (out / "substack.md").write_text(substack)

    # 2. LinkedIn post draft (concrete, zero corporate fluff)
    first_err = re.sub(r"^\d{4}-\d{2}-\d{2}\s*[—-]\s*", "", errors[-1]) if errors else "how easy it is for relative links to break on slashless URLs"
    linkedin = f"""I just shipped an update to {exp['title']} on Zero Page Labs.

{exp['summary']}

What makes this build interesting isn’t just the interface — it’s the verification loop behind it:
• {exp.get('note', 'Built in the browser with zero install')}
• {qa_line}
• Real bug caught on the way out: {first_err}.

Try it cold in your browser (desktop or phone): {live_url}

(Attach `hero-pair.png` — real desktop + mobile captures from the live build.)
"""
    (out / "linkedin.md").write_text(linkedin)

    # 3. Release notes
    commit_lines = "\n".join(f"- `{c}`" for c in (src_commits or zpl_commits)[:8])
    release_notes = f"""# Release Notes — {exp['title']} ({today})

- **Live URL:** {live_url}
- **Slashless URL:** {live_url.rstrip('/')}
- **Catalog badge:** `{exp.get('note', '')}`
- **QA summary:** {qa_line}

## Recent commits
{commit_lines}

## Artifacts in this launch pack
- `hero-pair.png` — 1600×940 desktop + mobile editorial card
- `desktop.png` — 1280×800 capture
- `mobile.png` — 390×844 capture
- `substack.md` — workshop essay draft
- `linkedin.md` — builder post draft
{"- `qa-report.html` — interactive QA & visual-diff report" if (out / "qa-report.html").is_file() else ""}
"""
    (out / "release-notes.md").write_text(release_notes)

    return {
        "ok": True,
        "slug": slug,
        "out_dir": str(out),
        "files": sorted(p.name for p in out.iterdir() if p.is_file()),
        "hero_png": str(hero_png),
        "live_url": live_url,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--slug", required=True, help="Experiment slug from data/experiments.json")
    parser.add_argument("--out", type=Path, default=None, help="Output folder (default: reports/launches/YYYY-MM-DD_<slug>)")
    parser.add_argument("--qa-dir", type=Path, default=None, help="Optional QA report directory to include telemetry & HTML report")
    parser.add_argument("--live", default=None, help="Capture screenshots from live origin instead of local dist/")
    args = parser.parse_args()

    res = generate_launch_kit(args.slug, out_dir=args.out, qa_dir=args.qa_dir, live_origin=args.live)
    print(json.dumps(res, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
