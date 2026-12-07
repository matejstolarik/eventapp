# 097: Pridanie 5 kultúrnych podnikov (Venuše, X10, Studio Hrdinů, NoD, A studio Rubín)

## Zadanie

Zadal: hlavný chat (Matej), 2026-12-05. **Mení dáta** – na konci jeden beh pipeline. Spustiť **až po 096** (AI raz na titul), inak sa reprízy zaplatia zvlášť.

**Rozhodnutie (log `claude/decisions-log-7.md` 2026-12-05):** pridať 5 podnikov z prieskumu 094. Typ podniku **`culture-center`** (nový typ `theatre` sa nezavádza). Studio Hrdinů: **žiadne obrázky z CDN GoOut** – akcie bez obrázka, appka ukáže fotku podniku (task 082). Na zábradlí, La Fabrika, Punctum, Alfred ve dvoře, Žižkostel sa **nepridávajú** (Matej 2026-12-05 11:36: len týchto 5).

**Čítaj:** report 094 (`docs/tasks/094-culture-venues-survey.md`, sekcie Tabuľka a Odporúčania), fixtures `tests/fixtures/survey3/`, `docs/data-model.md` sekcia podniku (polia `type`, `tags`, `image_*`, `descriptions`, `description_sources`, `capacity`), jeden existujúci html adaptér ako vzor (napr. `pipeline/adapters/html_kampus.py`), `grep -n "culture\|tag" docs/decisions.md`.

### 1. Podniky v `data/venues.json`
| Podnik | IG (`instagram`) | `type` | `tags` (návrh 094) | Kapacita |
|---|---|---|---|---|
| Venuše ve Švehlovce | `venuse.ve.svehlovce` | `culture-center` | alternative, experimental, queer-friendly, community | `null` |
| Divadlo X10 | `divadlox10` | `culture-center` | alternative, experimental | `null` |
| Studio Hrdinů | `studiohrdinu` | `culture-center` | art-space | `null` |
| NoD | `nodprague` | `culture-center` | alternative, art-space | 160 sediacich / 250 stojacich (podľa formátu poľa v data-model) |
| A studio Rubín | `a_studio_rubin` | `culture-center` | alternative, cozy | 65 |

- Ak niektorý tag nie je v zozname povolených tagov v `data-model.md`, nepridávaj ho a uveď v reporte (nový tag = rozhodnutie Mateja).
- Adresa, súradnice, web, `ra_url` (`null`, ak neexistuje) zo stránok podnikov. Nič nedomýšľaj.
- `image_url` podniku: fotka priestoru z **vlastného webu podniku** (og:image alebo stránka „O nás“). Pri Studiu Hrdinů og:image chýba – hľadaj na ich webe (nie `static.goout.cloud`). Pri X10 je og len grafika 1200×630 – ak je to logo/plagát, nie priestor, uveď to v reporte. Ak fotka priestoru nie je, `null` a v reporte – Matej dodá URL.
- `descriptions {cs, sk, en}` + `description_sources`: podľa pravidiel z úlohy s popismi podnikov (`grep -n "descriptions" docs/decisions.md`): 3–4 vety, fakty, nie reklama, neznevažovať podnik („menšie“, „nenáročné“ a pod.), žiadne názory ako fakty. Pri Venuši je `queer-friendly` doložený festivalom WILD! (`/festivaly/`, `/o-nas/`).

### 2. Adaptéry (každý podnik vlastný modul, rozhranie `fetch(venue, source_config)`)
- **Venuše** (`html_venuse`): titulka + POST load-more (parametre v 094). Dátum je bez roka – rok odvoď (najbližší budúci výskyt dňa; ak by vyšiel viac ako ~11 mesiacov dopredu, flag v quality checks, nie tichá oprava). Load-more vracia max 50 – ak odpoveď má presne 50 položiek, zaloguj warning (môže chýbať zvyšok). Štítok „Zrušeno“ → `status: "cancelled"`.
- **X10** (`html_x10`): `<time datetime>` s pásmom – ulož miestny čas tak, ako je v reťazci, **nie cez UTC**. „Vyprodáno“ → `sold_out` (ak pole existuje v data-model). Školské predstavenia: vyraď len ak ich zdroj výslovne označuje (napr. „pro školy“); samotný čas 9:00 nestačí – v tom prípade ponechaj a uveď v reporte.
- **Studio Hrdinů** (`html_studiohrdinu`): microdata (`itemprop`) + `data-date`. `image_url` akcií = `null` (rozhodnutie Mateja). EN titulky z detailu len ak ich načítaš bez ďalších požiadaviek navyše nad limit.
- **NoD** (`html_nod`): výpis (`data-date`, hashtagy) + detail pre čas a cenu (cez existujúci detail_enrich / detail_cache, v rámci limitu požiadaviek). JSON-LD v detaile **nepoužívať** (chybný `startDate`). Výstavy (#galerie s rozsahom dátumov) vyraď.
- **A studio Rubín** (`html_rubin`): `data-goout-datetime`. Údaj z atribútu je len dátum/čas – nič z GoOut sa nesťahuje.
- Všetky: limit požiadaviek a timeout na zdroj, User-Agent ako ostatné, obrázky akcií len z webu podniku (nikdy GoOut CDN).

### 3. NoD vs. ROXY
- Skontroluj prekryv v `events.json` (094 našla 1 akciu ROXY so zmienkou o NoD). Ak dedup rovnakú akciu nezlúči, oprav pravidlo v `dedup.py` všeobecne (nie výnimka na názov) a uveď v reporte, koľko akcií sa zlúčilo.

### 4. Testy a beh
- Test na každý adaptér nad fixtures 094 (počet akcií, dátum/čas jednej konkrétnej akcie, zrušená akcia pri Venuši).
- Na konci jeden beh pipeline. Do reportu: počet akcií na podnik, podiel AI požiadaviek ušetrených cache titulu (z 096) pri týchto podnikoch, typy a scénické žánre (`stage_genres`) – koľko akcií zostalo bez žánru a príklady, ktoré do zoznamu nesedia (drag/lipsync, show formáty). Overenie 2 akcií na podnik proti webu (URL, dátum, čas).
- Zápis do `docs/decisions.md` (5 podnikov, Studio Hrdinů bez obrázkov akcií).

### 5. Kontrola prebratia z 096 (doplnené hlavným chatom 2026-12-07)
- Riziko: opakovaná séria s rovnakým názvom, ale iným programom každý večer (jam session, rezidencie, „combo“ večery v Jazz Republic – 27 prebratí v 096). Prevzaté `artists` a popis potom patria inému večeru.
- Po behu vypíš všetky skupiny prebratia (podnik, titul, dátumy, `artists` zdroja) a skontroluj: (a) popis zdroja spomína konkrétny dátum, hosťa alebo „tento večer“, (b) zdroj podniku pri repríze uvádza iných interpretov než prevzaté `artists`. Také skupiny vypíš v reporte s počtom.
- Ak ich je viac ako pár, navrhni pravidlo (napr. nepreberať `artists` a popis, keď detail reprízy má iný text ako detail zdroja). Neimplementuj bez súhlasu Mateja, len návrh a čísla.
