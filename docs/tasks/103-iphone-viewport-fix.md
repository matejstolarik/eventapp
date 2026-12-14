# 103: iPhone z plochy – finálna oprava (variant B) a menšie horné odsadenie

## Zadanie

Zadal: hlavný chat (Matej), 2026-12-15. **Len appka** (`web/`) – pipeline nespúšťaj, over `deploy-app`. Nespúšťať súbežne s dátovou úlohou (101) a nie hneď po dennom behu (098).

**Výsledky z reálneho iPhonu (iPhone 15, iOS 18.7, appka z plochy, verzia 14. 12. 2026, panel zo 102):**

| | A (093) | B | C |
|---|---|---|---|
| `innerHeight` | **793** | **852** | 852 |
| `visualViewport` | 793 | 852 | 852 |
| html / body / #root | 793 / 793 / 793 | 852 / 852 / 852 | 852 / **911** / **970** |
| `#app-root` | 852 | 852 | 852 |
| nav (top–btm) | 752–824, **orezaná** (kreslí sa len do 793), pod ňou čierny pruh | 752–824, celá, bez pruhu | 752–824, celá, ale body/root presahujú |

Ďalej pre všetky: `screen` 393×852, safe top/btm 59/34, `100vh`/`100lvh` 852, `100dvh`/`100svh` 793, `standalone: true`, `display-mode: standalone`.

**Záver:** keď je `html` vysoké `100vh`, WebKit v režime z plochy zväčší okno na celý displej (`innerHeight` 793 → 852) a navigácia sedí pri spodnom okraji. **Variant B je oprava.** A (dnešný stav) navigáciu oreže, C robí body a root vyššie než displej.

**Horné odsadenie (Matej: „aj hore je to asi príliš odsadené“):** od 093 je nadpis na `52 + safe-area-top` = 52 + 59 = **111 pt** od vrchu (na Androide 52). Hodnoty 52/56 v `design.md` sú zo zariadenia so stavovým riadkom zahrnutým v rozmere, takže ich celé posúvať o 59 je priveľa.

**Čítaj:** `web/src/core/viewport.ts`, `web/src/styles/global.css` (`html, body, #root`, pravidlá `vp-b` / `vp-c`), `web/src/App.tsx` (`#app-root`, `fixedBottom`, `DEBUG_VIEWPORT`), `web/src/components/DebugViewport.tsx`, použitia `safeTop(` a `fixedBottom(` (`grep -rn "safeTop(\|fixedBottom(" web/src`), report 102.

### 1. Variant B natrvalo – len v režime z plochy na iOS
- Keď `navigator.standalone === true`: na `<html>` trieda (napr. `ios-standalone`) a pravidlá z variantu B (`html, body, #root` `height: 100vh`; `#app-root` `height: 100vh; bottom: auto`). `--app-gap` sa **nenastavuje vôbec** (výpočet z 093 odstrániť), `fixedBottom(px)` vracia `px`.
- V prehliadači Safari (nie z plochy) a na Androide **bez zmeny** (`100%` ako doteraz – `100vh` by v Safari schovalo navigáciu pod lištu prehliadača).
- Odstrániť varianty A/B/C a ich triedy/pravidlá (`vp-b`, `vp-c`, `dbg-viewport-variant`). **Skrytý panel diagnostiky (5 ťuknutí) ponechať** bez tlačidiel variantov – na budúce kontroly.

### 2. Horné odsadenie
- `safeTop(px)` zmeniť na `calc(px + max(0px, env(safe-area-inset-top, 0px) - 40px))` – posun len o časť bezpečnej zóny, ktorá presahuje bežný stavový riadok.
  - iPhone 15 (inset 59): nadpis 52 → **71 pt** (dnes 111); ovládanie mapy 56 → 75.
  - iPhone s výrezom (inset 47): +7. Staršie iPhony (inset 20) a Android (0): bez posunu, presne podľa `design.md`.
- Platí pre všetky použitia `safeTop` (Akcie, Miesta, Môj účet, Mapa, Preferencie, detail akcie a podniku, FilterSheet, OfflineBanner), relatívne rozostupy medzi prvkami sa nemenia.
- Nič iné v dizajne nemeniť.

### 3. Overenie
- `npm test -- --reporter=dot`, `npm run build`, `deploy-app` OK.
- Jednotkové testy: v standalone sa trieda nastaví a `--app-gap` nie; mimo standalone nič; `safeTop(52)` obsahuje `max(0px, … - 40px)`.
- Playwright WebKit `iPhone 15 Pro`: rozloženie v prehliadači bez zmeny (navigácia končí na 824 ako v 093). Režim z plochy Playwright neemuluje – napíš to.
- Screenshoty netreba. Do reportu krátky návod pre Mateja: aktualizovať appku, skontrolovať Miesta, Mapu, Môj účet (navigácia celá pri spodku, bez čierneho pruhu, nadpis bližšie k stavovému riadku), panel 5 ťuknutiami – očakávané `innerHeight` 852.
- `docs/decisions.md`: riadok, ktorý nahrádza opravu 093 (`--app-gap`).
