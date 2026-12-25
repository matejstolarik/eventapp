"""
Structured price from a price text (task 058 part 4).

    parse_price("BASIC: 250,-kč | VIP: 400,-kč")
        -> {"min": 250, "max": 400, "currency": "CZK", "kind": "paid"}

`price` = {min, max, currency, kind}; kind: paid | free | voluntary |
free_reservation.  Several prices (reduced, presale / at the door, BASIC /
VIP) -> range min-max.  Only "od X" (from X) -> min without max.  Another
currency is kept.  A text without a recognisable amount or free/voluntary word
-> None (nothing is guessed).  Numbers that are not attached to a currency
(dates, times, "2. vlna", "Praha 5") are ignored; a text that is only numbers
("250–599") is taken as amounts without currency.
"""

import re
import unicodedata

_CUR = r"(?P<cur>kč|kc|czk|eur|€|,-)"
_NUM = r"\d{1,3}(?:[  .,]\d{3})+(?:[.,]\d{2})?(?!\d)|\d+(?:[.,]\d{1,2})?"
# number [– number] currency   |   € number / CZK number (ticket shops, task 060)
_AMOUNT_RE = re.compile(
    rf"(?<![\d.,])(?P<a>{_NUM})(?:\s*(?:[–-]|až|to)\s*(?P<b>{_NUM}))?\s*(?:,-\s*)?{_CUR}"
    rf"|(?P<cur2>€|eur|czk|kč)\s*(?P<c>{_NUM})(?!\s*(?:kč|kc|czk|eur|€))", re.I)
_ONLY_NUMS_RE = re.compile(rf"^\s*(?P<a>{_NUM})(?:\s*[–-]\s*(?P<b>{_NUM}))?\s*$")
_FROM_RE = re.compile(r"(?:^|\s|\()(od|from|ab)\s+\d", re.I)
_FREE_RE = re.compile(r"zdarma|zadarmo|free|volný|volny|gratis|bez vstupného", re.I)
_VOLUNTARY_RE = re.compile(r"dobrovoln|pay what you|dobrovoľn", re.I)
_RESERVATION_RE = re.compile(r"rezervac|rezervác|reservation|booking", re.I)
_NO_RESERVATION_RE = re.compile(r"(don't|do not|no|bez|nepřijímáme)\s+\w*\s*reserv|bez rezerv", re.I)


def _num(s: str) -> float:
    s = s.replace(" ", " ")
    m = re.match(r"^(\d{1,3}(?:[ .,]\d{3})+)(?:[.,](\d{2}))?$", s)
    if m:
        return float(re.sub(r"[ .,]", "", m.group(1)))
    return float(s.replace(",", "."))


def _int(x: float):
    return int(x) if x == int(x) else round(x, 2)


def _currency(raw: str | None) -> str | None:
    if not raw:
        return None
    raw = raw.lower()
    if raw in ("€", "eur"):
        return "EUR"
    return "CZK"   # kč, kc, czk, ",-"


def parse_price(text) -> dict | None:
    if not isinstance(text, str) or not text.strip():
        return None
    t = unicodedata.normalize("NFC", text).strip()
    amounts: list[float] = []
    currency = None
    for m in _AMOUNT_RE.finditer(t):
        if m.group("c"):
            vals, cur = [m.group("c")], m.group("cur2")
        else:
            vals, cur = [m.group("a")] + ([m.group("b")] if m.group("b") else []), m.group("cur")
        amounts += [_num(v) for v in vals]
        currency = currency or _currency(cur)
    if not amounts:
        m = _ONLY_NUMS_RE.match(t)
        if m:
            amounts = [_num(m.group("a"))] + ([_num(m.group("b"))] if m.group("b") else [])
    paid = [a for a in amounts if a > 0]
    if paid:
        lo, hi = min(paid), max(paid)
        if _FROM_RE.search(t) and len(set(paid)) == 1:
            return {"min": _int(lo), "max": None, "currency": currency, "kind": "paid"}
        # single price: min == max; max None only for "od X" (from X)
        return {"min": _int(lo), "max": _int(hi), "currency": currency, "kind": "paid"}
    if _VOLUNTARY_RE.search(t):
        return {"min": None, "max": None, "currency": None, "kind": "voluntary"}
    if _FREE_RE.search(t) or amounts:
        kind = ("free_reservation" if _RESERVATION_RE.search(t) and not _NO_RESERVATION_RE.search(t)
                else "free")
        return {"min": None, "max": None, "currency": None, "kind": kind}
    return None


# ---------------------------------------------------------------------------
# Task 101: GoOut is not a price source (terms of use, art. II: content only
# for private use).  GoOut stays a source for other AI fields and ticket_url.
# ---------------------------------------------------------------------------

PRICE_BLOCKED_HOSTS = ("goout.net", "goout.cz")
_E_PRICE_RE = re.compile(r"\|\s*price\b[^|]*", re.I)
_E_URL_RE = re.compile(r"^E:\s*url\s+(\S+)", re.I)


def is_goout(url) -> bool:
    """True if the URL is on a GoOut host (any language version)."""
    h = re.sub(r"^https?://", "", str(url or "").strip().lower()).split("/")[0].split(":")[0]
    return any(h == d or h.endswith("." + d) for d in PRICE_BLOCKED_HOSTS)


def strip_goout_prices(facts: str) -> tuple[str, int]:
    """Remove the price part of research fact lines "E: url <..> | price <..>
    | start <..>" whose URL is on GoOut or whose price names GoOut as its
    source.  Other lines and the other parts (url, start) are kept.
    Returns (text, number of price parts removed)."""
    if not facts or "goout" not in facts.lower():
        return facts, 0
    n = 0
    lines = []
    for line in facts.split("\n"):
        if line.lstrip().upper().startswith("E:"):
            m = _E_URL_RE.match(line.lstrip())
            goout_url = bool(m and is_goout(m.group(1)))
            def repl(pm):
                nonlocal n
                if goout_url or "goout" in pm.group(0).lower():
                    n += 1
                    return ""
                return pm.group(0)
            new = _E_PRICE_RE.sub(repl, line)
            line = new.rstrip() if new != line else line
        lines.append(line)
    return "\n".join(lines), n
