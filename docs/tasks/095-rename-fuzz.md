# 095: Premenovanie appky na Fuzz a nové ikony

## Zadanie

Zadal: hlavný chat (Matej), 2026-12-04. **Len appka** (`web/`) – pipeline nespúšťaj, over `deploy-app`. Spustiť **po 093** (094 je len prieskum a môže ísť pred alebo po).

**Rozhodnutie (log `claude/decisions-log-7.md` 2026-12-03 a 2026-12-04):** pracovný názov appky **Fuzz**; v PWA a na ploche „Fuzz“. Finálna ikona „zz“ (dve „z“ spojené do blesku, `#0B0A0F` na `#FF4D8D`).

**Čítaj:** `docs/design/brand/fuzz/README.md` (zoznam súborov, výrez manifestu a `<head>` od Mateja), `web/vite.config.*` (manifest, `includeAssets`), `web/index.html`, `web/public/icons/`, texty s „EventApp“ (`grep -rn "EventApp" web/src web/index.html web/public`).

### 1. Ikony
- Zdroj: `docs/design/brand/fuzz/` (Matej, vlastný návrh – smie byť v repe). Prenes do `web/public/icons/` (alebo kam ukazuje build) a nahraď staré ikony; staré súbory `git rm`.
- Manifest: **oddelené** ikony `purpose: "any"` (`icon-192.png`, `icon-512.png`) a `purpose: "maskable"` (`icon-maskable-192.png`, `icon-maskable-512.png`) – dnešné `"any maskable"` na jednom súbore zruš. SVG ikonu (`fuzz-icon.svg`) môžeš ponechať ako `sizes: "any"`, ak to dnes appka robí.
- `<head>`: `favicon.ico` (16/32/48), `favicon.svg`, `apple-touch-icon.png` (180 px) podľa README; cesty prispôsob `base` appky (`/eventapp/`), nie koreňu domény.
- `theme_color` / `background_color` **ostávajú `#111118`** (pozadie appky podľa `design.md`); README navrhuje `#0B0A0F` – nemeň bez rozhodnutia Mateja, len to uveď v reporte.

### 2. Názov
- Manifest `name` a `short_name`: **„Fuzz“**; `<title>` a `apple-mobile-web-app-title`: „Fuzz“.
- Viditeľné texty v appke, kde sa spomína „EventApp“, zmeň na „Fuzz“ (všetky jazyky). Zoznam zmenených miest daj do reportu.
- **Nemeniť:** URL appky a cesta na GitHub Pages (`/eventapp/`), názov repa, kľúče `localStorage` / IndexedDB, interné identifikátory v kóde, User-Agent pipeline. Zmena kľúčov by kamarátom vymazala obľúbené a preferencie.
- Logo s nápisom (`fuzz-logo-lockup-*.svg`) **nikam do UI nepridávaj** – v `design.md` nie je miesto; prípadné použitie (napr. uvítacia obrazovka onboardingu) rozhodne Matej neskôr. Súbory ostanú v `docs/design/brand/fuzz/`.

### 3. Docs
- `docs/design.md` sekcia 1: názov Fuzz, odkaz na `docs/design/brand/fuzz/`, farby ikony.
- Riadok do `docs/decisions.md` (2026-12-04, Matej).

## Overenie a report
- `npm test -- --reporter=dot`, `npm run build`; v zbuildovanom `manifest.webmanifest` over názvy a 4 ikony s purpose; v `dist/index.html` favicon a apple-touch-icon so správnou cestou (HTTP 200 po nasadení – over `curl` na nasadené URL nejde z cloudu hlavného chatu, preto uveď výsledok z behu `deploy-app` alebo z Playwright testu na nasadenej appke).
- Snímka `docs/tasks/095/home.jpg` (390 × 844, JPEG 80) – len na kontrolu, že sa nič nerozbilo.
- V reporte upozorni: **nainštalovaná PWA na telefóne si novú ikonu a názov nemusí načítať hneď** (Android ich obnovuje periodicky, iPhone často až po odstránení a novom pridaní na plochu) – Matej to povie kamarátom.
- `## Report` podľa `CLAUDE.md`.
