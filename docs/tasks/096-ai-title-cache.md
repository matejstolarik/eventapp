# 096: AI doplnenie raz na titul (reprízy preberajú)

## Zadanie

Zadal: hlavný chat (Matej), 2026-12-05. **Mení dáta** – na konci jeden beh pipeline. Spustiť **pred 097** (pridanie divadiel). Nezávislé od 095 (len appka), poradie medzi nimi je jedno.

**Rozhodnutie (log `claude/decisions-log-7.md` 2026-12-05):** reprízy toho istého titulu v tom istom podniku nepôjdu do AI každá zvlášť. Prvé predstavenie sa doplní, ďalšie prevezmú jeho výsledok. Dôvod: 094 odhadla 366 akcií / 171 titulov v 10 divadlách; cache podľa titulu zníži prvé doplnenie z ~1,8 $ na ~0,9 $.

**Čítaj:** `pipeline/enrich_ai.py` (`cached_enrichment`, `needs_recheck`, výber akcií v hlavnej funkcii), `docs/data-model.md` sekcia „AI doplnenie“ (riadky ~130–185), `grep -n "enrich\|AI" docs/decisions.md` (len zodpovedajúce riadky).

### 1. Kľúč titulu
- Kľúč = `venue_id` + normalizovaný názov. Normalizácia **konzervatívna**: malé písmená, zlúčené medzery, orezané okraje a interpunkcia na konci. Diakritiku nemeň.
- Prípony typu „– premiéra“, „(derniéra)“, „repríza“, „EN titulky“ odstráň **len** ak ich nájdeš v reálnych dátach alebo vo fixtures 094 (`tests/fixtures/survey3/`). Zoznam pravidiel daj do reportu. Radšej zbytočná AI požiadavka navyše ako dve rôzne inscenácie zlúčené do jednej.
- Rôzne podniky nikdy nezdieľajú (rovnaký názov v X10 a vo Venuši je iná inscenácia).

### 2. Čo sa preberá a čo nie
- **Preberá sa** (titulová úroveň): `formats`, `primary_format`, `genres`, `artists`, `artist_links`, `descriptions` (a `description` pri `description_source: "ai"`) vrátane ich záznamov v `enrichment`.
- **Nepreberá sa** (patrí konkrétnemu predstaveniu): `price_text`, `free`, `start_time`, `doors_time`, `ticket_url`. Tie ostávajú zo zdroja / detailu; ak chýbajú, ostanú `null`. Žiadne domýšľanie z inej reprízy.
- Hodnoty zo zdroja podniku majú prednosť aj pri prebratí (rovnako ako dnes).

### 3. Zdroj cache
- Hľadaj v predchádzajúcom `events.json` (akcie s `enrichment.run.checked_at`) **aj v aktuálnom behu**: nový titul s 5 predstaveniami = **1** AI požiadavka, ďalšie 4 prevezmú výsledok v tom istom behu.
- Predstavenie s vlastným záznamom podľa `id` (dnešná cache) ostáva ako je – nič sa neprepočítava.
- Recheck (task 085) len na predstavení, ktoré má vlastné AI doplnenie; prebraté predstavenia recheck nespúšťajú.
- Mesačný limit: prebratie nestojí nič a do limitu sa nepočíta.

### 4. Pôvod (zmena dátového modelu – **čaká na potvrdenie Mateja**)
- Návrh: `enrichment.run.reused_from: "<id predstavenia>"` a `run.searches: 0` pri prebratí. Bez toho sa v štatistike nákladov reprízy rátajú dvakrát a nedá sa dohľadať, odkiaľ popis je.
- Ak to Matej v hlavnom chate potvrdí, dopíš pole do `docs/data-model.md`. Ak nie je potvrdené, keď začneš, **opýtaj sa** (CLAUDE.md: zmena dátového modelu).

### 5. Testy a beh
- Testy na fixtures: rovnaký titul 3× → 1 volanie AI (mock), 3 akcie s rovnakým popisom a žánrami, rôzne ceny/časy ostanú vlastné; rovnaký názov v dvoch podnikoch → 2 volania; predpona „premiéra“ len podľa pravidiel z bodu 1.
- Na konci jeden beh pipeline. Do reportu: koľko akcií v dnešných dátach prevzalo doplnenie (príkaz nad `site/events.json`), koľko AI požiadaviek ušetril beh, 2 príklady prebratia (podnik, titul, dátumy).
- Zápis do `docs/decisions.md`.
