# 098: Karta akcie ukáže fotku podniku, hoci akcia obrázok má

## Zadanie

Zadal: hlavný chat (Matej), 2026-12-13. Appka, `deploy-app` a pipeline (pozri časť 0) – na konci jeden beh pipeline.

**Problém (Matej 2026-12-13 večer):** v Akciách majú niektoré akcie na karte fotku podniku, hoci po kliknutí je na stránke akcie jej obrázok.

**Zistenie hlavného chatu (2026-12-13 ~21:10, `events.json` z Pages, generated 2026-12-13T20:25+01:00):** dáta sú v poriadku – z 885 budúcich akcií s `image_thumb` vracia súbor na Pages 200 pri 884 (404 len `nod-2027-03-15-smrt-na-koni-bremy`, deploy-app ho nestiahol). Príčina je v appke: karta (`thumbCandidates` v `web/src/core/eventImage.ts`) skúša len `event.image_thumb` → `venue.image_card`. **Jedno zlyhanie načítania** náhľadu (výpadok siete, mobilné dáta, chvíľa počas nasadzovania Pages – dnes dve nasadenia 20:31 a 20:46) prepne kartu natrvalo na fotku podniku (`useImageFallback` sa nevracia). Stránka akcie má iné poradie (`image_detail` → `image_url` → podnik), preto tam obrázok je. 095 s tým nesúvisí.

> **Doplnené 2026-12-13 21:15 – hlavná príčina sú prázdne súbory, nie výpadok siete.** Na Pages je **272 z 885** náhľadov budúcich akcií (`img/events/*.jpg`) **súbor s 0 bajtmi** (HTTP 200, `content-length: 0`, SHA-256 prázdneho súboru); časť `img/events/detail/*` tiež 0 B. Najviac Palác Akropolis 32, Jazz Republic 28, Lucerna MB 27, NoD 16, ale je to vo všetkých podnikoch. Príklad: `img/events/palac-akropolis-2026-12-14-divadlo-nie-jeste-jsme-tu.jpg` 0 B. Prehliadač prázdny súbor nezobrazí → karta prejde na fotku podniku. Posledné nasadenie Pages je `deploy-app` 49154219952 (095, 19:36–19:46 UTC): `curl -sf` tieto súbory „stiahol“ úspešne (1781, chyba 1), teda boli prázdne už na Pages alebo ich Pages počas sťahovania vrátil prázdne. Pred tým bežal denný beh 49151381578 (`event images: new=22 cache=869 errors=1`).
>
> **Časť 0 (prvá, pred časťami 1–2):**
> 1. Zisti, kde vznikli prázdne súbory: cache `event-thumbs-*` v dennom behu (sú v nej 0 B súbory?), generovanie náhľadov, alebo `deploy-app` (curl s 0 B odpoveďou). Príkaz a čísla do reportu.
> 2. Oprav zdroj. `deploy-app` aj pipeline: súbor s 0 B **nikdy nenasadiť** – v `deploy-app` po `curl` skontrolovať veľkosť (`-s`), 0 B zmazať a zalogovať; v pipeline 0 B súbor v cache považovať za chýbajúci a vygenerovať znova.
> 3. Obnov dáta: jeden beh pipeline (`daily.yml`) po oprave – tu výnimočne áno, lebo ide o obnovu obrázkov. Over na Pages počet 0 B náhľadov budúcich akcií = 0 (príkaz do reportu).
> 4. Kontrola do denného behu: ak je po nasadení v `site/img` viac ako 5 súborov s 0 B, alert (GitHub issue `alert`), ako ostatné alerty.
>
> **Matej 2026-12-13 21:12: „chcem len aby to fungovalo ako predtým“ → robí sa len časť 0. Časti 1–2 nižšie (zmena poradia obrázkov na karte a opakovaný pokus v appke) sa NEROBIA – appka (`web/`) sa nemení.** Zmeny len v `deploy-app.yml`, v pipeline pri cache náhľadov a nový alert; nič iné v pipeline ani v dátach nemeň. Pred behom pipeline over, že žiadny iný beh (`daily.yml`, `deploy-app`) práve nebeží.

**Čítaj:** `.github/workflows/deploy-app.yml`, `.github/workflows/daily.yml` (cache náhľadov), `pipeline` – generovanie náhľadov (`grep -rn "event images" pipeline`), `web/src/core/eventImage.ts`, `web/src/components/EventRow.tsx` (`useImageFallback`, `EventImage43`), použitia `thumbCandidates` (`grep -rn thumbCandidates web/src`), `docs/design.md` – časť o obrázku akcie / task 082.

### 1. Poradie kandidátov na karte
- `event.image_thumb` → `event.image_detail` → `venue.image_card`. Pôvodný `image_url` z webu podniku na karte **nie** (nechceme sťahovať plné plagáty do zoznamu ani obchádzať náhľady); ak by sa ti zdal potrebný, uveď v reporte.
- Platí pre všetky miesta, ktoré používajú `thumbCandidates` (Akcie, podnik, Môj účet).

### 2. Jeden opakovaný pokus
- Pri chybe náhľadu akcie skús ten istý súbor ešte raz (napr. po ~1,5 s, s parametrom proti cache), až potom ďalší kandidát. Len raz, žiadne slučky.
- Nič iné v dizajne karty sa nemení.

### 3. Testy a overenie
- Jednotkový test poradia kandidátov a opakovania (mock chyby obrázka).
- Over `deploy-app`. Screenshoty netreba.
- Do reportu: zmenené súbory, výsledok testov, hash, potvrdenie deployu. Zápis do `docs/decisions.md`.

## Report

**2026-12-13 – hotovo (časť 0). Časti 1–2 sa podľa Mateja nerobili, `web/` bez zmeny.** Commit `483d80d` (oprava), report v nasledujúcom commite.

### 1. Kde vznikli prázdne súbory
Stiahnuté artefakty Pages (`gh run download <run> -n github-pages`, `tar -xf artifact.tar`, `find img -name '*.jpg' -size 0 | wc -l`):

| beh | jpg spolu | 0 B spolu | `img/events/*.jpg` | `img/events/detail` | `img/venues/**` |
|---|---|---|---|---|---|
| denný 49151381578 (nasadený 19:26–19:31 UTC) | 1876 | **0** | 0 | 0 | 0 |
| `deploy-app` 49154219952 (sťahoval 19:36–19:46 UTC) | 1871 | **535** | 272 | 260 | 3 |

Cache `event-thumbs-*` aj generovanie náhľadov sú v poriadku (denný artefakt vzniká z cache + nových súborov a nemá žiadny 0 B súbor). Zdroj je `deploy-app`: 5 minút po nasadení denného behu Pages na časť požiadaviek vrátil HTTP 200 s prázdnym telom, `curl -sf` to berie ako úspech („Event images fetched: 1781“) a prázdne súbory sa nasadili.

### 2. Oprava
- `.github/workflows/deploy-app.yml` (obe slučky – obrázky podnikov aj akcií): po `curl` kontrola `[ -s file ]`; 0 B → jeden opakovaný pokus po 2 s, potom súbor zmazať a zalogovať („Warning: empty file (0 B) … deleted, not deployed“, súčet „Empty files deleted: N“). Overené lokálnou simuláciou s falošným `curl` (dobrý / prázdny / chyba → 1 stiahnutý, 1 zmazaný, 1 warning).
- `pipeline/thumbs.py`: `_nonempty()` – 0 B súbor v cache (akcie aj podniky) = chýbajúci, vygeneruje sa znova. Test `test_empty_cached_file_is_regenerated`.
- `pipeline/alerts.py`: denný beh po nasadení spočíta 0 B súbory v `site/img`; > 5 → issue `alert` s kľúčom `empty-images`, zatvorí ho denný beh s ≤ 5. Testy `tests/test_alerts_098.py`. Doplnené `docs/report-rules.md`.
- `pytest -q`: 763 passed, 2 skipped.

### Rozhodnuté samostatne
- Jeden opakovaný pokus v `deploy-app` pred zmazaním (zadanie žiadalo len zmazať) – zmazaný súbor by na Pages chýbal až do ďalšieho denného behu. Zapísané v `docs/decisions.md`.
- Nový skript `tests/check_empty_images_098.py` na overenie Pages (HEAD požiadavky po jednej).

### 3. Obnova dát – beh pipeline
Pred behom nebežal žiadny iný beh (`gh run list`). Denný beh **49158992204** (workflow_dispatch) – success. Log: `event images: new=2 cache=889 errors=1 deferred=0`, `Wrote 956 events to site/events.json`, `empty files in site/img: 0`.

Overenie na Pages (`python tests/check_empty_images_098.py`, events.json `generated_at 2026-12-13T21:33:20+01:00`, 948 budúcich akcií):
- pred behom: `image_thumb` 885, **0 B = 272**, nenájdené 1; `image_detail` 0 B = 259
- po behu: `image_thumb` 886, **0 B = 0**, nenájdené 0; `image_detail` 886, 0 B = 0, nenájdené 0
- príklad: https://matejstolarik.github.io/eventapp/img/events/cross-club-2026-12-14-los-tekkenos.jpg – predtým `content-length: 0`, teraz nenulový.

### Otvorené
- Alerty z tohto behu (nesúvisia s 098): #34 `lucerna-music-bar/lucerna` 0 akcií, #33 `klub-007-strahov/eventon` 0 akcií, pokles `el-magico` na 6 (issue už otvorené). Treba preveriť v samostatnej úlohe.
- Nová logika `deploy-app` sa v reálnom behu prejaví až pri najbližšej zmene `web/` (workflow sa tento task nespúšťal, appka sa nemenila).
