"""Task 098: count empty (0-byte) images of future events on live Pages.

    python tests/check_empty_images_098.py

Reads events.json from Pages, sends one HEAD request at a time for each
image_thumb and image_detail of events from today on, prints the counts.
"""
import datetime
import json
import sys
import urllib.request

BASE = "https://matejstolarik.github.io/eventapp/"
UA = "eventapp-check/1.0 (task 098)"


def _req(url, method="GET"):
    return urllib.request.urlopen(urllib.request.Request(url, method=method,
                                                         headers={"User-Agent": UA}), timeout=30)


def main() -> int:
    data = json.load(_req(BASE + "events.json"))
    today = datetime.date.today().isoformat()
    events = [e for e in data["events"] if (e.get("date") or "") >= today]
    print("generated_at", data.get("generated_at"), "future events", len(events))
    for key in ("image_thumb", "image_detail"):
        paths = [e[key] for e in events if e.get(key)]
        empty, missing = [], []
        for p in paths:
            try:
                with _req(BASE + p, "HEAD") as r:
                    if int(r.headers.get("content-length") or 0) == 0:
                        empty.append(p)
            except Exception:
                missing.append(p)
        print(f"{key}: {len(paths)} listed, empty(0 B)={len(empty)}, not found={len(missing)}")
        for p in (empty + missing)[:10]:
            print("   ", p)
    return 0


if __name__ == "__main__":
    sys.exit(main())
