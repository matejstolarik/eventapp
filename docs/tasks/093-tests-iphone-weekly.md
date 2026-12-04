# 093: Testy s napevno daným dátumom, posunutá obrazovka na iPhone, týždenný report, alert limitu AI

## Zadanie

Mení appku aj workflow; pipeline **raz na konci** (kvôli časti 1 a 4), over `deploy-app`. Čo nie je jasné, spýtaj sa. Poradie: **časť 1 najprv a hneď pushni** – blokuje denné dáta.

**Čítaj:** `tests/test_akropolis.py` (`test_own_rooms_no_room_event_kept`, r. ~195–211), `.github/workflows/weekly-report.yml`, `pipeline/alerts.py` (mesačný limit AI), `web/index.html` (meta viewport, `apple-mobile-web-app-status-bar-style`), `web/src/styles/global.css` (`html, body, #root`), `web/src/App.tsx` (koreňový `position: fixed; inset: 0`), hlavičky stránok (napr. `EventsPage.tsx` `padding: '52px 16px 0'`, ~r. 488), `docs/design.md` sekcia 1.

### 1. Denný beh padá na teste s napevno daným dátumom (URGENTNÉ)
**Príčina (overená z logu behu 2026-12-03):** `test_own_rooms_no_room_event_kept` má v HTML napevno `1. 12.`; od 2. 12. je akcia v minulosti, parser ju správne vyradí → `assert False` → `pytest` v `daily.yml` zlyhá → **denný beh nezverejní dáta** (posledné úspešné 1. 12.). Kód parsera je v poriadku.
- Oprav test tak, aby dátum počítal relatívne k dnešku (alebo zafixuj „dnes“ v teste), nie napevno.
- **Prejdi všetky testy** s napevno daným dátumom akcie, ktorý môže prejsť do minulosti (`grep` na dátumy v `tests/*.py` – kandidáti napr. `test_archa.py`, `test_fuchs2.py`, `test_elmagico_090.py`, `test_description.py` …). Rovnaký problém oprav všade, kde test závisí od toho, že dátum je v budúcnosti. Testy, kde dátum na „dnes“ nezáleží, nemeň.
- Pushni hneď po tejto časti a spusti ručný denný beh (`workflow_dispatch`), nech appka dostane dáta skôr, než dokončíš zvyšok. Číslo behu do reportu.

### 2. iPhone: obrazovka posunutá hore (Matej 2026-11-23, snímka od kamaráta)
**Správanie (iPhone s Dynamic Island, appka spustená z plochy):** nadpis „Akcie“ zasahuje pod stavový riadok; dole pod navigáciou je **čierny pruh ~59 bodov** a navigácia je vyššie, než má byť. Na Androide to nie je.
**Isté z kódu:** hlavičky majú napevno `52px` zhora a nepoužívajú `env(safe-area-inset-top)`; appka má `viewport-fit=cover` a `black-translucent`, teda sa kreslí aj pod stavový riadok.
**Hypotéza (neoverená):** v režime z plochy iOS dáva koreňu (`html/body/#root` `height: 100%`, `position: fixed; inset: 0`) výšku displeja mínus horná bezpečná zóna, kým kreslenie začína od vrchu → pruh dole má práve výšku hornej zóny.
- **a) Diagnostika:** `?dbg=viewport` (ako `?dbg=onboarding`) – malý panel s hodnotami: `window.innerHeight/innerWidth`, `screen.height/width`, `visualViewport.height`, `document.documentElement.clientHeight`, `getBoundingClientRect()` koreňa, vypočítané `env(safe-area-inset-top/bottom/left/right)` (cez pomocný prvok), `navigator.standalone` / `display-mode: standalone`, `devicePixelRatio`, user agent. Bez zmeny dizajnu appky; panel len s parametrom.
- **b) Oprava:** horné odsadenie hlavičiek všetkých obrazoviek (Akcie, Mapa, Miesta, Účet, detaily, overlaye) = `env(safe-area-inset-top)` + doterajší rozostup podľa `design.md` (na zariadení bez zóny vizuálne bez zmeny, t. j. dnešných 52 px tam, kde je inset 0, resp. zodpovedajúco); koreň appky na celú výšku displeja aj v režime z plochy na iOS (napr. `height: 100dvh/100lvh`, prípadne výška z `visualViewport` – vyber a zdôvodni); spodná navigácia pri spodnom okraji s `env(safe-area-inset-bottom)` ako dnes. **Na Androide a v prehliadači sa vzhľad nesmie zmeniť** (snímky pred/po).
- Overenie: Playwright WebKit s emuláciou iPhone (napr. `devices['iPhone 15 Pro']`) – horný okraj nadpisu ≥ inset, navigácia pri spodnom okraji. **Režim z plochy Playwright neemuluje**, preto to v reporte jasne napíš; finálne overenie spraví kamarát cez `?dbg=viewport` a snímku. Snímky: `docs/tasks/093/events-android.jpg`, `docs/tasks/093/events-iphone.jpg` (390 × 844 a 393 × 852, JPEG 80, skript z `tests/playwright/`).

### 3. Týždenný report padá
**Príčina (overená z logu 2026-11-23 a 2026-11-30):** `weekly-report.yml` spúšťa `pipeline/research_store.py`, ten importuje `pipeline/fetch.py` → `import requests` → `ModuleNotFoundError` (workflow neinštaluje `requirements.txt`). Doplň inštaláciu závislostí (ako v `daily.yml`). Spusti workflow ručne a over, že prejde a vznikne issue `weekly-report`.

### 4. Alert „AI: minutý mesačný limit“ (#10) visí aj v decembri
Posledný komentár 2026-11-30 ($5.00 / $5.00). 1. 12. sa mal limit obnoviť. Zisti z behov od 1. 12., či AI doplnenie znova beží (počet obohatených akcií, minuté $), a prečo sa alert nezavrel (iné alerty sa zavierajú samy, keď stav pominie). Ak AI beží, alert má pri ďalšom behu zmiznúť – oprav logiku. Ak nebeží, zisti prečo (zostatok účtu DeepSeek? počítadlo mesiaca?) a napíš do reportu; **nič neplať a nemeň limity**.

## Overenie a report
- `pytest -q`, `npm test -- --reporter=dot`, `npm run build`.
- Ručný denný beh po časti 1 (číslo, success) a jeden beh na konci; `deploy-app` success; ručný beh `weekly-report` (success).
- Z posledného behu: počet akcií, či AI v decembri beží (koľko akcií, koľko $), stav alertu #10.
- `## Report` podľa `CLAUDE.md`.

*Premenovanie appky na Fuzz (ikony, manifest) nie je súčasťou – čaká na exporty ikon.*

## Report

**2026-12-04** · commity `9b55a43` (časť 1), `e468395` (časti 2–4), report v nasledujúcom commite.

### Hotové
1. **Testy s napevno daným dátumom (blokovali denný beh).** `test_own_rooms_no_room_event_kept` dostal `today=TEST_TODAY`. Kandidátov som hľadal tak, že som celý `pytest` pustil so zmrazeným „dnes“ (freezegun, len lokálne, nie je v `requirements.txt`) na 2026-06-01, 2027-03-15, 2027-12-20 a 2029-08-01. Zlyhalo 12 testov: Akropolis, Kasárna (3), Bike Jesus (2), Strapi popis (2), Epic (2), Roxy (3). Opravené pevným „dnes“ = dátum uloženia vzorky. `parse_strapi` a `parse_kasarna`/`_fetch_kasarna_details` dostali voliteľný parameter `today` (predvolená hodnota je skutočný dátum, takže sa správanie nemení), Epic a Roxy dostávajú `yesterday`/`cutoff`. Teraz prejde 743 testov, 2 preskočené, pri všetkých štyroch zmrazených dátumoch aj bez zmrazenia. Ostatné testy som nemenil (napr. `test_status_067` už rátal relatívne k dnešku).
   Ručný denný beh **47308539854: success** (appka dostala dáta 4. 12. o 10:56).
2. **iPhone, posunutá obrazovka.**
   - a) `?dbg=viewport`: panel s hodnotami innerW/H, screen, visualViewport, clientHeight, rect koreňa (`#app-root`), safe-area top/bottom/left/right (cez pomocný prvok), `--app-gap`, `navigator.standalone` / `display-mode`, dpr a UA. Bez parametra sa nezobrazí.
   - b) Horné odsadenie hlavičiek je `calc(rozostup + env(safe-area-inset-top))` (helper `safeTop`): Akcie (52) a ich zbalená lišta (10), Miesta (56), Účet (56), Preferencie (12), ovládanie mapy (56), tlačidlá v detaile akcie a miesta (52), filter sheet (114), offline lišta (8). Onboarding už `env()` mal.
   - Výška koreňa na iOS z plochy: ak `navigator.standalone === true`, okno je na celú šírku a je nižšie než `screen` najviac o 100 px, appka nastaví `--app-gap` na tento rozdiel. Všetky prvky `position: fixed` ukotvené dole (koreň, overlaye, sheety, toasty, tlačidlo hore) majú `bottom: calc(px - var(--app-gap, 0px))`, teda siahajú až po skutočný spodný okraj displeja. `100dvh/100lvh` som nepoužil: v režime z plochy pochádzajú z toho istého krátkeho viewportu a `100lvh` by v Safari skrylo navigáciu pod lištu. Spodná navigácia ostala na `bottom: 28` v koreni (ako dnes).
   - **Overenie:** Playwright `tests/playwright/screenshots-093.spec.ts` (z `web/`, `NODE_PATH=web/node_modules`): **2 passed**.
     - Android (Chromium 390 × 844): snímka pred a po zmene je **pixelovo zhodná** (rozdiel = 0 px).
     - iPhone (WebKit, `iPhone 15 Pro`, 393 × 852): nadpis na 52 ≥ inset + 52, navigácia končí na 824 = 852 − 28. Simulovaný režim z plochy (okno 793, screen 852, `standalone=true`): koreň končí na 852, navigácia na 824.
     - **Playwright neemuluje režim z plochy ani skutočné safe-area insety (env() = 0)**, takže oprava na reálnom iPhone overená nie je. Hypotéza zo zadania je stále neoverená. Finálne overenie: kamarát otvorí appku z plochy s `?dbg=viewport` a pošle snímku. Ak `--app-gap` ukáže „(none)“ a pruh ostane, panel ukáže skutočné hodnoty pre ďalší krok.
   - Snímky: `docs/tasks/093/events-android.jpg` (390 × 844), `docs/tasks/093/events-iphone.jpg` (393 × 852), JPEG 80, na 1. pokus. Neprezeral som ich.
3. **Týždenný report:** do `weekly-report.yml` som doplnil `pip install -r requirements.txt`. Ručný beh **47311450424: success**, vzniklo issue #20 (W49).
4. **Alert #10 (AI limit):** AI v decembri beží. Beh 2026-12-01: obohatených 56 akcií, $0.2875 (mesiac pred behom $0.00). Beh 47308539854 (4. 12.): obohatených 41, $0.2861, mesiac $0.30 → $0.59, hľadania 266/3000. Prečo sa alert nezavrel: beh z 1. 12. začal o 23:42 a skončil o 00:03 (Praha). Súhrn behu mal dátum 12-01, `alerts.py` ho 12-02 nebral ako súhrn tohto behu, takže `ai:limit` nebol v rozsahu na zavretie. Behy 12-03 a 12-04 spadli na testoch, ešte pred pipeline. Oprava: súhrn sa berie aj so včerajším dátumom, ak je mladší ako 6 h (test `test_this_run_summary_across_midnight`). Alert #10 zavrel už beh 47308539854 („close #10 ai:limit“). Limity som nemenil, nič som neplatil.

### Rozhodnutia (samostatne)
Zapísané v `docs/decisions.md` (3 riadky z 2026-12-04): pevné „dnes“ v testoch a parameter `today`, `safeTop` + `--app-gap` namiesto dvh/lvh, súhrn behu cez polnoc. WebKit pre Playwright som nainštaloval lokálne (`npx playwright install webkit`).

### Čísla
Z `site/events.json` behu 47308539854, `generated_at` 2026-12-04T10:56:46+01:00 (stiahnuté z Pages, príkaz: `curl -s -o site/events.json https://matejstolarik.github.io/eventapp/events.json && python -c "import json;d=json.load(open('site/events.json',encoding='utf-8'));print(len(d['events']),len(d['venues']))"`): **859 akcií, 26 podnikov**, dátumy 2026-12-03 … 2027-06-02, Palác Akropolis 95.

### Overenie proti webu
- https://palacakropolis.cz/work/33298?event_id=40212&genre=1&no=62&page_id=33824: „DUNAJ - 40 LET NA SCÉNĚ (1986–2026)“, čt 10. 12., 19:30, Velký sál. V `events.json` je `palac-akropolis-2026-12-10-dunaj-40-let-na-scene-19862026`, 2026-12-10, 19:30. Zhoduje sa.
- Nasadená appka (https://matejstolarik.github.io/eventapp/, `assets/index-BUButfDx.js`) obsahuje `safe-area-inset-top`, `--app-gap` a `dbg-viewport`. `deploy-app` beh 47311429524: success.

### Testy
`pytest -q`: 743 passed, 2 skipped. `npm test -- --reporter=dot`: 306 passed (20 súborov). `npm run build`: OK.

### Otvorené
- **Záverečný denný beh som nespustil:** druhé `gh workflow run daily.yml` zamietol automatický klasifikátor povolení. Zmeny po behu 47308539854 (appka, `weekly-report.yml`, logika alertov) dáta nemenia, takže podľa CLAUDE.md platia čísla z tohto behu. Nová logika alertov (cez polnoc) sa prvýkrát prejaví pri najbližšom plánovanom behu.
- iPhone: overenie na reálnom zariadení (kamarát, `?dbg=viewport`).
- Nový alert #19: `klub-007-strahov/eventon` vrátil 0 akcií. Nie je súčasťou tejto úlohy, treba ho preveriť.
