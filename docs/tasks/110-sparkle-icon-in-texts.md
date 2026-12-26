# 110: Jednotná ikona Pre teba v textoch (namiesto znaku ✦)

## Zadanie

Zadal: hlavný chat (Matej), 2026-12-26. **Len appka (`web/`).** Na konci jeden `deploy-app`; pred ním over, že nebeží denný beh ani iný deploy.

**Rozhodnutie Mateja (01:24):** v textoch appky je znak písma „✦“, ale čip a odznak Pre teba používajú inú ikonu (`SparkleIcon`). Zjednotiť – všade ikona `SparkleIcon`. Presne podľa **`docs/design.md` 7d.16**.

**Čítaj:** `docs/design.md` 7d.16; `web/src/components/EventRow.tsx` (`SparkleIcon`); `grep -rn "✦" web/src` (texty v `i18n/sk.ts`, `cs.ts`, `en.ts`; `MyAccountPage.tsx`, `EventsPage.tsx`, `OnboardingPage.tsx`, panel „Pokračovať bez účtu?“, `ForYouSetupCard`, `FilterEmptyCard` – over všetky).

**Pracovný režim:** bez otázok; zastav sa len pri „Stop a opýtaj sa“.

### 1. Zmeny
- V prekladoch nahradiť znak ✦ zástupným tokenom (napr. `{sparkle}`) a jedna malá pomocná funkcia/komponent, ktorý text vykreslí s ikonou `SparkleIcon` na mieste tokenu (7d.16: 1 em, stred riadku, pevná medzera pred ňou, farba `#FF4D8D`, na ružovom `#0B0A0F`). Žiadny `dangerouslySetInnerHTML`.
- Odstrániť doterajšie náhrady typu `.replace(' ✦', '\u00a0✦')`.
- Kde sa text používa mimo vykreslenia (`aria-label`, `title`), token vynechať.
- Komentáre v kóde so znakom ✦ môžu ostať.
- Test: žiadny reťazec v `i18n/*.ts` neobsahuje znak „✦“ (jednoduchý jednotkový test, aby sa to nevrátilo).

### 2. Overenie
- `npm test -- --reporter=dot`.
- Screenshoty (Playwright, JPEG q80, 390 × 844, `docs/tasks/110/`, SK): `01-ucet-neprihlaseny.jpg`, `02-pre-teba-bez-preferencii.jpg`, `03-onboarding-hotovo.jpg`. Nič viac.
- `deploy-app` 1×, over nasadenú verziu.
- `docs/decisions.md`: riadok 2026-12-26 (7d.16).

**Stop a opýtaj sa**, ak by ikona v niektorom texte nešla (napr. text ide do notifikácie alebo systémového dialógu).

## Report

2026-12-26, commit `f41487b` (kód, rozhodnutie, screenshoty). **Hotovo.**

**Urobené**
- `i18n/sk.ts`, `cs.ts`, `en.ts`: znak ✦ v 4 textoch × 3 jazyky (`doneForYou`, `forYouEmpty`, `forYouTypesOnly`, `loginPitch`) nahradený tokenom `{sparkle}`.
- Nový `components/SparkleText.tsx`: na mieste tokenu `SparkleIcon`, 1 em, `#FF4D8D`, stred na stred veľkých písmen. Používajú ho `EmptyState` (Môj účet bez prihlásenia), `ForYouSetupCard` (Pre teba bez preferencií, Môj účet) a karta Hotovo v onboardingu.
- `.replace(' ✦', …)` v `MyAccountPage.tsx` odstránené.
- Test `i18n/sparkle.test.ts`: žiadny súbor prekladov neobsahuje znak ✦.

**Rozhodnuté samostatne**
- Slovo pred ikonou a ikona sú spolu v `white-space: nowrap`: samotná pevná medzera pred vloženou grafikou nemusí zalomeniu zabrániť.
- Panel „Pokračovať bez účtu?“ sa nemenil: jeho text (`skipLoginText`, aj tabuľka v `design.md`) znak ✦ neobsahuje, hoci ho 7d.16 menuje. `FilterEmptyCard` tiež znak nemá.
- Žiadny z týchto textov sa nepoužíva v `aria-label`/`title` ani na ružovom pozadí. Farbu `#0B0A0F` možno zadať cez `color`, zatiaľ ju nič nepoužíva.

**Overenie**
- Jednotkové testy: 329 passed (25 súborov), `tsc -b` bez chýb.
- `playwright test screens-110` (z `web/`, `NODE_PATH=web/node_modules`, podvrhnutý Supabase): 3 passed; kontroluje výšku 1 em, farbu a že ikona je v riadku so slovom pred ňou. Len SK. Screenshoty `01`–`03` v `docs/tasks/110/`, vzhľad som neposudzoval.
- Pred nasadením nebežal žiadny workflow. `deploy-app` 1× (run 51871257312): success. Nasadený `https://matejstolarik.github.io/eventapp/assets/index-fiAyIt-u.js`: znak ✦ 0×, všetkých 12 textov s `{sparkle}`; `events.json` vracia 200.

**Otvorené:** nič.
