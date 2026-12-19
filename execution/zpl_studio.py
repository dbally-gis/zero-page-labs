#!/usr/bin/env python3
"""Zero Page Labs Release, QA & Launch Studio CLI.

Single entry point unifying:
  - sync   : Sync registered external experiment repos into experiments/<slug>/
  - qa     : Real-browser Playwright multi-viewport + slashless + visual-diff QA lab
  - canary : Fast pure-stdlib live HTTP/asset/slashless canary against zeropagelabs.com
  - launch : Generate dated Substack + LinkedIn + Release Notes + Hero Visual Pack
  - ship   : End-to-end release pipeline (sync -> build -> verify -> QA -> optional push/watch -> canary -> launch kit)

Run with the workspace venv for Playwright commands:
  /Users/danielbally/Git/.venv/bin/python3 execution/zpl_studio.py ship --slug knots
"""
from __future__ import annotations

import argparse
import json
import subprocess
import sys
import time
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "execution"))

from studio_canary import run_canary
from studio_launch import generate_launch_kit
from studio_qa import DEFAULT_BASELINES, DEFAULT_OUT, run_qa
from studio_sync import load_manifest, sync_experiment


def run_step(label: str, cmd: list[str], cwd: Path = ROOT) -> None:
    print(f"\n==> {label}", flush=True)
    proc = subprocess.run(cmd, cwd=cwd)
    if proc.returncode != 0:
        raise RuntimeError(f"Step failed ({proc.returncode}): {label}")


def cmd_ship(args: argparse.Namespace) -> int:
    manifest = load_manifest(ROOT)
    slug = args.slug
    py = sys.executable

    # 1. Optional external repo sync + source tests
    if slug in manifest.get("external_sources", {}):
        print(f"\n==> Syncing external repo for '{slug}'", flush=True)
        sync_res = sync_experiment(
            slug,
            root=ROOT,
            dry_run=args.dry_run,
            bump_version=not args.no_bump,
            run_source_tests=not args.skip_source_tests,
        )
        print(json.dumps({k: sync_res[k] for k in ("ok", "total_files", "unchanged", "copied", "bumped", "leaked_forbidden", "header_errors")}, indent=2))
        if not sync_res["ok"]:
            return 1

    if args.dry_run:
        print("\nDry run complete (stopped before build/QA/deploy).")
        return 0

    # 2. Build site, share cards, and static deep verification
    run_step("Build static dist/", [py, str(ROOT / "execution" / "build_site.py")])
    run_step("Verify/refresh share cards", [py, str(ROOT / "execution" / "build_share_cards.py")])
    run_step("Run verify_site.py --deep", [py, str(ROOT / "execution" / "verify_site.py"), "--deep"])

    # 3. Pre-flight real-browser multi-viewport + slashless + visual-diff QA
    qa_out = ROOT / "reports" / "qa" / f"{slug or 'all'}"
    print(f"\n==> Running Playwright pre-flight QA ({'all routes' if args.all else slug})", flush=True)
    qa_res = run_qa(
        root=ROOT,
        slug=None if args.all else slug,
        out_dir=qa_out,
        baselines_dir=DEFAULT_BASELINES,
        update_baselines=args.update_baselines,
        include_core=args.all,
        fail_on_visual_diff=args.fail_on_diff,
    )
    print(json.dumps(qa_res["summary"], indent=2))
    print(f"QA report: {qa_res['report_html']}")
    if not qa_res["ok"]:
        print("ABORT: Pre-flight browser QA failed. Fix issues before publishing.", file=sys.stderr)
        return 1

    # 4. Optional git commit, push, GitHub Actions deploy watch, and live canary
    if args.push:
        msg = args.message or f"Ship {slug} via ZPL Studio"
        run_step("Stage release changes", ["git", "add", "data/", "experiments/", "assets/share/"])
        diff_check = subprocess.run(["git", "diff", "--cached", "--quiet"], cwd=ROOT)
        if diff_check.returncode != 0:
            run_step("Commit release", ["git", "commit", "-m", msg])
        run_step("Push to origin/main", ["git", "push", "origin", "main"])
        if args.watch:
            time.sleep(4)
            run_id = subprocess.check_output(
                ["gh", "run", "list", "-R", "dbally-gis/zero-page-labs", "--limit", "1", "--json", "databaseId", "-q", ".[0].databaseId"],
                text=True,
            ).strip()
            run_step(f"Watch GitHub Actions run {run_id}", ["gh", "run", "watch", "-R", "dbally-gis/zero-page-labs", run_id, "--exit-status"])
            head_sha = subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=ROOT, text=True).strip()
            print("\n==> Running live post-deploy canary on https://zeropagelabs.com", flush=True)
            canary = run_canary(origin=manifest["origin"], root=ROOT, slug=None if args.all else slug, expected_commit=head_sha)
            print(json.dumps({k: canary[k] for k in ("ok", "checked_routes", "passed", "failed", "deploy_errors")}, indent=2))
            if not canary["ok"]:
                return 1

    # 5. Launch kit generation (Substack, LinkedIn, Release Notes, Hero Pair PNG)
    if slug and not args.skip_launch_kit:
        print(f"\n==> Generating Launch Kit for '{slug}'", flush=True)
        kit = generate_launch_kit(
            slug,
            root=ROOT,
            qa_dir=qa_out,
            live_origin=manifest["origin"] if (args.push and args.watch) else None,
        )
        print(json.dumps(kit, indent=2))

    print("\nStudio ship pipeline complete.")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = parser.add_subparsers(dest="command", required=True)

    p_sync = sub.add_parser("sync", help="Sync a registered external experiment repo into ZPL")
    p_sync.add_argument("--slug", default="knots")
    p_sync.add_argument("--source", type=Path, default=None)
    p_sync.add_argument("--dry-run", action="store_true")
    p_sync.add_argument("--check", action="store_true")
    p_sync.add_argument("--bump", action="store_true")
    p_sync.add_argument("--test-source", action="store_true")

    p_qa = sub.add_parser("qa", help="Run Playwright multi-viewport, slashless, and visual-diff QA")
    p_qa.add_argument("--slug", default=None)
    p_qa.add_argument("--all", action="store_true", help="Audit all core routes + all 28 experiments")
    p_qa.add_argument("--live", default=None, help="Audit live origin (e.g. https://zeropagelabs.com)")
    p_qa.add_argument("--out", type=Path, default=DEFAULT_OUT)
    p_qa.add_argument("--update-baselines", action="store_true")
    p_qa.add_argument("--fail-on-diff", action="store_true")

    p_can = sub.add_parser("canary", help="Run fast pure-stdlib live HTTP/asset/slashless canary")
    p_can.add_argument("--origin", default="https://zeropagelabs.com")
    p_can.add_argument("--slug", default=None)
    p_can.add_argument("--expected-commit", default=None)
    p_can.add_argument("--json", action="store_true", dest="as_json")

    p_launch = sub.add_parser("launch", help="Generate Substack, LinkedIn, release notes & hero card")
    p_launch.add_argument("--slug", required=True)
    p_launch.add_argument("--qa-dir", type=Path, default=None)
    p_launch.add_argument("--live", default=None)
    p_launch.add_argument("--out", type=Path, default=None)

    p_ship = sub.add_parser("ship", help="End-to-end release pipeline: sync -> build -> verify -> QA -> deploy -> launch kit")
    p_ship.add_argument("--slug", default="knots", help="Experiment slug to ship (default: knots)")
    p_ship.add_argument("--all", action="store_true", help="Run pre-flight browser QA across ALL 28 experiments + core routes")
    p_ship.add_argument("--dry-run", action="store_true")
    p_ship.add_argument("--no-bump", action="store_true")
    p_ship.add_argument("--skip-source-tests", action="store_true")
    p_ship.add_argument("--update-baselines", action="store_true")
    p_ship.add_argument("--fail-on-diff", action="store_true")
    p_ship.add_argument("--skip-launch-kit", action="store_true")
    p_ship.add_argument("--push", action="store_true", help="Commit and push to origin/main after green QA")
    p_ship.add_argument("--watch", action="store_true", help="Watch GitHub Actions deploy and run live canary")
    p_ship.add_argument("--message", default=None, help="Custom git commit message when using --push")

    args = parser.parse_args()

    if args.command == "sync":
        res = sync_experiment(
            args.slug,
            source_override=args.source,
            dry_run=args.dry_run,
            check_only=args.check,
            bump_version=args.bump,
            run_source_tests=args.test_source,
        )
        print(json.dumps(res, indent=2))
        return 0 if res["ok"] else 1

    if args.command == "qa":
        slug = None if args.all else args.slug
        res = run_qa(
            slug=slug,
            live_origin=args.live,
            out_dir=args.out,
            update_baselines=args.update_baselines,
            include_core=bool(args.all or not slug),
            fail_on_visual_diff=args.fail_on_diff,
        )
        print(json.dumps(res["summary"], indent=2))
        print(f"HTML report: {res['report_html']}")
        return 0 if res["ok"] else 1

    if args.command == "canary":
        res = run_canary(origin=args.origin, slug=args.slug, expected_commit=args.expected_commit)
        if args.as_json:
            print(json.dumps(res, indent=2))
        else:
            print(f"Canary {res['origin']}: {res['passed']}/{res['checked_routes']} passed")
            for err in res["deploy_errors"]:
                print(f"  FAIL [deploy] {err}")
            for r in res["results"]:
                if not r["ok"]:
                    for err in r["errors"]:
                        print(f"  FAIL [{r['route']}] {err}")
        return 0 if res["ok"] else 1

    if args.command == "launch":
        res = generate_launch_kit(args.slug, out_dir=args.out, qa_dir=args.qa_dir, live_origin=args.live)
        print(json.dumps(res, indent=2))
        return 0

    if args.command == "ship":
        return cmd_ship(args)

    return 1


if __name__ == "__main__":
    sys.exit(main())
