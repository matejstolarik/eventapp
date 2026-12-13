# 101: GoOut preč ako zdroj cien

## Zadanie

Zadal: hlavný chat (Matej), 2026-12-13. **Mení dáta** – na konci jeden beh pipeline (pred ním over, že nebeží iný beh ani `deploy-app`, pozri 098).

**Rozhodnutie Mateja (2026-12-13, vedľajší chat „právny rozbor“ + hlavný chat 22:59):** GoOut sa odstráni ako **zdroj cien aj ich overovania**. Dôvod: podmienky užitia GoOut (https://terms.goout.net/article/450-podminky-uziti, čl. II) dovoľujú obsah len na súkromné účely; pri verejnej appke je systematické preberanie cien a sťahovanie stránok GoOut riziko. **Nahrádza** rozhodnutie z 2026-11-17 „GoOut ceny ponechané“ (`docs/decisions.md`).

**Rozsah – len ceny.** Matej výslovne: ostatné údaje od AI, pri ktorých je GoOut jedným zo zdrojov (popisy, žánre, typ akcie, umelci, čas), **ostávajú bez zmeny**. Obrázky Lucerna Music Bar z `static.goout.cloud` (web podniku, rozhodnutie 2026-11-20) a odkazy na lístky na GoOut (`ticket_url`) **ostávajú**.

**Stav (hlavný chat, `events.json` z Pages, generated 2026-12-13 ~21:33):** 956 akcií, **68** má `enrichment.price_text` so zdrojom na `goout.net` (napr. `bike-jesus-2027-03-13-iluka` „590 Kč“ ← `https://goout.net/cs/iluka/szdalmy/`).

**Čítaj:** `pipeline/enrich_ai.py` (`PRESALE_HOSTS`, `is_presale`, `verify_price`, `_fetch_page_text`, `validate`, `blocked`), `pipeline/ai_rules.py` (riadok o cenách, ~123), `pipeline/price.py` (komentár GoOut), `docs/data-model.md` sekcia `price_text` / `enrichment`, `grep -n "GoOut" docs/decisions.md`.

### 1. Nové ceny z GoOut nevznikajú
- Cena od AI so `source_url` na `goout.net` (akákoľvek jazyková verzia, aj `goout.cz` ak existuje) sa **neprijme** – zahodí sa ako dnes pri neoverenej cene (do `dropped` / štatistiky s dôvodom „GoOut“).
- `goout.net` von zo `PRESALE_HOSTS`; pipeline na `goout.net` **neposiela žiadnu požiadavku** (ani overovací GET ceny). Overenie: test, ktorý zlyhá, ak `_fetch_page_text` dostane URL GoOut.
- V pokynoch pre AI (`ai_rules.py`): cenu z GoOut nepoužiť, hľadať ju na webe podniku alebo u iného predajcu. GoOut **nezakazovať** pre ostatné polia (popis, žánre…) – to Matej nechce.
- Ceny z iných predpredajov (smsticket, oazis, ticketportal, ticketstream) ostávajú ako dnes.

### 2. Existujúce ceny z GoOut preč
- Pri všetkých akciách, kde `enrichment.price_text` má zdroj `goout.net`: odstrániť `price_text`, `price`, `free` (ak pochádza z tej ceny) a záznam `enrichment.price_text`. Iné polia akcie nemeniť.
- Dotknuté akcie môžu ísť do AI znova **len kvôli cene** (bez GoOut). Ak to dnešná logika cache neumožní bez opätovného spracovania celej akcie, uveď to v reporte a navrhni postup – celé akcie znova nespracúvaj bez súhlasu (zmenili by sa popisy). Prázdna cena je v poriadku.
- `data/research_backup/`: odstrániť z neho ceny so zdrojom GoOut (ostatné záznamy nechať). Ak by to bolo zložité, len to uveď.
- Cena z webu podniku (nie AI) sa nemení, ani keby ju podnik bral z widgetu GoOut na svojom webe.

### 3. Testy a beh
- Testy: AI vráti cenu so zdrojom GoOut → zahodená; žiadna požiadavka na `goout.net`; cena zo smsticket prejde ako doteraz; existujúca akcia s GoOut cenou po behu bez ceny a s nezmeneným popisom.
- Jeden beh pipeline. Do reportu: počet akcií s cenou zo zdroja GoOut pred / po (príkaz nad `site/events.json`, cieľ 0), koľko z nich dostalo cenu odinakiaľ, koľko ostalo bez ceny, 2 príklady.
- `docs/decisions.md`: nový riadok, ktorý nahrádza „GoOut ceny ponechané“ (2026-11-17); `docs/data-model.md` – v popise zdrojov ceny doplniť „GoOut nie (2026-12-13)“.
