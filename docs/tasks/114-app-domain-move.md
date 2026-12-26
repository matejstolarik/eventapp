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


## Report

**2026-12-26** · hotové. Commit práce: `20b980b`. Neoverené ostáva skutočné prihlásenie účtom Google a telefóny (nižšie).

### Čo je hotové
- Appka beží na `https://app.fuzzer.cz/`, HTTPS je vynútené. `base`, `start_url`, `scope` a `id` manifestu sú `/`. Workflow, pipeline, testy a platné časti dokumentácie majú novú adresu; staré reporty a riadky rozhodnutí sa neprepisovali.
- `delete-account` je nasadená s novou adresou v CORS, stará ostáva do upratania.
- Tlačidlo Google kreslí Google (`web/src/core/googleButton.ts`), prihlásenie ide cez `signInWithIdToken` s nonce. Účty sú tie isté, lebo klient Google je ten istý. Meno a fotka sa po prihlásení mažú ako predtým.
- Doménu, HTTPS a nasadenie funkcie spravil Claude po Matejovom súhlase („Áno, nasaď a prepni“).

### Dôkazy
| Čo | Výsledok |
|---|---|
| `curl -I https://app.fuzzer.cz/` a `/events.json` | 200, 200 |
| `curl -I https://matejstolarik.github.io/eventapp/` a `/events.json` | 301 na `https://app.fuzzer.cz/` a `/events.json` |
| `http://app.fuzzer.cz/` | 301 na HTTPS |
| staré `…/eventapp/#/akcia/cross-club-2026-12-27-sundej-se-sunday` a `#/miesto/roxy` v prehliadači | otvorí sa tá istá akcia / podnik na novej adrese |
| CORS `delete-account` (preflight) | nová a stará adresa povolené, `evil.example` bez hlavičky |
| Supabase `/callback` so zrušeným prihlásením | vráti na `https://app.fuzzer.cz/`; cudzia adresa sa nepoužije (Site URL je nastavená) |
| okno Google na živej appke | „Sign in to continue to **fuzzer.cz**“, bez `supabase.co` (na localhoste „Fuzzer“) |

Okno teda ukazuje `fuzzer.cz`, nie `app.fuzzer.cz`. Názov „Fuzzer“ by mal na živej adrese pribudnúť po overení značky.

### Testy
- `python -m pytest`: 783 passed, 2 skipped. `npm test -- --reporter=dot`: 331 passed.
- Playwright na živej adrese (`APP_URL=https://app.fuzzer.cz/`, `google-114` + `screens-105`): 10 passed. Prihlásenie kódom, prihlásenie tokenom Google, návrat na to isté miesto a dokončenie srdiečka, odmietnutý token, náhrada s presmerovaním. **Server Supabase je v nich nahradený falošným**, okno Google je skutočné.
- Obnova údajov po prihlásení na novej adrese je overená len s falošným serverom; synchronizácia sa nemenila.
- Snímka: `docs/tasks/114/02-uvod-google.jpg`.

### Čísla z behu
Denný beh [51980413226](https://github.com/matejstolarik/eventapp/actions/runs/51980413226) úspešný, predošlé dáta načítal z novej adresy („Previous events: 872 loaded from https://app.fuzzer.cz/events.json“).
`curl -s https://app.fuzzer.cz/events.json | python -c "import json,sys; d=json.load(sys.stdin); print(d['generated_at'], len(d['events']), len(d['venues']))"` → `2026-12-26T18:24:57.778780+01:00 882 31`.
Obrázky budúcich akcií a podnikov (HEAD na každý): 1763 skontrolovaných, 0 prázdnych (0 B), 0 chýbajúcich. Jeden (`venuse-ve-svehlovce-2027-04-03-pinkbus-hezky-cesky.jpg`) raz odpovedal 503, pri opakovaní 200. Pri predošlej rýchlej kontrole GitHub dočasne vrátil 429, preto sa kontroluje po jednom.

### Tlačidlo oproti 7d
„G“ v bielom krúžku, text určuje Google („Pokračovať s Googlom“), výška 46 namiesto 52, text nie je presne v strede. Farbu, písmo ani text ďalej meniť nejde, je to rám od Google. Kým sa načíta, je tam tmavá pilulka s krúžkom.

### Rozhodnuté samostatne
- **iPhone z plochy: ostáva presmerovanie cez Supabase**, okno tam nevie spoľahlivo vrátiť výsledok a presmerovanie GIS potrebuje vlastný server. Google tam preto ďalej ukáže `supabase.co`.
- To isté presmerovanie nastúpi, keď sa skript Google do 6 s nenačíta.
- FedCM a automatické prihlásenie sú vypnuté.
- `screens-105` a `screens-108` ukladajú snímky do `test-results/`: pri behu prepísali snímky starých úloh a tie sa dostali do `20b980b`. Pôvodné sú vrátené v commite reportu.
- Commit reportu má `[skip ci]`, aby zmena testovacieho nastavenia vo `web/` nespustila druhé nasadenie.

### Čo otestovať (Matej)
1. **Počítač a Android:** prihlásiť sa cez Google na `app.fuzzer.cz`. Musia sa vrátiť miesta a uložené akcie.
2. **Android:** pridať Fuzzer na plochu znova z novej adresy, starú ikonu odstrániť, prihlásiť sa cez Google aj z plochy.
3. **iPhone kamaráta:** v Safari okno Google; z plochy presmerovanie a návrat do appky. Ak sa z plochy nevráti, zapnúť `HIDE_GOOGLE_ON_IOS_HOME_SCREEN` v `web/src/core/account.ts`.

### Upratanie, termín 2027-01-09
Tabuľka v `docs/status.md`. Redirect URI `…supabase.co/auth/v1/callback` v Google **nemazať**.

### Overenie značky v Google (až po 115)
1. **Search Console** (`search.google.com/search-console`) → pridať vlastníctvo typu Doména `fuzzer.cz` → TXT záznam do Wedosu, tým istým účtom ako Google Cloud.
2. **Google Auth Platform → Branding:**
   - App name: `Fuzzer`
   - User support email a Developer contact: e-mail Mateja
   - App logo: zatiaľ nie, dá sa doplniť neskôr
   - Application home page: `https://fuzzer.cz/`
   - Privacy policy: `https://fuzzer.cz/soukromi/`
   - Terms of service: `https://fuzzer.cz/podminky/`
   - Authorized domains: `fuzzer.cz`
3. **Audience:** stav In production.
4. **Verification Center / Branding:** odoslať na overenie. Stránky musia byť verejné a úvodná musí odkazovať na Zásady.

Postup je z pamäti, názvy polí treba overiť pri odosielaní. Riziko: kvôli iPhonu ostáva medzi doménami aj `iybbqtogzqgvcdzbvqit.supabase.co`, ktorej vlastníctvo Matej nevie overiť. Ak to Google odmietne, rozhodnúť medzi iPhonom z plochy bez Google a vlastnou doménou v Supabase (platená).

### Pre hlavný chat
- **Zásady:** skript Google sa načíta už pri zobrazení prihlásenia, nie až po ťuknutí, takže Google vtedy vidí IP adresu. Zvážiť doplnenie.
- Z 113 sa nerobilo nič, presun to nepotreboval.
- `design.md` 7d a 7d.4 sú doplnené o zmenu tlačidla.
