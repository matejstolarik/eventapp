"""
Daily Supabase pause check (task 104).

Free projects are paused after a week with too little database activity
(https://supabase.com/docs/guides/platform/free-project-pausing). This makes
one real database query through the REST API - POST /rest/v1/rpc/health_check
(function in supabase/migrations, returns 1, no table, no personal data) - and
raises an alert issue (key  supabase:check) when it fails; closes it when the
check passes again. Same issue handling as pipeline.alerts.

    SUPABASE_URL=... SUPABASE_PUBLISHABLE_KEY=... python -m pipeline.supabase_check
    python -m pipeline.supabase_check --dry-run      (print, no GitHub calls)

Never prints the key or the response body beyond a short status.
"""

import argparse
import os
import sys
import urllib.error
import urllib.request

from pipeline import alerts

KEY = "supabase:check"
TIMEOUT_S = 30


def check(url: str, key: str) -> str | None:
    """-> None if the query returned 1, else a short error description."""
    if not url or not key:
        return "chýba SUPABASE_URL alebo SUPABASE_PUBLISHABLE_KEY"
    req = urllib.request.Request(
        f"{url.rstrip('/')}/rest/v1/rpc/health_check", method="POST", data=b"{}",
        headers={"apikey": key, "Content-Type": "application/json",
                 "User-Agent": "eventapp-supabase-check"})
    try:
        with urllib.request.urlopen(req, timeout=TIMEOUT_S) as resp:
            body = resp.read(100).decode(errors="replace").strip()
    except urllib.error.HTTPError as e:
        return f"HTTP {e.code}"
    except Exception as e:          # DNS, timeout, TLS ...
        return type(e).__name__
    return None if body == "1" else f"neočakávaná odpoveď ({len(body)} B)"


def compute(error: str | None, run_url: str | None) -> list[dict]:
    if error is None:
        return []
    link = f" Beh: {run_url}" if run_url else ""
    return [alerts._alert(
        KEY, "⚠ Supabase: kontrola databázy zlyhala",
        f"Denný dotaz do Supabase zlyhal: {error}. Projekt môže byť pozastavený "
        f"(Free plán po týždni neaktivity) – skontroluj dashboard.{link}")]


def main(argv=None) -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--dry-run", action="store_true")
    args = ap.parse_args(argv)
    error = check(os.environ.get("SUPABASE_URL", ""), os.environ.get("SUPABASE_PUBLISHABLE_KEY", ""))
    print("supabase check: OK" if error is None else f"supabase check: FAILED ({error})")
    run_url = None
    if os.environ.get("GITHUB_RUN_ID"):
        run_url = (f"{os.environ.get('GITHUB_SERVER_URL', 'https://github.com')}/"
                   f"{os.environ.get('GITHUB_REPOSITORY')}/actions/runs/"
                   f"{os.environ['GITHUB_RUN_ID']}")
    found = compute(error, run_url)
    if not args.dry_run:
        from pipeline.github_issues import Issues
        for line in alerts.sync(found, {KEY}, Issues(), alerts._today()):
            print(line)
    return 1 if error else 0


if __name__ == "__main__":
    sys.exit(main())
