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
