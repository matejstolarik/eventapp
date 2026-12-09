"""Task 097: Venuše ve Švehlovce, Divadlo X10, Studio Hrdinů, NoD and
A studio Rubín adapters (fixtures of survey 094, saved 2026-12-04)."""

import datetime
import pathlib

from pipeline.adapters import html, html_nod, html_rubin, html_studiohrdinu, html_venuse, html_x10

FIX = pathlib.Path(__file__).parent / "fixtures" / "survey3"
TODAY = datetime.date(2026, 12, 4)   # date the fixtures were saved


def _read(name):
    return (FIX / name).read_text(encoding="utf-8")


def test_strategies_registered():
    for s in ("venuse", "x10", "studiohrdinu", "nod", "rubin"):
        assert s in html._STRATEGIES


# ── Venuše ve Švehlovce ──────────────────────────────────────────────────────

V = {"id": "venuse-ve-svehlovce", "character": ["alternative"]}


def test_venuse_cards():
    home = html_venuse.parse_cards(V, _read("venuse_home.html"), TODAY)
    more = html_venuse.parse_cards(V, _read("venuse_loadmore_p2.html"), TODAY)
    assert len(home) == 6 and len(more) == 50
    kor = [e for e in home if e.title == "Kor Pusy"][0]
    assert (kor.date, kor.start_time) == ("2026-12-07", "20:00")
    assert kor.source["url"] == "https://www.venuse-ve-svehlovce.cz/predstaveni/kor-pusy/"
    assert kor.image_url.startswith("https://www.venuse-ve-svehlovce.cz/wp-content/uploads/")
    assert kor.ticket_url.startswith("https://goout.net/")
    # year rolls over: January belongs to 2027
    assert all(e.date.startswith("2027-") for e in more if e.date[5:7] == "01")


def test_venuse_cancelled_and_broken_card():
    more = html_venuse.parse_cards(V, _read("venuse_loadmore_p2.html"), TODAY)
    alice = {e.date: e.status for e in more if e.title.startswith("Pořád jsem to já")}
    assert alice["2026-12-10"] == "scheduled" and alice["2027-01-25"] == "cancelled"
    # one card has a nested, broken <h3>: the innermost title is taken
    mic = [e for e in more if e.date == "2027-01-15"]
    assert [e.title for e in mic] == ["DEJTE MI MIKROFON, KABELKU MÁM!"]
    assert not any("Daniela" in e.title or "Pojď" in e.title for e in more)


def test_venuse_year_guess():
    today = datetime.date(2026, 12, 4)
    assert html_venuse.guess_date("03.", "Prosinec", today) == datetime.date(2026, 12, 3)
    assert html_venuse.guess_date("02.", "Prosinec", today) == datetime.date(2027, 12, 2)
    assert html_venuse.guess_date("15.", "Leden", today) == datetime.date(2027, 1, 15)
    assert html_venuse.guess_date("15.", "Xyz", today) is None


def test_venuse_far_date_flagged():
    card = _read("venuse_home.html").replace("<span class=\"number\"> 07. </span>",
                                             "<span class=\"number\"> 01. </span>", 1)
    evs = html_venuse.parse_cards(V, card, TODAY)
    far = [e for e in evs if e.title == "Kor Pusy"][0]
    assert far.date == "2027-12-01" and "date_suspicious" in far.flags


# ── Divadlo X10 ──────────────────────────────────────────────────────────────

X = {"id": "divadlo-x10", "character": []}


def test_x10_program():
    evs = html_x10.parse_program(X, _read("x10_program.html"), TODAY)
    assert len(evs) == 30
    klang = evs[0]
    assert klang.title.startswith("Klang Systematiek")
    # +01:00 in the string, local time kept as written
    assert (klang.date, klang.start_time) == ("2026-12-04", "19:30")
    assert klang.artists == ["Klang Systematiek"]
    assert klang.source["url"] == ("https://www.divadlox10.cz/cs/repertoar/"
                                   "klang-systematiek-mauricio-kagel-a-concert?e=1265")
    school = [e for e in evs if e.date == "2026-12-07" and e.title == "MÍROTVŮRCI"][0]
    assert school.start_time == "09:00"          # kept: not marked as a school show
    assert school.sold_out is True and school.ticket_url is None
    assert sum(e.sold_out is True for e in evs) >= 1
    assert evs[1].sold_out is False and evs[1].ticket_url.startswith("https://www.divadlox10.cz/")


# ── Studio Hrdinů ────────────────────────────────────────────────────────────

S = {"id": "studio-hrdinu", "character": []}


def test_studiohrdinu_program():
    evs = html_studiohrdinu.parse_program(S, _read("studiohrdinu_program.html"), TODAY)
    assert len(evs) == 32
    sen = evs[1]
    assert sen.title == "Sen o dřevěné krávě"          # "(režie: …)" removed
    assert (sen.date, sen.start_time) == ("2026-12-08", "20:00")
    assert sen.source["url"] == "https://www.studiohrdinu.cz/cs/production/sen-o-drevene-krave/"
    assert all(e.image_url is None for e in evs)       # Matej 2026-12-05
    assert evs[0].ticket_url is None                   # "###" placeholder
    assert len({e.title for e in evs}) == 18


# ── NoD ──────────────────────────────────────────────────────────────────────

N = {"id": "nod", "character": []}


def test_nod_listing():
    evs = html_nod.parse_listing(N, _read("nod_home.html"), TODAY)
    # 55 dated items minus 2 exhibitions (the undated duplicate list is skipped)
    assert len(evs) == 53
    assert not any("MAGNETIC TRIP" in e.title for e in evs)
    assert not any("ROXY Visuals" in e.title for e in evs)
    first = evs[0]
    assert first.date == "2026-12-05" and first.start_time is None
    assert first.source["url"].endswith("/events/detail/969/27-litru-umely-krve-janek-natalka-kol/2026-12-05")
    assert first.source["section"] == "divadlo"
    # sold-out label only on the card it belongs to (14. 12.)
    assert [e.date for e in evs if e.sold_out] == ["2026-12-14"]
    assert all(e.status == "scheduled" for e in evs)
    # two different performances (ids 1093 / 1095) on the same day stay apart
    assert sum(e.date == "2027-02-09" for e in evs) == 2


def test_nod_detail():
    data = html_nod.parse_detail(_read("nod_detail.html"))
    assert data["date"] == "2026-12-13" and data["start_time"] == "19:30"
    assert data["price_text"] == "400 Kč / 300 Kč (studenti, senioři, ZTP)"
    assert data["description"].startswith("Improvizovaný podcast")
    ev = [e for e in html_nod.parse_listing(N, _read("nod_home.html"), TODAY)
          if e.date == "2026-12-13"][0]
    ev = html_nod.apply_detail(ev, data)
    assert ev.start_time == "19:30" and ev.flags == []
    assert ev.description_source == "source"


# ── A studio Rubín ───────────────────────────────────────────────────────────

R = {"id": "a-studio-rubin", "name": "A studio Rubín", "character": []}


def test_rubin_program():
    evs = html_rubin.parse_program(R, _read("rubin_program.html"), TODAY)
    # 31 items; 3. 12. is before yesterday (3. 12. = yesterday is kept)
    assert len(evs) == 31
    pb = evs[0]
    assert pb.title == "Pevný bod"                       # <small> authors not in title
    assert (pb.date, pb.start_time) == ("2026-12-03", "19:30")
    assert pb.source["url"] == "https://www.astudiorubin.cz/inscenace/pevny-bod"
    assert pb.room is None
    assert pb.image_url.startswith("https://cdn.astudiorubin.cz/")
    assert evs[-1].date == "2027-05-14"


def test_nod_status_not_from_event_page():
    from pipeline import detail_enrich
    assert "nod" in detail_enrich.STATUS_LIST_VENUES
