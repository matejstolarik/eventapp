# 102: iPhone z plochy – čierny pruh dole stále je, diagnostika priamo v appke

## Zadanie

Zadal: hlavný chat (Matej), 2026-12-14. **Len appka** (`web/`) – pipeline nespúšťaj, over `deploy-app`. Nespúšťať súbežne s dátovou úlohou (101) – nasadenie nesmie bežať počas denného behu ani hneď po ňom (098).

**Stav po 093 (snímky Mateja 2026-12-14, iPhone 15, appka z plochy, verzia po 093 – horný okraj už sedí):**
- **Hore je to opravené:** nadpis „Miesta“ aj ovládanie mapy sú pod stavovým riadkom (`safeTop` funguje).
- **Dole nie:** pod navigáciou ostáva tmavý pruh ~59 bodov (≈ výška hornej bezpečnej zóny) a **spodná navigácia je teraz orezaná** – vidno len hornú polovicu pilulky (ikony a texty „Miesta“, „Mapa“ odrezané). Rovnako na Miestach aj na Mape.
- Interpretácia (hypotéza, neoverená): okno/webview kreslí len do výšky `innerHeight` (≈ 852 − 59); `fixedBottom()` z 093 posunie koreň a navigáciu o `--app-gap` nižšie, za hranicu, kde sa už nekreslí → orezanie. Oprava 093 teda problém nevyriešila a navigáciu zhoršila.
- Diagnostika `?dbg=viewport` z 093 sa v režime z plochy nedá otvoriť (adresu nejde napísať, appka štartuje zo `start_url`), preto čísla z reálneho iPhonu stále nemáme.

**Čítaj:** `web/src/core/viewport.ts`, `web/src/components/DebugViewport.tsx`, `web/src/App.tsx` (riadky s `DEBUG_VIEWPORT`, `#app-root`, `fixedBottom`), `web/src/styles/global.css` (`html, body, #root`), `web/index.html` (meta viewport, `black-translucent`), `web/src/pages/MyAccountPage.tsx` (`FuzzerSignature`), report 093 (`docs/tasks/093-*.md`, časť 2).

### 1. Diagnostika otvoriteľná v appke z plochy
- **5× ťuknutie na podpis „fuzzer“ / verziu v Môj účet** (C2 z 095) zapne/vypne panel `DebugViewport`. Stav uložiť v `localStorage` (kľúč napr. `dbg-viewport`), aby panel ostal aj po reštarte a prepnutí obrazovky. Bežný používateľ to nenájde; žiadny iný vizuálny zásah.
- Panel doplniť (ak chýba): `innerWidth/innerHeight`, `screen.width/height`, `visualViewport.height` a `offsetTop`, `documentElement.clientHeight`, výška `html`, `body`, `#root`, `#app-root` (`getBoundingClientRect`), safe-area top/bottom (pomocný prvok), `--app-gap`, `navigator.standalone`, `display-mode`, `100vh` / `100dvh` / `100lvh` / `100svh` v px (pomocné prvky), verzia (dátum nasadenia), aktívny variant (bod 2). Panel malý, polopriehľadný, v strede obrazovky (nie dole, aby sa nezakrylo to, čo meriame), text sa dá odfotiť.

### 2. Prepínač variantov priamo v paneli (bez nového nasadenia)
Tlačidlá A / B / C v paneli prepnú variant okamžite (uložiť v `localStorage`, platí len kým je diagnostika zapnutá; bez diagnostiky vždy A):
- **A – dnešný stav** (093: `fixedBottom()` s `--app-gap`).
- **B – bez `--app-gap`, výšky z `100vh`:** `html, body, #root` a `#app-root` výška `100vh` (namiesto `100%`), `fixedBottom()` vracia `px` bez odpočtu.
- **C – výška zväčšená o hornú zónu:** `html, body, #root` `height: calc(100% + env(safe-area-inset-top))`, koreň `#app-root` `inset: 0` bez `--app-gap`, `fixedBottom()` bez odpočtu (komunitne uvádzaná náprava rovnakého príznaku v režime z plochy na iOS – neoverené).
- Pri každom variante sa panel prepočíta (hodnoty po zmene).
- V prehliadači (nie z plochy) a na Androide sa nič nemení, kým diagnostika nie je zapnutá.

### 3. Overenie
- `npm test` (`-q`/`--reporter=dot`), `npm run build`, `deploy-app` OK.
- Jednotkový test: 5 ťuknutí zapne panel, ďalších 5 vypne; variant bez diagnostiky = A.
- Playwright WebKit (`iPhone 15 Pro`) – len že panel ide otvoriť a prepnúť varianty; **režim z plochy Playwright neemuluje**, napíš to v reporte.
- Screenshoty netreba. Do reportu **návod pre Mateja** (3–4 kroky: aktualizovať appku, Môj účet, 5× ťuknúť na podpis, odfotiť panel pri A, B, C spolu s navigáciou dole).
- `docs/decisions.md`: riadok o skrytej diagnostike. Finálnu opravu podľa výsledkov zadá hlavný chat ako ďalšiu úlohu.

## Report

**2026-12-14**, commit `378a664` (kód), report v nasledujúcom commite. Hotovo. Len appka – pipeline sa nespúšťala, dátové čísla sa neuvádzajú. Denný beh v ten deň skončil o 20:58 UTC (úspešne), nasadenie bežalo ~1,8 h po ňom.

### Čo je hotové
1. **Diagnostika otvoriteľná z plochy:** 5 rýchlych ťuknutí (medzera medzi ťuknutiami ≤ 1,5 s) na podpis „fuzzer“ / verziu v Môj účet zapne panel, ďalších 5 ho vypne (`web/src/core/viewport.ts` `createTapCounter`, `onSignatureTap`; `web/src/components/Brand.tsx`). Stav v `localStorage` `dbg-viewport` – panel ostáva po reštarte aj pri prepínaní obrazoviek (renderuje sa v `#app-root`). Iný vizuálny zásah nie je. `?dbg=viewport` z 093 naďalej funguje (teraz diagnostiku zapne a uloží).
2. **Panel** (`web/src/components/DebugViewport.tsx`) – v strede obrazovky, polopriehľadný, okrem tlačidiel neprijíma dotyky. Riadky: variant, verzia (dátum nasadenia), `innerWidth×innerHeight`, `screen`, `visualViewport` výška / `offsetTop`, `documentElement.clientHeight`, rect `html`, `body`, `#root`, `#app-root`, `nav` (top / h / bottom), safe-area top/bottom, `--app-gap` (vypočítaná hodnota), `100vh / 100dvh / 100lvh / 100svh` v px (pomocný prvok; „–“ ak jednotka nie je podporovaná), `navigator.standalone` / `display-mode`, dpr, UA. Prepočet každú sekundu, pri resize a po prepnutí variantu.
3. **Varianty A / B / C** – tlačidlá v paneli, okamžite (`localStorage` `dbg-viewport-variant`, trieda `vp-b` / `vp-c` na `<html>`, pravidlá v `web/src/styles/global.css`):
   - A = stav 093 (`--app-gap` + `fixedBottom()`).
   - B = `--app-gap` sa nenastaví (→ `fixedBottom()` = `px`), `html, body, #root` `height: 100vh`, `#app-root` `height: 100vh; bottom: auto` (!important, prebije inline štýl).
   - C = `--app-gap` sa nenastaví, `html, body, #root` `height: calc(100% + env(safe-area-inset-top))`, `#app-root` ostáva `inset: 0`.
   - Bez zapnutej diagnostiky vždy A → v prehliadači a na Androide sa nič nemení.

### Rozhodnutia (samostatne)
- Varianty cez triedu na `<html>` + CSS namiesto úpravy všetkých inline štýlov: `fixedBottom()` sa nemení, pre B/C stačí nenastaviť `--app-gap`. Menej zásahov, ľahko sa po finálnej oprave odstráni.
- Okno pre 5 ťuknutí: medzera ≤ 1,5 s medzi ťuknutiami (pomalé ťukanie počítadlo vynuluje).
- Pridaný aj riadok `nav` (rect spodnej navigácie) – priamo ukáže, či je navigácia za hranicou `innerHeight`.
- Zapísané v `docs/decisions.md` (riadok 2026-12-14).

### Overenie
- `npm test -- --reporter=dot`: **21 súborov, 309 testov passed** (nové v `web/src/core/viewport.test.ts`: 5 ťuknutí zapne, ďalších 5 vypne, pomalé ťuknutia nie; variant bez diagnostiky = A, trieda `vp-c` zmizne).
- `npm run build`: OK.
- Playwright WebKit `iPhone 15 Pro` (`cd web; $env:NODE_PATH="D:\AI\eventapp\web\node_modules"; npx playwright test viewport-102 --reporter=list`, `tests/playwright/viewport-102.spec.ts`): **1 passed** – panel sa otvorí 5 ťuknutiami, A/B/C sa prepnú (trieda na `<html>`, text „variant: X“), po reload ostane zapnutý s variantom B, 5 ťuknutí ho vypne a trieda `vp-b` zmizne. **Režim z plochy (standalone) Playwright neemuluje** – v teste sú všetky tri varianty rovnaké (`#app-root` h 659, vh/dvh/lvh/svh 659), čo je očakávané; skutočný rozdiel ukáže len iPhone.
- `deploy-app`: https://github.com/matejstolarik/eventapp/actions/runs/49412378716 – success (sha `378a664`). Nasadený bundle na https://matejstolarik.github.io/eventapp/ obsahuje `dbg-viewport-variant` a `vp-c`.
- Screenshoty sa podľa zadania nerobili.

### Návod pre Mateja (iPhone, appka z plochy)
1. Otvor appku z plochy; ak sa ukáže výzva na aktualizáciu, potvrď ju (alebo appku zavri zo zoznamu aplikácií a otvor znova). V Môj účet má byť verzia „14. 12. 2026“.
2. Choď na **Môj účet**, zroluj úplne dole a **5× rýchlo ťukni na sivý podpis „fuzzer“ / verziu** → v strede sa objaví zelený panel s tlačidlami A B C.
3. Prepni na kartu **Miesta** (panel ostane), ťukni **A**, počkaj ~1 s a **odfoť celú obrazovku** (panel + navigácia dole). Potom to isté pre **B** a **C**. Ideálne aj na Mape.
4. Pošli 3 (až 6) fotiek. Diagnostiku vypneš znova 5 ťuknutiami na podpis (variant sa potom vráti na A).

### Otvorené
- Finálnu opravu zadá hlavný chat podľa čísel z iPhonu; potom panel/varianty odstrániť alebo ponechať len panel.
