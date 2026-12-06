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

### 4. Pôvod (zmena dátového modelu – **schválené Matejom 2026-12-05 11:36**)
- Návrh: `enrichment.run.reused_from: "<id predstavenia>"` a `run.searches: 0` pri prebratí. Bez toho sa v štatistike nákladov reprízy rátajú dvakrát a nedá sa dohľadať, odkiaľ popis je.
- Dopíš pole do `docs/data-model.md` (sekcia „AI doplnenie“, `run`).

### 5. Testy a beh
- Testy na fixtures: rovnaký titul 3× → 1 volanie AI (mock), 3 akcie s rovnakým popisom a žánrami, rôzne ceny/časy ostanú vlastné; rovnaký názov v dvoch podnikoch → 2 volania; predpona „premiéra“ len podľa pravidiel z bodu 1.
- Na konci jeden beh pipeline. Do reportu: koľko akcií v dnešných dátach prevzalo doplnenie (príkaz nad `site/events.json`), koľko AI požiadaviek ušetril beh, 2 príklady prebratia (podnik, titul, dátumy).
- Zápis do `docs/decisions.md`.

## Report

**2026-12-06**, commity `4b3d7eb` (kód, testy, docs) + tento report. Pipeline beh [47660946110](https://github.com/matejstolarik/eventapp/actions/runs/47660946110) – success.

### Hotové
- `pipeline/enrich_ai.py`: `title_key` (kľúč `venue_id` + normalizovaný názov), `reused_enrichment`, `own_ai_run`; výber v `enrich_events_ai`: akcia s vlastným záznamom podľa `id` → cache ako doteraz; nová akcia → (1) ak titul v tomto behu ide do AI (najbližšie predstavenie), čaká na jeho výsledok, (2) inak prevezme výsledok z predchádzajúceho `events.json` (predstavenie s vlastným doplnením, najnovšie `checked_at`), (3) inak ide do AI ako prvé predstavenie titulu.
- Preberá sa `formats`, `primary_format`, `genres`, `artists`, `artist_links`, `descriptions` (+ `description` pri `description_source: "ai"`) a ich záznamy v `enrichment`. Nepreberá sa `price_text`, `free`, `start_time`, `doors_time`, `ticket_url`. Zdroj podniku má prednosť (rovnaké `apply_enrichment`).
- `enrichment.run = {checked_at, model, searches: 0, reused_from: <id>}`; `needs_recheck` vracia `False` pri `reused_from`; prebratie nejde cez počítadlo mesačného limitu.
- `docs/data-model.md` (sekcia AI doplnenie: `run.reused_from`, pravidlá repríz), `docs/decisions.md` (riadok 2026-12-06), súhrn behu v `main.py` (riadok „taken over from a rerun“, okno opravené na 180 dní).
- Testy (`tests/test_enrich_ai.py`): 3× rovnaký titul → 1 volanie, rovnaký popis/žánre, vlastné ceny a časy; 2 podniky → 2 volania; „| PREMIÉRA“ sa nezlučuje, „| Derniéra“ áno; prebratie z predchádzajúceho behu bez volania a mimo limitu; prebratá akcia nespúšťa recheck. 3 staršie testy používali viac akcií s rovnakým názvom – dostali rôzne názvy. Spolu `pytest -q`: 748 passed, 2 skipped.

### Pravidlá normalizácie titulu
1. NFC, malé písmená, zlúčené medzery, orezané okraje; diakritika ostáva.
2. Odstráni sa prípona `| derniéra` (La Fabrika `ROZLADĚNÉ DRŽKY | DERNIÉRA` vo `tests/fixtures/survey3/lafabrika_program.html`).
3. Odstráni sa interpunkcia na konci (` .,;:!?…|/-–—`).
- Neodstraňuje sa: „premiéra“, „repríza“, titulky – vo fixtures 094 sú len ako štítky mimo názvu (X10 štítok „Premiéra“, Studio Hrdinů riadok „1. REPRÍZA / with English subtitles“ pod `<h2>`). V živých dátach (844 akcií) žiadny názov s premiéra/derniéra/repríza/titulky.

### Samostatné rozhodnutia
- `genre_candidates` sa nepreberajú – reprízy by nafúkli počty pre návrhy žánrov (prah 3 akcie).
- `checked_at` a `model` v `run` sú z pôvodného doplnenia (kedy boli fakty zistené).
- Ak sa predstavenie-zdroj v behu nespracuje (limit, chyba), repríza vezme starší výsledok titulu z predchádzajúceho behu, inak čaká na ďalší beh.
- Ak sa predstavenie-zdroj neskôr znova doplní (recheck), už prebraté reprízy sa neaktualizujú (ostávajú v cache podľa `id`).

### Čísla (beh 47660946110, `site/events.json` z Pages, generated 2026-12-06T15:45:41+01:00)
Príkaz:
```
python -c "import json,collections;d=json.load(open('site/events.json',encoding='utf-8'));r=[e for e in d['events'] if ((e.get('enrichment') or {}).get('run') or {}).get('reused_from')];print(len(d['events']),len(r),len({e['enrichment']['run']['reused_from'] for e in r}),collections.Counter(e['venue_id'] for e in r))"
```
- 844 akcií, **50 prevzalo doplnenie** od 24 predstavení-zdrojov: jazz-republic 27, palac-akropolis 6, lucerna-music-bar 6, archa-plus 5, meetfactory 3, duplex 2, o2-arena 1.
- Beh ušetril **50 AI požiadaviek** (log: `enrich_ai: window=836 cached=670 reused=50 enriched=58 errors=4 searches=150 month=575/3000 cost=$0.2869`). Bez 096 by do AI išlo 108 akcií namiesto 58.

### Príklady prebratia
- Lucerna Music Bar, „Pop 80s & 90s video party DJ Jirka Neumann“: zdroj 2027-01-08 (22:00, 200 Kč) → 6 repríz (2027-01-15, 01-16, 01-22, …), čas 22:00 vlastný zo zdroja, cena `null` (neprevzatá).
- Archa+, „DEKKADANCERS: STUDIO 54“: zdroj 2026-12-12 19:30 → 4 reprízy 2027-05-31, 06-01, 06-02, … s vlastným časom 19:00.
- (Jazz Republic „THE KEYBOARD COMBO“ 2027-01-17 → 5 repríz vo februári, cena „vstup volný“ zo zdroja podniku.)

### Overenie proti webu
Neoverované na webe podnikov – úloha mení len výber AI požiadaviek, nie zber dát; hodnoty v príkladoch sú zo `site/events.json`.

### Otvorené
- Divadlá (097) zatiaľ nie sú v dátach; pravidlá prípon treba po 097 prekontrolovať na reálnych názvoch (napr. ak La Fabrika naozaj dáva „| PREMIÉRA“ v názve).
- 4 chyby AI v behu (errors=4) – nesúvisia s 096, akcie idú v ďalšom behu.
