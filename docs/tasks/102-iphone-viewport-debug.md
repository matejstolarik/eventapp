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
