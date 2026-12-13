"""
Immediate alerts as GitHub issues with the label `alert` (task 057 part 2).

Raised only for:
  - a failed daily run or app deploy (key  workflow:<name>),
  - a source with 0 events, or with fewer than DROP_RATIO x the median of
    its last MEDIAN_RUNS runs (key  source:<venue>/<label>),
  - the monthly AI limit used up: search limit, month budget, HTTP 402
    (key  ai:limit),
  - DeepSeek account balance below LOW_CREDIT_USD (key  ai:low-credit,
    task 074); closed after a top-up, kept as it is when the balance is
    unknown in a run.
  - an active venue without an image (no image_url, or the image could
    not be downloaded: image_card null) (key  venue-image:<venue>, task 085),
  - more than EMPTY_IMAGES_MAX empty (0-byte) files in site/img after the
    daily deploy (key  empty-images, task 098),
One open issue per key: while it is open, a repeated problem adds a comment;
when the problem is gone, the run closes the issue with a comment.
Rules and ignore list: docs/report-rules.md, data/report_ignore.json.

    python -m pipeline.alerts --workflow daily --job-status success
    python -m pipeline.alerts --workflow deploy-app --job-status failure
    python -m pipeline.alerts ... --dry-run      (print, no GitHub calls)
"""

import argparse
import datetime
import json
import os
import pathlib
import re
import statistics
import sys
from zoneinfo import ZoneInfo

from pipeline import run_summary

PRAGUE_TZ = ZoneInfo("Europe/Prague")
LABEL = "alert"
MEDIAN_RUNS = 7
DROP_RATIO = 0.5
BUDGET_EPS_USD = 0.005
LOW_CREDIT_USD = 0.20
IGNORE_PATH = pathlib.Path("data/report_ignore.json")
IMG_DIR = pathlib.Path("site/img")
EMPTY_IMAGES_MAX = 5        # task 098
MARKER = re.compile(r"<!-- alert-key: (.+?) -->")
WORKFLOW_NAMES = {"daily": "Denný beh pipeline", "deploy-app": "Nasadenie appky"}


def load_ignore(path: pathlib.Path = IGNORE_PATH) -> set[str]:
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return set()
    items = data.get("ignore", []) if isinstance(data, dict) else data
    return {(i.get("id") if isinstance(i, dict) else i) for i in items}


def _alert(key: str, title: str, body: str) -> dict:
    return {"key": key, "title": title, "body": body}


def source_alerts(latest: dict, history: list[dict], ignore: set[str]) -> list[dict]:
    """0 events, or a drop > 50 % against the median of the last 7 runs."""
    past: dict[str, list[int]] = {}
    for s in [h for h in history if h.get("venues")][-MEDIAN_RUNS:]:
        for vid, v in s["venues"].items():
            for src in v.get("sources") or []:
                past.setdefault(f"{vid}/{src['label']}", []).append(src["events"])
    out = []
    for vid, v in (latest.get("venues") or {}).items():
        if f"{vid}:source" in ignore:
            continue
        for src in v.get("sources") or []:
            key = f"{vid}/{src['label']}"
            if key in ignore or f"source:{key}" in ignore:
                continue
            n, hist = src["events"], past.get(key, [])
            med = statistics.median(hist) if hist else None
            med_txt = f"medián posledných {len(hist)} behov: {med:g}" if hist else "bez histórie"
            if n == 0:
                why = "chyba zdroja" if src.get("warning") == "error" else "0 akcií"
                out.append(_alert(f"source:{key}", f"⚠ Zdroj {key}: {why}",
                                  f"Zdroj `{key}` vrátil v behu {latest['date']} **0 akcií**"
                                  f" ({why}; {med_txt}). Pravdepodobne sa zmenil web alebo"
                                  " zdroj nefunguje."
                                  + (f" Ponechaných akcií z predchádzajúceho behu: {src['kept']}."
                                     if "kept" in src else "")))
            elif med and n < DROP_RATIO * med:
                out.append(_alert(f"source:{key}", f"⚠ Zdroj {key}: pokles na {n} akcií",
                                  f"Zdroj `{key}` vrátil v behu {latest['date']} **{n} akcií**,"
                                  f" {med_txt} (pokles o viac ako"
                                  f" {round((1 - DROP_RATIO) * 100)} %)."))
    return out


def ai_alerts(latest: dict) -> list[dict]:
    ai = latest.get("ai") or {}
    reasons = []
    if ai.get("http_402"):
        reasons.append("AI vrátila HTTP 402 (minutý kredit)")
    if ai.get("search_limit_reached"):
        reasons.append(f"minutý mesačný limit hľadaní ({ai.get('month_searches')}"
                       f" / {ai.get('search_limit')})")
    if ai.get("month_budget_usd") and ai.get("month_cost_usd") is not None \
            and ai["month_cost_usd"] >= ai["month_budget_usd"] - BUDGET_EPS_USD:
        reasons.append(f"minutý mesačný rozpočet AI (${ai['month_cost_usd']:.2f}"
                       f" / ${ai['month_budget_usd']:.2f})")
    if not reasons:
        return []
    return [_alert("ai:limit", "⚠ AI: minutý mesačný limit",
                   f"Beh {latest['date']}: " + "; ".join(reasons)
                   + ". AI doplnenie sa zastavilo, beh pokračuje bez neho.")]


def low_credit_alerts(latest: dict) -> list[dict]:
    bal = (latest.get("ai") or {}).get("balance_usd")
    if bal is None or bal >= LOW_CREDIT_USD:
        return []
    return [_alert("ai:low-credit", f"⚠ AI: nízky kredit DeepSeek (${bal:.2f})",
                   f"Beh {latest['date']}: zostatok kreditu DeepSeek je **${bal:.2f}**"
                   f" (hranica ${LOW_CREDIT_USD:.2f}). Treba dobiť, inak sa AI doplnenie"
                   " zastaví (HTTP 402). Upozornenie sa zavrie po dobití.")]


def venue_image_alerts(latest: dict, ignore: set[str]) -> list[dict]:
    out = []
    for item in latest.get("venue_images_missing") or []:
        vid = item.get("id")
        key = f"venue-image:{vid}"
        if key in ignore:
            continue
        if item.get("reason") == "no_image_url":
            why = "nemá `image_url` vo `data/venues.json`"
        else:
            why = f"obrázok sa nepodarilo stiahnuť ({item.get('url')})"
        out.append(_alert(key, f"⚠ Miesto {vid}: chýba obrázok",
                          f"Aktívne miesto `{vid}` {why} (beh {latest['date']}). Akcie bez"
                          " plagátu ukazujú obrázok miesta – treba doplniť alebo opraviť"
                          " `image_url`."))
    return out


def count_empty_images(img_dir: pathlib.Path = IMG_DIR) -> int | None:
    """Number of 0-byte files under img_dir; None when the folder is missing."""
    if not img_dir.is_dir():
        return None
    return sum(1 for f in img_dir.rglob("*") if f.is_file() and f.stat().st_size == 0)


def empty_image_alerts(count: int | None) -> list[dict]:
    if count is None or count <= EMPTY_IMAGES_MAX:
        return []
    return [_alert("empty-images", f"⚠ Prázdne obrázky na webe: {count}",
                   f"V nasadenom `site/img` je {count} súborov s 0 bajtmi (limit"
                   f" {EMPTY_IMAGES_MAX}). Prehliadač ich nezobrazí – karty ukážu obrázok"
                   " miesta namiesto obrázka akcie (task 098).")]


def workflow_alert(workflow: str, run_url: str | None) -> dict:
    name = WORKFLOW_NAMES.get(workflow, workflow)
    link = f" Beh: {run_url}" if run_url else ""
    return _alert(f"workflow:{workflow}", f"⚠ {name} zlyhal",
                  f"{name} (`{workflow}`) zlyhal.{link}")


def compute(workflow: str, job_status: str, latest: dict | None, history: list[dict],
            ignore: set[str], run_url: str | None = None,
            empty_images: int | None = None) -> tuple[list[dict], set[str]]:
    """-> (active alerts, prefixes of keys this run is allowed to close).

    latest = summary written by this run (None if the pipeline did not get
    that far); history = earlier summaries, oldest first."""
    alerts, scope = [], set()
    if job_status != "success":
        alerts.append(workflow_alert(workflow, run_url))
    else:
        scope.add(f"workflow:{workflow}")
    if workflow == "daily" and empty_images is not None:      # task 098
        alerts += empty_image_alerts(empty_images)
        scope.add("empty-images")
    if workflow == "daily" and latest and latest.get("venues"):
        alerts += source_alerts(latest, history, ignore)
        alerts += ai_alerts(latest)
        alerts += low_credit_alerts(latest)
        scope |= {"source:", "ai:limit"}
        if latest.get("venue_images_missing") is not None:     # task 085
            alerts += venue_image_alerts(latest, ignore)
            scope.add("venue-image:")
        if (latest.get("ai") or {}).get("balance_usd") is not None:
            scope.add("ai:low-credit")      # balance unknown -> leave the issue open
    return alerts, scope


def _today() -> str:
    return datetime.datetime.now(PRAGUE_TZ).date().isoformat()


def _this_run_summary(summaries: list[dict], today: str) -> dict | None:
    """The newest summary if it is from today or yesterday and less than 6
    hours old.  Yesterday counts because a late run can start before and end
    after midnight (task 093: the 2026-12-01 run ended at 00:03, its summary
    was ignored and the ai:limit alert stayed open)."""
    yesterday = (datetime.date.fromisoformat(today) - datetime.timedelta(days=1)).isoformat()
    if not summaries or summaries[-1].get("date") not in (today, yesterday):
        return None
    try:
        gen = datetime.datetime.fromisoformat(summaries[-1]["generated_at"])
    except (KeyError, ValueError):
        return None
    age = datetime.datetime.now(PRAGUE_TZ) - gen
    return summaries[-1] if age < datetime.timedelta(hours=6) else None


def record_status(workflow: str, job_status: str, latest: dict | None, today: str,
                  directory: pathlib.Path = run_summary.SUMMARY_DIR) -> None:
    """Daily run: write the job result into today's summary (a minimal one if
    the pipeline did not write it)."""
    if workflow != "daily":
        return
    if latest is None and (directory / f"{today}.json").exists():
        return          # keep the numbers of an earlier run of the same day
    s = latest or {"date": today, "generated_at": datetime.datetime.now(PRAGUE_TZ).isoformat()}
    s["success"] = job_status == "success"
    run_summary.save(s, directory)


def sync(alerts: list[dict], scope: set[str], issues, date: str) -> list[str]:
    """Open / comment / close GitHub issues.  Returns a log of actions."""
    done = []
    open_by_key = {}
    for i in issues.open_issues(LABEL):
        m = MARKER.search(i.get("body") or "")
        if m:
            open_by_key[m.group(1)] = i
    active = {a["key"] for a in alerts}
    for a in alerts:
        if a["key"] in open_by_key:
            issues.comment(open_by_key[a["key"]]["number"], f"Stále trvá ({date}): {a['body']}")
            done.append(f"comment #{open_by_key[a['key']]['number']} {a['key']}")
        else:
            i = issues.create(a["title"], f"{a['body']}\n\n<!-- alert-key: {a['key']} -->", LABEL)
            done.append(f"open #{i['number']} {a['key']}")
    for key, i in open_by_key.items():
        if key not in active and any(key.startswith(p) for p in scope):
            issues.close(i["number"], f"Vyriešené ({date}): problém sa v tomto behu neopakoval.")
            done.append(f"close #{i['number']} {key}")
    return done


def main(argv=None) -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--workflow", required=True)
    ap.add_argument("--job-status", required=True)
    ap.add_argument("--dry-run", action="store_true")
    args = ap.parse_args(argv)
    today = _today()
    summaries = run_summary.load_all()
    latest = _this_run_summary(summaries, today) if args.workflow == "daily" else None
    history = [s for s in summaries if s is not latest]
    run_url = None
    if os.environ.get("GITHUB_RUN_ID"):
        run_url = (f"{os.environ.get('GITHUB_SERVER_URL', 'https://github.com')}/"
                   f"{os.environ.get('GITHUB_REPOSITORY')}/actions/runs/"
                   f"{os.environ['GITHUB_RUN_ID']}")
    empty = count_empty_images() if args.workflow == "daily" else None
    if empty is not None:
        print(f"empty files in {IMG_DIR}: {empty}")
    alerts, scope = compute(args.workflow, args.job_status, latest, history, load_ignore(),
                            run_url, empty_images=empty)
    record_status(args.workflow, args.job_status, latest, today)
    for a in alerts:
        print(f"ALERT {a['key']}: {a['title']}")
    if args.dry_run:
        return 0
    from pipeline.github_issues import Issues
    for line in sync(alerts, scope, Issues(), today):
        print(line)
    return 0


if __name__ == "__main__":
    sys.exit(main())
