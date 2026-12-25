# 108: Ružová úvodná obrazovka a potvrdenie pri Preskočiť

## Zadanie

Zadal: hlavný chat (Matej), 2026-12-26. **Len appka (`web/`)** – pipeline ani migrácie. Na konci jeden `deploy-app`; pred ním over, že nebeží denný beh ani iný deploy.

**Rozhodnutia Mateja (2026-12-26 00:39–00:48, `claude/decisions-log-9.md`):** úvodná obrazovka prihlásenia ružová s čiernym logom; pri Preskočiť potvrdzovací panel namiesto toastu (mení 7d.1). Všetko presne podľa **`docs/design.md` 7d.14**.

**Nie je v tejto úlohe:** adresa `…supabase.co` v okne Google (Matej 00:48: nechať tak, kým nebude vlastná doména) – nič na prihlásení cez Google nemeň.

**Čítaj:** `docs/design.md` **7d.14**, 7d.1 (vrátane variantu B a tabuľky textov), „Spoločné: potvrdzovací panel“, 7d.10 (toast); `docs/design/brand/fuzzer/README.md`; komponent úvodnej obrazovky a toast po Preskočiť (`grep -n` v `web/src`).

**Pracovný režim:** ak niečo od Mateja potrebuješ, napíš to naraz na začiatku; potom pracuj bez otázok. Zastav sa len pri „Stop a opýtaj sa“.

### 1. Zmeny
- Farby úvodnej obrazovky podľa tabuľky 7d.14, logo `fuzzer-logo-stacked-black.svg` (skopírovať do `web/` ako ostatné súbory značky).
- `theme-color` počas úvodnej obrazovky `#FF4D8D`, potom späť `#111118`; bez čierneho bliknutia po štarte (pozadie 099 je ružové).
- Potvrdzovací panel pri Preskočiť (variant B zo 7d.1), zrušiť toast po Preskočiť. Systémové Späť na úvodnej obrazovke tiež otvorí panel.
- Tlačidlo Google bez zmeny.

### 2. Overenie
- `npm test -- --reporter=dot` (uprav testy, ktoré čakajú toast po Preskočiť).
- Screenshoty (Playwright, JPEG q80, 390 × 844, `docs/tasks/108/`, SK): `01-uvod.jpg`, `02-preskocit-panel.jpg`, `03-uvod-bez-google.jpg` (variant bez Google). Nič viac.
- `deploy-app` 1×, over nasadenú verziu.
- `docs/decisions.md`: riadok 2026-12-26 (7d.14).

**Stop a opýtaj sa**, ak niečo zo 7d.14 nejde (napr. čierne bliknutie sa nedá odstrániť) alebo by to zmenilo prihlásenie cez Google.
