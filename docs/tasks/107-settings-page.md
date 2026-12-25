# 107: Nastavenia ako samostatná podstránka Môj účet

## Zadanie

Zadal: hlavný chat (Matej), 2026-12-26. **Len appka (`web/`)** – pipeline ani migrácie. Na konci jeden `deploy-app`; pred ním over, že nebeží denný beh ani iný deploy.

**Rozhodnutie Mateja (2026-12-26 00:15):** Môj účet je preplnený (obsah, preferencie a nastavenia pokope). Nastavenia idú na samostatnú podstránku za ikonou ozubeného kolieska vpravo hore; jazyk navrchu Nastavení, odhlásenie a zrušenie účtu na konci. Matej: „nech tá podstránka a veci vyzerajú dobre“ – drž **`docs/design.md` 7d.13 presne** (rozmery, farby, skupiny); čo tam chýba, rieš v štýle appky a zapíš do reportu.

**Čítaj:** `docs/design.md` **7d.13** (celá), 7d.5, 7d.6, 7d.9 (stav riadku), sekcia 1 (farby, písma); `web/src/pages/MyAccountPage.tsx` a podstránka Preferencie akcií (prechod, hlavička), výber jazyka (`grep -n`).

**Pracovný režim:** ak niečo od Mateja potrebuješ, napíš to naraz na začiatku; potom pracuj bez otázok. Zastav sa len pri „Stop a opýtaj sa“.

### 1. Zmeny
- Môj účet (prihlásený aj neprihlásený) podľa 7d.13: tlačidlo Nastavenia v riadku nadpisu, presun jazyka, sekcie Účet, Podmienok, Zásad, odhlásenia, zrušenia a podpisu (aj 5 ťukov na podpis – diagnostika 103).
- Nová podstránka Nastavenia (adresa v štýle appky, napr. `#/account/settings`, systémové Späť = šípka).
- Všetky správania (stiahnutie dát, potvrdzovacie panely, toasty, odhlásenie/zrušenie → Môj účet neprihlásený) **bez zmeny**, len iné miesto.
- Ikony ako inline SVG (bez novej knižnice).
- Odstrániť z Môj účet staré riadky, aby nikde neostali duplicitne. Staré Playwright skripty, ktoré hľadajú jazyk alebo podpis na Môj účet, opraviť.

### 2. Overenie
- `npm test -- --reporter=dot`.
- Screenshoty (Playwright, JPEG q80, 390 × 844, `docs/tasks/107/`, SK): `01-ucet-prihlaseny.jpg`, `02-ucet-neprihlaseny.jpg`, `03-nastavenia-prihlaseny.jpg` (celá stránka, `fullPage`), `04-nastavenia-neprihlaseny.jpg`. Prihlásenie môže byť podvrhnuté. Nič viac.
- `deploy-app` 1×, over nasadenú verziu.
- `docs/decisions.md`: riadok 2026-12-26 (Nastavenia ako podstránka, 7d.13).

**Stop a opýtaj sa**, ak niečo z 7d.13 nejde alebo by sa tým zmenilo správanie z 7d.7–7d.10.


## Report

**2026-12-26** · commit `46df75d` (appka, testy, screenshoty, `decisions.md`), report v nasledujúcom commite. **Hotovo.**

### Hotové
- **Môj účet:** ozubené koliesko v riadku nadpisu (prihlásený aj neprihlásený). Jazyk, sekcia Účet, Podmienky, Zásady, odhlásenie, zrušenie účtu a podpis sú odtiaľ preč.
- **Nastavenia** (`#/nastavenia`, `web/src/pages/SettingsPage.tsx`) podľa 7d.13: skupiny, riadky, ikony (inline SVG, tvary Lucide), podpis aj diagnostika 5 ťukmi. Kód odhlásenia, zrušenia účtu a stiahnutia dát je presunutý bez zmeny.
- **Playwright:** skripty 095, 103, 105, 106 a oba testy proti skutočnému Supabase idú cez Nastavenia; nový `screens-107`.

### Rozhodnutia samostatne (7d.13 ich neurčuje)
- **Poradie jazykov** je Slovenčina, Čeština, English podľa tabuľky v 7d.13 (predtým bola prvá čeština). Všetky tri majú farbu textu `#F4F2FF`, vybraný odlišuje len fajka.
- **Nadpis skupiny** je zarovnaný s okrajom karty (16 px od kraja), nie s textom riadku.
- **Prechod:** Preferencie akcií sa otvárajú bez animácie, Nastavenia preto tiež.
- **Bez internetu** je hore pás „Offline“ ako na Môj účet (7d.10); šípka sa vtedy posunie o 32 px nižšie, aby ju nezakryl.
- **Šípka vedie vždy na Môj účet**, aj keď sa appka otvorila priamo na `#/nastavenia`.
- **Horný okraj na iPhone** je celý `env(safe-area-inset-top)` + 12 px podľa 7d.2. Preferencie akcií majú okraj skrátený (103), takže šípka je v Nastaveniach na iPhone nižšie ako tam.
- **Stránka ostáva po prvom otvorení v pamäti** ako Môj účet, aby sa príprava súboru s dátami nestratila pri odchode.

### Overenie
Úloha nemení `events.json`, pipeline som nespúšťal, dátové čísla sa neuvádzajú.
- `npm test -- --reporter=dot`: 328 passed (24 súborov).
- `npx playwright test screens-107 screens-106 screens-105 viewport-103 screenshots-095` (z `web/`, `NODE_PATH=web/node_modules`): 12 passed, 2 failed. Zlyhali `viewport-103` a účet v `screenshots-095`: nerátali s úvodnou obrazovkou prihlásenia z úlohy 105. Po doplnení `welcomeSeen` prešli (2 passed).
- `screens-107` meria aj rozmery: e-mail 4 px pod nadpisom, tlačidlo 44 × 44, riadky 52, podpis 32 px pod kartou.
- Screenshoty `docs/tasks/107/01`–`04` vznikli s podvrhnutým prihlásením. Neprezeral som ich.

### Nasadená verzia
Run https://github.com/matejstolarik/eventapp/actions/runs/51864682705 → success (jediný deploy, pred ním nič nebežalo). https://matejstolarik.github.io/eventapp/ načítava `assets/index-BeTeBZ3q.js`, v ktorom je stránka Nastavenia. `events.json` HTTP 200.

### Neoverené
- Skutočný iPhone a Android.
- `login-real-105` a `account-real-106` (skutočný Supabase) sú upravené, ale nespustené.
- Pás „Offline“ v Nastaveniach nemá test.
