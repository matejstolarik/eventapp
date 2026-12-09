"""HTML adapter for Venuše ve Švehlovce (venuse-ve-svehlovce.cz, task 097).

WordPress theme "divadlovenuse".  The home page shows the first 6 programme
cards (.program-single); the rest comes from a POST to the theme's
"load more" service (parameters from survey 094):

  POST /wp-content/themes/divadlovenuse/services/load-more-posts.php
       loadmore=load-more-posts&loadmore-count=6&category=program&page=2

`loadmore-count` is the offset (cards already shown); `page` is ignored and
the answer is always the next (at most) 50 cards.  If the answer has exactly
50 cards a warning is logged: the rest of the programme may be missing.

Card:
  .pr-tex h3 (innermost)   title; the <p> before it = author / company
  .pr-tex a.abs100         detail URL /predstaveni/<slug>/
  .pr-price .number        day ("07.")
  .pr-price p              Czech month name ("Prosinec") + <span> time
  .pr-cart a               ticket link (GoOut; only linked, never fetched)
  .pr-img img              event image (venue's own wp-content/uploads)
  .label-primary           category (Tanec, Činohra, Experiment, Queer …)
  .program-single-label--zruseno  "Zrušeno" -> status "cancelled"

Date without a year (rule "Dátum bez roka", data-model.md): the date belongs
to this year unless it is before yesterday, then to next year.  A date that
lands more than ~11 months (335 days) ahead is not silently corrected: the
event gets the flag `date_suspicious` (it is outside the 180-day window and
normally dropped later anyway).
"""

import datetime
import logging
import re
from urllib.parse import urljoin

from bs4 import BeautifulSoup

from pipeline.fetch import make_fetcher, LimitExceeded
from pipeline.models import RawEvent

log = logging.getLogger(__name__)

_BASE = "https://www.venuse-ve-svehlovce.cz/"
LOAD_MORE_PATH = "/wp-content/themes/divadlovenuse/services/load-more-posts.php"
LOAD_MORE_MAX = 50
_SUSPICIOUS_DAYS = 335
_MONTHS = {
    "leden": 1, "unor": 2, "brezen": 3, "duben": 4, "kveten": 5, "cerven": 6,
    "cervenec": 7, "srpen": 8, "zari": 9, "rijen": 10, "listopad": 11, "prosinec": 12,
}
_TIME_RE = re.compile(r"(\d{1,2}):(\d{2})")


def fetch(venue: dict, source_config: dict) -> list:
    fetcher = make_fetcher(source_config)
    today = datetime.date.today()
    base = source_config.get("url") or _BASE
    try:
        home = fetcher.get(base)
    except Exception as exc:
        log.warning("%s [html/venuse]: home page failed: %s", venue["id"], exc)
        return []
    events = parse_cards(venue, home, today)
    shown = len(BeautifulSoup(home, "html.parser").select(".program-single"))
    try:
        more = fetcher.post(urljoin(base, LOAD_MORE_PATH), {
            "loadmore": "load-more-posts", "loadmore-count": str(shown),
            "category": "program", "page": "2"})
    except LimitExceeded as exc:
        log.warning("%s [html/venuse]: %s — home page cards only", venue["id"], exc)
        more = ""
    except Exception as exc:
        log.warning("%s [html/venuse]: load-more failed: %s — home page cards only",
                    venue["id"], exc)
        more = ""
    if more:
        n_more = len(BeautifulSoup(more, "html.parser").select(".program-single"))
        if n_more >= LOAD_MORE_MAX:
            log.warning("%s [html/venuse]: load-more returned %d cards (its maximum) — "
                        "later programme may be missing", venue["id"], n_more)
        events += parse_cards(venue, more, today)
    out, seen = [], set()
    for ev in events:
        key = (ev.source["url"], ev.date, ev.start_time)
        if key not in seen:
            seen.add(key)
            out.append(ev)
    return out


def parse_cards(venue: dict, html: str, today: "datetime.date | None" = None) -> list:
    """Programme cards of the home page or of a load-more answer (no HTTP)."""
    today = today or datetime.date.today()
    soup = BeautifulSoup(html, "html.parser")
    out = []
    for card in soup.select(".program-single"):
        tex = card.select_one(".pr-tex")
        link = card.select_one(".pr-tex a.abs100[href]") or card.select_one("a.abs100[href]")
        if tex is None or link is None:
            continue
        # innermost h3 (one load-more card has a broken, nested <h3>)
        h3s = [h for h in tex.find_all("h3") if h.find("h3") is None]
        title = _text(h3s[-1]) if h3s else ""
        if not title:
            continue
        price_box = card.select_one(".pr-price")
        if price_box is None:
            continue
        day_el = price_box.select_one(".number")
        month_el = price_box.select_one("p")
        if day_el is None or month_el is None:
            continue
        d = guess_date(_text(day_el), _text(month_el), today)
        if d is None:
            log.warning("%s [html/venuse]: unreadable date for %s", venue["id"], title)
            continue
        flags = []
        if (d - today).days > _SUSPICIOUS_DAYS:
            log.warning("%s [html/venuse]: %s on %s is more than 11 months ahead",
                        venue["id"], title, d)
            flags.append("date_suspicious")
        tm = _TIME_RE.search(month_el.get_text(" ", strip=True))
        start = f"{int(tm.group(1)):02d}:{tm.group(2)}" if tm and int(tm.group(1)) <= 23 else None
        labels = [_text(x) for x in card.select(".label-primary")]
        cancelled = card.select_one(".program-single-label--zruseno") is not None
        cart = card.select_one(".pr-cart a[href]")
        ticket = cart["href"].strip() if cart and cart["href"].strip().startswith("http") else None
        img = card.select_one(".pr-img img[src]")
        image = urljoin(_BASE, img["src"].strip()) if img else None
        out.append(RawEvent(
            venue_id=venue["id"],
            title=title,
            date=d.isoformat(),
            start_time=start,
            end_time=None,
            character=list(venue.get("character") or []),
            ticket_url=ticket,
            image_url=image,
            source={"type": "html", "url": urljoin(_BASE, link["href"].strip()),
                    "external_id": None, "section": ", ".join(labels) or None},
            flags=flags,
            status="cancelled" if cancelled else "scheduled",
        ))
    return out


def guess_date(day_text: str, month_text: str, today: datetime.date) -> "datetime.date | None":
    """'07.' + 'Prosinec …' -> this year's date, or next year's when it is
    before yesterday (data-model.md, "Dátum bez roka")."""
    m = re.search(r"\d{1,2}", day_text or "")
    word = re.search(r"[^\W\d_]+", month_text or "")
    if not m or not word:
        return None
    month = _MONTHS.get(_fold(word.group(0)))
    if month is None:
        return None
    day = int(m.group(0))
    yesterday = today - datetime.timedelta(days=1)
    for y in (today.year, today.year + 1):
        try:
            d = datetime.date(y, month, day)
        except ValueError:
            continue
        if d >= yesterday:
            return d
    return None


def _fold(word: str) -> str:
    import unicodedata
    return "".join(c for c in unicodedata.normalize("NFKD", word.lower())
                   if not unicodedata.combining(c))


def _text(el) -> str:
    return re.sub(r"\s+", " ", el.get_text(" ", strip=True)).strip() if el else ""
