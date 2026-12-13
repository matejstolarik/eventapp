# 095: Premenovanie appky na Fuzz a nové ikony

## Zadanie

> **Aktualizácia 2026-12-13 (Matej, pred spustením): meno appky je „Fuzzer“, nie „Fuzz“.** Všade v tejto úlohe, kde je „Fuzz“ ako meno appky (manifest `name`/`short_name`, `<title>`, `apple-mobile-web-app-title`, texty v UI), použi **„Fuzzer“**. Nápis v podpise Môj účet (2b, C2) je **„fuzzer“** malými. Ikona „zz“ sa nemení. Nové exporty sú v **`docs/design/brand/fuzzer/`** (`fuzzer-icons.zip`, 2026-12-13) – ber všetko odtiaľ, vrátane README; PNG a favicon sú bajtovo rovnaké ako vo `fuzz/`, SVG sú premenované (`fuzzer-icon.svg`, `fuzzer-icon-maskable.svg`). Starý priečinok `docs/design/brand/fuzz/` nechaj v repe ako archív. Názov súboru úlohy ostáva.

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
- Logo s nápisom (`fuzz-logo-lockup-*.svg`) do UI nepridávaj; logo v appke len podľa časti 2b.

### 2b. Logo v appke (Matej 2026-12-04 13:00, doplnené pred spustením 095; kresba v hlavnom chate, varianty A1 a C2)
- **Uvítanie onboardingu (A1):** nad nadpisom „Kam dnes večer?“ **len ikona** (`fuzz-icon.svg`, zaoblený štvorec, ~72 px), bez nápisu. **Nahrádza rad štyroch kruhov typov** (`TypeCircle` × 4 v `OnboardingPage.tsx`, krok `welcome`) – v kresbe ich Matej videl nahradené ikonou. Zvyšok obrazovky (nadpis, text, Začať, Preskočiť) bez zmeny.
- **Môj účet (C2):** na konci obrazovky, nad spodnou lištou, vycentrovaný **malý šedý podpis**: ikona ~16 px a nápis „fuzz“ ~12 px na výšku vedľa seba, **jednofarebne v `#8E8AA6`** (ikona: šedý štvorec `#8E8AA6` so znakom vo farbe pozadia `#111118`; nápis šedý), pod ním text verzie 11 px `#8E8AA6`. Šedú verziu vyrob zo SVG v `docs/design/brand/fuzz/` (zmena len farieb, tvar bez zmeny). Pri dlhom zozname „Idem“ je podpis na konci obsahu (scrolluje sa s ním), nie prilepený.
- **Text verzie:** „verzia“ + dátum nasadenia (`verzia 4. 12. 2026`; CZ „verze“, EN „version“, dátum v miestnom formáte jazyka), dosadený pri builde. *Návrh hlavného chatu – Matej obsah verzie zatiaľ výslovne nepotvrdil; ak povie inak, platí jeho znenie.*
- Zapíš do `docs/design.md` (sekcia Môj účet a 7c onboarding).

### 3. Docs
- `docs/design.md` sekcia 1: názov Fuzz, odkaz na `docs/design/brand/fuzz/`, farby ikony.
- Riadok do `docs/decisions.md` (2026-12-04, Matej).

## Overenie a report
- `npm test -- --reporter=dot`, `npm run build`; v zbuildovanom `manifest.webmanifest` over názvy a 4 ikony s purpose; v `dist/index.html` favicon a apple-touch-icon so správnou cestou (HTTP 200 po nasadení – over `curl` na nasadené URL nejde z cloudu hlavného chatu, preto uveď výsledok z behu `deploy-app` alebo z Playwright testu na nasadenej appke).
- Snímky `docs/tasks/095/home.jpg`, `docs/tasks/095/onboarding-welcome.jpg` (`?dbg=onboarding`), `docs/tasks/095/account.jpg` (390 × 844, JPEG 80).
- V reporte upozorni: **nainštalovaná PWA na telefóne si novú ikonu a názov nemusí načítať hneď** (Android ich obnovuje periodicky, iPhone často až po odstránení a novom pridaní na plochu) – Matej to povie kamarátom.
- `## Report` podľa `CLAUDE.md`.
