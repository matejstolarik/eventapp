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

## Report

**Dátum:** 2026-12-25 (report dopísaný dodatočne; práca 2026-12-09). **Commity:** `bc99789` (5 podnikov, adaptéry, testy, decisions), `3ff1168` (NoD vypredané/zrušené zo štítkov výpisu, nie z detailu). Neskôr Matej ručne `0c8d2c5` (obrázky podniku Venuše a Studio Hrdinů).

### Čo je hotové
- 5 podnikov v `data/venues.json`, typ `culture-center`, IG podľa zadania. `character` presne podľa návrhu 094 – všetky tagy sú v zozname v `data-model.md` (žiadny nový tag). Kapacita: NoD 250 (na státie, 160 na sedenie v `notes`), Rubín 65, ostatné `null`. `ra_url` všade `null`.
- Adaptéry `html` so stratégiou `venuse`, `x10`, `studiohrdinu`, `nod`, `rubin` (moduly `pipeline/adapters/html_*.py`), nový `Fetcher.post` pre load-more Venuše. Limity požiadaviek a timeout na zdroj v `sources[]`.
- Testy `tests/test_venues_097.py` nad fixtures 094: `pytest tests/test_venues_097.py -q` → 11 passed.
- Zápis v `docs/decisions.md` (riadok 2026-12-09, úloha 097).

### Samostatné rozhodnutia
(sú aj v `decisions.md` 2026-12-09)
- Venuše: rok dátumu = „pred včerajškom → budúci rok“; viac ako 335 dní dopredu → flag `date_suspicious`; 50 položiek v load-more → warning.
- Štítky Host/Premiéra/Derniéra a poznámky pri termíne sa nedávajú do `sources[].section` (nie sú kategórie).
- Studio Hrdinů: prípona „(režie: …)“ sa z názvu odstraňuje (meno režiséra; rovnaký titul pre cache 096).
- NoD: cena len prvý riadok (bez mecenášskej vstupenky); vypredané/zrušené len zo štítkov vo výpise (`3ff1168`) – každý detail NoD obsahuje celý program, takže kontrola celej stránky označila akcie štítkom inej akcie.
- NoD vs. ROXY: dedup zlučuje len v rámci podniku a vo výpise NoD nie je žiadna akcia ROXY (akcia ROXY spomína NoD len v texte o budove) → `dedup.py` bez zmeny, zlúčených 0.

### Čísla (posledný denný beh 51778688762, 2026-12-25; `site/events.json` z Pages, `generated_at` 2026-12-25T12:47:43+01:00; pipeline sa pre report nespúšťala)
Príkaz (stiahnutie + počty):
```
curl -s -o site/events.json https://matejstolarik.github.io/eventapp/events.json
python -c "import json,collections as C;d=json.load(open('site/events.json',encoding='utf-8'));V=['venuse-ve-svehlovce','divadlo-x10','studio-hrdinu','nod','a-studio-rubin'];E=[e for e in d['events'] if e['venue_id'] in V];R=[e for e in E if ((e.get('enrichment') or {}).get('run') or {}).get('reused_from')];S=[e for e in E if set(e['formats'])&{'theatre','dance','performance'}];print(len(d['events']),C.Counter(e['venue_id'] for e in E),len(R),C.Counter(e['venue_id'] for e in R),len(S),sum(1 for e in S if not e['genres']),C.Counter(e['status'] for e in E),C.Counter(e['venue_id'] for e in E if e['sold_out']))"
```
- 875 akcií celkom, z toho **172** v nových podnikoch (log fetch / v dátach):

| Podnik | fetch | v dátach | prevzaté (096) | vypredané | s obrázkom | s cenou |
|---|---|---|---|---|---|---|
| Venuše ve Švehlovce | 45 | 45 | 36 | 0 (`null`) | 45 (vlastný web) | 1 |
| Divadlo X10 | 26 | 26 | 21 | 7 | 26 (vlastný web) | 1 |
| Studio Hrdinů | 24 | 24 | 13 | 0 (`null`) | **0** (rozhodnutie Mateja) | 0 |
| NoD | 47 | 46 | 33 | 1 | 46 (nod.roxy.cz) | 43 |
| A studio Rubín | 33 | 31 | 16 | 0 (`null`) | 31 (cdn.astudiorubin.cz) | 0 |

- Rozdiel fetch → dáta (NoD −1, Rubín −2) neskúmaný; výstavy NoD sa vyraďujú už v adaptéri (log: 2× `skipped (exhibition)`), takže do 47 nie sú započítané.
- Všetky akcie `status: scheduled` (žiadna zrušená v aktuálnom programe), žiadne flagy (ani `date_suspicious`), žiadny warning „50 položiek“ (Venuše 45). Všetky akcie začínajú až od 2027-01-09 (sviatočná pauza divadiel).
- **Cache titulu (096):** 119 zo 172 akcií (69 %) prevzalo doplnenie od 48 predstavení-zdrojov → 119 ušetrených AI požiadaviek; vlastnú AI požiadavku malo 53 akcií. Dnešný beh: `enrich_ai: window=873 cached=864 reused=3 enriched=6 errors=0`.
- **Typy:** theatre 149, stand-up 11, talk 6, dance 4, performance 1, film 1 (primary_format).
- **Scénické žánre:** 158 akcií s formátom theatre/dance/performance, **89 bez žánru** (Venuše 20, X10 2, Studio Hrdinů 16, NoD 30, Rubín 21). Zastúpené: drama 57, cabaret 9, improv 4, puppet-theatre 4, ballet 1. Rubín „Norská žena + Koncert divadelních písní“ má `chanson` (z rodiča `concert`, nie scénický žáner).
- Príklady, ktoré do zoznamu nesedia: Venuše „Burlesque Revolution: Burleska je svoboda!“ (burleska, `performance`, bez žánru), NoD „MICHAELŮV MASHUP“ (talk-show formát, `talk`+`performance`), NoD „UNDERGROUND COMEDY CLUB“ a „FAKE CRIME / Joke Division“ (stand-up/improv večery), Venuše „Lesby trpí láskou“, „Divadlo krve“ (performance bez žánru). Drag/lipsync v aktuálnych názvoch a popisoch nie je.

### Kontrola prebratia z 096 (bod 5)
- 48 skupín prebratia v nových podnikoch (Venuše 36 akcií, NoD 33, X10 21, Rubín 16, Studio Hrdinů 13); pri 21 skupinách zdroj už nie je v dátach (odohrané predstavenie, napr. Venuše „Zakázané uvolnění“ zdroj 2026-12-12 → 9 repríz 2027-01-10 až 06-11).
- (a) Popisy zdrojov hľadané na dátum (`d. m.`), „dnes / tento večer / tonight / host / special guest“: zhoda len na „premiéra“ v 7 skupinách – ide o všeobecnú zmienku o premiére inscenácie, nie o konkrétny večer.
- (b) Reprízy, kde vlastný popis zo zdroja podniku je iný ako popis zdroja: **0**. Interpreti sa nelíšia v žiadnej skupine (sú to divadelné tituly s rovnakým obsadením).
- Rizikový kandidát do budúcna: NoD „UNDERGROUND COMEDY CLUB“ (2027-01-19 → 02-11, 03-25) – séria s rotujúcimi komikmi, dnes rovnaký text aj interpreti na webe. **Pravidlo nenavrhujem** – v nových podnikoch nie je ani jeden problémový prípad.

### Overenie proti webu (2026-12-25, `curl` stránok podnikov)
- Venuše https://www.venuse-ve-svehlovce.cz/predstaveni/zakazane-uvolneni/ – „Neděle 10.01.2027 20:00“ = 2027-01-10 20:00 ✓; https://www.venuse-ve-svehlovce.cz/predstaveni/lolitky/ – „Čtvrtek 01.04.2027 20:00“ = 2027-04-01 20:00 ✓.
- X10 https://www.divadlox10.cz/cs/repertoar/na-zapadni-fronte-klid-zelene-koridory?e=1250 – `2027-01-13T19:30:00+01:00` „Vyprodáno“ = 19:30, `sold_out: true` ✓; `2027-02-14T15:00` „Vstupenky“ = 15:00, `sold_out: false` ✓.
- Studio Hrdinů https://www.studiohrdinu.cz/program/ – `data-date="2027-01-11 19:00:00"` „Jan Horák: Trpaslíci (režie: Jan Horák)“ = 2027-01-11 19:00 ✓; `2027-02-15 20:00:00` „Daniil Charms / Jan Horák: Stařena“ = 2027-02-15 20:00 ✓.
- NoD https://nod.roxy.cz/events/detail/827/michaeluv-mashup/2027-01-12 – „Út 12/01/2027 19:30“, ďalšie „15/02 19:30“ = 2027-01-12 a 2027-02-15 19:30 ✓.
- Rubín https://www.astudiorubin.cz/program – `data-goout-datetime="2027-01-09 17:00"` „V zrcadlové síni“ ✓; `2027-02-11 19:30` „Plán B“ ✓.

### Otvorené
- Obrázok podniku Studio Hrdinů: Matej v `0c8d2c5` doplnil `image_url` zo `static.goout.cloud` (zdroj `studiohrdinu.cz/en/kontakty/`) – zadanie pôvodne vylučovalo CDN GoOut; ponechané ako Matejovo rozhodnutie, v `decisions.md` zatiaľ nezapísané. Akcie Studia Hrdinů sú bez obrázkov.
- 89 scénických akcií bez žánru; burleska a talk-show formáty nemajú miesto v `stage_genres` (návrh žánrov = rozhodnutie Mateja).
- Úbytok fetch → dáta pri NoD (1) a Rubíne (2) neoverený.
- Školské predstavenia: v dátach ráno len 3 akcie (Studio Hrdinů FAMUFEST43 2027-02-17, NoD „RICHARD 3, 2, 1... TEĎ!“ 2027-02-09, Rubín „Klovošrot“ 2027-02-27), žiadna nie je zdrojom označená „pro školy“ → ponechané.
