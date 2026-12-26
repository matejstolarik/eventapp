# 113: Bezpečnostné opravy – appka, závislosti, workflow (z auditu 109)

## Zadanie

Zadal: hlavný chat (Matej), 2026-12-26. Podklad: **`docs/tasks/109-security-audit.md` (`## Report`)**. **Spusti až po dokončení 112** (dve nasadenia sa nesmú prekrývať).

**Mení:** appku (`web/`), závislosti, GitHub Actions workflow a pipeline (len kontrolu URL a pripnutie balíkov). Pipeline spusti **raz na konci** (mení sa `daily.yml` a `requirements.txt`); pred ním over, že nebeží iný beh ani deploy.

**Pracovný režim:** ak niečo od Mateja potrebuješ, napíš to naraz na začiatku; potom pracuj bez otázok. Zastav sa len pri „Stop a opýtaj sa“.

**Čítaj:** report 109 (S3, S6, N2, N3, N4, N6, N7, N13, I2); `web/index.html`, `web/src/map/mapStyle.ts`, `web/src/pages/MapPage.tsx`, `web/src/core/account.ts` (`CODE_VALID_MS`), `web/src/core/calendar.ts`, `web/src/pages/EventPage.tsx`, `pipeline/normalize.py`, `.github/workflows/`, `requirements.txt`, `web/package.json`; `docs/design.md` 7d.3 (texty o platnosti kódu).

### 1. Prihlásenie (S3)
- Platnosť kódu 10 minút: `CODE_VALID_MS` a všetky texty/rozlíšenie „kód vypršal“ (7d.3) zosúladiť s nastavením 600 s, ktoré Matej spraví v Supabase (112). V `docs/design.md` 7d.3 oprav „predvolene 60 min“ na 10 min (len tento údaj).

### 2. Súkromie v appke (S6)
- **Písma** (Bricolage Grotesque, Outfit, Google Sans z 7d) uložiť do appky (`web/public/fonts`, licencie OFL/Apache priložiť), Google Fonts z `index.html` odstrániť. Vzhľad sa nesmie zmeniť (over snímkou).
- **Obrázky akcií:** kde existuje naša kópia/náhľad (Pages), appka nesmie načítať originál z cudzieho servera; zisti, kedy dnes načítava cudzí server (`image_url`), a navrhni/urob najmenšiu zmenu. Obrázky tretích strán **necommitovať do repa** (pravidlo 064) – len to, čo už pipeline publikuje na Pages. Ak by to vyžadovalo zmenu dátového modelu, **stop a opýtaj sa**.
- Mapa (OpenFreeMap) ostáva; v reporte zoznam všetkých cudzích serverov, ktoré telefón po zmene ešte kontaktuje (pre Zásady).

### 3. CSP a odkazy (N3, N7)
- `<meta http-equiv="Content-Security-Policy">`: `script-src` len vlastné + hash vloženého skriptu (`welcome-pink`); `connect-src` Supabase, Pages (`events.json`), mapa, Cloudflare Turnstile (ak ho 112 zapla), Google prihlásenie podľa potreby; `img-src` podľa výsledku časti 2; `frame-src` len to, čo treba (Turnstile, Google). Over, že prihlásenie kódom aj Google, mapa, obrázky, `.ics` a zdieľanie fungujú (Playwright) a v konzole nie sú CSP chyby.
- Jedna kontrola „odkaz začína `https://` alebo `http://`“ v `pipeline/normalize.py` (všetky URL polia, aj `html_akropolis.py`, `api.py`) a v appke pred otvorením odkazu. `.ics`: ošetriť zvláštne znaky (RFC 5545: `\`, `;`, `,`, nové riadky) a dlhé riadky.

### 4. Závislosti (N2, N13)
- `maplibre-gl` na 5.x (≥ 5.24.1); mapa musí vyzerať a fungovať rovnako (piny, žiara, kolízie, karta) – over Playwright snímkou mapy a testami. Ak 5.x mení správanie, ktoré sa nedá jednoducho zachovať, **stop a opýtaj sa**.
- `vite`, `vitest` a ďalšie vývojové nástroje s kritickými/vysokými hláseniami na opravené verzie. `npm audit --omit=dev` = 0 vysokých/kritických; celkový `npm audit` v reporte.

### 5. GitHub Actions a pipeline (N6)
- Akcie pripnúť na commit hash (s komentárom verzie).
- `requirements.txt`: presné verzie (a hashe, ak to `pip` v našom workflow zvládne bez komplikácií).
- Nasadenie Pages do **samostatného jobu**, aby job s pipeline a kľúčmi AI nemal `pages: write` ani `id-token: write`.
- Denný beh raz na konci: musí prejsť a `events.json` sa nesmie zmeniť inak ako bežným denným vývojom (porovnaj počty s predošlým behom).

### 6. Overenie a report
- `npm test -- --reporter=dot`, Playwright testy prihlásenia, mapy a Nastavení.
- Screenshoty (JPEG q80, 390 × 844, `docs/tasks/113/`, SK): `01-mapa.jpg`, `02-akcie.jpg`, `03-uvod.jpg` (písma). Nič viac.
- `deploy-app`/denný beh podľa časti 5, over nasadenú verziu.
- `docs/decisions.md` riadok. Report: pre každé ID – opravené / nie, dôkaz. **Zoznam pre hlavný chat do Zásad** (cudzie servery po zmene, písma lokálne). Texty Zásad nemeň.

**Stop a opýtaj sa**, ak: zmena mení vzhľad alebo správanie appky; treba nový secret alebo platenú službu; CSP by vyžadovala `unsafe-inline` / `unsafe-eval` pre skripty.
