# 098: Karta akcie ukáže fotku podniku, hoci akcia obrázok má

## Zadanie

Zadal: hlavný chat (Matej), 2026-12-13. **Len appka** (`web/`) – pipeline nespúšťaj, over `deploy-app`.

**Problém (Matej 2026-12-13 večer):** v Akciách majú niektoré akcie na karte fotku podniku, hoci po kliknutí je na stránke akcie jej obrázok.

**Zistenie hlavného chatu (2026-12-13 ~21:10, `events.json` z Pages, generated 2026-12-13T20:25+01:00):** dáta sú v poriadku – z 885 budúcich akcií s `image_thumb` vracia súbor na Pages 200 pri 884 (404 len `nod-2027-03-15-smrt-na-koni-bremy`, deploy-app ho nestiahol). Príčina je v appke: karta (`thumbCandidates` v `web/src/core/eventImage.ts`) skúša len `event.image_thumb` → `venue.image_card`. **Jedno zlyhanie načítania** náhľadu (výpadok siete, mobilné dáta, chvíľa počas nasadzovania Pages – dnes dve nasadenia 20:31 a 20:46) prepne kartu natrvalo na fotku podniku (`useImageFallback` sa nevracia). Stránka akcie má iné poradie (`image_detail` → `image_url` → podnik), preto tam obrázok je. 095 s tým nesúvisí.

**Čítaj:** `web/src/core/eventImage.ts`, `web/src/components/EventRow.tsx` (`useImageFallback`, `EventImage43`), použitia `thumbCandidates` (`grep -rn thumbCandidates web/src`), `docs/design.md` – časť o obrázku akcie / task 082.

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
