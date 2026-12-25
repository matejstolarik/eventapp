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

## Report

**2026-12-25**, commity `4e8bf96` (kód, testy, docs, záloha prieskumu) + tento report. Beh pipeline `51826606935` (workflow_dispatch, success, `events.json` generated 2026-12-25T19:18:56+01:00).

### Hotové
1. **Nové ceny z GoOut nevznikajú** – `pipeline/price.py`: `is_goout()` (`goout.net`, `goout.cz`, aj subdomény; `static.goout.cloud` nie). `validate` zahodí cenu AI so zdrojom GoOut (`dropped`: „price '…': GoOut source not used“). `goout.net` von z `PRESALE_HOSTS`; `verify_price` pri GoOut URL vráti „GoOut source not used“ ešte pred GET (pojistka). `ai_rules.py` (RULES_PRICE_TIME): cenu z GoOut nebrať, hľadať ju na webe podniku / u iného predajcu; pre ostatné polia GoOut ostáva. smsticket / oazis / ticketportal / ticketstream bez zmeny.
2. **Existujúce ceny preč** – pri načítaní cache (`cached_values` → `drop_goout_price`) sa zahodí `enrichment.price_text` so zdrojom GoOut, takže sa neaplikuje `price_text`, `price` ani `free` (všetky sa odvodzujú z neho); ostatné polia (popisy, žánre, typ, umelci, čas) sa berú z cache ako doteraz. Ceny s `by: manual` sa nemenia.
   - **Ceny len kvôli cene znova do AI: dnešná logika to neumožňuje** – AI beh (aj `ENRICH_FORCE_IDS`, `ENRICH_FROM_RESEARCH`, recheck 085) robí vždy celú akciu vrátane popisov. Preto sa nerobí; naopak id dotknutých akcií sa držia v `pipeline_state.json` → `goout_price_removed`, aby chýbajúca cena nespustila recheck 085 celej akcie. **Návrh:** nový režim „len cena“ (krok 2 zo uloženého prieskumu bez GoOut, z výsledku sa vezme len `price`) – na rozhodnutie Matejovi; prázdna cena je zatiaľ v poriadku.
   - **Uložený prieskum:** `strip_goout_prices` vypúšťa z riadkov `E:` časť `| price …`, keď je URL na GoOut alebo cena označená „GoOut“ (ostatné časti riadku a záznamy ostávajú). Používa sa pri načítaní (`research_store._merge` – Pages, cache, záloha) aj ukladaní (`record_from`). `data/research_backup/`: 2026-11 – 220 cien v 211 záznamoch, 2026-12 – 126 cien v 121 záznamoch odstránených. Pozn.: ak riadok `E:` mal v jednej časti cenu GoOut aj inú cenu, vypadla celá časť `price`.
   - Ceny z webu podniku (nie AI) sa nemenia.
3. **Testy:** `tests/test_goout_prices_101.py` (17): cena AI so zdrojom GoOut zahodená a žiadny GET (fetch, ktorý pri GoOut URL zlyhá); GoOut ako zdroj iných polí funguje; cena zo smsticket prejde; uložená akcia s GoOut cenou → bez ceny, `free` prázdne, popis/umelci/žánre nezmenené, žiadna AI požiadavka; recheck 085 sa nespustí; manuálna cena ostáva; čistenie riadkov `E:` a `_merge`. Testy z 060 pre GoOut (ponechanie neoverenej ceny GoOut) nahradené testom „GoOut zahodený bez fetch“. `pytest -q`: 780 passed, 2 skipped.
4. **Docs:** `decisions.md` nový riadok 2026-12-25 (nahrádza „GoOut ceny ponechané“ 2026-11-17); `data-model.md` – `price_text` „GoOut nie (2026-12-13)“, pravidlo (4) v `enrichment`, `pipeline_state.json` → `goout_price_removed`.

### Rozhodnutia (samostatne)
- `goout.cz` pridaný k `goout.net` (zadanie „ak existuje“); subdomény tiež.
- Recheck 085 pre dotknuté akcie zablokovaný cez nový kľúč v `pipeline_state.json` (interný stav, nie `events.json`), aby sa splnilo „celé akcie znova nespracúvaj“.
- V prieskume sa mažú len časti s cenou, nie celé záznamy – prieskum ostáva podkladom pre ostatné polia.
- Prieskum AI (DeepSeek `fetch`) môže stránky GoOut naďalej čítať pre popisy/žánre – Matej GoOut pre ostatné polia nezakazuje; GET kvôli cene pipeline nerobí.

### Čísla (beh 51826606935)
Príkaz (skript porovná `events.json` pred behom – Pages 2026-12-25T12:47 – a po ňom):
```
curl -s -o site/events.json https://matejstolarik.github.io/eventapp/events.json
python -c "import json;from pipeline.price import is_goout;e=json.load(open('site/events.json',encoding='utf-8'))['events'];print(len(e),sum(is_goout(((x.get('enrichment') or {}).get('price_text') or {}).get('source_url')) for x in e))"
```
- Akcie s cenou zo zdroja GoOut: **pred 65** (875 akcií; zadanie uvádzalo 68 z 13. 12., časť medzitým prebehla) → **po 0** (875 akcií).
- Z 65: cenu odinakiaľ **0**, bez ceny **65**, popisy nezmenené **65/65**. Log: „cached GoOut prices removed (task 101) on 65 events“. `pipeline_state.json` → `goout_price_removed`: 65 id.
- `research/2026-12.json` na Pages: 0 zostávajúcich cien GoOut v riadkoch `E:`.

### Overenie (Pages `events.json` po behu)
- `bike-jesus-2027-03-13-iluka`: pred „590 Kč“ ← `https://goout.net/cs/iluka/szdalmy/`; po `price_text: null`, `price: null`, bez `enrichment.price_text`, popis rovnaký.
- `cross-club-2026-12-31-imperialistic-silvestr-nye-night-2026`: pred „300 Kč“ ← `https://goout.net/cs/imperialistic-silvestr-night/szvijqy/`; po bez ceny, popis rovnaký.
- Stránky GoOut som kvôli overeniu neotváral (cieľ úlohy je nesťahovať ich).

### Otvorené
- Doplnenie ceny len kvôli cene (bez prepracovania celej akcie) – návrh vyššie, čaká na Mateja.
- Týždenná záloha (`weekly-report.yml`) už pôjde cez `_merge`, takže GoOut ceny sa do zálohy nevrátia.
