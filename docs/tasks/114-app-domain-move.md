# 114: Appka na app.fuzzer.cz, oznámenie o presťahovaní, tlačidlo Google priamo od Google

## Zadanie

Zadal: hlavný chat (Matej), 2026-12-26. Doména `fuzzer.cz` je kúpená (Wedos) a **overená v GitHube** (TXT, 2026-12-26). Rozhodnutie: `fuzzer.cz` = predstavovacia stránka (úloha 115), **`app.fuzzer.cz` = appka** (`claude/decisions-log-9.md` 2026-12-26). **113 Matej odložil na neskôr** – nerob jej časti, ak to nie je nutné pre presun (ak áno, napíš do reportu).

**Mení:** appku, workflow, pipeline (len adresy), Edge Function (CORS). Pipeline spusti **raz na konci** (menia sa adresy v `daily.yml` / pipeline); nasadenia a denný beh sa nesmú prekrývať (098).

**Pracovný režim:** na začiatku naraz napíš Matejovi, čo potrebuješ (nižšie „Od Mateja“), v poradí, v akom to treba, a počkaj. Potom pracuj bez otázok. Zastav sa len pri „Stop a opýtaj sa“. ~~Úloha má dve nasadenia (krok 1 a krok 2) – medzi nimi čakaj na Matejov pokyn.~~ Krok 1 zrušený (nižšie) – jedno nasadenie.

**Čítaj:** `grep -rn "matejstolarik.github.io" -- . ':!node_modules'` (workflow, pipeline, testy, `supabase/functions/delete-account`, dokumentácia); `web/vite.config.ts` (`base`, manifest), service worker, komponent karty „Je dostupná nová verzia“ (vzhľad pre oznámenie); `web/src/core/auth.ts` (Google prihlásenie dnes cez presmerovanie Supabase); `docs/design.md` 7d (tlačidlo Google, stavy); report 112 (CORS, Redirect URL); `CLAUDE.md`; `claude`-rozhodnutie o adresách je v tomto zadaní.

### Od Mateja (presné kroky, v poradí)
1. **Wedos DNS:** CNAME `app` → `matejstolarik.github.io.` (presne podľa dokumentácie GitHub Pages pre vlastnú poddoménu). Predvolené záznamy koreňa a `*` zatiaľ nechať – rieši 115 (ak `*` prekáža, povedz).
2. **GitHub, repo `eventapp` → Settings → Pages → Custom domain:** `app.fuzzer.cz`, po vydaní certifikátu **Enforce HTTPS**. (V správnom momente – viď krok 2.)
3. **Supabase → Authentication → URL Configuration:** Site URL `https://app.fuzzer.cz/`, do Redirect URLs **pridať** `https://app.fuzzer.cz/` (presne ako to navrhol report 112, bez `/**`, ak to tak je), starú adresu **zatiaľ nechať** (do odstránenia po prechode).
4. **Google Cloud → Google Auth Platform → Clients → Fuzzer web:** Authorized JavaScript origins pridať `https://app.fuzzer.cz` (staré nechať zatiaľ).
5. Čokoľvek ďalšie, čo zistíš (napr. nastavenie pre Google tlačidlo v Supabase).

### Krok 1: oznámenie o presťahovaní – ZRUŠENÉ – NEROBIŤ
**Matej 2026-12-26 17:38:** appku zatiaľ reálne skoro nikto nepoužíva, presun ide hneď, bez oznámenia a bez čakania. Rob rovno krok 2 a 3. Úloha má teda **jedno nasadenie**. Pôvodný text kroku 1 nižšie ostáva len pre záznam.

~~Oznámenie o presťahovaní (nasadiť ešte na starej adrese)~~
Cieľ: kamaráti sa o novej adrese dozvedia v appke, Matej nemusí písať každému.
- V appke, keď beží na **`matejstolarik.github.io`** a **nová adresa už odpovedá** (napr. `fetch('https://app.fuzzer.cz/version.json')` alebo iný súbor, ktorý tam nasadenie publikuje – vyber spoľahlivý spôsob, bez CORS problémov), ukáž oznámenie. Kým nová adresa nebeží, nič.
- Vzhľad: karta v štýle „Je dostupná nová verzia“ (rovnaký komponent/rozmery), **neodstrániteľná krížikom natrvalo** – po zatvorení sa ukáže pri ďalšom otvorení appky. Tlačidlo otvorí `https://app.fuzzer.cz` v prehliadači (nie v okne appky z plochy, ak sa to dá).
- Texty (návrh hlavného chatu, Matej ich môže zmeniť):
  | | CS | SK | EN |
  |---|---|---|---|
  | Nadpis | Fuzzer se přestěhoval | Fuzzer sa presťahoval | Fuzzer has moved |
  | Text | Nová adresa je app.fuzzer.cz. Otevři ji a přidej si Fuzzer na plochu znovu. Po přihlášení tam najdeš všechno. | Nová adresa je app.fuzzer.cz. Otvor ju a pridaj si Fuzzer na plochu znova. Po prihlásení tam nájdeš všetko. | The new address is app.fuzzer.cz. Open it and add Fuzzer to your home screen again. Log in and everything will be there. |
  | Tlačidlo | Otevřít app.fuzzer.cz | Otvoriť app.fuzzer.cz | Open app.fuzzer.cz |
- **Prečo krok 1 ide prvý:** stará appka z plochy beží z vyrovnávacej pamäte service workera; po presune ju už nemusí vedieť aktualizovať (presmerovanie na inú doménu). Oznámenie preto musí byť v appke **skôr**, než sa adresa prepne. Nasaď krok 1 a **počkaj na Matejov pokyn** (Matej dá kamarátom čas appku otvoriť, aby dostali novú verziu – aspoň 1–2 dni).
- Over v teste: na starej adrese bez odpovede novej nič, s odpoveďou oznámenie.

### Krok 2: presun
- `base` a manifest (`start_url`, `scope`, `id`) na koreň `https://app.fuzzer.cz/`; nové `id` manifestu, ak treba – zdôvodni.
- Všetky výskyty starej adresy v appke, workflow (`deploy-app.yml`, `daily.yml`, `weekly-report.yml`), pipeline (čítanie z Pages, súhrny, alerty), testoch a dokumentácii (`CLAUDE.md`, `docs/`) na `https://app.fuzzer.cz/`.
- `delete-account` CORS: pridať `https://app.fuzzer.cz` (stará adresa ostáva do odstránenia).
- Over, že `https://matejstolarik.github.io/eventapp/` po nastavení vlastnej domény presmeruje na `https://app.fuzzer.cz/` (GitHub to robí sám – over `curl -I`), vrátane hlbokých odkazov na akcie a podniky.
- **Údaje v telefóne sa na novú adresu neprenesú** (iný pôvod). Prihlásení dostanú všetko späť synchronizáciou – over; neprihlásení prídu o lokálne srdiečka (známe, Matej informovaný).
- Denný beh raz na konci: `events.json` na novej adrese, náhľady obrázkov fungujú (098: žiadne 0 B).

### Krok 3: tlačidlo Google priamo od Google
Cieľ: okno Google prestane ukazovať `iybbqtogzqgvcdzbvqit.supabase.co` (Matej: „vyzerá ako podvod“).
- Prihlásenie cez **Google Identity Services** (tlačidlo „Sign in with Google“) + `supabase.auth.signInWithIdToken` s nonce, podľa oficiálnej dokumentácie Supabase a Google. Prihlásenie e-mailom bez zmeny.
- Tlačidlo kreslí Google – nastav ho čo najbližšie k 7d (tmavé, pilulka, „Pokračovať cez Google“ / continue_with, lokalizácia CS/SK/EN, šírka). Rozdiely oproti 7d vypíš v reporte so snímkou; **nekresli vlastné tlačidlo, ktoré by obchádzalo pravidlá Google**.
- Over, čo okno Google teraz ukazuje (snímka alebo popis): očakávame `app.fuzzer.cz` namiesto `supabase.co`. Ak nie, napíš, čo ukazuje a prečo.
- **iPhone z plochy:** ak GIS v appke z plochy na iPhone nefunguje (vyskakovacie okno), navrhni náhradu (napr. presmerovanie), urob ju len ak je jednoduchá a bezpečná, a zapíš, čo treba otestovať na kamarátovom iPhone. Variant „bez Google“ (7d) ostáva ako záloha.
- Pravidlá 7d.4 (návrat na to isté miesto, dokončenie akcie) musia platiť aj s novým tlačidlom.

### Overenie a report
- `npm test -- --reporter=dot`; Playwright: prihlásenie kódom, appka na novej adrese; snímka `docs/tasks/114/02-uvod-google.jpg` (JPEG q80, 390 × 844). Nič viac.
- `curl -I` dôkazy: `https://app.fuzzer.cz/` 200 cez HTTPS, stará adresa 301 na novú, `events.json` 200.
- Report: čo musí Matej po prechode ešte spraviť (odstrániť staré adresy zo Supabase, Google a CORS – navrhni termín, napr. o 2 týždne; zapíš do `docs/status.md`), čo otestovať na Androide a iPhone, a **postup na overenie značky v Google** (pole po poli: názov Fuzzer, logo áno/nie, domovská stránka `https://fuzzer.cz/`, Zásady `https://fuzzer.cz/soukromi/`, Podmienky `https://fuzzer.cz/podminky/`, autorizovaná doména `fuzzer.cz`, overenie v Search Console) – odoslať až po 115.
- `docs/decisions.md` riadok (adresy, GIS, oznámenie).

**Stop a opýtaj sa**, ak: presun by vymazal účty alebo údaje na serveri; treba nový secret alebo platenú službu; GIS nejde bez zmeny dátového modelu alebo bez vlastného servera.
