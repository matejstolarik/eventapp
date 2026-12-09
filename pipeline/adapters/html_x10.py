"""HTML adapter for Divadlo X10 (divadlox10.cz/cs/program, task 097).

One page with the whole published programme (article.performance-listed):
  <time datetime="2026-12-04T19:30:00+01:00">   date and time; the local
        time is taken as written in the string (never converted via UTC)
  h3 a.performance-listed-anchor                title + detail URL
  .performance-tag                              Host / Derniéra / Anglické titulky
                                                (labels, not a category: no section)
  .performed-by                                 company -> artists
  .performance-listed-perex                     short perex -> description
  a.performance-listed-tickets[-x]              ticket link (GoOut or own shop)
  span "Vyprodáno"                              sold_out = true
  img                                           event image (own /upload/)

School performances are kept unless the source marks them explicitly
("pro školy" / "školní"); a 9:00 time alone is not enough (task 097).
"""

import datetime
import logging
import re
from urllib.parse import urljoin

from bs4 import BeautifulSoup

from pipeline.fetch import make_fetcher
from pipeline.models import RawEvent

log = logging.getLogger(__name__)

_BASE = "https://www.divadlox10.cz/"
_DT_RE = re.compile(r"^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})")
_SCHOOL_RE = re.compile(r"pro\s+školy|školní\s+představení", re.I)
_DESC_MAX = 1000


def fetch(venue: dict, source_config: dict) -> list:
    fetcher = make_fetcher(source_config)
    try:
        html = fetcher.get(source_config["url"])
    except Exception as exc:
        log.warning("%s [html/x10]: programme failed: %s", venue["id"], exc)
        return []
    return parse_program(venue, html, datetime.date.today())


def parse_program(venue: dict, html: str, today: "datetime.date | None" = None) -> list:
    today = today or datetime.date.today()
    yesterday = today - datetime.timedelta(days=1)
    soup = BeautifulSoup(html, "html.parser")
    out = []
    for art in soup.select("article.performance-listed"):
        t = art.select_one("time[datetime]")
        a = art.select_one("a.performance-listed-anchor[href]")
        if t is None or a is None:
            continue
        m = _DT_RE.match(t["datetime"].strip())
        title = _text(a)
        if not m or not title:
            continue
        date = m.group(1)
        if datetime.date.fromisoformat(date) < yesterday:
            continue
        text = art.get_text(" ", strip=True)
        if _SCHOOL_RE.search(text):
            log.info("skipped (school performance): %s %s", title, date)
            continue
        by = _text(art.select_one(".performed-by"))
        header = art.select_one(".performance-listed-header")
        header_text = header.get_text(" ", strip=True) if header else ""
        ticket_el = art.select_one("a.performance-listed-tickets[href], "
                                   "a.performance-listed-tickets-x[href]")
        ticket = urljoin(_BASE, ticket_el["href"].strip()) if ticket_el else None
        sold_out = None
        if re.search(r"vyprodáno", header_text, re.I):
            sold_out, ticket = True, None
        elif ticket:
            sold_out = False
        img = art.select_one(".performance-listed-image img[src]")
        perex = _text(art.select_one(".performance-listed-perex")) or None
        out.append(RawEvent(
            venue_id=venue["id"],
            title=title,
            date=date,
            start_time=f"{m.group(2)}:{m.group(3)}",
            end_time=None,
            character=list(venue.get("character") or []),
            artists=[by] if by else [],
            sold_out=sold_out,
            ticket_url=ticket,
            image_url=urljoin(_BASE, img["src"].strip()) if img else None,
            description=perex[:_DESC_MAX] if perex and len(perex) >= 10 else None,
            description_source="source" if perex and len(perex) >= 10 else None,
            source={"type": "html", "url": urljoin(_BASE, a["href"].strip()),
                    "external_id": None, "section": None},
        ))
    return out


def _text(el) -> str:
    return re.sub(r"\s+", " ", el.get_text(" ", strip=True)).strip() if el else ""
