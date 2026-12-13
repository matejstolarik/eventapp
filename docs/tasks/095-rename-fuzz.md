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

## Report

**Dátum:** 2026-12-13. **Commity:** `d2c4b06` (práca), report v nasledujúcom commite. **Stav:** hotové.

### Čo je hotové
- **Ikony** z `docs/design/brand/fuzzer/` (PNG/favicon bajtovo rovnaké ako `fuzz/`, overené `cmp`) prenesené do `web/public/icons/`: `icon-192.png`, `icon-512.png` (prepísané), nové `icon-maskable-192/512.png`, `apple-touch-icon.png`, `favicon.ico`, `favicon.svg`, `fuzzer-icon.svg`. Starý `icons/icon.svg` → `git rm`. `docs/design/brand/fuzz/` ostáva ako archív.
- **Manifest** (`web/vite.config.ts`): `name`/`short_name` „Fuzzer“; ikony `icon-192/512` purpose `any`, `icon-maskable-192/512` purpose `maskable`, `fuzzer-icon.svg` `sizes: any` purpose `any` (dnešné „any maskable“ zrušené); `includeAssets` doplnené o `icons/*.ico`.
- **`<head>`** (`web/index.html`): `favicon.ico` (sizes any), `favicon.svg`, `apple-touch-icon.png` s cestou `/eventapp/icons/…`; `<title>` a `apple-mobile-web-app-title` „Fuzzer“.
- **Zmenené miesta s „EventApp“:** `web/index.html` (`<title>EventApp Praha</title>`, `apple-mobile-web-app-title`), `web/vite.config.ts` (manifest `name` „EventApp Praha“, `short_name` „EventApp“). Vo viditeľných textoch appky (`web/src/i18n/*`, komponenty) „EventApp“ nebol nikde.
- **Logo v appke** (nový `web/src/components/Brand.tsx`, tvary skopírované zo SVG v `brand/fuzzer/`, menia sa len farby):
  - Onboarding, uvítanie (A1): ikona 72 px namiesto štyroch kruhov typov (`OnboardingPage.tsx`).
  - Môj účet (C2): na konci obsahu (scrolluje sa) šedý podpis – ikona 16 px (`#8E8AA6`, znak `#111118`) + nápis „fuzzer“ 12 px `#8E8AA6`, pod ním 11 px „verzia 13. 12. 2026“ / „verze …“ / „version Dec 13, 2026“.
  - Dátum verzie = dátum buildu v Prahe (`__BUILD_DATE__` cez `define` vo `vite.config.ts`).
- **Docs:** `docs/design.md` sekcia 1 (nový odsek „Názov a logo“ vrátane podpisu v Môj účet) a blok zmeny v 7c; riadok v `docs/decisions.md` (2026-12-04).
- Nový test `web/src/components/Brand.test.ts` (formát dátumu verzie), skript snímok `tests/playwright/screenshots-095.spec.ts`.

### Rozhodnuté samostatne
- **Nemenené:** URL `/eventapp/`, repo, kľúče `localStorage`, `PRODID:-//EventApp//Praha//EN` v exporte `.ics` (`web/src/core/calendar.ts`) – interný identifikátor, používateľ ho nevidí; manifest `description` (neobsahuje názov).
- Ikony ostali v `web/public/icons/` (aj favicony), nie v koreni – jedno miesto, cesty s `base` `/eventapp/`.
- Logo sa kreslí ako inline SVG (bez sťahovania súboru, funguje offline bez preblikávania). Nápis „fuzzer“ = krivky z `fuzzer-logo-lockup-white.svg`, výška celého nápisu 12 px, medzera ikona–nápis 5 px (pomer z lockupu ≈ 4 px).
- Formát dátumu verzie v EN „Dec 13, 2026“ (zadanie: „miestny formát jazyka“); SK/CZ `13. 12. 2026` ako zvyšok appky.
- **`theme_color` / `background_color` ostávajú `#111118`.** README v `brand/fuzzer/` navrhuje `#0B0A0F` – nezmenené, rozhodnutie je na Matejovi.

### Overenie
- `npm test -- --reporter=dot`: 21 súborov, **307 testov prešlo**. `npm run build` OK.
- `dist/manifest.webmanifest`: `name`/`short_name` „Fuzzer“, 4 PNG ikony s `any`/`any`/`maskable`/`maskable` + SVG. `dist/index.html`: favicon.ico, favicon.svg, apple-touch-icon s `/eventapp/icons/…`.
- **`deploy-app`** beh 49154219952: success (2026-12-13 19:53 UTC). Nasadená appka (`curl -s -o /dev/null -w '%{http_code}'`): `https://matejstolarik.github.io/eventapp/` 200, `manifest.webmanifest` 200, `icons/favicon.ico`, `favicon.svg`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`, `icon-maskable-192.png`, `icon-maskable-512.png`, `fuzzer-icon.svg` – všetky **200**. Nasadený manifest: `"name":"Fuzzer"`, `"short_name":"Fuzzer"`, purpose any, any, maskable, maskable, any; `<title>Fuzzer</title>`, `apple-mobile-web-app-title` „Fuzzer“.
- Snímky (Playwright, `cd web; $env:NODE_PATH="D:\AI\eventapp\web\node_modules"; npx playwright test screenshots-095 --reporter=dot`; lokálny dev server, dáta z Pages): `docs/tasks/095/home.jpg`, `onboarding-welcome.jpg`, `account.jpg` (390 × 844, JPEG 80). Test overuje `<title>` „Fuzzer“ a text verzie v podpise.
- Pipeline sa nespúšťala (úloha mení len `web/`), dátové čísla sa preto neuvádzajú.

### Upozornenie pre kamarátov
Nainštalovaná PWA na telefóne si novú ikonu a názov **nemusí načítať hneď**: Android ich obnovuje periodicky (môže trvať dni), na iPhone sa často zmenia až po odstránení appky z plochy a novom pridaní („Pridať na plochu“). Obľúbené a preferencie zostávajú (kľúče sa nemenili).

### Otvorené
- `theme_color` / `background_color` `#0B0A0F` podľa README – čaká na rozhodnutie Mateja.
- Obsah textu verzie (dátum nasadenia) Matej výslovne nepotvrdil (návrh hlavného chatu).
