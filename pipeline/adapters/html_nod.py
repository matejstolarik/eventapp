"""HTML adapter for NoD (nod.roxy.cz, task 097).

Listing (home page, .event-list a.item):
  data-date="05122026"      DDMMYYYY
  data-hashtags="#divadlo"  categories (#divadlo|#galerie|#vernisáž|#ostatní …)
  href                      /events/detail/<id>/<slug>/<YYYY-MM-DD> (one page
                            per performance; the page also lists the same
                            items again without the date suffix — skipped)
  time.date                 "Ne 06/12" or a range "24/11 - 04/01"
  h2.title, img             title, event image (own /upload/)
  .label-container .label   "Vyprodáno" -> sold_out, "Zrušeno" -> cancelled
                            (NoD is in detail_enrich.STATUS_LIST_VENUES)
Exhibitions (#galerie with a date range) are not events (data-model.md,
"Výstavy") and are dropped.

Detail page (time and price, only for new / changed items, detail cache):
  time.datetime[datetime="2026-12-13 19:30"]  start time (and the date)
  first <p> of .col.left with "Kč"            price text (its first line)
  .col.left.w50                               description
The detail's JSON-LD is not used: its startDate is broken ("-0001-11-30").
"""

import dataclasses
import datetime
import logging
import re
from urllib.parse import urljoin

from bs4 import BeautifulSoup

from pipeline.fetch import make_fetcher, LimitExceeded
from pipeline.models import RawEvent
from pipeline.adapters import detail_cache as dcache

log = logging.getLogger(__name__)

_BASE = "https://nod.roxy.cz/"
_HREF_DATE_RE = re.compile(r"/(\d{4}-\d{2}-\d{2})/?$")
_DT_RE = re.compile(r"(\d{4}-\d{2}-\d{2})\s+(\d{1,2}):(\d{2})")
_FREE_RE = re.compile(r"vstup\s+(?:zdarma|voln)|^\s*zdarma\s*$", re.I)
_DESC_MAX = 1000


def fetch(venue: dict, source_config: dict) -> list:
    fetcher = make_fetcher(source_config)
    today = datetime.date.today()
    try:
        html = fetcher.get(source_config["url"])
    except Exception as exc:
        log.warning("%s [html/nod]: listing failed: %s", venue["id"], exc)
        return []
    events = parse_listing(venue, html, today)
    cache = source_config.get("detail_cache")
    if cache is None:
        cache = {}
    used, result, stop = {}, [], False
    for ev in events:
        url = ev.source["url"]
        sig = dcache.signature(ev.title, [ev.date])
        entry = cache.get(url)
        if not stop and dcache.needs_fetch(entry, sig, today.isoformat()):
            try:
                entry = {"sig": sig, "checked": today.isoformat(),
                         "data": parse_detail(fetcher.get(url))}
            except LimitExceeded as exc:
                log.warning("%s [html/nod]: %s — rest from cache / listing only",
                            venue["id"], exc)
                stop = True
            except Exception as exc:
                log.warning("%s [html/nod]: detail %s failed: %s", venue["id"], url, exc)
        if entry:
            used[url] = entry
        result.append(apply_detail(ev, (entry or {}).get("data") or {}))
    dcache.replace(cache, used)
    return result


def parse_listing(venue: dict, html: str, today: "datetime.date | None" = None) -> list:
    today = today or datetime.date.today()
    yesterday = today - datetime.timedelta(days=1)
    soup = BeautifulSoup(html, "html.parser")
    out, seen = [], set()
    for a in soup.select(".event-list a.item[href]"):
        href = a["href"].strip()
        m = _HREF_DATE_RE.search(href)
        if not m:
            continue  # the second (undated) copy of the list
        tags = [t for t in (a.get("data-hashtags") or "").split("|") if t]
        when = _text(a.select_one("time"))
        if "#galerie" in tags and "-" in when:
            log.info("skipped (exhibition): %s", _text(a.select_one(".title")))
            continue
        date = m.group(1)
        dd = (a.get("data-date") or "").strip()
        if len(dd) == 8 and f"{dd[4:]}-{dd[2:4]}-{dd[:2]}" != date:
            log.warning("%s [html/nod]: data-date %s differs from URL date %s",
                        venue["id"], dd, date)
        if datetime.date.fromisoformat(date) < yesterday:
            continue
        title = _text(a.select_one(".title"))
        url = urljoin(_BASE, href)
        if not title or url in seen:
            continue
        seen.add(url)
        img = a.select_one("img[src]")
        # labels on the card ("Vyprodáno", "Derniéra", …); the status is read
        # here, not from the event page: every page also carries this whole
        # list, so a page-wide mark would hit all events (task 097)
        labels = [_text(x).lower() for x in a.select(".label-container .label")]
        sold_out = True if any(lb.startswith("vyprodán") for lb in labels) else None
        cancelled = any(lb.startswith("zrušen") for lb in labels)
        out.append(RawEvent(
            venue_id=venue["id"],
            title=title,
            date=date,
            start_time=None,
            end_time=None,
            character=list(venue.get("character") or []),
            sold_out=sold_out,
            image_url=urljoin(_BASE, img["src"].strip()) if img else None,
            source={"type": "html", "url": url, "external_id": None,
                    "section": ", ".join(t.lstrip("#") for t in tags) or None},
            status="cancelled" if cancelled else "scheduled",
        ))
    return out


def parse_detail(html: str) -> dict:
    """Values from a performance page (no HTTP; used in tests)."""
    soup = BeautifulSoup(html, "html.parser")
    date = start = None
    t = soup.select_one("time.datetime[datetime]")
    if t is not None:
        m = _DT_RE.search(t["datetime"])
        if m and int(m.group(2)) <= 23:
            date, start = m.group(1), f"{int(m.group(2)):02d}:{m.group(3)}"
    price = None
    left = soup.select_one(".col.left")
    if left is not None:
        for p in left.find_all("p"):
            # first line only: the next ones are the patron ticket
            # ("1500 Kč (mecenášská vstupenka …)") and links
            for br in p.find_all("br"):
                br.replace_with("\n")
            first = p.get_text().replace("&nbsp", " ").strip().split("\n")[0]
            txt = re.sub(r"\s+", " ", first).strip()
            if "Kč" in txt or _FREE_RE.search(txt):
                price = txt
                break
    desc_el = soup.select_one(".col.left.w50")
    desc = _clean(desc_el.get_text(" ", strip=True)) if desc_el else None
    return {"date": date, "start_time": start, "price_text": price, "description": desc}


def apply_detail(ev: RawEvent, data: dict) -> RawEvent:
    flags = list(ev.flags)
    if data.get("date") and data["date"] != ev.date:
        # listing (URL) and detail disagree: keep the listing date, flag it
        flags.append("date_conflict")
    price = data.get("price_text")
    return dataclasses.replace(
        ev,
        start_time=data.get("start_time") or ev.start_time,
        price_text=price or ev.price_text,
        free=True if price and _FREE_RE.search(price) else ev.free,
        description=data.get("description"),
        description_source="source" if data.get("description") else None,
        flags=flags,
    )


def _text(el) -> str:
    return re.sub(r"\s+", " ", el.get_text(" ", strip=True)).strip() if el else ""


def _clean(text) -> "str | None":
    if not text:
        return None
    text = re.sub(r"\s+", " ", text.replace("&nbsp", " ")).strip()
    if len(text) < 10:
        return None
    if len(text) <= _DESC_MAX:
        return text
    cut = text[:_DESC_MAX]
    pos = cut.rfind(". ")
    return cut[:pos + 1] if pos > 500 else cut.rsplit(" ", 1)[0] + "..."
