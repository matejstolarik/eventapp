"""HTML adapter for Studio Hrdinů (studiohrdinu.cz/program/, task 097).

The programme list carries schema.org Event microdata (itemprop, not JSON-LD):
  ul#program > li[itemscope][data-date="2026-12-08 20:00:00"]   date + time
  a[itemprop=url] h2[itemprop=name]   title (+ " (režie: X)") and detail URL
  free text after the link            note (PREMIÉRA, 1. REPRÍZA / with
                                      English subtitles, DERNIÉRA …): a label,
                                      not a category -> not used as section

The " (režie: X)" suffix is the director credit, not part of the title; it is
removed so the title is the same as on the production page (and repeats of
one production share one title for the AI cache, task 096).
Images: none (Matej 2026-12-05) — the site's images are on the GoOut CDN;
the app shows the venue photo instead (task 082).  Ticket links on the page
are mostly "###" placeholders; only real http links are kept.
"""

import datetime
import logging
import re
from urllib.parse import urljoin

from bs4 import BeautifulSoup

from pipeline.fetch import make_fetcher
from pipeline.models import RawEvent

log = logging.getLogger(__name__)

_BASE = "https://www.studiohrdinu.cz/"
_DD_RE = re.compile(r"^(\d{4}-\d{2}-\d{2})\s+(\d{2}):(\d{2})")
_DIRECTOR_RE = re.compile(r"\s*\(režie:[^)]*\)\s*$", re.I)


def fetch(venue: dict, source_config: dict) -> list:
    fetcher = make_fetcher(source_config)
    try:
        html = fetcher.get(source_config["url"])
    except Exception as exc:
        log.warning("%s [html/studiohrdinu]: programme failed: %s", venue["id"], exc)
        return []
    return parse_program(venue, html, datetime.date.today())


def parse_program(venue: dict, html: str, today: "datetime.date | None" = None) -> list:
    today = today or datetime.date.today()
    yesterday = today - datetime.timedelta(days=1)
    soup = BeautifulSoup(html, "html.parser")
    out = []
    for li in soup.select("#program li[data-date]"):
        m = _DD_RE.match(li["data-date"].strip())
        a = li.select_one("a[itemprop=url][href]")
        h2 = li.select_one("[itemprop=name]") if a is None else a.select_one("[itemprop=name]")
        if not m or a is None or h2 is None:
            continue
        title = _DIRECTOR_RE.sub("", _text(h2)).strip()
        if not title:
            continue
        if datetime.date.fromisoformat(m.group(1)) < yesterday:
            continue
        ticket = None
        for t in li.select("a.tickets[href]"):
            if t["href"].strip().startswith("http"):
                ticket = t["href"].strip()
                break
        out.append(RawEvent(
            venue_id=venue["id"],
            title=title,
            date=m.group(1),
            start_time=f"{m.group(2)}:{m.group(3)}",
            end_time=None,
            character=list(venue.get("character") or []),
            ticket_url=ticket,
            image_url=None,
            source={"type": "html", "url": urljoin(_BASE, a["href"].strip()),
                    "external_id": None, "section": None},
        ))
    return out


def _text(el) -> str:
    return re.sub(r"\s+", " ", el.get_text(" ", strip=True)).strip() if el else ""
