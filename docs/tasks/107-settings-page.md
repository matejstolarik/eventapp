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
