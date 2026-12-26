# 108: Ružová úvodná obrazovka, potvrdenie pri Preskočiť, čeština prvá, Môj účet bez prihlásenia

## Zadanie

Zadal: hlavný chat (Matej), 2026-12-26. **Len appka (`web/`)** – pipeline ani migrácie. Na konci jeden `deploy-app`; pred ním over, že nebeží denný beh ani iný deploy.

**Rozhodnutia Mateja (2026-12-26 00:39–00:48, `claude/decisions-log-9.md`):** úvodná obrazovka prihlásenia ružová s čiernym logom; pri Preskočiť potvrdzovací panel namiesto toastu (mení 7d.1). Všetko presne podľa **`docs/design.md` 7d.14**. **Doplnené pred spustením (Matej 00:55): 7d.15** – čeština vždy prvá vo výbere jazyka; Môj účet bez prihlásenia ako prázdny stav v strede.

**Nie je v tejto úlohe:** adresa `…supabase.co` v okne Google (Matej 00:48: nechať tak, kým nebude vlastná doména) – nič na prihlásení cez Google nemeň.

**Čítaj:** `docs/design.md` **7d.14, 7d.15**, prázdny stav filtra a Pre teba bez preferencií (080, `grep -n`), 7d.1 (vrátane variantu B a tabuľky textov), „Spoločné: potvrdzovací panel“, 7d.10 (toast); `docs/design/brand/fuzzer/README.md`; komponent úvodnej obrazovky a toast po Preskočiť (`grep -n` v `web/src`).

**Pracovný režim:** ak niečo od Mateja potrebuješ, napíš to naraz na začiatku; potom pracuj bez otázok. Zastav sa len pri „Stop a opýtaj sa“.

### 1. Zmeny
- Farby úvodnej obrazovky podľa tabuľky 7d.14, logo `fuzzer-mark-black.svg` (len znak, bez nápisu) (skopírovať do `web/` ako ostatné súbory značky).
- `theme-color` počas úvodnej obrazovky `#FF4D8D`, potom späť `#111118`; bez čierneho bliknutia po štarte (pozadie 099 je ružové).
- Potvrdzovací panel pri Preskočiť (variant B zo 7d.1), zrušiť toast po Preskočiť. Systémové Späť na úvodnej obrazovke tiež otvorí panel.
- Tlačidlo Google bez zmeny.
- 7d.15: poradie jazykov Čeština, Slovenčina, English všade (Nastavenia aj onboarding, ak tam výber je); Môj účet bez prihlásenia = prázdny stav v strede s tým istým komponentom ako ostatné prázdne stavy, karta zo 7d.5 preč.

### 2. Overenie
- `npm test -- --reporter=dot` (uprav testy, ktoré čakajú toast po Preskočiť).
- Screenshoty (Playwright, JPEG q80, 390 × 844, `docs/tasks/108/`, SK): `01-uvod.jpg`, `02-preskocit-panel.jpg`, `03-uvod-bez-google.jpg` (variant bez Google), `04-ucet-neprihlaseny.jpg`, `05-nastavenia.jpg`. Nič viac.
- `deploy-app` 1×, over nasadenú verziu.
- `docs/decisions.md`: riadok 2026-12-26 (7d.14, 7d.15).

**Stop a opýtaj sa**, ak niečo zo 7d.14 nejde (napr. čierne bliknutie sa nedá odstrániť) alebo by to zmenilo prihlásenie cez Google.

## Report
**2026-12-26** · commit `cbd7a2c` (appka, testy, screenshoty, `decisions.md`), report v nasledujúcom commite. **Hotovo.**

### Hotové
- **Úvodná obrazovka** podľa tabuľky 7d.14: ružová, čierny znak 80 px bez nápisu, farby textov, tlačidla e-mailu a chyby. Tlačidlo Google a kód prihlásenia cez Google bez zmeny.
- **Bez čierneho bliknutia:** krátky skript v `web/index.html` nastaví ružové pozadie a `theme-color` pred prvým vykreslením; ružové je aj načítavanie dát (krúžok je tam čierny). Po odchode sa vráti `#111118`. Na obrazovkách e-mailu, kódu a dokumentov je `theme-color` tmavý.
- **Preskočiť aj systémové Späť** otvoria panel „Pokračovať bez účtu?“ (SK/CS/EN zo 7d.1). Zatvorí ho ružové tlačidlo, ťuk mimo, potiahnutie dole a Späť. Toast po Preskočiť je preč.
- **Jazyky:** Čeština, Slovenčina, English. Výber je len v Nastaveniach, onboarding ho nemá.
- **Môj účet bez prihlásenia:** prázdny stav bez karty, stred bloku v 45 % medzi nadpisom a lištou.

### Rozhodnutia samostatne
- **Spoločný komponent `EmptyState`** je vyňatý z prázdneho stavu Akcií (veta v strede a tlačidlo bez karty). Karty filtra a Pre teba som nepoužil, lebo 7d.15 kartu nechce.
- **Tlačidlo „Prihlásiť sa“** má preto 44 px ako „Zrušiť filtre“ v Akciách, nie 36 px ako v karte filtra.
- **Ikona:** znak Fuzzer v `#F4F2FF` (ostatné prázdne stavy ikonu nemajú).
- **Znak sa kreslí priamo v kóde** (`FuzzerMark`, rovnaký tvar), aby sa dal prefarbiť a nedoskakoval. Súbor `fuzzer-mark-black.svg` je skopírovaný do `web/public/icons/` podľa zadania, appka ho zatiaľ nenačítava.
- **Otvorenie panela preruší čakanie na Google**, rovnako ako predtým Preskočiť. Po „Späť na prihlásenie“ treba na Google ťuknúť znova.

### Overenie
Úloha nemení `events.json`, pipeline som nespúšťal, dátové čísla sa neuvádzajú.
- `npm test -- --reporter=dot`: 328 passed (24 súborov). Žiadny z nich toast nečakal; upravené boli Playwright testy 105 a 107.
- `npx playwright test screens-108 screens-107 screens-105` (z `web/`, `NODE_PATH=web/node_modules`, podvrhnutý Supabase): 13 passed.
- `screens-108` overuje ružové pozadie a `theme-color` aj bez spusteného kódu appky a počas načítavania, všetky spôsoby zatvorenia panela, farbu chyby a polohu 45 % na 320 × 568, 390 × 844 a 430 × 932.
- Screenshoty `docs/tasks/108/01`–`05`. Neprezeral som ich.

### Nasadená verzia
Run https://github.com/matejstolarik/eventapp/actions/runs/51868772318 → success (jediný deploy, pred ním nič nebežalo). https://matejstolarik.github.io/eventapp/ má v `index.html` skript `welcome-pink` a načítava `assets/index-BYiU-o06.js`, v ktorom je text „Pokračovať bez účtu?“ a starý toast už nie. `events.json` HTTP 200.

### Neoverené
- Skutočný iPhone a Android: plynulosť prechodu zo štartovej obrazovky, farba ikon stavového riadku a systémové Späť hneď po otvorení (Chrome na Androide môže pred prvým ťuknutím appku rovno zavrieť).
- Prihlásenie so skutočným Google účtom.
