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
