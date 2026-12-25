"""Task 101: GoOut is no price source (no price, no GET), other fields unchanged."""

import pytest

from pipeline import enrich_ai as E
from pipeline import research_store as RS
from pipeline.price import is_goout, strip_goout_prices
from tests.test_enrich_ai import DESC_CS, URL, FakeProvider, TODAY, _ev, _raw

GOOUT = "https://goout.net/cs/allt/szabcd/"


def _no_goout_fetch(seen):
    def fetch(url):
        seen.append(url)
        assert not is_goout(url), f"GoOut fetched: {url}"
        return "Pragokoncert: Allt + Avralize Vstupenky: od 950 Kč"
    return fetch


def _run(events, provider, previous=None, state=None, seen=None):
    return E.enrich_events_ai(events, [{"id": "meetfactory", "name": "MeetFactory"}],
                              previous or {}, {} if state is None else state, TODAY,
                              provider=provider, price_fetch=_no_goout_fetch(
                                  [] if seen is None else seen))


@pytest.mark.parametrize("url,yes", [
    ("https://goout.net/cs/x/sz1/", True), ("https://goout.net/en/x/", True),
    ("http://www.goout.net/de/x", True), ("https://goout.cz/x", True),
    ("https://static.goout.cloud/img.jpg", False), ("https://www.smsticket.cz/v/1", False),
    ("https://notgoout.net/x", False), (None, False)])
def test_is_goout(url, yes):
    assert is_goout(url) is yes


def test_goout_not_presale():
    assert not E.is_presale(GOOUT) and E.is_presale("https://www.smsticket.cz/v/1")


def test_ai_goout_price_dropped_no_request():
    seen = []
    out, st = _run([_ev()], FakeProvider(_raw(price_source_url=GOOUT)), seen=seen)
    ev = out[0]
    assert ev["price_text"] is None and "price_text" not in ev["enrichment"]
    assert any("GoOut" in d for d in st["dropped"])
    assert seen == []                                   # no GET at all for the price
    assert ev["descriptions"]["cs"] == DESC_CS          # other fields unchanged


def test_ai_goout_source_fine_for_other_fields():
    raw = _raw(price_source_url=GOOUT, type_source_url=GOOUT, artists_source_url=GOOUT,
               description_source_urls=[GOOUT])
    out, _ = _run([_ev()], FakeProvider(raw))
    assert out[0]["price_text"] is None
    assert out[0]["artists"] == ["Allt", "Avralize"] and out[0]["descriptions"]["cs"] == DESC_CS


def test_smsticket_price_kept():
    sms = "https://www.smsticket.cz/vstupenky/12345-allt"
    seen = []
    out, _ = _run([_ev()], FakeProvider(_raw(price_source_url=sms)), seen=seen)
    assert out[0]["price_text"] == "od 950 Kč"
    assert out[0]["enrichment"]["price_text"]["source_url"] == sms and seen == [sms]


def _prev_with_goout_price(checked_at=TODAY, date="2026-11-19"):
    first, _ = _run([_ev(date=date)], FakeProvider())
    p = first[0]
    p["enrichment"]["price_text"]["source_url"] = GOOUT
    p["enrichment"]["run"]["checked_at"] = checked_at
    return {p["id"]: p}


def test_cached_goout_price_removed_description_kept():
    prev = _prev_with_goout_price()
    assert prev["mf-1"]["price_text"] == "od 950 Kč"
    prov = FakeProvider()
    state = {}
    out, st = _run([_ev()], prov, previous=prev, state=state)
    ev = out[0]
    assert prov.calls == []                             # no new AI request
    assert ev["price_text"] is None and "price_text" not in ev["enrichment"]
    assert ev.get("free") is None
    assert ev["descriptions"] == prev["mf-1"]["descriptions"]
    assert ev["artists"] == prev["mf-1"]["artists"] and ev["genres"] == prev["mf-1"]["genres"]
    assert st["prices_goout_removed"] == ["mf-1"]
    assert state["goout_price_removed"] == ["mf-1"]


def test_removed_goout_price_does_not_start_recheck():
    # enriched 110 days before the date; after the removal the price is missing,
    # but the whole event is not sent to the AI again (085 recheck) - task 101
    prev = _prev_with_goout_price(checked_at="2026-09-01", date="2026-12-20")
    state = {}
    out, _ = _run([_ev(date="2026-12-20")], FakeProvider(), previous=prev, state=state)
    prov = FakeProvider()
    _, st = _run([_ev(date="2026-12-20")], prov, previous={"mf-1": out[0]}, state=state)
    assert prov.calls == [] and st["recheck"] == 0


def test_manual_goout_price_kept():
    prev = _prev_with_goout_price()
    prev["mf-1"]["enrichment"]["price_text"]["by"] = "manual"
    assert not E.drop_goout_price(prev["mf-1"]["enrichment"])


def test_strip_goout_prices_in_facts():
    facts = ("P: Allt | band [1]\n"
             "E: url https://goout.net/en/allt/sz1/ | price 990 CZK | start 20:00 [2]\n"
             "E: url https://archa-plus.cz/x | price 290–550 Kč (GoOut) | start 10:00 [3]\n"
             "E: url https://www.smsticket.cz/v/1 | price 350 Kč | start 19:00 [4]")
    text, n = strip_goout_prices(facts)
    assert n == 2
    assert text.split("\n") == [
        "P: Allt | band [1]", "E: url https://goout.net/en/allt/sz1/ | start 20:00 [2]",
        "E: url https://archa-plus.cz/x | start 10:00 [3]",
        "E: url https://www.smsticket.cz/v/1 | price 350 Kč | start 19:00 [4]"]


def test_research_store_merge_strips_goout_prices():
    store = {}
    RS._merge(store, {"events": [{"id": "a", "processed": TODAY,
                                  "facts": "E: url https://goout.net/x | price 1 Kč | start 20:00"}]})
    assert store["a"]["facts"] == "E: url https://goout.net/x | start 20:00"
