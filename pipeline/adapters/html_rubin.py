"""HTML adapter for A studio Rubín (astudiorubin.cz/program, task 097).

Programme page with month tabs; every performance is
  div.events__item[data-goout-datetime="2026-12-03 19:30"]
The attribute is only the date and time written in the venue's own page
(for the GoOut widget); nothing is fetched from GoOut.
  h2.events__item__title a   title (text) + <small> authors; detail URL
  .events__item__type        Host / Premiéra / Derniéra (labels, not a
                             category: not used as section)
  .events__item__place       "Místo: …" -> room when it is not the studio
  img                        event image (venue's own cdn.astudiorubin.cz)
"""

import datetime
import logging
import re
from urllib.parse import urljoin

from bs4 import BeautifulSoup

from pipeline.fetch import make_fetcher
from pipeline.models import RawEvent

log = logging.getLogger(__name__)

_BASE = "https://www.astudiorubin.cz/"
_DT_RE = re.compile(r"^(\d{4}-\d{2}-\d{2})(?:[ T](\d{1,2}):(\d{2}))?")


def fetch(venue: dict, source_config: dict) -> list:
    fetcher = make_fetcher(source_config)
    try:
        html = fetcher.get(source_config["url"])
    except Exception as exc:
        log.warning("%s [html/rubin]: programme failed: %s", venue["id"], exc)
        return []
    return parse_program(venue, html, datetime.date.today())


def parse_program(venue: dict, html: str, today: "datetime.date | None" = None) -> list:
    today = today or datetime.date.today()
    yesterday = today - datetime.timedelta(days=1)
    soup = BeautifulSoup(html, "html.parser")
    out, seen = [], set()
    for it in soup.select(".events__item[data-goout-datetime]"):
        m = _DT_RE.match(it["data-goout-datetime"].strip())
        a = it.select_one("h2.events__item__title a[href]")
        if not m or a is None:
            continue
        title = re.sub(r"\s+", " ", "".join(
            s for s in a.find_all(string=True, recursive=False))).strip()
        if not title:
            continue
        date = m.group(1)
        if datetime.date.fromisoformat(date) < yesterday:
            continue
        start = None
        if m.group(2) and int(m.group(2)) <= 23:
            start = f"{int(m.group(2)):02d}:{m.group(3)}"
        url = urljoin(_BASE, a["href"].strip())
        if (url, date, start) in seen:
            continue
        seen.add((url, date, start))
        place = re.sub(r"^\s*Místo:\s*", "", _text(it.select_one(".events__item__place")))
        room = place if place and place != venue.get("name") and place != "A studio Rubín" else None
        img = it.select_one("img[src]")
        out.append(RawEvent(
            venue_id=venue["id"],
            title=title,
            date=date,
            start_time=start,
            end_time=None,
            character=list(venue.get("character") or []),
            room=room,
            image_url=urljoin(_BASE, img["src"].strip()) if img else None,
            source={"type": "html", "url": url, "external_id": None,
                    "section": None},
        ))
    return out


def _text(el) -> str:
    return re.sub(r"\s+", " ", el.get_text(" ", strip=True)).strip() if el else ""
