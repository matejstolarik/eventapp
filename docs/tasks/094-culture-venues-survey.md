# 094: Prieskum alternatívnych kultúrnych podnikov (divadlo, performance, kultúrne centrá)

## Zadanie

Zadal: hlavný chat (Matej), 2026-12-04. **Len prieskum** – žiadne adaptéry, `venues.json`, pipeline ani appka. Nič sa nepridáva; o pridaní rozhodne Matej podľa reportu. Spustiť **po 093**.

**Prečo:** appka má zatiaľ prevažne hudobné podniky; Matej chce aj **vyslovene kultúrne miesta – alternatívne/nezávislé divadlá, performance a kultúrne centrá**, ktoré sedia k charakteru appky (malé, nezávislé, scéna; nie veľké kamenné divadlá typu Národné divadlo či Vinohrady, nie komerčné muzikálové scény). Tanec/nový cirkus, kiná a galérie **nie sú** cieľ (môžu byť súčasťou programu kultúrneho centra).

**Metóda a pravidlá ako `083-venue-survey-v1-expansion.md`** (prečítaj zadanie a report 083 a 088): body 1–14 pre každý podnik, vzorky do `tests/fixtures/survey3/`, ra.co nikdy, GoOut/predpredaj/IG/FB nie sú zdroj programu, ohľaduplne (1 požiadavka/s, cache, max ~15 požiadaviek na podnik), nič nedomýšľať, nový typ zdroja len popísať.

### Krok 1 – užší výber (rýchly, max ~3 požiadavky na kandidáta)
Isté (Matej ich chce): **Venuše ve Švehlovce** (`venuse-ve-svehlovce.cz`, Slavíkova 22), **Divadlo X10**.
Ďalší kandidáti (zoznam hlavného chatu, **neoverený** – over, či fungujú a kde majú program; môžeš pridať vlastných, ak lepšie sedia): Studio Hrdinů, Alfred ve dvoře, NoD (nad ROXY), Punctum, Vnitroblock, Pragovka, Žižkostel, La Fabrika, Atrium Žižkov, KC Klubovna, Divadlo Na zábradlí, Švandovo divadlo, Jatka78, Studio ALTA.
Pre každého: funguje? (aktuálny program na vlastnom webe), charakter (alternatívny/nezávislý vs. kamenný/komerčný), čo prevažuje v programe (divadlo/performance/diskusie/koncerty). Výsledok: **poradie 10 najvhodnejších vrátane Venuše a X10** so zdôvodnením a zoznam vyradených s dôvodom (1 riadok).

### Krok 2 – plný prieskum 10 vybraných (body 1–14 ako 083)
Navyše pre kultúrne podniky:
- **Repertoár:** počet predstavení vs. počet jedinečných titulov v okne 180 dní (reprízy) – dôležité pre počet akcií v appke aj náklady AI (cena ~0,005 $ na akciu pri prvom doplnení).
- **Typ a podtyp kultúry** podľa nášho modelu (`docs/data-model.md`, podtypy kultúry) – navrhni, ako by sa akcie zaradili; čo by sa nezmestilo.
- **Jazyk predstavení** (napr. „v angličtine“, titulky) – ak web uvádza.
- **Viac scén/sál** v podniku – ako sa líšia v programe.
- Kapacita so zdrojom, obrázok miesta (fotka/logo, rozmery), IG, návrh štítkov (typ, charakter vrátane `queer-friendly` len s doloženým zdrojom – pri Venuši napr. festival WILD!).

## Report
- Výsledok kroku 1 (poradie + vyradení).
- Tabuľka bodov 1–14 + stĺpce navyše; **Excel `docs/tasks/094/culture-venues-survey.xlsx`** v rovnakom formáte ako 083/088 (náročnosť farebne).
- Pre každý z 10: **odporúčanie** pridať / pridať s výhradou (aká) / nepridávať (prečo), odhad počtu akcií za 180 dní a odhad nákladov AI na prvé doplnenie.
- Súhrn: koľko akcií by všetkých 10 pridalo do appky a ako by to zmenilo pomer hudba/kultúra (z posledného `events.json`, uveď príkaz).
- Pipeline sa nespúšťa; čísla sú z prieskumu webov (uveď dátum).

## Report (výsledok, 2026-12-04)

**Commit:** fixtures + Excel + report v jednom commite (hash v zhrnutí pre hlavný chat).
**Stav:** krok 1 aj krok 2 hotové; pri Alfred ve dvoře a Žižkostel je odporúčanie „počkať / nepridávať“.

Pipeline sa nespúšťal (zadanie: len prieskum). **Počty akcií sú z prieskumu webov 2026-12-04**, spočítané skriptom z uložených odpovedí (`tests/fixtures/survey3/`), okno 4. 12. 2026 – 2. 6. 2027. Sťahovanie: `requests` s User-Agentom pipeline (`pipeline/fetch.py`), 1 s medzi požiadavkami na web, lokálna cache, robots.txt skontrolovaný (všetky povolené). Spolu ~120 požiadaviek (≈90 s odpoveďou 200). Najviac: Venuše 18 (vrátane robots, JS témy a 3 POST na „Další“), Punctum 13 (vrátane JS aplikácie), ostatné ≤ 9. ra.co, GoOut ani IG/FB sa neotvárali (GoOut je len odkaz na lístky – zapísané).

Plné znenie: **`docs/tasks/094/culture-venues-survey.xlsx`**. Hárok **Podniky**: stĺpce ako v 083/088 + charakter, repertoár, horizont, odhad tempa, náklady AI, typ/podtyp kultúry, jazyk, scény, návrh štítkov, odporúčanie; náročnosť je farebne. Hárok **Krok 1 – výber**: poradie a vyradení. Fixtures (19): `venuse_home.html`, `venuse_loadmore_p2.html`, `venuse_detail.html`, `x10_program.html`, `x10_detail.html`, `studiohrdinu_program.html`, `studiohrdinu_detail.html`, `alfred_program.html`, `alfred_detail.html`, `nod_home.html`, `nod_detail.html`, `rubin_program.html`, `rubin_detail.html`, `punctum_rss.xml`, `zizkostel_program.html`, `lafabrika_program.html`, `lafabrika_detail.html`, `nazabradli_program.html`, `nazabradli_detail.html`.

### Krok 1 – výber
Poradie 10: **1 Venuše ve Švehlovce, 2 Divadlo X10, 3 Studio Hrdinů, 4 NoD, 5 A studio Rubín, 6 Divadlo Na zábradlí, 7 La Fabrika, 8 Punctum, 9 Alfred ve dvoře, 10 Žižkostel.** Vlastný návrh navyše: A studio Rubín (zaradený) a Divadlo Kampa (vyradené).
Vyradení:
- Švandovo divadlo – veľké mestské repertoárové divadlo (Velký sál), mimo charakteru appky.
- Jatka78 – prevažne nový cirkus (Cirk La Putyka), ten nie je cieľ.
- Studio ALTA – súčasný tanec a pohyb, ten nie je cieľ.
- Atrium Žižkov – prevažne koncerty (jazz, klasika) a galéria; patrí do hudobného prieskumu.
- KC Klubovna (Dejvice, web `dejvicka-klubovna.cz`) – prevažne koncerty, DJ a podcasty; patrí do hudobného prieskumu.
- Vnitroblock – kaviareň, prenájom priestorov, trhy a tanečné štúdio; nie je to kultúrna scéna.
- Pragovka – komerčný areál (trhy, detské workshopy, prednášky), kalendár beží cez JS (stránka 2 MB).
- Divadlo Kampa – prevažne detský repertoár.

### Tabuľka (stručne)

| Podnik | Zdroj | Náročnosť | Predstavení / titulov (okno) | Horizont | Odhad / 180 d (tempo) | Čas | Cena | Jazyk | Kapacita | IG | Odporúčanie |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Venuše ve Švehlovce | HTML + POST „Další“ | parser | 52 / 19 | 11. 6. 2027 | ~50–55 | áno | nie | – | nezistené | venuse.ve.svehlovce | **pridať** |
| Divadlo X10 | HTML, ISO `<time>` | parser | 30 / 12 | 30. 3. 2027 | ~45 | áno | nie | „Anglické titulky“ 1× | nezistené | divadlox10 | **pridať** |
| Studio Hrdinů | HTML, schema.org microdata | parser | 32 / 18 | 15. 4. 2027 | ~55 | áno | nie | EN titulky v detaile | nezistené | studiohrdinu | **pridať** (obrázky na CDN GoOut) |
| NoD | HTML (`data-date`, hashtagy) | parser | 52 / 17 | 25. 3. 2027 | ~80 | len v detaile | v detaile | – | 160 sediacich / 250 stojacich | nodprague | **pridať** (s detailom) |
| A studio Rubín | HTML (`data-goout-datetime`) | parser | 30 / 20 | 14. 5. 2027 | ~70 | áno | nie | – | 65 | a_studio_rubin | **pridať** |
| Divadlo Na zábradlí | HTML (kotvy `eventD-MM-YYYY`) | parser | 69 / 26 | 27. 2. 2027 | ~140 | áno | nie | EN titulky 22×, DE 1× | nezistené | nazabradli | pridať s výhradou |
| La Fabrika | JSON-LD ItemList | rýchle | 55 / 22 | 15. 4. 2027 | ~95 | áno | nie | – | nezistené | lafabrikaprague | pridať s výhradou |
| Punctum | RSS + iCal `dtstart` | rýchle | 21 / 16 | 12. 1. 2027 | ~120 | áno | v texte | EN/CZ | nezistené | punctum_krasovka | pridať s výhradou |
| Alfred ve dvoře | HTML tabuľka | parser | 9 / 5 | 20. 12. 2026 | nezistené | áno | nie | – | 85–100 + 20 | alfredvedvore | **počkať** |
| Žižkostel | HTML Drupal, 5 strán | parser | 16 / 16 | 25. 1. 2027 | ~90 (divadlo ~30) | áno | nie | – | nezistené | nezistené | **nepridávať** (teraz) |

Nikde nie je odkaz na RA. Všetky weby odpovedajú bez prehliadača. Punctum je JS aplikácia, ale RSS je úplné. Žiadny podnik nemá program len na GoOut; lístky cez GoOut má väčšina (len ako odkaz).

### Odporúčania a dôležité zistenia
- **Venuše – PRIDAŤ.** Titulka ukáže 6 akcií, ďalších 50 vráti POST `/wp-content/themes/divadlovenuse/services/load-more-posts.php` (`loadmore=load-more-posts&loadmore-count=6&category=program&page=2`; parameter `page` sa ignoruje, vždy vráti nasledujúcich 50). Dnes to stačí do 11. 6. 2027, ale pri väčšom programe by sa zvyšok nedal načítať. Dátum je bez roka (deň a názov mesiaca), rok treba odvodiť. Štítky: Tanec, Činohra, Experiment, Performance, Queer, Zrušeno. **`queer-friendly` je doložený**: festival WILD! je podľa webu „divadelní přehlídka zaměřená na queer a LGBT+ tematiku“ (`/festivaly/`, `/o-nas/`), štítok Queer je pri 8 akciách. Obrázok miesta: og:image `/o-nas/` 1472×853.
- **X10 – PRIDAŤ.** Najčistejší HTML: jedna stránka, `<time datetime>` s pásmom, štítky Host/Derniéra/Anglické titulky, „Vyprodáno“. Školské predstavenia o 9:00 (Mírotvůrci 7. 12.) sa dajú odlíšiť podľa času. Obrázok miesta je len og grafika 1200×630.
- **Studio Hrdinů – PRIDAŤ.** schema.org Event je v **microdata** (`itemprop`), nie v JSON-LD. Existujúci `jsonld` adaptér ho nečíta, takže treba malý html parser (`data-date` „YYYY-MM-DD HH:MM:SS“ je spoľahlivé). Obrázky sú na **CDN GoOut** (`static.goout.cloud/studiohrdinucz/…`), og:image chýba. Je to rovnaká otázka ako pri Lucerna Music Bar v 083 → **rozhodnutie Mateja**.
- **NoD – PRIDAŤ.** Výpis má dátum (`data-date`) a kategóriu (#divadlo, #galerie…), čas a cenu má len detail (19:30, „400 Kč / 300 Kč“). JSON-LD v detaile má `startDate: "-0001-11-30T00:00"`, je teda chybné a treba brať HTML. Výstavy (rozsah dátumov) sa dajú vyradiť cez #galerie. **Prekryv s ROXY:** jedna akcia v `events.json` od ROXY spomína NoD, pri pridávaní treba skontrolovať duplicity. Program tvorí veľa impro a stand-upu.
- **A studio Rubín – PRIDAŤ.** Jednoduché (`data-goout-datetime`), kapacita 65 (`/o-divadle`). Marec a apríl ešte nie sú zverejnené.
- **Na zábradlí – PRIDAŤ S VÝHRADOU.** Technicky ľahké a najviac predstavení (69 za 3 mesiace). Je to však **mestské repertoárové divadlo** (bližšie ku „kamennému“), aj keď s progresívnou dramaturgiou → **Matej: zapadá?** Plus: 22 predstavení „EN - English friendly“ (anglické titulky).
- **La Fabrika – PRIDAŤ S VÝHRADOU.** Technicky najľahšia: JSON-LD `ItemList` → `Event` so startDate a vypredanosťou. `_flatten_ld` dnes do `itemListElement` nevstúpi, to je malá úprava. `endDate` je vždy +1 h (podozrivé, nebrať). Výhrada je charakter: hosťujúca, komerčnejšia scéna (hostia vrátane Činohry ND, VIP 1. rad, VÝBORNÁ SHOW 13×). Má 4 priestory na rôznych adresách (Studio 1 Komunardů 30, Slévárna Přístavní 22, Office, LAFA GALLERY Dělnická 43). Sála je len v HTML, JSON-LD má vždy „La Fabrika“.
- **Punctum – PRIDAŤ S VÝHRADOU.** RSS „upcoming events“ má iCal `dtstart` v miestnom čase. Súčasný `rss` adaptér berie dátum z `pubDate` cez UTC a čas zahodí, takže treba malú úpravu: čítať `ical:dtstart`, bez prevodu cez UTC. Výhrada: **prevažne experimentálne koncerty** (10 z 21) a ranný tanec (6×), divadla je minimum. Pridal by hlavne hudbu, nie kultúru. Program siaha len ~5 týždňov dopredu.
- **Alfred ve dvoře – POČKAŤ.** Akcia 10. 12. je „Rozlučkový večírek se stávajícím týmem“; tím, ktorý divadlo vedie od 2019, odchádza a „Divadlo pokračuje pod novou vlajkou“. Program je len do 20. 12. Odporúčam overiť znova vo februári 2027.
- **Žižkostel – NEPRIDÁVAŤ (teraz).** Je zverejnených 16 akcií do 25. 1., z toho divadlo a performance ~5. Zvyšok tvoria workshopy pre pedagógov, detské a školské akcie, tanečné večery a prenájmy. Odkazy na detail vedú na 404 (`/zizkostel.cz/pohyb-a-kultura/…`). Dátum je bez roka a stránkovanie zdieľa s archívom.

### Typ a podtyp kultúry
Väčšina akcií je `theatre`. Ďalej `performance` (Studio Hrdinů, Venuše „Performance/Experiment“), `dance` (Venuše „Tanec“), `stand-up` (NoD, Rubín) a `opening` (vernisáže NoD), u Punctum `concert`/`talk`/`film`. Nezmestia sa hlavne **improvizácia** a show formáty (IMPROvariace, ImproFamily, VÝBORNÁ SHOW, „improvizovaný podcast“) a drag/lipsync (PINKBUS). Pri `theatre` je síce scénický žáner `improv`, typ akcie však bude `theatre` alebo `stand-up` podľa AI. Ďalej bazáre a večierky (`other`). Nový typ netreba.

### Súhrn: počty, náklady AI, pomer hudba/kultúra
Príkaz (posledný `events.json`, `generated_at` 2026-12-04T10:56):
```
python -c "import json; d=json.load(open('site/events.json',encoding='utf-8')); E=[e for e in d['events'] if '2026-12-04'<=e['date']<='2027-06-02']; M={'concert','dj','party','music'}; m=sum(e.get('primary_format') in M for e in E); print(len(E), m, len(E)-m)"
```
→ v okne 853 akcií: **hudba 638 (75 %), ostatné 215 (25 %)** (theatre 72, bez formátu 40, talk 20, other 19, workshop 19, dance 13, film 12, performance 11, quiz 6, stand-up 3).

- **Všetkých 10 podnikov dnes zverejňuje 366 akcií (171 titulov)**, z toho hudobných ~17 (Punctum 10, La Fabrika ~5, Rubín 1, X10 1). Po pridaní: 1 219 akcií, **hudba ~655 (54 %), kultúra ~564 (46 %)**.
- 8 odporúčaných (bez Alfreda a Žižkostela): 341 akcií → 1 194 akcií, hudba ~655 (55 %), kultúra ~539 (45 %).
- **Náklady AI na prvé doplnenie** (0,005 $/akcia): 366 akcií ≈ **1,83 $**. Pri tempe za 180 dní (~745 akcií bez Alfreda) ≈ **3,7 $**. Reprízy sú veľké: 366 predstavení je len 171 titulov. AI cache je dnes na akciu (decisions 2026-11-17, task 052), takže každá repríza sa platí. Keby sa doplnenie prevzalo podľa titulu, stálo by to ~0,86 $. To je len nápad, neimplementované.

### Nový typ zdroja / spôsob sťahovania (neimplementované)
Nový typ zdroja netreba, všetko sú `html` parsery a malé úpravy existujúcich:
- `jsonld`: vnorený `ItemList` (La Fabrika).
- `rss`: čas a dátum z iCal `dtstart` (Punctum).
- Microdata (Studio Hrdinů): radšej jednoduchý html parser ako nová stratégia.

### Rozhodnuté samostatne
- Zaradil som A studio Rubín (vlastný návrh, cieľový charakter) namiesto Atria Žižkov a KC Klubovna, ktoré sú prevažne hudobné.
- KC Klubovna = Kulturní centrum Klubovna, Dejvice (`klubovna.povalec.cz` → `dejvicka-klubovna.cz`, podľa prague.eu).
- La Fabrika ako jeden podnik (priestory len ako sála) – návrh, Matej rozhodne.
- NoD ako samostatný podnik vedľa ROXY (vlastný web a program).

### Čo ostáva otvorené
- **Rozhodnutia Mateja:** obrázky z CDN GoOut (Studio Hrdinů), či zapadá Na zábradlí (repertoárové) a La Fabrika (komerčnejšia), Punctum (prevažne hudba).
- Kapacita nezistená: Venuše, X10, Studio Hrdinů, Na zábradlí, La Fabrika, Punctum, Žižkostel.
- Obrázky miest som neotváral (CLAUDE.md); „fotka/grafika“ je odhad z názvu a rozmerov. Rozmery plagátov X10 a Rubín neoverené.
- Venuše: POST vráti max. 50 akcií – overiť pri adaptéri, či existuje spôsob na ďalšie.
- Alfred ve dvoře: znova overiť vo februári 2027.
