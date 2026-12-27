# 116: Mapa bez otáčania, poloha mimo Prahy, Pre teba ako zoradenie, jedna ✦, fajka v Preferenciách

## Zadanie

Zadal: hlavný chat (Matej), 2026-12-26 20:47. Všetko rozhodol Matej v chate 2026-12-26 19:59–20:47. Pre teba (časť 3–4) je **pokus**: Matej to chce vyskúšať v telefóne a prípadne vrátiť, preto to sprav tak, aby sa dalo vrátiť jedným revertom (samostatný commit pre časť 3–4).

**Mení:** len appku (`web/`). Pipeline **nespúšťaj**, over len nasadenie `deploy-app`. Čísla z dát netreba.

**Pracovný režim:** na začiatku nič od Mateja netreba. Pracuj bez otázok, zastav sa len pri „Stop a opýtaj sa“.

**Čítaj:** `docs/design.md` časť 1, časť Akcie (bloky Pre teba 079/087/091, Zoradenie), časť mapy (Úvodný pohľad, ovládanie), 7c (Preferencie), 7d.10 (toasty), 7d.16 (ikona ✦); `web/src/core/search.ts` (`forYouScore`, `forYouTier`, `isForYou`, `sortAfterForYouToggle`, `sortEvents`), `web/src/pages/EventsPage.tsx`, `web/src/pages/PreferencesPage.tsx`, `web/src/map/useUserLocation.ts`, `web/src/map/MapControls.tsx`. Všetky miesta, kde sa kreslí ✦ (`grep -rn "forYouTier\|SparkleIcon\|isForYou" web/src`).

## 1. Mapa: otáčanie vypnúť
- `map.touchZoomRotate.disableRotation()` a `map.dragRotate.disable()` (aj klávesnica, ak otáča). Priblíženie dvoma prstami ostáva.
- Kompas (`MapCompass`) potom nemá zmysel – odstráň ho; uložený stav mapy s otočením (ak nejaký je) pri načítaní nastav na sever.
- Dôvod (pre `decisions.md`): prah otočenia je v MapLibre napevno (`ROTATION_THRESHOLD = 25` px po obvode), nastaviť sa nedá; mapa sa otáčala pri bežnom priblížení.

## 2. Poloha mimo Prahy
- Ťuk na tlačidlo polohy, keď je poloha **mimo Prahy**: mapa sa **nepohne**, ukáže sa toast (vzhľad 7d.10, 3 s):
  | CS | SK | EN |
  |---|---|---|
  | Jsi mimo Prahu. | Si mimo Prahy. | You’re outside Prague. |
- To isté pri zoradení **Vzdialenosť** v Akciách: mimo Prahy sa nezoradí, ostane čas, rovnaký toast.
- Úvodný pohľad mapy mimo Prahy: centrum Prahy (tak to už je podľa `design.md`, len over).
- „Mimo Prahy“ = mimo hranice Prahy. Použi jednoduchý obdĺžnik okolo administratívnej hranice Prahy z overeného zdroja (OSM), nie odhad; hodnotu a zdroj zapíš do `decisions.md`. Modrá bodka polohy sa mimo Prahy nekreslí, ak by bola mimo mapy (inak nechaj ako je).

## 3. Pre teba = zoradenie podľa najlepšej zhody (nie filter)
- Čip **Pre teba ostáva** na svojom mieste a vyzerá rovnako. Zmena: **nič neskrýva**. Zapnutý = zoznam zoradený podľa `forYouScore` zostupne; pri rovnakom skóre podľa dátumu a času (`compareDatetime`). Akcie so skóre 0 sú teda na konci podľa času. **Žiadna deliaca čiara ani nadpis.**
- Keď je zapnutý, vpravo je zoradenie **`sortMatch` z existujúcich prekladov („nejlepší shoda“ / „najlepšia zhoda“ / …, malým ako ostatné zoradenia), bez ikony**. Všetky texty ber z `web/src/i18n`, kontextovo ako doteraz; nové texty len tam, kde žiadny nie je. Ťuk otvorí bežnú ponuku; výber iného zoradenia (čas/dátum, vzdialenosť, veľkosť) **Pre teba vypne**. Nič nie je zamknuté. Vypnutie čipu vráti zoradenie spred zapnutia (`sortAfterForYouToggle`, už existuje – uprav).
- Počítadlo **„x akcí · x pro tebe“ ostáva**, ráta akcie so ✦ (časť 4).
- Mapa: ak tam Pre teba niečo filtruje (`EventsPage.tsx:408` a podobne), over, či sa to týka Akcií; na mape Pre teba nie je (`design.md`), nemeň.
- Bez preferencií: správanie z 080 (karta „Nastaviť“) bez zmeny. Bez účtu: bez zmeny (105).
- Uložený zapnutý Pre teba pri štarte = zoradenie Najlepšia zhoda (ako doteraz).

## 4. Jedna ✦ namiesto dvoch úrovní
- **Len jedna úroveň:** ✦ má akcia so skóre **≥ 40** (dnešná hranica `isForYou`, ✦ aj ✦✦ spolu). Druhá hviezdička zmizne, inak sa nič nemení; `isForYou` a počítadlo „pro tebe“ ostávajú ≥ 40. Hranicu daj do jednej konštanty. *(Oprava hlavného chatu 20:55: pôvodne ≥ 75 – pri ňom by používateľ s len obľúbenými miestami (max. 60) alebo typy + obľúbené bez žánrov (max. 40) nemal ✦ nikdy.)*
- **Menšia a mimo obrázka:** v riadku Akcií **malá ružová ✦ (`SparkleIcon`, `#FF4D8D`, ~12 px) na začiatku riadku „dátum · čas · miesto“**, s medzerou ~3 px. Na obrázku ✦ s obrysom (070) **zmizne**. Riadok sa nesmie zalomiť inak ako dnes (pri dlhom mieste končí „…“ ako doteraz).
- Rovnako všade, kde sa dnes ✦ ukazuje na akcii (karta na mape, program podniku, stránka akcie): jedna malá ✦ pri dátume, kde dátum je; kde nie je, rozhodni podľa najbližšieho vzoru a zapíš. Ikona ✦ v textoch (7d.16) a na čipe Pre teba sa nemení.
- Zrušené texty úrovní („Presne pre teba“ / „Mohlo by ťa baviť“), ak sa niekde zobrazujú, odstráň.

## 5. Preferencie: plávajúca fajka dole vpravo
- Fajka v hlavičke **zmizne**, ostane šípka späť.
- **Plávajúce okrúhle tlačidlo s fajkou** vpravo dole nad spodnou lištou, pevne na mieste pri posúvaní. Vzhľad prevezmi od existujúcich plávajúcich tlačidiel v appke (veľkosť, tieň, odstup od lišty a okraja ako tlačidlo polohy na mape), výplň ružová `#FF4D8D`, ikona fajky tmavá ako text na ružovom inde v appke. Nevymýšľaj nový štýl; ak v appke vzor nie je, **stop a opýtaj sa**.
- Pod posledným prvkom obrazovky je voľné miesto len toľko, aby **posledné srdiečko / prvok bol celý nad tlačidlom** (výška tlačidla + medzera), nie viac.
- Ukladanie ostáva **okamžité** (ako doteraz). Fajka = to isté ako Späť.
- Pri odchode (fajka aj Späť), **ak sa počas návštevy niečo zmenilo**, toast (7d.10, 3 s): „Uloženo“ / „Uložené“ / „Saved“. Bez zmeny nič.

## 6. Dokumentácia
- `docs/design.md`: uprav dotknuté časti (mapa, Akcie – Pre teba a Zoradenie, ✦ na kartách, 7c Preferencie) s poznámkou „Matej 2026-12-26, úloha 116“; staré texty nemaž, označ ako nahradené.
- `docs/decisions.md`: riadky pre 1–5.

## Stop a opýtaj sa
- Ak by vypnutie otáčania zmenilo niečo ďalšie (napr. sklon mapy, gestá).
- Ak pre fajku nie je v appke vzor plávajúceho tlačidla.
- Ak by jedna ✦ v riadku Akcií nevošla bez zmeny výšky riadku.

## Overenie
- Testy (`npm test`, `-q`/`--reporter=dot`), nové testy pre: zoradenie Pre teba (poradie podľa skóre, skóre 0 na konci podľa času, nič sa neskryje), prepnutie zoradenia vypne Pre teba, počítadlo = skóre ≥ 40, mimo Prahy (bod v / mimo obdĺžnika).
- Nasadenie `deploy-app` úspešné.
- Snímky (Playwright, JPEG 80, 390 × 844, do `docs/tasks/116/`): `akcie-pre-teba.jpg` (7 dní, Pre teba zapnuté, s testovacími preferenciami), `akcie-cas.jpg` (to isté obdobie, zoradenie čas), `preferencie-koniec.jpg` (Preferencie posunuté na koniec), `mapa-mimo-prahy.jpg` (toast po ťuku na polohu s polohou mimo Prahy, napr. Brno).
- V reporte tabuľka: počet akcií so ✦ (≥ 40) a počet so skóre > 0 za **Dnes, Víkend, 7 dní** (z `site/events.json` z posledného behu, s príkazom) pre **5 profilov**: (a) len 3 obľúbené miesta, (b) len 2 žánre, (c) typy koncert + DJ a 2 žánre, (d) typy koncert + DJ a 3 obľúbené miesta, bez žánrov, (e) typy + 2 žánre + 3 obľúbené miesta. Miesta a žánre vyber bežné (napr. Cross Club, Ankali, Jazz Republic; techno, jazz). Ak niektorý profil má v niektorom období 0 ✦, napíš to výrazne – podklad na úpravu bodovania (nemeň ho v tejto úlohe).

## Report

**2026-12-26** · commity `913bb38` (časti 1, 2, 5), `f9d1306` (časti 3–4, pokus), `c414b47` (dokumentácia, snímky, overovacie skripty), report v nasledujúcom commite. **Hotovo.**

**Vrátenie pokusu:** `git revert f9d1306`. Dokumentácia je v samostatnom commite, po vrátení treba doplniť nový riadok do `decisions.md`.

### Hotové
- **Mapa** sa neotáča prstami, myšou ani klávesnicou, kompas je preč, znova vytvorená mapa je vždy na sever.
- **Mimo Prahy:** tlačidlo polohy mapu nepohne, zoradenie podľa vzdialenosti sa nezapne, ukáže sa toast na 3 s. Úvodný pohľad s polohou v Brne = centrum Prahy.
- **Pre teba** len zoradí, nič neskryje. Iné zoradenie ho vypne, vypnutie čipu vráti zoradenie spred zapnutia.
- **Jedna ✦** (≥ 40, `FOR_YOU_MIN_SCORE`), 12 px pred dátumom, na obrázku nie je. Výška riadkov sa nezmenila.
- **Preferencie:** plávajúca fajka 52 px, 12 px medzera pod posledným miestom, toast „Uložené“ len po zmene.

### Matej počas úlohy (Stop a opýtaj sa)
- `dragRotate.disable()` a `keyboard.disableRotation()` vypínajú na počítači aj sklon mapy. Matej: vypnúť podľa zadania. Sklon dvoma prstami v telefóne ostáva.
- Preferencie nemajú spodnú lištu. Matej: fajka 32 px od spodku.

### Rozhodnutia samostatne
- **Karta na mape** nemá dátum, ✦ je na začiatku riadku „miesto · čas · vzdialenosť“.
- **Program podniku a stránka akcie** ✦ doteraz nemali, nepridal som ju.
- **Ukážka v onboardingu (Hotovo)** má ✦ tiež presunutú z obrázka do riadku, aby zodpovedala zoznamu.
- **Mimo Prahy pri vzdialenosti** ostane doterajšie zoradenie. Pri zapnutom Pre teba teda ostane najlepšia zhoda, nie čas.
- **„Niečo sa zmenilo“** = iný stav pri odchode ako pri príchode; zapnúť a vypnúť to isté toast neukáže.
- **Text „Uložené“** je existujúci `event.addedToGoing`, nový text je len „Si mimo Prahy.“
- **„Zrušiť filtre“** v prázdnom zozname už Pre teba nevypína, lebo nefiltruje.
- **Texty úrovní** sa nikde nezobrazovali, zmizli z kódu.

### Profily (podklad na bodovanie)
Príkaz (z `web/`): `node scripts/foryou-profiles.mjs ../site/events.json 2026-12-26T12:00:00`. Dáta `generated_at` 2026-12-26T18:24:57, zhodné s `https://app.fuzzer.cz/events.json`. Čas je pevne poludnie, aby v „Dnes“ nechýbali skončené akcie. **Ankali v dátach nie je**, obľúbené miesta sú Cross Club, Fuchs2, Jazz Republic; žánre techno, jazz.

Počet so ✦ (≥ 40) / so skóre > 0:

| Profil | Dnes (8 akcií) | Víkend (16) | 7 dní (54) |
|---|---|---|---|
| a) 3 miesta | 2 / 2 | 4 / 4 | 17 / 17 |
| b) 2 žánre | 2 / 2 | 4 / 4 | 17 / 17 |
| c) koncert + DJ, 2 žánre | 2 / 2 | 4 / 4 | 16 / 16 |
| d) koncert + DJ, 3 miesta | 2 / 2 | 4 / 7 | 17 / 25 |
| e) koncert + DJ, 2 žánre, 3 miesta | 2 / 2 | 4 / 4 | 16 / 19 |

**Žiadny profil nemá v žiadnom období 0 ✦.** Je to medzi sviatkami, akcií je málo.

### Overenie
- `npm test -- --reporter=dot`: 334 passed (26 súborov), vrátane nových testov na poradie, nič skryté, počítadlo ≥ 40 a bod v / mimo Prahy. `tsc -b` a `vite build` bez chýb.
- `playwright test screens-116` (z `web/`, podvrhnutý Supabase, živé dáta): 3 passed. Overuje aj vypnutie Pre teba iným zoradením, rovnakú výšku riadkov, polohu fajky a oba toasty.
- Hranica Prahy: https://nominatim.openstreetmap.org/lookup?osm_ids=R435514&format=json → `boundingbox` 49.9419006, 50.1774302, 14.2244355, 14.7067867.
- Snímky `docs/tasks/116/`: `akcie-pre-teba.jpg`, `akcie-cas.jpg`, `preferencie-koniec.jpg`, `mapa-mimo-prahy.jpg`. Neprezeral som ich.

### Nasadená verzia
Run https://github.com/matejstolarik/eventapp/actions/runs/52002808820 → success. https://app.fuzzer.cz/ načítava `assets/index-q3aXdsBu.js`, v ktorom je text „Si mimo Prahy.“ aj hranica Prahy a popis kompasu už nie. `events.json` HTTP 200. Pipeline som nespúšťal.

### Neoverené a otvorené
- Skutočný telefón: priblíženie dvoma prstami bez otočenia a dojem z Pre teba ako zoradenia.
- Toast na mape je na 3 s čiastočne cez tlačidlo polohy (toast má podľa 7d.10 pevné miesto 12 px nad lištou).
- Staršie testy `screenshots-080` a `screenshots-087` hľadajú pôvodný odznak a fajku; neupravoval som ich ani nespúšťal.

### Doplnok 2026-12-27 (Matej v chate) · commit `fc7061b`
**Hotovo.** ✦ je späť vľavo hore na obrázku vo vzhľade z 070 (Akcie, karta na mape, ukážka v onboardingu), malá ✦ pri dátume je všade odstránená. Ostáva jedna ✦ (≥ 40). Veta `onboarding.doneForYou` je zmenená v CS, SK aj EN; bodka za iskrou sa nezalomí na nový riadok.
- **Vrátenie celého pokusu** (nahrádza postup vyššie): `git revert fc7061b f9d1306`.
- Overenie: `npm test` 334 passed, `playwright test screens-116` 6 passed (poloha ✦ 5 px od rohu, 18 px; texty v troch jazykoch, šírky 320–430 px). Snímky `akcie-*.jpg`, `mapa-mimo-prahy.jpg` obnovené, nová `onboarding-hotovo.jpg`. Neprezeral som ich.
