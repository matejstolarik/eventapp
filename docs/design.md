# Design v1 (PWA)

Napísal hlavný chat 2026-11-09 podľa dizajnu, ktorý Matej schválil 2026-11-08 a 2026-11-09 (artefakt „EventApp – mapa“ na claude.ai, Code ho nevidí).

**Toto je záväzná predloha. Matej chce appku takmer 1:1 podľa nej.** Ak niečo v tomto súbore chýba alebo sa nedá spraviť, zastav sa a spýtaj sa, nevymýšľaj vlastné riešenie.

Podklady:
- `docs/design/screens/*.png`: snímky obrazoviek (390 × 844, @2x),
- `docs/design/html/*.html`: tie isté obrazovky ako statické HTML s presnými rozmermi, farbami, písmami a SVG ikonami. Pri pochybnosti o rozmere alebo farbe platí HTML.

Texty na snímkach sú po slovensky. Appka je primárne v češtine (SK a EN ako ďalšie jazyky). Údaje na snímkach (časy, ceny, dni, popisy) sú ilustračné.

## 1. Všeobecné

- **Tmavá appka**, hravá a farebná (inšpirácia Spotify, dating appky).
- **Písma:** nadpisy Bricolage Grotesque (500, 700), text Outfit (400–700), Google Fonts.
- **Appka tyká** („Pre teba“, „Hľadať miesto“).
- **Štítky (tagy) vždy po anglicky, malými písmenami**, bez ohľadu na jazyk appky (`party`, `dj`, `techno`, `queer-friendly`).
- **Spodná lišta je vždy viditeľná:** plávajúci tmavý pás (`#1C1C27`, výška 72, zaoblenie 36, 16 px od okrajov, 28 px od spodku). Aktívna záložka je ružová pilulka s ikonou a názvom, ostatné len sivé ikony. Záložky: **Mapa** (otvorí sa ako prvá), **Akcie**, **Miesta**, **Môj účet** (ikona osoby; vo v1 tam je zoznam „Idem“ a nastavenia).
- **Aktualizácia appky** (task 055): appka hľadá novú verziu pri štarte, pri návrate do appky a každú hodinu. Keď je nová verzia, nad spodnou lištou (12 px nad ňou, 16 px od okrajov; nad obsahom a ovládaním mapy, pod panelmi zdola – pri otvorenom paneli akcie na mape sa neukazuje, ani na stránke akcie/miesta) je tmavá karta ako toast (`#2A2838`, zaoblenie 20): text „Je dostupná nová verzia“ (CZ „Je dostupná nová verze“, EN „A new version is available“), vpravo ružové tlačidlo „Aktualizovať“ (CZ „Aktualizovat“, EN „Update“; `#FF4D8D`, text `#1A0710`) a malý sivý krížik. Ťuk na tlačidlo → appka sa obnoví v novej verzii (stav ako po novom otvorení). Zavretá karta sa znova ukáže pri ďalšom návrate do appky, kým sa neaktualizuje. Testovací prepínač `?dbg=update` kartu ukáže bez novej verzie.

- **Zmena 2026-11-19 (Matej, úloha 079): poradie záložiek Akcie, Mapa, Miesta, Môj účet; appka sa otvorí v Akciách** (nahrádza „Mapa otvorí sa ako prvá“). Poloha sa pýta pri prvom otvorení mapy.

### Názov a logo (Matej 2026-12-04, zmena názvu 2026-12-13; úloha 095)
- Appka sa volá **Fuzzer** (manifest `name`/`short_name`, `<title>`, `apple-mobile-web-app-title`). Adresa appky `https://app.fuzzer.cz/` (úloha 114); repo, kľúče `localStorage` a interné identifikátory ostávajú „eventapp“.
- Ikona „zz“: dve „z“ spojené do blesku, `#0B0A0F` na ružovej `#FF4D8D`. Zdroj: `docs/design/brand/fuzzer/` (README, PNG, SVG, favicon); `docs/design/brand/fuzz/` je archív. V appke `web/public/icons/` (manifest: `icon-192/512.png` purpose `any`, `icon-maskable-192/512.png` purpose `maskable`, `fuzzer-icon.svg`; `<head>`: `favicon.ico`, `favicon.svg`, `apple-touch-icon.png`).
- `theme_color` / `background_color` ostávajú `#111118` (README navrhuje `#0B0A0F` – nezmenené bez rozhodnutia Mateja).
- Logo s nápisom (lockup) sa v UI nepoužíva. V appke len: **uvítanie onboardingu** (A1, časť 7c) a **podpis v Môj účet** (C2): na konci obsahu obrazovky (scrolluje sa s ním, nie prilepený), vycentrovaný malý šedý podpis – ikona 16 px (štvorec `#8E8AA6`, znak `#111118`) a nápis „fuzzer“ 12 px na výšku vedľa seba v `#8E8AA6`, pod ním text verzie 11 px `#8E8AA6`: „verzia 4. 12. 2026“ (CZ „verze 4. 12. 2026“, EN „version Dec 4, 2026“) = dátum buildu/nasadenia v Prahe.

### Farby
| Účel | Farba | Tmavá dvojica (text/ikona na farbe) |
|---|---|---|
| Pozadie appky | `#111118` | |
| Plochy (lišta, karty) | `#1C1C27` | |
| Neaktívne ovládanie | `#23232F` | text `#B9B6CC` |
| Text | `#F4F2FF` | sekundárny `#B9B6CC`, terciárny `#8E8AA6` |
| **Farba appky** (Filter, aktívna záložka, Obľúbené zapnuté, hlavné tlačidlo, obľúbené srdiečka) | `#FF4D8D` ružová | `#1A0710` |
| Typ **koncert** (`concert`) | `#8B6CFF` fialová | `#14063A` |
| Typ **párty** (`party`) | `#FF8A3D` oranžová | `#2A1200` |
| Typ **DJ** (`dj` bez `party`) | `#2FD4C0` tyrkysová | `#002B26` |
| Typ **kultúra** (`theatre`, `dance`, `talk`, `stand-up`, `film`, `opening`, `workshop`, `quiz`; `stand-up` do 2026-11-17 `comedy`, task 065) | `#C6F432` limetková | `#1B2600` |
| Žánrový štítok | `#2A2838` | `#E4DEFF` |
| Štítok charakteru miesta | priehľadný, obrys `#5D5677` 1,5 px | `#F4F2FF` |

**Pravidlo: farba nesie len typ akcie.** Ovládanie nikdy nepoužíva farbu typu. Biele (`#F4F2FF` s textom `#111118`) je tlačidlo Dnes, zapnuté Všetko, tlačidlo Moja poloha a vyhľadávacie pole.

**Typ akcie pre farbu a ikonu značky** (akcia môže mať viac formátov; ak má akcia `primary_format`, ktorý je v jej formátoch, typ sa určí len z neho – task 053, hlavný interpret; inak rozhoduje prvé, čo platí): `party` → párty; inak `dj` → DJ; inak `concert` alebo `music` → koncert; inak formáty kultúry → kultúra; inak `other` → kultúra. Pri kultúre ikonu spresňuje prvý podtyp (časť Ikony).

### Ikony
Obrysové, ťah 2 px, zaoblené konce. **Zmena 2026-11-16 večer (Matej):** koncert = **elektrická gitara** (`docs/design/icons/concert-guitar.svg`, Lucide, zväčšená 1,12; nahrádza ručný mikrofón, ktorý evokoval karaoke), párty = koktailový pohár (bez zmeny), DJ = gramofón (bez zmeny). **Kultúra má ikonu podľa prvého podtypu:** `film` → klapka (`film-clapper.svg`, Lucide), `stand-up` (do task 065 `comedy`) → starý mikrofón na stojane (`comedy-mic.svg`), `dance` → tancujúca postava (`dance.svg`, **plná silueta**, jediná výnimka z obrysov), ostatné podtypy a typ `other` → divadelné masky (bez zmeny). Farba ostáva farbou typu (kultúra zelená). Platí všade, kde je ikona typu: piny na mape, plocha akcie bez obrázka (Akcie, karta na mape, stránka akcie), Miesta. Presné SVG sú v `docs/design/icons/` (ostatné v `docs/design/html/`).

## 2. Mapa (`01-mapa-piny-mena.png`, `02-mapa-vybrany-pin-ziara.png`; prepracované 2026-11-10, staré `01-mapa.png`, `01-mapa-piny.png`, `02-mapa-panel.png`, `02-mapa-vybrany-pin-karta.png` už neplatia)

- **Knižnica MapLibre GL JS, podklad OpenFreeMap** (bez kľúča). **Štýl: hotový overený tmavý štýl pre schému OpenMapTiles (napr. Dark Matter, licencia umožňuje úpravy), prefarbený do palety variantu A** (zem `#1E1E2A`, voda `#1D3352` všade rovnaká, parky `#1C2E24`, ulice `#34344A`/`#4A4A66`/`#5E5E7E`, text `#B4B0CC`). Vlastné skladanie štýlu po vrstvách sa nerobí (3 neúspešné pokusy). **Najväčšie oddialenie = celá Praha** (pri väčšom sú dáta dlaždíc zjednodušené). Popisy: štvrte, ulice, Vltava a ostrovy; **stanice metra a dôležité budovy ako malé sivé ikonky** (pozri nižšie Ikonky metra a budov). Farby liniek metra sa nepoužívajú (farba patrí len typom akcií).
- Mapa je **na celú obrazovku**, posúva sa **jedným prstom**, priblíženie dvoma. (Nie „dva prsty na posun“, to je pre mapy vložené v stránke.)
- **Na mape sú len miesta, ktoré majú akciu vo zvolenom dni.** Miesto bez akcie sa neukazuje.
- **Značka = pin** (kvapka so stredne ostrým hrotom dole, presný tvar v `01-mapa-piny-mena.html`): plochý, vo farbe typu, bez času, v strede tmavý kruh 36 px s ikonou typu 22 px vo farbe typu. **Tieň pod pinom** (`drop-shadow`), aby pin pôsobil, že je nad mapou. Žiadne 3D prechody.
  - Obľúbené miesto: biely odznak 20 px vpravo hore s čiernym vyplneným srdiečkom.
  - Viac akcií v ten deň: tmavý odznak `+1`, `+2` vľavo hore (pozadie `#111118`, biely text a obrys).
  - **Akcia, ktorá už skončila, sa na mape neukazuje.** Skončená = podľa pravidla „Kedy akcia beží“ (nižšie, Matej 2026-11-16).
  - **Práve prebiehajúca akcia:** okolo kruhu pinu pulzuje žiara vo farbe typu (1,6 s, kód v `01-mapa-piny.html`, trieda `.pinlive`; pri `prefers-reduced-motion` statický prstenec).
  - **Meno miesta pod pinom** (Matej 2026-11-10): Outfit 12/600, `#E4E2EE`, tmavý obrys textu, od priblíženia ~13 (pri celej Prahe bez mien). Pri kolízii mien sa skryje meno s nižšou prioritou (priorita: vybraný > prebiehajúca akcia > obľúbené > ostatné); **pin sa nikdy neskryje**.
  - **Vybraný pin** (po ťuknutí, `02-mapa-vybrany-pin-ziara.png`): **zväčší sa (1,22×, od hrotu) a dostane jemnú žiaru vo farbe typu**, meno pod ním biele a tučné (13/800). **Žiadna pilulka, žiadny biely obrys, žiadna bodka.** Vybraný pin je **vždy navrchu** (nad ostatnými pinmi aj menami).
- **Animácie (Matej 2026-11-10: „živé, ale nie chaotické“):**
  - **Výber pinu:** plynulé zväčšenie a objavenie žiary (220 ms, `ease-out`); **zrušenie výberu = opačná animácia** (zmenšenie, žiara zmizne). Pri prepnutí na iný pin (ťuknutím alebo šípkou) sa starý zmenší a nový zväčší naraz.
  - **Karta** sa pri prvom otvorení vysunie zdola (150 ms) a pri zatvorení zasunie. **Pri prepnutí šípkou alebo na iný pin sa karta nehýbe, len sa okamžite vymení obsah** (animuje sa len pin). (Matej 2026-11-10)
  - **Zmena dňa alebo filtra:** nové piny sa jemne objavia (krátke zväčšenie z ~0,8 a zosvetlenie, 180 ms, mierne postupne), zmiznuté zmiznú. Žiadne poskakovanie ani padanie zhora.
  - Nič sa nehýbe samo okrem pulzu prebiehajúcej akcie. Pri `prefers-reduced-motion` sa animácie vypnú (okamžitá zmena).
- **Ikonky:** **len stanice metra** (Matej 2026-11-10: ostatná doprava robí chaos), tlmene sivé (ikona metra zo sprite prefarbená na `#B9B6CC` na `#3A3A50`, alebo sivý kruh s „M“), s názvom, od priblíženia ~13. Divadlá, múzeá a pamiatky ako sivé ikonky od ~15, bez barov, reštaurácií a obchodov. Názov budovy bez ikony sa neukazuje.
- **Žiadne zhlukovanie. Piny sa môžu prekrývať**, používateľ priblíži (Matej 2026-11-09; nahrádza pravidlo „žiadna značka nesmie zmiznúť“ a posúvanie nad seba so spojnicami). Ťuk na prekryté miesto vyberie vrchný pin.
- **Horná lišta** (16 px od okrajov, 56 px od vrchu, mriežka na celú šírku, všetky prvky **výška 44**):
  1. **Deň ▾** (biele, **šírka podľa textu**, text vždy krátky: „Dnes“, „Zajtra“, „So 15. 11.“, „V noci“). Výber dňa = panel zdola: **5 možností dní** (v noci „V noci“ + 4 dni), ako šiesta **„Iný dátum“**; všetko viditeľné bez posúvania a nad spodnou lištou → malý mesačný kalendár v štýle appky, aktívne len dni v rozsahu dát (dni bez akcií stlmené).
     **Štýl panelu (Matej 2026-11-15):** rovnaký ako panel obdobia v Akciách (`11-akcie-obdobie.png`, časť 4): nadpis „Deň“ (Bricolage 20/700), riadky 48 px so zaoblením 24, vybraný deň = biela pilulka (`#F4F2FF`, text `#111118` 600), ostatné `#F4F2FF` 500, vpravo sivý dátum 13 px (`#8E8AA6`; pri „Teraz v noci“ nič (koniec sa mení, zmena 2026-11-16), pri Dnes/Zajtra dátum, pri ďalších dňoch nič), posledná položka **Iný dátum** s ikonou kalendára. Obsah a správanie ostávajú.
     - **Noc (nočný režim, zmena 2026-11-16):** medzi 0:00 a 7:00, **len kým beží aspoň jedna akcia z noci** (podľa „Kedy akcia beží“); ak nebeží nič, nočný režim nie je a „Teraz v noci“ sa v ponuke vôbec neukáže; o 7:00 vždy koniec. V nočnom režime je prvá a **predvolená** možnosť je **„Teraz v noci“** v paneli (na tlačidle krátko „V noci“; EN „Late night now“ / „Late night“; zmena 2026-11-15); po polnoci sa mapa do tohto režimu prepne sama. Obsah: akcie, ktoré **ešte bežia** podľa pravidla „Kedy akcia beží“ nižšie (koncerty a kultúra bez konca v noci prakticky nie). Pod „V noci“ nasleduje „Dnes“ (nový deň večer), „Zajtra“… Keď nočný režim skončí (skončí posledná nočná akcia, najneskôr o 7:00), „Teraz v noci“ zmizne a mapa sa prepne na Dnes. Ak po polnoci nič nebeží, mapa rovno ukáže Dnes (nový deň).
  2. Prepínač **Všetko | Obľúbené** zaberá zvyšok lišty (Filter má pevnú šírku 44); text sa nikdy neoreže ani nezalomí – pri nedostatku miesta sa zmenší okraj, potom zmizne srdiečko pri vypnutých Obľúbených, potom písmo najviac na 13 px (Matej 2026-11-10), tmavý kontajner `#23232F`, rovnako široké polovice: zapnuté Všetko = biele; zapnuté Obľúbené = ružové s **vyplneným čiernym srdiečkom**, vypnuté = obrys srdiečka.
  3. **Filter:** ružový kruh len s ikonou (bez textu), počet aktívnych filtrov ako biely odznak v rohu. Filter: formát (vrátane `party`), žáner, typ miesta, charakter, veľkosť; kombinovateľné. **Panel filtra zároveň slúži ako legenda:** typy akcií v ňom majú rovnakú farbu a ikonu ako značky. (Panel filtra ešte nie je nakreslený; navrhni ho v tomto štýle a ukáž Matejovi pred dokončením.)
- **Autorstvo mapy** (OpenFreeMap / OpenStreetMap) je povinné podľa licencie, nesmie sa odstrániť. Zobrazuje sa ako malá ikonka „i“, ktorá sa rozbalí po ťuknutí, umiestnená tak, aby nič neprekrývala (upravené 2026-11-09).
- **Kompas** (Matej 2026-11-10): keď je mapa otočená, **priamo nad tlačidlom polohy** sa ukáže biely kruh 44 px s ihlou (sever ružový); ťuk otočí mapu späť na sever a kompas zmizne. (nahradené, Matej 2026-12-26, úloha 116)
- **Zmena 2026-12-26 (Matej, úloha 116): mapa sa neotáča**, sever je vždy hore a kompas nie je. Priblíženie dvoma prstami a sklon dvoma prstami v telefóne ostávajú; na počítači s otáčaním zmizol aj sklon myšou a klávesnicou.
- **Moja poloha:** biely kruh 52 px vpravo nad spodnou lištou. Poloha len so súhlasom; bez súhlasu mapa funguje, iba bez vzdialeností.
- **Poloha mimo Prahy (Matej 2026-12-26, úloha 116):** ťuk na tlačidlo polohy mapu nepohne, ukáže sa toast (7d.10, 3 s): SK „Si mimo Prahy.“, CS „Jsi mimo Prahu.“, EN „You’re outside Prague.“ Modrá bodka sa mimo oblasti, ktorú mapa vie ukázať, nekreslí.
- **Úvodný pohľad** (Matej 2026-11-10): appka o polohu sama nežiada (len po stlačení tlačidla polohy). Ak je poloha už povolená a používateľ je do ~2 km od miesta s akciou vo zvolenom dni, mapa ukáže jeho polohu spolu s najbližšími akciami; inak centrum Prahy so všetkými akciami dňa.
- **Stav mapy sa zachováva:** pri prechode na stránku akcie, inú záložku alebo do pozadia a späť ostane mapa presne ako bola (poloha, priblíženie, otočenie, deň, filter, vybraný pin a karta).
- ~~**Akcie mimo obrazovky** (odznaky na okrajoch)~~ **zrušené 2026-11-10** (Matej: prekrývali sa so šípkami). Náhrada: počty pri šípkach karty (časť 3).
- **Vrstvy:** piny (aj vybraný) sú vždy **pod** ovládaním appky (horná lišta, karta, šípky, tlačidlá, spodná lišta, odznaky).
- **Vybraný pin pod ovládaním:** ak je vybraný pin (alebo jeho meno) zakrytý kartou, hornou lištou alebo tlačidlami, mapa sa plynule posunie len o toľko, aby bol vo voľnej časti (ako Google Maps). Inak sa mapa pri výbere nehýbe.
- **Miesta tesne pri sebe:** polohy sú skutočné (Fuchs2 a Bike Jesus z obrysu budovy v OSM). Ak sú dva piny na obrazovke bližšie ako ~20 px, zobrazia sa vodorovne mierne od seba (prekrytie asi do polovice, ako Google Maps), hroty pri ich bodoch. **Rozostúpenie mien len ak sa mená naozaj prekrývajú** (napr. Roxy a EPIC majú iný zvislý rozostup, tam nič). **Dvojica s prekrývajúcimi sa menami** (Fuchs2 + Bike Jesus) má **jedno spoločné meno** „Bike Jesus · Fuchs2“ (západ · východ) vycentrované pod dvojicou. **Po výbere** jedného z nich sa ukáže **len meno vybraného, rovno pod jeho pinom** (bez posunu). (Matej 2026-11-10) Pravidlá kolízií s ostatnými menami platia ďalej. (Matej 2026-11-10: skryť jedno z mien dvojice nie je riešenie.)
- **Karta sa zachováva aj pri návrate zo stránky akcie** (rovnaké miesto a akcia).

**Kedy akcia beží (platí pre pulz aj zobrazenie na mape, v Akciách a v Jdu; Matej 2026-11-16):**
- so známym koncom: od začiatku do konca;
- bez konca, `party`/`dj` alebo miesto `late-night`: do **zatvorenia miesta** v daný deň (pole `closing` miesta, `data-model.md`), ak ho nepoznáme, **do 3:00** (radšej akciu nezobraziť, než poslať človeka pred zatvorený podnik);
- bez konca, ostatné: **3 hodiny** od začiatku;
- bez času začiatku: beží celý deň do 3:00 (nepulzuje).
Skončená akcia z mapy aj zo zoznamov zmizne. Akcia z predošlého dňa sa zobrazuje najneskôr do 7:00 (koniec nočného režimu), aj keby jej koniec alebo zatvorenie bolo neskôr.

## 3. Panel akcie na mape (`02-mapa-vybrany-pin-karta.png`)

- **Otvorí sa ťuknutím na pin** (nie potiahnutím). Je to **malá karta, ktorá pláva nad spodnou lištou** (12 px od okrajov, 112 px od spodku, `#1C1C27`, zaoblenie 28, obrys `#2E2D3C`). **Prvé ťuknutie mapu nepresúva ani necentruje.**
- Obsah: vľavo obrázok 88 × 88 (zaoblenie 18), vpravo názov akcie (Bricolage 21/700) a riadok „miesto · čas · vzdialenosť“; pod tým **jeden riadok štítkov akcie** (podtyp kultúry a žánre, tmavé pilulky s textom vo farbe typu, bez štítku typu – pravidlo „Štítky akcie a typ“ v časti 4; výška 32, zaoblenie 16), vodorovne posúvateľný, pri pravom okraji sa rozplynie. **Štítky miesta (charakter) sa v karte neukazujú** (Matej 2026-11-09).
- **Viac akcií na mieste v ten deň:** potiahnutie karty doľava/doprava, bodky pod štítkami.
- **Šípky ‹ › na prechod na ďalšie miesto:** biele kruhy **40 px** nad kartou (vľavo a vpravo). **Poradie podľa polohy, aby mapa neskákala: ‹ = najbližšie miesto na západ, › = najbližšie na východ** (zoradenie podľa zemepisnej dĺžky miest s akciou vo zvolenom dni a podľa filtra). Šípka vyberie pin ďalšieho miesta, otvorí jeho kartu a **plynulo posunie mapu** tak, aby bol pin vidieť. **Na krajoch je šípka sivá a neaktívna** (ťuk nič neurobí, karta sa nezavrie). **Pri každej šípke jemný odznak s počtom miest** s akciou ďalej tým smerom (malý tmavý krúžok `#111118` s bielym číslom 11/700 v rohu šípky; pri 0 šípka sivá bez odznaku). (Matej 2026-11-10)
- **Pri otvorenej karte ostáva mapa plne ovládateľná** (posun, priblíženie, ťuk na iný pin prepne kartu); otvorenie ani zatvorenie karty nemení polohu mapy. **Späť** (systémové/prehliadač) kartu zavrie. Priblíženie dvoma prstami nikdy nezväčšuje celú appku.
- **Ťuknutie na kartu otvorí stránku akcie.**
- Chýba obrázok → ikona typu akcie na farebnom pozadí typu.

## 4. Akcie (`10-akcie-mriezka.png`, `11-akcie-obdobie.png`, `12-akcie-hladanie.png`; prepracované 2026-11-15, staré `03-akcie-riadky.png` a `04-akcie-zoznam.png` už neplatia)

Jeden zoznam akcií (mriežka) a nad ním filtre, ktoré sa dajú ľubovoľne kombinovať: **kedy** (práve jedno obdobie) a **čo** (Pre teba, Nové, Filter, hľadanie). Riadky ako Netflix nie sú.

**Hlavička** (odsadenie 52 px zhora, 16 px zo strán, medzery 14 px):
- Nadpis **Akcie** (Bricolage 32/700) a vpravo okrúhle tlačidlo **lupy** 44 px (`#23232F`, ikona `#F4F2FF`).
- **Hľadanie:** ťuk na lupu → biele pole 44 px (zaoblenie 22, ikona lupy, text 15/500, kurzor `#FF4D8D`) sa roztiahne od lupy doľava cez nadpis, lupa sa zmení na krížik. Animácia 200 ms (šírka + priehľadnosť nadpisu), oboma smermi; **nič pod hlavičkou sa neposúva**. Klávesnica sa otvorí hneď. Hľadá sa v názve akcie, mene miesta a štítkoch (bez diakritiky, bez ohľadu na veľkosť písmen). Počas hľadania sa obdobie samo prepne na **Kedykoľvek** (vidno v lište); po zavretí hľadania sa vráti predošlé obdobie a text sa vymaže. Pre teba, Nové a Filter platia aj pri hľadaní.
- **Lišta:** biele tlačidlo **obdobia** 44 px s šípkou (rovnaké ako „Dnes ▾“ na mape), čipy **Pre teba** (ikona iskier, nie srdiečko) a **Nové** (40 px, vypnuté `#23232F` / `#B9B6CC`, zapnuté ružové `#FF4D8D` / `#1A0710`), vpravo ružový **Filter** 44 px (rovnaký ako na mape, s odznakom počtu). Filter je vždy na mieste; **celý pás vľavo od Filtra (tlačidlo obdobia + Pre teba + Nové) sa posúva prstom vodorovne** (aj v kompaktnej lište), plynulo ako natívny posun. **Na oboch okrajoch pásu sa obsah rozplynie** (nie odrezanie do čiernej); za posledným čipom je okraj široký ako rozplynutie, aby sa dal čip odsunúť úplne mimo rozplynutú časť a stál normálne vedľa Filtra (Matej 2026-11-16 večer). **Čip Nové je preložený** (SK/CZ „Nové“, EN „New“); anglické **„new“** je len odznak na obrázku karty (oprava 047, Matej 2026-11-16 večer).
- **Riadok pod lištou** (13 px, `#8E8AA6`): vľavo počet („12 akcií · 3 pre teba“; pri zapnutom Pre teba „9 akcií pre teba“), vpravo **Zoradiť: dátum ▾** (hodnota `#F4F2FF` 600). ~~Pri **Kedykoľvek** sa počet nezobrazuje~~ **Zmena 2026-11-19 (Matej, úloha 077): počet sa zobrazuje pri každom období, aj pri Kedykoľvek** („372 akcií“).
- **Zmena 2026-12-26 (Matej, úloha 116):** počet je „x akcií · x pre teba“ aj pri zapnutom Pre teba (nahrádza „9 akcií pre teba“).
- **Pri scrolle (`13-akcie-zbalene.png`, Matej 2026-11-15):** nadpis a riadok s počtom/zoradením odídu so zoznamom; hore ostane prilepená **kompaktná lišta** (pozadie `#111118`, tieň nadol): obdobie, Pre teba, Nové, **lupa** (okrúhla 44 px `#23232F`, presunie sa sem z hlavičky) a Filter. Pri scrolle naspäť navrch sa hlavička rozbalí. Ťuk na lupu v kompaktnej lište: zoznam sa vyroluje navrch, hlavička sa rozbalí a otvorí sa hľadanie.
- **Zmena = navrch:** po akejkoľvek zmene (obdobie, Pre teba, Nové, filter, zoradenie, text hľadania) sa zoznam plynulo vyroluje navrch a hlavička sa rozbalí.
- **Šípka navrch:** okrúhle tlačidlo 44 px (`#23232F`, biela šípka nahor, tieň) vpravo 16 px, nad spodnou lištou (spodok 116 px); objaví sa po odscrollovaní ~2 výšok obrazovky (prelínanie 150 ms), ťuk → plynulý scroll navrch, potom zmizne. Rovnako v Miestach (časť 5).
- **Ťuk na aktívnu záložku** v spodnej lište (Akcie, Miesta) vyroluje zoznam navrch.
- ~~Štítok `alternative` sa zobrazuje ako `alt`~~ **Zrušené 2026-11-19 (Matej, úloha 076): štítok sa všade zobrazuje celý `alternative`** (zobrazuje sa najmä pri podnikoch a vo filtri, kde je štítkov málo; má byť jasný).

**Noc v Akciách (Matej 2026-11-16):** počas nočného režimu (rovnako ako na mape: 0:00–7:00, len kým niečo z noci beží) je v paneli obdobia prvá a predvolená možnosť **„Teraz v noci“** (na tlačidle „V noci“) s rovnakým obsahom ako na mape; **Dnes** = nový kalendárny deň (ako na mape). Keď nočný režim skončí, možnosť zmizne a ak bola vybraná, prepne sa na Dnes.

**Obdobie** (panel zdola ako výber dňa na mape, `11`): nadpis „Obdobie“, prvá položka **Kedykoľvek** s ikonou nekonečna a textom „všetky akcie“, oddelená čiarou od ostatných; potom **Dnes**, **Zajtra**, **Tento víkend**, **Najbližších 7 dní**, **Najbližších 30 dní** (vpravo sivý rozsah dátumov), **Iný dátum** (ikona kalendára → mesačný kalendár ako na mape, výber intervalu: prvý ťuk začiatok, druhý koniec; dvakrát ten istý deň = jeden deň). Vybraná položka = biela pilulka. Rovnaký štýl panelu má od 2026-11-15 aj výber dňa na mape (časť 2). Na tlačidle krátky text: „Dnes“, „Zajtra“, „Víkend“, „7 dní“, „30 dní“, „Kedykoľvek“, „20.–24. 11.“
- **Dnes = kalendárny deň od polnoci** (zmena 2026-11-16, nahrádza hranicu dňa o 5:00 z 2026-11-03); čo z predošlého večera ešte beží, ukazuje nočný režim. **Tento víkend** = piatok až nedeľa; po–št najbližší víkend, pi–ne zvyšok aktuálneho. **7 a 30 dní** sú posuvné od dneška vrátane.
- **Predvolene Dnes**; appka si pamätá naposledy vybrané obdobie (lokálne).

**Pre teba:** akcia v obľúbenom mieste alebo so žánrom/štítkom z preferencií používateľa (preferencie zatiaľ nie sú, dovtedy len obľúbené miesta). Vypnuté = všetky akcie, akcie pre teba majú na obrázku odznak **pre teba**. Zapnuté = len akcie pre teba.

**Zmena 2026-11-19 (Matej, úloha 079) – nové pravidlo Pre teba (nahrádza „obľúbené miesto = pre teba“):** preferencie = obľúbené miesta (srdiečka), typy (koncert, DJ, párty, kultúra + podtypy kultúry), zastrešujúce hudobné žánre (najviac 5). Akcia je pre teba, keď: (1) **typ sedí vždy** – ak má používateľ vybraté typy a typ akcie medzi nimi nie je, akcia pre teba nie je (ani v obľúbenom mieste); bez vybratých typov sa typ nekontroluje; (2) **hudba** (koncert, DJ, párty): obľúbené miesto **alebo** zastrešujúci žáner akcie medzi obľúbenými žánrami; (3) **kultúra:** podtyp akcie medzi vybratými podtypmi; kultúra bez vybratého podtypu → kultúrna akcia v obľúbenom mieste; (4) bez akýchkoľvek preferencií nie je pre teba nič. Zapínač Obľúbené (mapa) ďalej ukazuje všetko z obľúbených miest. Pre teba samo nič neskrýva (len odznak), pri zapnutom čipe ukáže len akcie pre teba; filter má prednosť.

**Zmena 2026-11-21 (Matej, úloha 087) – Pre teba ako zhoda v dvoch stupňoch (nahrádza áno/nie z bloku 079 vyššie):** každá akcia má **skóre 0–100**: (1) **typ je brána** – vybraté typy a typ akcie medzi nimi nie je → 0; (2) **žánre bez poradia (model D):** žáner akcie je zhodný, ak niektoré jeho zastrešujúce je v obľúbených žánroch; aspoň jeden zhodný → **50 + 30 × zhodné ÷ všetky žánre akcie**, žiadny → 0 (body len za miesto); akcia bez žánrov alebo používateľ bez obľúbených žánrov → 40 (pri sediacom type; bez vybratých typov len v obľúbenom mieste); (3) **kultúra:** podtyp medzi vybratými → 80, kultúra bez podtypov → 40, iný podtyp → 0; (4) **obľúbené miesto +20**, strop 100; bez preferencií 0. **Stupne:** ✦✦ „Presne pre teba“ ≥ 75, ✦ „Mohlo by ťa baviť“ 40–74, pod 40 nič (texty sa v UI nezobrazujú). **Odznak ✦✦** = dve iskry vedľa seba v tom istom štýle a mieste ako ✦ (vľavo hore na obrázku, bez textu a pozadia, s obrysom) – Akcie, karta na mape. Počet „· N pre teba“ = ✦ aj ✦✦. **Čip Pre teba** len filtruje (skóre ≥ 40). **Zoradenie „najlepšia zhoda“** (cs nejlepší shoda, en best match; malými ako ostatné položky): skóre zostupne, pri rovnosti dátum/čas; v ponuke **len pri zapnutom čipe**. Zapnutie čipu prepne na najlepšiu zhodu; vypnutie vráti zoradenie spred zapnutia, ak je stále najlepšia zhoda (ručne zmenené zoradenie ostáva). Mapa zoradenie nemá.

**Zmena 2026-12-26 (Matej, úloha 116, pokus) – platí pred blokmi 079 a 087, kde sa líši (skóre a brána typu bez zmeny):**
- **Pre teba je zoradenie, nie filter.** Zapnutý čip nič neskryje, zoradí podľa skóre zostupne, pri rovnosti podľa dátumu a času; akcie so skóre 0 sú na konci. Bez deliacej čiary a nadpisu.
- Pri zapnutom čipe je vpravo „Zoradiť: najlepšia zhoda“ bez iskry. Výber iného zoradenia Pre teba vypne; vypnutie čipu vráti zoradenie spred zapnutia.
- **Jedna ✦ namiesto dvoch stupňov:** skóre ≥ 40. Ráta ju aj počítadlo „x pre teba“.
- **✦ nie je na obrázku:** `SparkleIcon` 12 px `#FF4D8D` bez obrysu, medzera 3 px, na začiatku riadku „dátum · čas · miesto“. Na karte na mape na začiatku riadku „miesto · čas · vzdialenosť“, v ukážke na obrazovke Hotovo na začiatku druhého riadku kostry. Nahrádza odznak z 070 a ✦✦ z 087. Program podniku a stránka akcie ✦ nemali a nemajú. (nahradené, Matej 2026-12-27)
- **Zmena 2026-12-27 (Matej): ✦ späť vľavo hore na obrázku ako v 070** (18 px `#FF4D8D`, bez pozadia, čierny obrys 1,25 px, 5 px od okrajov) – Akcie, karta na mape aj ukážka na obrazovke Hotovo. Pri dátume ✦ nie je. Ostáva len jedna ✦ (≥ 40).
- **Veta o Pre teba na obrazovke Hotovo (Matej 2026-12-27):** SK „Akcie, ktoré by ťa mohli baviť, označíme ✦. S tlačidlom Pre teba uvidíš najprv to, čo ti sedí.“, CS „Akce, které by tě mohly bavit, označíme ✦. S tlačítkem Pro tebe uvidíš nejdřív to, co ti sedí.“, EN „We'll mark events you might like with ✦. With the For you button, you'll see what suits you first.“ Bodka za iskrou sa nezalomí na nový riadok.
- Bez preferencií a pri „len typy“ ostáva karta „Nastaviť“ (080, 091).
**Nové:** akcia s `first_seen` za posledných 7 dní. Na obrázku biely odznak **new** (vždy anglicky); zapnutý čip ukáže len nové.

**Zoradenie** sa vyberá **malou ponukou priamo pod „Zoradiť“** (dve položky, rýchly výber, nie panel zdola; **ťuk na položku ponuku hneď zavrie**; Späť ju zatvorí; Matej 2026-11-16 večer): **dátum** (predvolené; pri jednodňovom období – Dnes, Zajtra, Iný dátum s jedným dňom – sa volá **čas**, radí sa rovnako podľa dátumu a času začiatku) a **vzdialenosť**. **Bez nadpisov dní** pri akomkoľvek období a zoradení: mriežka ide súvisle bez medzier v riadkoch, dátum nesie každá karta (Matej 2026-11-15). Cena príde po doplnení cien v dátach.
- **Vzdialenosť len pri jednodňovom období** (Dnes, Zajtra, Teraz v noci, Iný dátum s jedným dňom; Matej 2026-11-16). Pri viacdňovom období sa voľba neukáže a ak bola vybraná, zoradenie sa vráti na dátum.
- **Pri jednodňovom období je vzdialenosť v ponuke vždy**, aj bez povolenej polohy (Matej 2026-11-16 večer). Ťuk bez polohy si ju vyžiada rovnako ako tlačidlo polohy na mape; po povolení sa zoradí podľa vzdialenosti. Pri odmietnutí ostane zoradenie čas a krátky toast „Na zoradenie podľa vzdialenosti povoľ polohu“.
- **Mimo Prahy (Matej 2026-12-26, úloha 116):** výber vzdialenosti nič nezoradí, ostane doterajšie zoradenie a ukáže sa toast „Si mimo Prahy.“ ako na mape.
- **Panely (obdobie, deň na mape, kalendár, zoradenie)** sú vždy nad celou obrazovkou (nie v posúvanom zozname), samy sa neposúvajú a pod nimi sa zoznam nehýbe; **Späť ich zatvorí** (nevracia o stránku). V paneli obdobia má Kedykoľvek rovnakú výšku riadku ako ostatné, deliaca čiara má len malý odstup (**medzi čiarou a Dnes nie je žiadny prázdny riadok**; Kedykoľvek pôsobí ako ďalšia položka, len oddelená čiarou). **Žiadne veľké prázdne plochy v paneloch** (Matej 2026-11-16 večer): panel prekryje aj spodnú lištu, pod poslednou položkou len bežný okraj + bezpečná oblasť telefónu; platí pre výber dňa na mape aj obdobie v Akciách.
- **Hľadanie** má v prázdnom poli text „Hľadať akciu“ (CZ „Hledat akci“, EN „Search events“).
- **Obnovenie potiahnutím (Akcie, Miesta, 2026-11-16):** vlastné v appke – po potiahnutí navrchu zoznamu sa ukáže koliesko s **kruhovou šípkou obnovenia** (nie šípkou nadol), ktoré ide s prstom a pri ťahaní sa otáča podľa vzdialenosti (ako v Gmaile/Chrome) a appka znova stiahne `events.json` bez načítania stránky (bez pásika prehliadača); natívne obnovenie Chromu vypnuté (`overscroll-behavior-y: contain` na dokumente). Funguje pri akomkoľvek počte akcií. **Rovnaký indikátor v Akciách aj Miestach** (jeden spoločný komponent). **Potiahnutie sa spustí len pri zvislom geste**: ak sa prst hýbe viac do strany (posun čipov), obnovenie sa nespustí a nebráni vodorovnému posunu.

**(Nahradené blokom „Zmena 2026-11-18 večer po 068“ hneď nižšie – platí ten; tento blok je len história.)** **Zmena 2026-11-18 večer (Matej, po teste 068) – riadok akcie „X“, nahrádza riadok A3 nižšie v týchto bodoch (ostatné z A3 platí):**
- **Obrázok nižší:** šírka **112 px**, výška = výška textového bloku vedľa (názov + riadok dátumu + štítky; najmenej 72 px), `object-fit: cover` z náhľadu 4 : 3, zaoblenie 8. Na obrázku **len „new“** (biela pilulka `#F4F2FF` / `#111118`, 10/600, **vpravo hore** 5 px od okrajov).
- **Krúžok typu sa ruší** (aj v detaile akcie). **Typ nesie farebný text štítkov** (`EVENT_TYPE_TAG_TEXT`, tmavá pilulka `#2A2838`) ako pred 068; akcia bez štítkov má jeden štítok s názvom typu farebným textom.
- Riadok štítkov: najprv **pre teba** (pilulka s ružovými iskrami `#FF4D8D`), potom štítky.
- **Oddeľovač „·“ všade v appke** (riadky akcií, karta na mape, profil miesta, stránka akcie): **jedna obyčajná medzera pred aj za bodkou, prirodzene ako v texte** – nie väčšie okraje. Príčina doterajšej nerovnosti: medzera na okraji prvku v `display:flex` sa zahodí (`EventRow.MetaLine` – chýba za bodkou, `EventPanel` – chýba pred bodkou); použiť nezalomiteľnú medzeru `\u00A0` alebo bodku ako súčasť jedného textu.
- **Program podniku a Môj účet → Akcie: presne ako pred 068** (tag `design-pre-068`), vrátane farebného textu štítkov. **Karta akcie na mape:** bez krúžku, štítky s farebným textom typu (ako pred 068); obrázok 4 : 3 a odznaky new / pre teba na začiatku riadku štítkov ostávajú z 068.

**Zmena 2026-11-19 01:19 (Matej, úloha 073):** v ponuke **Zoradiť** v Akciách tretia položka **veľkosť** (cs velikost, en size; malými písmenami a rovnako ako dátum/čas a vzdialenosť – ponuka má teraz tri položky): kapacita podniku zostupne, pri rovnakej podľa času, podniky bez kapacity na konci. Kapacita sa v riadku nezobrazuje. Nie „Populárne“ – údaj meria veľkosť podniku, nie popularitu akcie.

**Zmena 2026-11-19 (Matej, úloha 072) – platí pred blokmi nižšie:** (1) riadok Akcií: **najviac 4 pilulky vrátane ikony typu, bez rozplynutia** – štítok, ktorý sa celý nezmestí, sa nezobrazí (nahrádza „štítky s rozplynutím“); (2) jazyk podľa `navigator.languages` (prvý z cs, sk, en, inak en); v Môj účet poradie čeština, slovenčina, angličtina; (3) dátum v Môj účet → Akcie `21. 11. 2026`; (4) stránka akcie: obrázok vyšší ako 50 % obrazovky vyplní šírku a oreže sa zospodu (stred hore), celý cez Plagát; (5) Plagát: priblíženie dvoma prstami a dvojitým ťuknutím, zatvorenie len šípkou a systémovým späť.

**Zmena 2026-11-18 20:12 (Matej, úloha 071) – platí pred blokom 19:31:** (1) nové ikony kultúry `talk` (bubliny), `workshop` (kladivo a kľúč, plná), `quiz` (žiarovka), `opening` (obraz); masky ostávajú pre `theatre`, `performance` a ostatné; všade (piny, pilulka ikony, akcia bez obrázka); (2) v riadku Akcií, na karte na mape a v programe podniku sa **nezobrazujú štítky podtypov** (`film`, `stand-up`, `dance`, `theatre`, `talk`, `workshop`, `quiz`, `opening`) – typ nesie ikona; `performance` ostáva; náhradný štítok s názvom typu sa ruší; stránka akcie a Môj účet bez zmeny; (3) **ikona typu aj na karte na mape** (nahrádza „na karte na mape nie“ z 19:42); (4) **štítky vždy po anglicky** – preklady štítkov v češtine a slovenčine zrušené (nahrádza preklad `talk` zo 058), `talk & reading` → `talk`.

**Zmena 2026-11-18 19:31 (Matej, úloha 070) – doplnok k bloku nižšie:** (1) **ikona typu ako prvý štítok** – naše ikony z pinov, vo farbe `EVENT_TYPE_TAG_TEXT` na pilulke `#2A2838`, v riadku Akcií a v programe podniku (tam len ikona, nič iné); **na karte na mape nie** (19:42 – ikony typu sú na pinoch); (2) **pre teba** = ružové iskry `#FF4D8D` bez pozadia s jemným hladkým čiernym obrysom **vľavo hore na obrázku**, **new** vpravo hore – v Akciách aj na karte na mape (nie v riadku štítkov); (3) obrázok v riadku Akcií **120 × 90**, riadok 90 px. Detail akcie bez zmeny.

**Zmena 2026-11-18 neskoro večer (Matej, úloha 070) – platí pred blokom „večer po 068“ nižšie, ktorý v týchto bodoch nahrádza:**
- **Ikona typu ako prvý štítok** v riadku Akcií a v programe podniku (časť 6; tam len pridaná pred štítky, za čas, pilulka v štýle štítkov programu `#1E1D2A`): ikona pinu mapy (`typeIconSvg`, kultúra podľa podtypu) 13 px vo farbe `EVENT_TYPE_TAG_TEXT`, v pilulke ako ostatné štítky (`#2A2838`, výška 20, zaoblenie 10). **Na karte na mape nie** (ikony typu sú na pinoch).
- **Pre teba** = iskry `#FF4D8D` 18 px **bez pozadia** s čiernym obrysom 1,25 px (tá istá ikona pod ňou širším čiernym ťahom, zaoblené spoje), **vľavo hore na obrázku** (5 px od okrajov). **new** ostáva vpravo hore na obrázku. Platí v Akciách aj na karte na mape (z riadku štítkov karty new aj pre teba zmizli).
- **Riadok Akcií:** výška riadku aj obrázka **90 px**, obrázok **120 px** (4 : 3); textový blok (max. 80 px) zvislo vycentrovaný.

**Zmena 2026-11-18 večer po 068 (Matej) – platí pred blokom „riadok akcie A3“ nižšie, ktorý v týchto bodoch nahrádza:**
- **Riadok A3 len v Akciách.** Program podniku (časť 6) a Môj účet → Akcie sú **presne ako pred 068** (stav tagu `design-pre-068`, vrátane farebných štítkov).
- **Krúžok typu sa ruší všade** (zoznam, karta na mape, stránka akcie). **Typ nesie farebný text štítkov** (`EVENT_TYPE_TAG_TEXT`, tmavá pilulka `#2A2838`), ako pred 068; akcia bez štítkov má jeden štítok s názvom typu farebným textom.
- **Názov akcie 14 px** (hrúbka a farba ako doteraz), max. 2 riadky s „…“.
- **Pevná výška riadku:** riadok má vždy výšku pre **2 riadky názvu + 1 riadok „dátum · čas · miesto“ + 1 riadok štítkov**. Obrázok má **výšku textového bloku pri plnom riadku** (2 riadky názvu 14 px + riadok dátum · čas · miesto + riadok štítkov, s medzerami appky) a **šírku = výška × 4/3** (náhľad 4 : 3 celý), zaoblenie 8. Presné px doplní úloha 069 výpočtom (112 px z návrhu bol odhad). **Výpočet 069:** názov 14 px × riadkovanie 1,25 = 17,5 px na riadok → 2 riadky 35; medzera 4; „dátum · čas · miesto“ 12 px Outfit, riadkovanie `normal` = 15 (zmerané v prehliadači); medzera 4; riadok štítkov 2 + 20 → **výška riadku aj obrázka 80 px, šírka obrázka 80 × 4/3 = 106,67 px** (overené meraním v Playwright, `docs/tasks/069/meranie.json`). Keď má názov 1 riadok, celý textový blok je **zvislo vycentrovaný** (ako teraz). Štítky v jednom riadku, vpravo sa **rozplynú** (fade), nezalamujú sa.
- **Odznak new** = biela pilulka **vpravo hore na obrázku** (5 px od okrajov, 10/600). **Pre teba** ostáva ako prvá pilulka v riadku štítkov (ružové iskry `#FF4D8D`).
- **Karta akcie na mape:** bez krúžku, štítky farebným textom typu; ostatné z 068 ostáva.
- **Oddeľovač „·“ všade rovnako a prirodzene:** jedna obyčajná medzera pred a za bodkou („Dnes · 20:00 · Archa+“), žiadne extra okraje ani chýbajúce medzery; jedna spoločná funkcia na skladanie týchto riadkov (Akcie, karta na mape, Miesta, program podniku, stránka akcie).

**Zmena 2026-11-18 (Matej) – riadok akcie A3, nahrádza „Mriežku“ nižšie a pravidlo „Štítky akcie a typ“ v zoznamoch.** Dôvod: mriežka 3 stĺpcov pôsobila ako chaos (veľa akcií a farieb naraz, malé obrázky). Návrh v chate Main3 2026-11-18 (varianty A, B, A2, A3; zvolené A3 s krúžkom typu). **Záložný plán:** ak Matej nebude spokojný, skúsi sa pás 2 : 1 cez celú šírku s farebnými štítkami; ak ani to, návrat na stav pred úlohou 068 (git tag `design-pre-068`).
- **Zoznam = jeden stĺpec riadkov**, medzi riadkami 12 px, okraje 16 px. Riadok: vľavo **obrázok 4 : 3** (šírka 45 % riadku, zaoblenie 12, náhľad `image_thumb` 4 : 3; obrázok na výšku sa neoreže – celý plagát v strede na rozmazanej a stmavenej výplni z neho samého, ostatné stredový výrez; robí pipeline), vpravo zvislo na stred: **názov** (14/700 `#F4F2FF`, max. 2 riadky), **dátum · čas · miesto** (12/500 `#B9B6CC`; dátum slovom ako doteraz: „Dnes · 20:00 · Archa+“), **štítky** (jeden riadok, koľko sa zmestí, na konci miznú): pilulky `#2A2838`, text `#E4DEFF`, 11/500, **bez farby typu**; poradie ako doteraz (podtyp kultúry, žánre). Akcia bez štítkov: riadok štítkov nie je.
- **Typ akcie = krúžok s ikonou typu** v ľavom hornom rohu obrázka (6 px od okrajov): priemer 28, výplň farba typu (`#8B6CFF` / `#FF8A3D` / `#2FD4C0` / `#C6F432`), ikona typu (rovnaká ako na pinoch mapy, časť 1 Ikony – gitara, kokteil, gramofón, kultúra podľa podtypu) 16 px vo farbe `EVENT_TYPE_DARK` typu, obrys 2 px `#111118`. **Toto je jediná farba typu v riadku.** Vzhľad krúžku a ikony má zodpovedať pinu na mape (rovnaké ikony, rovnaká hrúbka ťahu, ikona opticky vycentrovaná) – má pôsobiť ako jeden znak appky, nie ako cudzí odznak.
- **Odznaky pre teba a new nie sú na obrázku** (na obrázku je len krúžok typu), ale **na začiatku riadku štítkov**: najprv **new** = biela pilulka `#F4F2FF` s textom `#111118` 11/500 (vždy anglicky; jediný biely prvok, preto prvý – Matej 2026-11-18), potom **pre teba** = pilulka len s ikonou iskier vo farbe appky `#FF4D8D` (pozadie `#2A2838`, výška ako štítky), potom štítky. Pri nedostatku miesta miznú štítky na konci, odznaky ostávajú. Akcia s odznakom a bez štítkov má riadok len s odznakmi.
- **Riadok „dátum · čas · miesto“ je vždy na jednom riadku**; dlhé meno miesta sa skráti s „…“ (dátum a čas sa nikdy neskracujú ani nezalamujú).
- **Bez obrázka:** plocha 4 : 3 vo farbe `EVENT_TYPE_DARK` typu s veľkou ikonou typu vo farbe typu v strede; krúžok vtedy nie je.
- **Rovnaký riadok** sa používa v **programe podniku** (profil miesta, časť 6) a v **Môj účet → Akcie**; **karta akcie na mape** (časť 3) má obrázok 4 : 3 (šírka 120) s krúžkom typu a sivé štítky.

**Neplatí od 2026-11-18 (nahradené riadkom A3 vyššie):** **Mriežka:** 3 stĺpce, medzera 8 px vodorovne, 16 px zvisle, karty zarovnané hore (výška podľa obsahu, žiadna prázdna medzera pod krátkym názvom). Karta:
- štvorcový **obrázok** (zaoblenie 12) – náhľad obrázka akcie; bez obrázka plocha vo farbe typu s ikonou typu. Odznaky: vľavo hore **pre teba** (tmavý `#111118`, iskry + text 10/600), vpravo hore **nové** (biely).
- **názov** (13/700 `#F4F2FF`, normálne písmo, nie veľké písmená, max. 2 riadky, potom „…“), **miesto** (12/400 `#8E8AA6`, 1 riadok s „…“) – názov výrazne, miesto tlmene (Matej 2026-11-16, variant B).
- **dátum · čas** (12/500), celé sivé `#8E8AA6` (zmena 2026-11-16: farbu nesie štítok typu, nie čas). Dátum vždy, pri dnešku a zajtrajšku slovom: „Dnes · 20:00“, „Zajtra · 22:00“, inak „Pi 20. 11. · 23:00“. **Poradie v karte: názov, potom dátum · čas, potom miesto** (Matej 2026-11-16 večer).
- **štítky** priamo **na obrázku** (spodok-ľavý roh, 6 px od okraja): výška 18, 10/500, zaoblenie 9, pozadie `rgba(17,17,24,0.9)`, **text vo farbe typu**, bez štítku typu (pravidlo nižšie; plnofarebný štítok typu zo 047 zrušený).
- **Štítky akcie a typ (Matej 2026-11-16 večer, môže sa neskôr zmeniť):** typ akcie nesie **farba textu štítkov**. Všetky štítky akcie = tmavá pilulka, **text vo farbe typu** (pre text fialovej svetlejší odtieň `#A48BFF` kvôli čitateľnosti; piny a čipy filtra ostávajú `#8B6CFF`). **Štítok typu** (`concert`, `party`, `dj`, `music`) sa v mriežke Akcií, na karte na mape a v programe miesta **nezobrazuje**; štítky = podtyp kultúry (film, theatre, talk…, prvý) a žánre. Záloha: ak akcia nemá iný štítok, ukáže sa ako štítok typ (formát) farebným textom – cieľ je, aby sa to nestávalo (žáner pri každej akcii mimo kultúry rieši dátová strana). **Výnimka: stránka akcie** – prvý štítok **plnou farbou typu s tmavým textom** (koncert/párty/DJ: formát; kultúra: prvý podtyp, napr. `film`; typ „other“ bez plného štítku), ďalšie štítky tmavé s farebným textom; slúži ako legenda farieb. Na pravom okraji obrázka sa strácajú.
- Ťuk na kartu → stránka akcie. Čo práve beží, sa tu nezvýrazňuje.

**Prázdny stav:** „Na dnes nič nemáme.“ + tlačidlo „Pozrieť 7 dní“ (pri inom období „Skúsiť Kedykoľvek“); pri zapnutom Pre teba / Nové / filtri tlačidlo „Zrušiť filtre“.

## 5. Miesta (`05-miesta.png`)
- Šípka navrch a ťuk na aktívnu záložku ako v Akciách (časť 4).
- Nadpis **Miesta**. **Hlavný prvok je vyhľadávanie:** biele pole výšky 52 „Hľadať miesto“.
- Pod ním **Všetko | Obľúbené** (rovnaký prepínač ako na mape).
- Zoznam **abecedne**: okrúhla fotka 56, názov (Bricolage 17/700), 2 štítky charakteru, vpravo srdiečko (ružové vyplnené = obľúbené, inak obrys). Ťuk na srdiečko pridá/odoberie z obľúbených.

## 6. Profil miesta (`06-profil-miesta.png`)
- Hore fotka miesta (výška 200) so stmavnutím do pozadia, tlačidlo Späť a ružové srdiečko.
- Názov (Bricolage 34/700), „adresa · vzdialenosť“.
- **Popis miesta: 2 riadky hneď pod adresou, končí „…“, pod ním odkaz „Viac o mieste“**, ktorý popis rozbalí. (Miesta dnes popis v dátach nemajú, treba pole vo `venues.json`.)
- Pod názvom, adresou a popisom rad tlačidiel v štýle stránky akcie (tmavé `#1C1C27`, zaoblenie 18, ikona + popis): **Web**, **Instagram**, **Navigovať** (Google Maps trasa na miesto). Tlačidlo bez údaja sa neukáže. „Na mape“ sa ruší. (Matej 2026-11-10)
- Štítky charakteru (obrys).
- **Srdiečko vpravo hore:** nezapnuté = biely kruh s tmavým obrysom srdiečka, zapnuté = ružový kruh s vyplneným tmavým srdiečkom.
- **Program** hneď pod tým: dátum v stĺpci (deň v týždni, číslo, mesiac), názov, čas **sivý** (zmena 2026-11-16 večer, predtým vo farbe typu), štítky s textom vo farbe typu bez štítku typu (pravidlo „Štítky akcie a typ“ v časti 4), vpravo malý obrázok. **Viac akcií v ten istý deň:** dátumový stĺpec sa ukáže raz, **zvislo vycentrovaný na celú skupinu** akcií toho dňa. **Štítky akcie:** v jednom riadku koľko sa zmestí, posledný sa rozplynie v rovnakom bode (zarovnane s koncom názvu), bez posúvania. **Rozsah:** najprv ~20 akcií, potom tlačidlo „Zobraziť viac“ (ďalších 20).
- ~~Dole tlačidlá Web, Instagram, Na mape~~ (presunuté hore, 2026-11-10).
- Cieľ: nahradiť chodenie na web a IG miesta, takže program je najdôležitejší.

## 7. Stránka akcie (`07-stranka-akcie.png`)
- **Zmena 2026-11-18 (Matej):** hore **celý obrázok bez orezu** v pôvodnom pomere strán cez celú šírku (`image_detail`, ak chýba `image_url`), najviac 70 % výšky obrazovky (**zmena 2026-11-18 19:00: najviac 50 %**, celý obrázok cez Plagát); ak je kvôli tomu užší ako obrazovka, je vycentrovaný na pozadí `#111118`. (**zrušené 2026-11-18 večer – v detaile nie je krúžok typu**; **prvý štítok je opäť plnofarebný štítok typu ako legenda**, ako pred 068, za ním farebné štítky) ~~Krúžok typu (ako v riadku A3, priemer 36, ikona 20) tesne v pravom hornom rohu obrázka~~ (8 px od horného aj pravého okraja obrázka, nie vnútri plochy; tlačidlo Späť ostáva vľavo). **Odznaky new a pre teba sa v detaile nezobrazujú.** **Štítky akcie:** všetky s **textom vo farbe typu** (`EVENT_TYPE_TAG_TEXT`) na tmavej pilulke; **prvý plnofarebný štítok typu sa ruší**. Akcia bez štítkov: jeden štítok s názvom typu farebným textom. Nahrádza „štvorec cez celú šírku“ a „prvý plnou farbou typu“ nižšie.
- (pôvodné) Hore **veľký obrázok** (štvorec cez celú šírku) so stmavnutím; tlačidlo **„Plagát“** otvorí obrázok na celú obrazovku (často je to oficiálny plagát); **Späť** zväčšenie zavrie a ostane na stránke akcie.
- Názov (Bricolage 28/700), **miesto s odkazom na profil**, „deň dátum · čas“, **len štítky akcie**: prvý plnou farbou typu, ďalšie s textom vo farbe typu (pravidlo „Štítky akcie a typ“ v časti 4). Štítky miesta tu nie sú (Matej 2026-11-09), patria do profilu miesta.
- **Hlavné tlačidlo (ružové, výška 54): Lístky**, ak má akcia `ticket_url`; inak **Stránka akcie** (pôvodný zdroj). Zdroj musí byť dostupný vždy.
- Pod tým štyri menšie tlačidlá: **Idem** (CZ „Jdu“; zoznam v Môj účet), **Kalendár** (`.ics`), **Zdieľať**, **IG miesta**.
- **Zmena 2026-11-10 (Matej):** namiesto „IG miesta“ tlačidlo **Spotify** (logo Spotify, otvorí vyhľadávanie interpreta / názvu akcie na Spotify, `https://open.spotify.com/search/<dopyt>`; presné párovanie s interpretom neskôr) a nové tlačidlo **Navigovať** (Google Maps trasa na miesto). IG miesta je na profile miesta. **Cena alebo rozsah cien** všade, kde ju zdroj dáva (`price_text`).
- **Popis akcie** pod tým. Od 2026-11-17 (Matej): popis píše AI pri každej akcii v jazyku appky (`descriptions.cs/sk/en`, štýl v úlohe 054 časť 4b), pôvodný text zo zdroja sa nezobrazuje. Popis od AI sa v appke **neoznačuje**; pôvod je len v dátach.
- **Spotify (doplnenie 2026-11-17):** ak má akcia `artist_links` so `spotify_url`, tlačidlo Spotify otvorí priamo profil interpreta (prvého); inak ako doteraz vyhľadávanie.
- **Zmena 2026-11-16 (Matej):** pod štítkami **riadok s cenou a Idem**: vľavo cena presne podľa zdroja (`price_text`, aj rozsah „250–390 Kč“, „zadarmo“, „dobrovoľné“; bez slova „vstupné“), 17/600 `#F4F2FF`; pri `sold_out` cena prečiarknutá sivou a vedľa štítok **vypredané** (pozadie `#3A1420`, text `#FF8FB0`, 12/600). Bez ceny sa zobrazí len Idem. Vpravo **Idem** = okrúhle tlačidlo 40 px bez textu: vypnuté `#1C1C27` s vnútorným obrysom `#5D5677` a ikonou **plus v kruhu**, zapnuté ružové `#FF4D8D` s ikonou **fajky v kruhu** (`#1A0710`); po ťuknutí krátka správa dole „Pridané do Idem“ / „Odobrané z Idem“ (~2 s); `aria-label`. Pod tým hlavné tlačidlo (Lístky / Stránka akcie, pravidlá bez zmeny) na celú šírku a rad menších tlačidiel: **Kalendár, Zdieľať, Spotify, Na mape, Navigovať** (Idem z radu vypadlo). **Na mape** prepne na záložku Mapa s dňom akcie (alebo „Teraz v noci“, ak akcia práve beží v nočnom režime) a vybraným miestom.
- **Kalendár (2026-11-16):** na Androide otvorí Google Kalendár s predvyplnenou akciou (`https://calendar.google.com/calendar/render?action=TEMPLATE&text=…&dates=…/…&ctz=Europe/Prague&details=…&location=…`; koniec podľa „Kedy akcia beží“, ak ho zdroj nedáva); na iOS a ostatných ostáva súbor `.ics`.

- **Zmena 2026-11-16 večer (Matej, nahrádza predošlé dva odseky v bodoch rozloženia, ikony a kalendára):**
  - **„Idem“ → „Uložené“ / „Moje akcie“** (CZ „Uloženo“ / „Moje akce“, EN „Saved“ / „My events“): menej záväzné ako „idem“. Tlačidlo = okrúhle 40 px s ikonou **záložky** (vypnuté: obrys záložky na `#1C1C27` s vnútorným obrysom `#5D5677`; zapnuté: plná záložka `#1A0710` na ružovej `#FF4D8D`). Toast „Uložené“ / „Odobrané z uložených“. Zoznam v Môj účet sa volá len **„Akcie“** (CZ „Akce“, EN „Events“) – „moje“ je jasné z Môj účet (Matej 2026-11-16 večer).
  - **Rozloženie podľa údajov:** (a) **je cena** → riadok cena + záložka vpravo (ako doteraz); (b) **nie je cena, je vypredané** → nižší riadok so štítkom „vypredané“ vľavo a záložkou vpravo; (c) **nie je cena ani vypredané** → žiadny riadok navyše, záložka je vpravo na **riadku štítkov** (štítky vľavo, ak sa nezmestia, zalomia sa pod záložku). Nikde prázdna plocha len so záložkou.
  - **Rad menších tlačidiel v poradí:** Spotify, Kalendár, Zdieľať, Na mape, Navigovať.
  - **Spotify len s overeným odkazom (Matej 2026-11-17, nahrádza doplnenie o vyhľadávaní):** tlačidlo Spotify sa zobrazí, len ak má akcia `artist_links[0].spotify_url` (z `data/manual.json`). Inak tlačidlo **nie je** (žiadne vyhľadávanie na Spotify) a ostatné tlačidlá v rade (Kalendár, Zdieľať, Na mape, Navigovať) sa rovnomerne rozložia na celú šírku.
  - **Kalendár na Androide:** najprv systémové „pridať udalosť“ (výber kalendárnej appky v telefóne); ak sa nič neotvorí, stiahne sa `.ics`. Odkaz na calendar.google.com sa nepoužíva (v PWA otvára web).

## 7b. Filter (`09-filter.png`, Matej 2026-11-10)
**Zmena 2026-11-19 13:06 (Matej, úloha 077) – vysvetlenie typov:** vedľa nadpisu TYP AKCIE ikona „?“; ťuk otvorí malú kartu nad Filtrom s ikonou, farbou, názvom a krátkym vysvetlením každého typu a vetou „Keď je na akcii viac vecí… zaradíme ju podľa toho, kvôli čomu tam ľudia idú.“ Presné texty (sk, cs, en) v zadaní 077; rovnaké vysvetlenie neskôr aj v onboardingu.

**Zmena 2026-11-19 12:32 (Matej, úloha 076) – žánre kultúry:** žánre filmu, divadla a tanca (priami potomkovia `film`, `theatre`, `dance` v hierarchii, napr. `horror`, `comedy`, `documentary`, `drama`, `ballet`) sa **nezobrazujú v sekcii Žáner**, ale **v bloku kultúry pod podtypmi**, a to **len pre vybraté podtypy**: pre každý vybratý podtyp, ktorý má žánre, jeden riadok s malým nadpisom podtypu („film“, „theatre“, „dance“) a čipmi jeho žánrov (rovnaký vzhľad a počty ako ostatné čipy). Bez vybratého podtypu (celá kultúra) žiadne žánre kultúry. Rovnaký názov pod dvoma podtypmi (`drama` vo filme aj v divadle) = dva samostatné čipy (žáner v rámci podtypu). **Hudobné žánre** sa v bloku kultúry nezobrazujú a čipy v sekcii Žáner platia **len pre koncert, párty a DJ** (kultúrna akcia s hudobným žánrom sa nimi nevyberá). **Logicky jedna skupina Žáner (ALEBO):** zapnuté `techno` + `horror` = techno akcie aj hororové filmy. Zapnuté žánre kultúry sa rátajú do odznaku; pri zrušení výberu podtypu sa ich voľby pamätajú, ale neplatia. **Počet pri čipe** = výsledky samotného čipu pri ostatných skupinách (potvrdený výklad z 075).

**Zmena 2026-11-19 (Matej, úloha 075) – platí pred zvyškom tejto časti, kde sa líši; kresba `09-filter.png` je základ, rozdiely sú len tieto:**
- **Poradie sekcií:** Typ akcie → (podtypy kultúry) → Žáner → Charakter miesta → Veľkosť miesta → Cena. Sekcie s rovnakým vzhľadom čipov ako na kresbe.
- **Podtypy kultúry:** keď je **Kultúra zapnutá**, pod riadkom typov sa ukáže tmavší blok (`#22212F`, zaoblenie 14) s čipmi podtypov `film`, `theatre`, `talk`, `workshop`, `quiz`, `opening`, `dance`, `stand-up` – neutrálne čipy, vľavo naša ikona podtypu vo farbe kultúry (`#C6F432`; v zapnutom čipe tmavá), s počtom ako ostatné. **Nič nevybraté = celá kultúra**; vybraté podtypy = len tie (ALEBO). Keď je Kultúra vypnutá, blok zmizne a voľby podtypov sa pamätajú. Podtypy sa počítajú do odznaku ako štítky.
- **Žáner = len zastrešujúce žánre** (rodičia podľa `data/genre_hierarchy.json`; žáner bez rodiča je sám sebe zastrešením). Čip rodiča zahŕňa všetky jeho podžánre (počet aj výsledok). Podžánre sa vo filtri nezobrazujú ani nerozbaľujú (konkrétny žáner je na akcii a nájde sa hľadaním). Rovnaký názov naprieč druhmi (napr. `drama` pre film aj divadlo) = jeden čip. **Ukazujú sa len žánre, ktoré majú akcie zapnutých typov** (pri vypnutej hudbe nie hudobné). 12 najčastejších + „Všetky (N) ›“ ako na kresbe.
- **Charakter miesta** a **Veľkosť miesta** (malé / stredné / veľké) = **dve samostatné sekcie**. Typ miesta sa nerobí.
- **Cena:** jeden čip **zadarmo** (akcia s `free = true`, t. j. zdroj výslovne uvádza vstup zdarma; akcia bez ceny nie je zadarmo). Cenový interval nie (málo cien).
- **Typy ostávajú ako 2026-11-10:** predvolene všetky zapnuté, používateľ vypína (Matej 2026-11-19 potvrdil; „prvý ťuk vyberie len tento typ“ zamietnuté ako neintuitívne).
- **Filter sa pamätá aj po zatvorení appky** (lokálne úložisko), kým ho používateľ nezmení alebo nezruší.
- **Pin na mape podľa filtra:** pin miesta má ikonu a farbu podľa akcií, ktoré prešli filtrom (napr. vypnutý Koncert → pin podniku s koncertom aj DJ večerom ukáže DJ).
- **Pohyb:** panel **plynulo vyjde zdola a zíde dole** (krátko, ~200–250 ms, bez trhania; pri `prefers-reduced-motion` okamžite). Obsah panela sa posúva plynulo prstom (natívny posun, bez zasekávania pri desiatkach čipov), tlačidlo „Zobraziť N“ ostáva dole viditeľné.
- **Do filtra nepatrí:** Obľúbené (mapa), Pre teba a Nové (Akcie), deň/obdobie, hľadanie, zoradenie – majú vlastné ovládanie. Pre teba a preferencie („Čo máš rád“) sa robia s onboardingom; filter má vždy prednosť pred Pre teba.

- Panel zdola (výška ~85 % obrazovky, `#1C1C27`, zaoblenie hore 28), nad stmavenou mapou/zoznamom. Nadpis **Filter**, vpravo „Zrušiť všetko“. Obsah sa posúva, tlačidlo dole je stále viditeľné.
- **Typ akcie:** Koncert, Párty, DJ, Kultúra ako čipy s ikonou typu; zapnutý = plná farba typu, vypnutý = farebný obrys a farebná ikona. **Slúži zároveň ako legenda farieb.**
- **Žáner:** 12 najčastejších + „Všetky (N) ›“ rozbalí ostatné. **Charakter miesta**, **Veľkosť miesta** (Malé / Stredné / Veľké).
- Zapnutý neutrálny čip = biely s tmavým textom, vypnutý `#2A2838`.
- **Počet pri každom čipe** (malý odznak vpravo v čipe): koľko výsledkov by bolo pri aktuálnom dni/období, Všetko | Obľúbené a ostatných zapnutých filtroch, ak by sa pridal tento čip. Na mape = počet **miest** s akciou, v Akciách = počet **akcií**. **Čip s 0 je stlmený, ale dá sa zapnúť** (filter sa pri zmene dňa zachováva a v iný deň môže mať výsledky).
- **Filter sa zachováva** pri zmene dňa/obdobia a pri prepínaní medzi Mapou a Akciami (jeden spoločný filter). **Nikdy sa sám nevypína.**
- **Prázdny výsledok** (napr. zapnuté `latin` a zajtra žiadne): mapa/zoznam ukáže nenápadnú kartu nad spodnou lištou: „Pre tento filter zajtra nič.“ a dve tlačidlá: **„Najbližšie: Pi 14. 11. ›“** (prepne na najbližší deň s výsledkom, ak je v rozsahu dát) a **„Zrušiť filter“**.
- **Zapnutý filter je vidieť len odznakom s počtom** zapnutých štítkov na tlačidle Filter (Matej 2026-11-10; riadok štítkov pod lištou nie je).
- **Zapnutý štítok s 0 výsledkami ostáva zapnutý** (napr. `latin` po prepnutí na zajtra): v paneli je biely (zapnutý) s počtom 0 a stlmený, ťukom sa dá vypnúť. Filter ho nikdy sám neodstráni.
- **Typ akcie je predvolene celý zapnutý** (Matej 2026-11-10): všetky 4 typy plné. Používateľ typy **vypína**, ak chce zúžiť (napr. len DJ = vypne ostatné). Posledný zapnutý typ sa vypnúť nedá (nikdy nie je vypnuté všetko). Ostatné skupiny (žáner, charakter, veľkosť) sú predvolene vypnuté a **zapínajú sa**.
- **Kombinovanie:** v rámci skupiny = **ALEBO** (techno alebo post-punk), medzi skupinami = **A** (zapnuté typy a zvolené žánre a zvolený charakter). Príklad: všetky typy + techno + post-punk = všetky techno a post-punk akcie (koncerty aj DJ); vypnutý koncert a kultúra + techno = len techno párty/DJ. Štítok s 0 preto nevyprázdni výsledok, ak sú v skupine aj iné zapnuté so zhodou. Počet pri čipe sa počíta podľa tohto pravidla.
- **Odznak na tlačidle Filter** = počet zapnutých štítkov (žáner, charakter, veľkosť) + 1, ak sú niektoré typy vypnuté. Predvolený stav (všetky typy, žiadne štítky) = bez odznaku. „Zrušiť všetko“ vráti predvolený stav.
- **Poradie čipov:** Typ akcie má pevné poradie (legenda). **Žáner a Charakter** zoradené podľa počtu výsledkov (najviac prvé, 0 na koniec). Poradie sa určí **pri otvorení panela** a počas klikania sa nemení (čipy neskáču pod prstom); zapnuté čipy ostávajú tam, kde sú. Do 12 viditeľných žánrov sa berú tie s najväčším počtom.
- Dole ružové tlačidlo **„Zobraziť N akcií“** (na mape „Zobraziť N miest“). Počet aktívnych filtrov ako odznak na tlačidle Filter v lište.

## 7c. Onboarding a preferencie (Matej 2026-11-19, úloha 079; návrh v chate, kresba nie je v `docs/design/`)

Len pri **novej inštalácii** (nie pre existujúcich používateľov). Cieľ: nastaviť Pre teba a na konci vysvetliť rozdiel Pre teba vs. Filter. **Žiadne ultimátne vety** („bez toho nebude fungovať“) – motivovať tým, čo z toho používateľ má. Štýl appky (tmavé pozadie, Bricolage nadpisy, Outfit text, ružová farba appky na hlavné tlačidlo a výber). Obrazovky kompaktné, bez veľkých prázdnych plôch.

1. **Uvítanie (vycentrované):** rad štyroch kruhov s ikonami typov vo farbách typov, nadpis „Kam dnes večer?“, pod ním dve vety, dole ružové „Začať“ a pod ním sivé „Preskočiť“ (s potvrdením).
2. **Miesta:** hore bodky postupu (3 kroky výberu) v strede, vpravo „Preskočiť“; nadpis + podnadpis; biele pole hľadania „Hľadať miesto“; kompaktný zoznam miest abecedne (riadok ~40 px: malý obrázok miesta, názov, srdiečko vpravo – ružové vybraté, sivé nevybraté; srdiečko = obľúbené miesto v appke). Dole „Ďalej“.
3. **Typy:** karty Koncert, DJ, Párty, Kultúra pod sebou (ikona typu vo farbe typu, názov, vysvetlenie z karty typov vo Filtri, krúžok výberu vpravo; vybratá karta ružový obrys). **Kultúra nemá vysvetlenie; ťuk ju vyberie a plynulo rozbalí čipy podtypov** (~250 ms, výška + priehľadnosť; `prefers-reduced-motion` bez animácie); druhý ťuk na kartu ju zruší a zbalí.
4. **Žánre:** len ak je vybratý koncert, DJ alebo párty (inak sa krok preskočí). Nadpis vľavo, **počítadlo „n/5“ ako odznak vpravo na riadku nadpisu** (sivý pri 0, ružový od 1), podnadpis; čipy zastrešujúcich hudobných žánrov (štítky po anglicky), ktoré majú aspoň jednu akciu, zoradené podľa počtu akcií; po 5 vybratých sú ostatné stlmené a nedajú sa vybrať.
5. **Koniec:** nadpis „Hotovo“, dve tmavé karty: (a) skutočný čip ✦ Pre teba + malá abstraktná ukážka zoznamu, kde niektoré riadky majú iskru a žiadny nezmizne, pod tým veta o Pre teba; (b) skutočné tlačidlo Filtra + ukážka, ako sa zoznam zúži (4 riadky → 2), pod tým veta o Filtri; sivá veta o Môj účet; ružové tlačidlo → Akcie (Dnes).

Prechod medzi krokmi: posun do strany ~200 ms. Späť = predošlý krok; na uvítaní ako „Preskočiť“. „Preskočiť“ v kroku 2–4 preskočí len ten krok (bez otázky). „Preskočiť“ na uvítaní ukáže potvrdenie (panel/dialóg v štýle appky); po potvrdení krátky toast s odkazom na Môj účet.

**Môj účet → „Tvoje preferencie“:** riadok, ktorý otvorí obrazovku s rovnakými tromi výbermi (miesta, typy s rozbaľovacou kultúrou, žánre s limitom 5) pod sebou; ukladá sa hneď.
**Pre teba bez preferencií:** ťuk na čip Pre teba, keď používateľ nemá žiadne obľúbené miesto, typ ani žáner → čip sa nezapne, ukáže sa karta ako pri aktualizácii (`#2A2838`, nad lištou) s textom a ružovým tlačidlom „Nastaviť“ → Tvoje preferencie.

**Zmena 2026-11-19 večer (Matej, úloha 080) – platí pred textom vyššie, kde sa líši:** Ďalej bez výberu sa zatrasie (+ vibrácia), do ďalšieho kroku nejde; zrušená karta bez ružového zvyšku; obrazovka Hotovo: obe karty rovnako – vľavo tlačidlo (Pre teba čip; **Filter = skutočné okrúhle tlačidlo Filtra**, zmena 16:38 – nie pilulka; ľavý stĺpec rovnako široký, tlačidlo v strede), vpravo ukážka (kostry riadkov akcií; pri Filtri 4 → šípka v strede → 2), pod tým veta. Pre teba bez preferencií: čip sa zapne, prázdny zoznam so správou a tlačidlom Nastaviť v strede (štýl prázdneho filtra; karta nad lištou zrušená). Môj účet → **Preferencie akcií** (CZ Preference akcí, EN Event preferences): poradie Typy → Žánre → Obľúbené miesta, hore vpravo okrúhle tlačidlo s fajkou (posúva sa so stránkou) → zavrie, **bez toastu** (zmena 16:35: Späť ukladá rovnako bez správy).

**Zmena 2026-11-22 (Matej, úloha 091) – platí pred textom vyššie a pred blokom 087 v časti 4, kde sa líši:** (1) **Skóre:** s vybratými typmi a **bez obľúbených žánrov** je žánrová časť **20** (nie 40) – typ sám na ✦ nestačí, ✦ = sediaci typ + obľúbené miesto (20 + 20); **len typy** (bez obľúbených miest aj žánrov) → skóre **0** (ruší sa výnimka „sediaci typ stačí na ✦“ z 087); akcia bez žánrov pri používateľovi so žánrami ostáva 40; bez vybratých typov bez zmeny. (2) **Pre teba pri „len typy“:** zapnutý čip a používateľ má len typy → rovnaká karta ako pri chýbajúcich preferenciách (080) s textom sk „Pridaj obľúbené žánre alebo miesta a označíme ti akcie, ktoré ťa budú baviť ✦“, cs „Přidej oblíbené žánry nebo místa a označíme ti akce, které tě budou bavit ✦“, en „Add favourite genres or places and we'll mark events you'll enjoy ✦“, tlačidlo Nastaviť / Nastavit / Set up → Preferencie akcií; bez akýchkoľvek preferencií ostáva text 080. (3) **Aspoň jeden typ je povinný:** v onboardingu v kroku **Typy** sa „Preskočiť“ **nezobrazuje** a „Ďalej“ bez typu sa zatrasie (080); preskočiť celý onboarding na uvítaní (s potvrdením) ostáva. V **Preferenciách akcií** sa posledný vybratý typ nedá zrušiť – ťuk naň zatrasie kartou typu (~300 ms, + vibrácia), výber ostane; kultúra so zrušenými všetkými podtypmi ostáva vybratá bez podtypov.

**Zmena 2026-11-23 (Matej 2026-11-22 16:27, úloha 092) – platí pred blokmi vyššie, kde sa líši:** typ **kultúra bez vybratých podtypov** dáva kultúrnej časti skóre **20** (nie 40), rovnako ako hudba bez obľúbených žánrov – kultúra sama na ✦ nestačí, ✦ = kultúra + obľúbené miesto (20 + 20). Podtyp kultúry medzi vybratými ostáva 80, iný podtyp 0.

**Zmena 2026-12-04 (Matej, úloha 095, variant A1) – platí pred bodom 1 vyššie:** na uvítaní je nad nadpisom „Kam dnes večer?“ **len ikona appky** (`fuzzer-icon.svg`, zaoblený štvorec 72 px), bez nápisu; nahrádza rad štyroch kruhov typov. Zvyšok obrazovky bez zmeny.

**Zmena 2026-12-26 (Matej, úloha 116) – Preferencie akcií, platí pred blokom 080:** fajka v hlavičke nie je, ostáva šípka späť. **Plávajúce okrúhle tlačidlo s fajkou** vpravo dole, pri posúvaní stojí: 52 px, tieň a 16 px od okraja ako tlačidlo polohy na mape, 32 px od spodku (obrazovka spodnú lištu nemá; je to medzera, akú má tlačidlo polohy nad lištou), výplň `#FF4D8D`, fajka `#1A0710`. Pod posledným riadkom je miesto len na to, aby bol celý 12 px nad tlačidlom. Ukladá sa hneď, fajka = Späť. Pri odchode po zmene toast 3 s „Uložené“ / „Uloženo“ / „Saved“, bez zmeny nič (nahrádza „bez toastu“ z 080).

## 7d. Účet a prihlásenie

**Zdroj:** návrh z vedľajšieho chatu 2026-12-25 (súbor `Fuzzer-7d-ucet-a-prihlasenie.md`, artefakt https://claude.ai/artifact/1sij3eNXDzfzXpNgiSQ9JR – klikateľný návrh všetkých stavov), prijatý Matejom 2026-12-25 21:13–21:17. Referencie (ktorá appka, čo sa prevzalo) sú v tom súbore a v `claude/decisions-log-8.md`. **Znenie drobného textu: presnejšia verzia „berieš na vedomie Zásady“ (otázka C5, Matej 21:17).** Verzia dokumentov pre `consents`: `2026-12`.

Rozmery platia pre šírku 390. „Vrch“ = `env(safe-area-inset-top)`, „spodok“ = `env(safe-area-inset-bottom)` (na snímkach 47 a 34). Farby a písma podľa časti 1, žiadne nové. Chyby majú farbu `#FF8FB0`, ktorú appka už používa na stránke akcie. Texty chýb: Outfit 14/400, riadok 20, vľavo ikona „!“ v krúžku 18 px, medzera 8, `role="alert"`.

**Zmena oproti 7c:**
- Bod 1 (uvítanie) nahrádza obrazovka 7d.1. Ruší sa text pod nadpisom a tlačidlo „Začať“. Potvrdenie „Preskočiť nastavenie?“ sa **neruší, presúva sa** do kroku Typy (7d.11). *(potvrdené 2026-12-25 21:13)*
- Kroky Miesta, Typy, Žánre a Hotovo sa ukážu len po prihlásení z úvodnej obrazovky, a len ak účet nemá uložené žiadne typy (`pref_types`). Kto sa prihlási do existujúceho účtu na novom telefóne, onboarding nevidí. *(potvrdené 2026-12-25 21:14)*
- Späť v kroku Miesta sa nevracia na prihlásenie, lebo používateľ už je prihlásený.

### Spoločné: tlačidlá prihlásenia a drobný text
Jeden komponent pre 7d.1 aj 7d.4.

**Pokračovať cez Google** (pravidlá značky Google, tmavá varianta, tvar pilulka):
- šírka celá, výška 52, zaoblenie 26, výplň `#131314`, obrys 1 px `#8E918F` dovnútra, text `#E3E3E3`;
- písmo **Google Sans Medium (500)** z Google Fonts, 16/23. Je to jediné miesto v appke s týmto písmom (Google ho vyžaduje);
- oficiálne „G“ vo farbách, 23 × 23, 18 px od ľavého okraja, zvislo v strede; text v strede tlačidla;
- pomer loga a textu je oficiálny (20 px a 14/20) zväčšený 1,15×. Google povoľuje zväčšenie, ak sa zachová pomer strán;
- logo použiť z balíka Google `signin-assets.zip`, nekresliť vlastné a nepoužiť staršiu verziu. SVG v prototype je z oficiálnej stránky pravidiel;
- nikdy nemeniť farbu tlačidla na ružovú ani logo na jednofarebné.

**Zmena (úloha 114):** tlačidlo kreslí Google (Google Identity Services: `filled_black`, `pill`, `large`, `continue_with`, zväčšené 1,15×, výška 46). „G“ je v bielom krúžku a text určuje Google („Pokračovať s Googlom“). Kým sa načíta, je na jeho mieste tmavá pilulka s krúžkom čakania. Vzhľad opísaný vyššie platí už len pre náhradu s presmerovaním: appka z plochy na iPhone a nenačítaný skript Google.

**Pokračovať e-mailom:** rovnaká veľkosť a tvar, výplň `#2A2838`, bez obrysu, text `#F4F2FF` Outfit 16/600 v strede, ikona obálky 23 × 23 (ťah 2) na rovnakom mieste ako „G“.

Medzera medzi tlačidlami 12.

**Drobný text:** 16 px pod posledným tlačidlom, Outfit 12/17, `#8E8AA6`, na stred, `text-wrap: pretty`. Odkazy podčiarknuté, `#B9B6CC`; otvoria dokument. Žiadne zaškrtávanie. Záznam do `consents` vznikne pri prvom úspešnom prihlásení.

| | SK | CS | EN |
|---|---|---|---|
| Google | Pokračovať cez Google | Pokračovat přes Google | Continue with Google |
| E-mail | Pokračovať e-mailom | Pokračovat e-mailem | Continue with email |
| Drobný text | Pokračovaním súhlasíš s [Podmienkami], berieš na vedomie [Zásady ochrany súkromia] a potvrdzuješ, že máš aspoň 16 rokov. | Pokračováním souhlasíš s [Podmínkami], bereš na vědomí [Zásady ochrany soukromí] a potvrzuješ, že ti je aspoň 16 let. | By continuing, you agree to the [Terms], acknowledge the [Privacy Policy] and confirm that you’re at least 16. |

**Čakanie na Google:** v tlačidle namiesto loga a textu krúžok 22 px (`#E3E3E3`), obrys ostáva. Druhý ťuk na Google nič nespraví. E-mail a Preskočiť ostávajú aktívne a čakanie zrušia.

**Variant bez Google (iPhone, appka spustená z plochy):** tlačidlo Google sa nezobrazí. E-mail je jediné tlačidlo, preto dostane farbu hlavného tlačidla: `#FF4D8D`, text a ikona `#1A0710`. Poloha sa nemení. Zapína sa jedným prepínačom v kóde a len vtedy, ak test na skutočnom iPhone zlyhá. V Safari Google ostáva.

### 7d.1 Úvodná obrazovka
Pozadie `#111118`, okraje 20 px. Zhora:
1. **Preskočiť** vpravo hore: riadok 12 px pod „vrchom“, výška 44, Outfit 15/600, `#B9B6CC`. Rovnaké miesto a štýl ako Preskočiť v krokoch 7c.
2. **Stred** (zvislo v strede voľnej plochy): ikona `fuzzer-icon.svg` 72 px, pod ňou 28 px nadpis Bricolage 34/700, riadok 1,1, `#F4F2FF`. Nič viac.
3. **Dole:** tlačidlá a drobný text, 16 px nad „spodkom“.

| | SK | CS | EN |
|---|---|---|---|
| Nadpis | Kam dnes večer? | Kam dnes večer? | Where to tonight? |
| Preskočiť | Preskočiť | Přeskočit | Skip |

- Ikona aj nadpis *(potvrdené 2026-12-25 21:14)*. Variant B len s ikonou je nevybraný.
- **Existujúci používatelia, ktorí dajú Preskočiť:** srdiečka a uložené akcie ostanú v telefóne, nezobrazujú sa a nahrajú sa pri neskoršom prihlásení. Kamarátom to povedať vopred. *(potvrdené 2026-12-25 21:13)*
- **Kto ju uvidí:** každý, kto nie je prihlásený a ešte ju nevidel, aj existujúci používatelia raz po aktualizácii. „Videl“ sa uloží až po Preskočiť alebo po prihlásení, nie pri zobrazení.
- **Preskočiť** aj systémové Späť → rovno Akcie (Dnes), bez otázky. Dole sa raz ukáže toast s ružovým tlačidlom „Prihlásiť sa“ (otvorí panel 7d.4). *(potvrdené 2026-12-25 21:13; rozhodnutie 2026-12-25 20:20 „bez okna naozaj?“ tým platí ďalej)*
  - Toast má vzhľad z 7d.10, text sa smie zalomiť na dva riadky, 5 s, len po Preskočiť na tejto obrazovke, nikdy znova.

| | SK | CS | EN |
|---|---|---|---|
| Toast | S účtom si uložíš miesta a akcie a nájdeš, čo ťa baví ✦ | S účtem si uložíš místa a akce a najdeš, co tě baví ✦ | With an account, you can save places and events and find what you’re into ✦ |
| Tlačidlo | Prihlásiť sa | Přihlásit se | Log in |

  - **Variant B (nakreslený, nevybraný):** potvrdzovací panel. Ružové tlačidlo zatvorí panel, sivé pokračuje do Akcií.

| | SK | CS | EN |
|---|---|---|---|
| Nadpis | Pokračovať bez účtu? | Pokračovat bez účtu? | Continue without an account? |
| Text | Akcie si pozrieš aj tak. S účtom si k tomu uložíš miesta a akcie a nájdeš, čo ťa baví. Prihlásiť sa môžeš kedykoľvek v Môj účet. | Akce si prohlédneš i tak. S účtem si k tomu uložíš místa a akce a najdeš, co tě baví. Přihlásit se můžeš kdykoli v Můj účet. | You can still browse events. With an account, you can also save places and events and find what you’re into. Log in anytime in My account. |
| Tlačidlá | Späť na prihlásenie / Preskočiť | Zpět na přihlášení / Přeskočit | Back to login / Skip |

- **Po prihlásení** → onboarding (7c od kroku Miesta), alebo Akcie (Dnes), ak účet už má uložené typy. Pri prechode do Akcií toast „Prihlásené ako …“.
- Kým sa zisťuje, či účet má dáta, ostáva krúžok v tlačidle. Žiadna medziobrazovka.

### 7d.2 Zadanie e-mailu
Celá obrazovka `#111118`, okraje 20 px. Prechod ako v onboardingu (posun 200 ms). Zhora:
1. **Späť:** šípka 24 px (ťah 2,2, `#F4F2FF`), dotyková plocha 44 × 44, 12 px pod „vrchom“, plocha posunutá o 10 px doľava.
2. **Nadpis** 8 px pod ním: Bricolage 28/700, riadok 1,15.
3. **Podnadpis** 6 px pod ním: Outfit 15/21, `#B9B6CC`.
4. **Pole** 24 px pod ním: biele ako „Hľadať miesto“, výška 52, zaoblenie 26, `#F4F2FF`, vnútorný okraj 20, text Outfit 16 `#111118`, zástupný text `#5D5677`, obrys 2 px vo farbe poľa (pri chybe zmení farbu, pole sa neposunie).
5. **Chyba** 10 px pod poľom (len keď je).
6. **Pokračovať** 16 px pod poľom alebo chybou: ružové hlavné tlačidlo, výška 52, zaoblenie 26, Outfit 16/700. Je hneď pod poľom, nie prilepené dole, aby bolo nad klávesnicou.

| | SK | CS | EN |
|---|---|---|---|
| Nadpis | Zadaj svoj e-mail | Zadej svůj e-mail | Enter your email |
| Podnadpis | Pošleme ti naň 6-miestny kód. | Pošleme ti na něj 6místný kód. | We’ll send you a 6-digit code. |
| Pole | E-mail | E-mail | Email |
| Tlačidlo | Pokračovať | Pokračovat | Continue |
| Nič nezadané | Zadaj e-mail. | Zadej e-mail. | Enter your email. |
| Zlý tvar | Skontroluj, či je e-mail napísaný správne. | Zkontroluj, jestli je e-mail napsaný správně. | Check that your email is written correctly. |
| Bez internetu | Si offline. Skontroluj pripojenie a skús to znova. | Jsi offline. Zkontroluj připojení a zkus to znovu. | You’re offline. Check your connection and try again. |
| Priveľa pokusov | Priveľa pokusov. Skús to znova o chvíľu. | Příliš mnoho pokusů. Zkus to znovu za chvíli. | Too many attempts. Try again in a moment. |

**Stavy**
- *Prázdne:* kurzor je v poli, klávesnica otvorená. Tlačidlo je aktívne vždy, prázdne pole ukáže chybu až po ťuku.
- *Nič nezadané, zlý tvar:* obrys poľa `#FF8FB0` a chyba. Zmizne pri prvom znaku. Tvar sa kontroluje až pri odoslaní, nie počas písania.
- *Odosiela sa:* v tlačidle krúžok 22 px `#1A0710`, pole je zamknuté.
- *Offline, priveľa pokusov (HTTP 429):* chyba bez farebného obrysu poľa, lebo adresa je v poriadku. Adresa ostáva v poli.

**Správanie:** `type="email" inputmode="email" autocomplete="email" autocapitalize="off" spellcheck="false" enterkeyhint="go"`. Enter = Pokračovať. Medzery na okrajoch sa odstránia. Appka nikdy nepovie, či účet s adresou už existuje. Späť → odkiaľ prišiel (úvodná obrazovka alebo otvorený panel), zadaná adresa sa pamätá.

### 7d.3 Zadanie kódu
Rovnaká kostra ako 7d.2. Zhora:
1. **Späť** → 7d.2 s vyplnenou adresou.
2. **Nadpis** Bricolage 28/700.
3. **Podnadpis** Outfit 15/21 `#B9B6CC`, adresa `#F4F2FF` 600. Dlhá adresa sa zalomí, neskracuje sa.
4. **Šesť políčok** 24 px pod ním: rovnako široké (na 390 px asi 51,7), medzery 8, výška 56, zaoblenie 14, výplň `#23232F`, obrys 2 px `#3A3A50`, číslica Outfit 24/600. Políčko, do ktorého sa píše, má obrys `#F4F2FF`.
5. **Riadok stavu** 10 px pod políčkami, výška aspoň 20 (miesto je vždy vyhradené, obsah neskáče).
6. **Riadok akcií** 10 px pod ním, výška 44: vľavo „Poslať znova“, vpravo „Zmeniť e-mail“ (Outfit 15/600, `#B9B6CC`).

**Políčka sú len kresba.** V kóde je jediné pole cez celú šírku: `inputmode="numeric" autocomplete="one-time-code" maxlength="6"`, priehľadné, písmo 16 px. Šesť samostatných polí pokazí automatické vyplnenie aj vloženie kódu.

| | SK | CS | EN |
|---|---|---|---|
| Nadpis | Zadaj kód | Zadej kód | Enter the code |
| Podnadpis | Poslali sme ho na **{e-mail}**. Ak ho nevidíš, pozri aj spam. | Poslali jsme ho na **{e-mail}**. Pokud ho nevidíš, koukni i do spamu. | We sent it to **{email}**. If you can’t see it, check your spam folder. |
| Odpočet | Poslať znova o 0:45 | Poslat znovu za 0:45 | Resend code in 0:45 |
| Po odpočte | Poslať znova | Poslat znovu | Resend code |
| Zmena adresy | Zmeniť e-mail | Změnit e-mail | Change email |
| Overuje sa | Overujeme kód… | Ověřujeme kód… | Checking the code… |
| Poslaný znova | Poslali sme ti nový kód. | Poslali jsme ti nový kód. | We’ve sent you a new code. |
| Zlý kód | Kód nesedí. Skús to znova. | Kód nesedí. Zkus to znovu. | That code doesn’t match. Try again. |
| Vypršal | Kód už neplatí. Pošli si nový. | Kód už neplatí. Pošli si nový. | That code is no longer valid. Get a new one. |
| Zopakovať po výpadku | Skúsiť znova | Zkusit znovu | Try again |

Offline a priveľa pokusov: texty z 7d.2.

**Stavy**
- *Píše sa:* po 6. číslici sa kód sám odošle. Tlačidlo na potvrdenie nie je.
- *Overuje sa:* číslice `#B9B6CC`, v riadku stavu krúžok 18 px a text, písanie zamknuté.
- *Zlý kód:* políčka sa vyprázdnia, obrys `#FF8FB0`, zatrasenie 300 ms a vibrácia ako pri „Ďalej“ v 080. Klávesnica ostáva, prvá číslica chybu zruší.
- *Vypršal:* ako zlý kód bez zatrasenia, „Poslať znova“ je hneď aktívne.
- *Priveľa pokusov:* chyba, odpočet začne znova od 1:00.
- *Offline:* číslice ostanú, vľavo dole „Skúsiť znova“ odošle ten istý kód.
- *Poslaný znova:* políčka prázdne, v riadku stavu potvrdenie, odpočet od 1:00.

**Zlý alebo vypršaný kód:** Supabase má v oboch prípadoch rovnakú chybu („token has expired or is invalid“, `otp_expired`). Appka si preto pamätá čas odoslania: ak uplynula platnosť kódu (predvolene 60 min), ukáže „Kód už neplatí“, inak „Kód nesedí“.

**Odpočet 60 s** zodpovedá limitu Supabase (jeden kód na adresu za 60 s).

**Odskok do pošty:** adresa, čas odoslania a čakajúca akcia sa uložia do telefónu. Keď systém appku medzitým zavrie, otvorí sa znova na tejto obrazovke s bežiacim odpočtom. Platí, kým platí kód. Pri návrate do appky dostane pole znova kurzor.

**Automatické vyplnenie:** iPhone od iOS 17 vie ponúknuť kód z appky Mail, nie je to spoľahlivé. Na Androide pri e-mailoch s ničím nepočítať. Vloženie zo schránky musí fungovať aj s medzerami a okolitým textom (vyberú sa číslice).

### 7d.4 Panel „Prihlás sa“
Spoločný pre srdiečko, uloženie akcie (Idem), Pre teba a zapnutie notifikácií. Texty sú vždy rovnaké, bez zmienky o tom, na čo človek ťukol.

- Panel zdola v štýle Filtra: `#1C1C27`, zaoblenie hore 28, horný obrys 1 px `#2E2D3C`, úchytka 40 × 5 `#3A3A50` 10 px od vrchu, pozadie stmavené `rgba(8,8,12,0.6)`, pohyb ako Filter. Výška podľa obsahu, prekryje aj spodnú lištu.
- Okraje 20 px. Nadpis Bricolage 24/700, riadok 28, `text-wrap: balance`. Vpravo krížik 20 px `#B9B6CC`, dotyková plocha 44 × 44.
- 20 px pod nadpisom tlačidlá a drobný text (spoločný komponent), dole 16 px nad „spodkom“. Bez loga.

| | SK | CS | EN |
|---|---|---|---|
| Nadpis | Prihlás sa alebo sa zaregistruj | Přihlas se nebo se zaregistruj | Log in or sign up |
| Toast | Prihlásené ako {e-mail} | Přihlášeno jako {e-mail} | Logged in as {email} |

**Zatvorenie:** krížik, ťuk na stmavené pozadie, potiahnutie dole, systémové Späť. Nič sa nezmení, čakajúca akcia sa zahodí. Panel sa môže ukázať pri každom ďalšom ťuku, sám od seba nikdy.

**Po prihlásení** sa človek vráti presne tam, kde bol (obrazovka, posun, otvorená akcia), a vykoná sa to, čo chcel:
- *srdiečko, Idem:* vždy sa **zapne**. Ak už na účte zapnuté bolo, ostane zapnuté;
- *Pre teba:* čip sa zapne. Bez preferencií sa ukáže existujúca správa z 080 s tlačidlom Nastaviť;
- *notifikácie:* prepínač sa sám nezapne. Povolenie v prehliadači treba vyžiadať priamo po ťuku, takže človek ťukne ešte raz.
- Dole toast ako karta „nová verzia“ (`#2A2838`, zaoblenie 20, 12 px nad lištou, Outfit 14/600, bez tlačidla), 5 s. Dlhá adresa končí „…“.
- Onboarding sa odtiaľto **nespúšťa**. *(potvrdené 2026-12-25 21:14)*

**Od úlohy 114** sa Google otvorí v okne a appka ostane otvorená pod ním; nasledujúce platí len pre náhradu s presmerovaním. **Google presmeruje mimo appky** a appka sa načíta nanovo. Čakajúca akcia aj miesto návratu sa preto musia uložiť pred odchodom.

**Pred prihlásením** sú srdiečka viditeľné ako nezapnuté (obrys `#5D5677`), čip Pre teba vyzerá ako vypnutý. **Zmena oproti rozhodnutiu 2026-12-13** („neregistrovaným sa srdiečko nezobrazí“), vyplýva zo zadania.

### 7d.5 Môj účet: neprihlásený
Existujúca stránka Môj účet, okraje 16 px. Zhora:
1. **Nadpis** „Môj účet“ (bez zmeny, Bricolage 32/700).
2. **Karta** 24 px pod nadpisom: rovnaká ako karta „Nastav si, čo ťa baví“ pri Pre teba (`#2A2838`, zaoblenie 20, okraje 14 / 16). Veta Outfit 14/19, 500, `text-wrap: balance`, pred ✦ pevná medzera; 12 px pod ňou ružové tlačidlo vľavo, výška 36, zaoblenie 18, Outfit 14/700. Otvorí panel 7d.4. *(variant A, potvrdené 2026-12-25 21:13; veta je výnimka z pravidla „bez výhod“)*
3. **Jazyk** 32 px pod kartou (bez zmeny).
4. **Podmienky, Zásady ochrany súkromia** 32 px pod jazykom, bez nadpisu: riadky v štýle výberu jazyka (Outfit 17/24, okraj 14 hore a dole, spodná čiara 1 px `#23232F`, vpravo šípka 18 px `#8E8AA6`).
5. **Podpis** „fuzzer“ a verzia (bez zmeny).

Zmizne: Preferencie akcií, zoznam uložených akcií, sekcia Účet.

| | SK | CS | EN |
|---|---|---|---|
| Veta | S účtom si uložíš miesta a akcie a nájdeš, čo ťa baví ✦ | S účtem si uložíš místa a akce a najdeš, co tě baví ✦ | With an account, you can save places and events and find what you’re into ✦ |
| Tlačidlo | Prihlásiť sa | Přihlásit se | Log in |
| Podmienky | Podmienky | Podmínky | Terms |
| Zásady | Zásady ochrany súkromia | Zásady ochrany soukromí | Privacy Policy |

Po prihlásení odtiaľto sa ukáže tá istá stránka prihlásená, dole toast „Prihlásené ako …“. Onboarding sa nespúšťa.

**Nevybrané varianty (nakreslené):** B = tá istá veta pod nadpisom (Outfit 15/21, `#B9B6CC`) a ružové tlačidlo na celú šírku „Prihlásiť sa“. C = len riadok „Prihlásiť sa“ v štýle riadku Preferencie akcií, bez vety.

### 7d.6 Môj účet: prihlásený
1. **Nadpis**, 4 px pod ním **e-mail**: Outfit 15/21, `#B9B6CC`. Dlhý sa zalomí. Bez mena, fotky aj iniciály.
2. **Preferencie akcií** 24 px pod e-mailom (bez zmeny). **Kým účet nemá vybratý žiadny typ**, je na tom istom mieste namiesto riadku karta z 080: „Nastav si, čo ťa baví, a označíme ti akcie ✦“ a „Nastaviť“ → Preferencie akcií. Po výbere prvého typu ju natrvalo nahradí riadok.
3. **Akcie** (uložené, bez zmeny aj v prázdnom stave).
4. **Jazyk** (bez zmeny).
5. **Účet:** nadpis sekcie ako „Jazyk“ (Outfit 20/700), pod ním riadky v tomto poradí:

| Riadok | SK | CS | EN | Vpravo | Farba |
|---|---|---|---|---|---|
| 1 | Stiahnuť moje dáta | Stáhnout moje data | Download my data | nič | `#F4F2FF` |
| 2 | Podmienky | Podmínky | Terms | šípka | `#F4F2FF` |
| 3 | Zásady ochrany súkromia | Zásady ochrany soukromí | Privacy Policy | šípka | `#F4F2FF` |
| 4 | Odhlásiť sa | Odhlásit se | Log out | nič | `#F4F2FF` |
| 5 | Zrušiť účet | Zrušit účet | Delete account | nič | `#B9B6CC` |

Šípka je len pri riadkoch, ktoré otvoria ďalšiu stránku. Zrušenie účtu je posledné a sivé, bez červenej; výrazné je až v potvrdení.

6. **Podpis** (bez zmeny).

Nadpis sekcie: SK Účet, CS Účet, EN Account. Vypínač notifikácií tu zatiaľ nie je, pribudne s ich návrhom.

### Spoločné: potvrdzovací panel
Pre 7d.7, 7d.8 a 7d.9. Je to dnešný panel „Preskočiť nastavenie?“ z onboardingu, nie nový komponent a nie systémové okno prehliadača.
- Zdola, `#1C1C27`, zaoblenie hore 28, horný obrys 1 px `#2E2D3C`, okraje 24 hore, 20 po stranách, dole 16 nad „spodkom“; pozadie `rgba(8,8,12,0.6)`.
- Nadpis Bricolage 24/700, riadok 28; 8 px pod ním text Outfit 15/21 `#B9B6CC`; 20 px pod ním dve tlačidlá pod sebou, medzera 12, obe 52 × celá šírka, zaoblenie 26, Outfit 16/700.
- Horné tlačidlo vykoná akciu, dolné (`#2A2838`, text `#F4F2FF`) zatvorí. Zatvorí aj ťuk mimo a systémové Späť.
- Počas práce: krúžok 22 px v hornom tlačidle, dolné tlačidlo má text `#8E8AA6` a panel sa nedá zatvoriť.
- Chyba: medzi textom a tlačidlami, štýl chýb z tejto sekcie. Panel ostane otvorený.
- Dolné tlačidlo sa v slovenčine a češtine nikdy nevolá „Zrušiť / Zrušit“, plietlo by sa so zrušením účtu.

### 7d.7 Zrušenie účtu
| | SK | CS | EN |
|---|---|---|---|
| Nadpis | Zrušiť účet? | Zrušit účet? | Delete account? |
| Text | Natrvalo zmažeme účet {e-mail} aj obľúbené miesta, uložené akcie a preferencie. Nedá sa to vrátiť. | Natrvalo smažeme účet {e-mail} i oblíbená místa, uložené akce a preference. Nejde to vrátit. | We’ll permanently delete the account {email} and your favourite places, saved events and preferences. This can’t be undone. |
| Horné tlačidlo | Zrušiť účet | Zrušit účet | Delete account |
| Dolné tlačidlo | Ponechať účet | Ponechat účet | Keep account |
| Chyba | Niečo sa nepodarilo. Skús to znova. | Něco se nepodařilo. Zkus to znovu. | Something went wrong. Try again. |
| Toast | Účet je zrušený | Účet je zrušený | Account deleted |

- Horné tlačidlo: výplň `#3A1420`, text `#FF8FB0` (dvojica, ktorú appka používa pri zrušenej akcii).
- Jeden krok. Žiadny dôvod, heslo, kód ani opisovanie slova.
- Offline: chyba z 7d.2.
- **Potom:** appka vymaže údaje z telefónu ako pri odhlásení a ostane na Môj účet (neprihlásený) s toastom. Údaje sa z telefónu mažú až po úspešnej odpovedi servera.

### 7d.8 Odhlásenie
| | SK | CS | EN |
|---|---|---|---|
| Nadpis | Odhlásiť sa? | Odhlásit se? | Log out? |
| Text | Obľúbené miesta, uložené akcie a preferencie ostanú na účte. Z tohto telefónu sa vymažú. | Oblíbená místa, uložené akce a preference zůstanou na účtu. Z tohoto telefonu se smažou. | Your favourite places, saved events and preferences stay in your account. They’ll be removed from this phone. |
| Text, keď sú neuložené zmeny | Si offline a posledné zmeny ešte nie sú uložené na účte. Keď sa odhlásiš teraz, stratia sa. | Jsi offline a poslední změny ještě nejsou uložené na účtu. Když se odhlásíš teď, ztratí se. | You’re offline and your latest changes aren’t saved to your account yet. If you log out now, they’ll be lost. |
| Horné tlačidlo | Odhlásiť sa | Odhlásit se | Log out |
| Dolné tlačidlo | Späť | Zpět | Back |
| Toast | Odhlásené | Odhlášeno | Logged out |

- Horné tlačidlo je ružové hlavné.
- Appka pred odhlásením najprv odošle neuložené zmeny. Druhý text sa ukáže, len keď zmeny existujú a nedajú sa odoslať.
- **Vymaže sa:** obľúbené, uložené akcie, preferencie, prihlásenie a filter. **Ostane:** jazyk a príznaky „úvodnú obrazovku už videl“ a „onboarding hotový“, inak by sa po odhlásení ukázala úvodná obrazovka znova.
- **Potom:** Môj účet (neprihlásený) s toastom.

### 7d.9 Stiahnuť moje dáta
Ťuk na riadok → vpravo v riadku krúžok 18 px `#B9B6CC`, druhý ťuk nič nespraví.
- **Android a prehliadač:** stiahne sa `fuzzer-data.json`, toast.
- **iPhone, appka z plochy:** obyčajné stiahnutie nepoužiť. Podľa hlásenia WebKit 290847 (iOS 18.4) appka po ňom ostane na obrazovke bez možnosti návratu. Namiesto toho sa po príprave ukáže panel a „Uložiť súbor“ otvorí systémové zdieľanie, kde je aj uloženie do Súborov. Panel je nutný: zdieľanie sa smie spustiť len priamo po ťuku.
- MDN medzi bežne zdieľateľnými typmi `.json` neuvádza, `.txt` áno. Appka to overí cez `navigator.canShare`; ak JSON neprejde, zdieľa ten istý obsah ako `fuzzer-data.txt`.
- Po zatvorení zdieľania sa panel zavrie, bez toastu (appka nevie, či sa súbor uložil).
- Chyba: toast s textom z 7d.7, offline s textom z 7d.2 (môže mať dva riadky).

| | SK | CS | EN |
|---|---|---|---|
| Toast | Súbor fuzzer-data.json je stiahnutý | Soubor fuzzer-data.json je stažený | fuzzer-data.json downloaded |
| Nadpis panela (iPhone) | Súbor je pripravený | Soubor je připravený | Your file is ready |
| Text | Môžeš si ho uložiť do telefónu alebo poslať ďalej. | Můžeš si ho uložit do telefonu nebo poslat dál. | You can save it to your phone or share it. |
| Tlačidlá | Uložiť súbor / Zavrieť | Uložit soubor / Zavřít | Save file / Close |

Obsah súboru: e-mail, dátum založenia, obľúbené miesta, uložené akcie, preferencie, jazyk, záznamy o súhlase, zariadenia s notifikáciami.

### 7d.10 Spoločné stavy a správy
**Toast:** karta „nová verzia“ bez krížika: `#2A2838`, zaoblenie 20, okraje 12 / 16, 12 px nad lištou, Outfit 14/600, jeden riadok, 5 s. Naraz len jeden, novší nahradí starší. Texty bez rodu („Prihlásené ako“, nie „Prihlásený ako“).

| Stav | Kde | SK | CS | EN |
|---|---|---|---|---|
| Google zlyhal | nad tlačidlami v 7d.1 a 7d.4, štýl chyby | Prihlásenie cez Google sa nepodarilo. Skús to znova alebo pokračuj e-mailom. | Přihlášení přes Google se nepodařilo. Zkus to znovu nebo pokračuj e-mailem. | Google sign-in didn’t work. Try again or continue with email. |
| Ťuk na Google bez internetu | to isté miesto | text „Bez internetu“ z 7d.2 | | |
| Človek výber Google zavrel | – | nič sa neukáže, ostane na obrazovke, odkiaľ išiel | | |
| Prihlásenie vypršalo | toast s ružovým tlačidlom „Prihlásiť sa“ (ako „Aktualizovať“) | Prihlásenie vypršalo | Přihlášení vypršelo | Your login has expired |

- Toast „Prihlásenie vypršalo“ ostáva, kým ho človek nepoužije alebo neprejde inam. Treba ho aj preto, že zrušenie účtu na jednom telefóne ten druhý samo neodhlási. Údaje v telefóne sa pri vypršaní nemažú.
- Bez internetu na Môj účet: dnešný pás „Offline“ hore. Riadky ostávajú aktívne a povedia chybu až po ťuku.
- **Načítavanie:** vždy krúžok v prvku, na ktorý človek ťukol. Celoobrazovkové načítavanie nie je; po návrate z Google je krúžok v tlačidle Google.

### Nahratie údajov z telefónu
Nepotrebuje žiadny prvok UI. Ak nahranie zlyhá, údaje ostanú v telefóne a appka to potichu zopakuje pri ďalšom otvorení.

### 7d.11 Prihlásený, ale bez nastavenia
Týka sa toho, kto onboarding preskočí, aj toho, kto sa prihlási cez srdiečko, Pre teba alebo Môj účet (tam sa onboarding nespúšťa).

**Ako sa dá onboarding preskočiť**
- *Miesta:* Preskočiť → Typy (bez zmeny).
- *Typy:* **pribudne Preskočiť** na rovnakom mieste. Otvorí existujúci panel „Preskočiť nastavenie?“. „Nastaviť“ panel zatvorí, „Preskočiť“ ukončí celý onboarding → Akcie (Dnes). „Ďalej“ bez typu sa ďalej zatrasie.
- *Žánre:* bez zmeny.
- **Zmena oproti 091:** typ ostáva povinný na „Ďalej“, nie na odchod. Dnes sa z kroku Typy bez výberu nedá odísť, preskočiť celý onboarding sa dalo len na uvítaní, ktoré 7d.1 ruší.

| | SK | CS | EN |
|---|---|---|---|
| Nadpis | Preskočiť nastavenie? | Přeskočit nastavení? | Skip setup? |
| Text | Bez nastavenia ti nevieme odporučiť akcie, ktoré by ťa mohli baviť. Doplniť ho môžeš kedykoľvek v Môj účet. | Bez nastavení ti nedokážeme doporučit akce, které by tě mohly bavit. Doplnit ho můžeš kdykoli v Můj účet. | Without it, we can’t recommend events you might like. You can set it up anytime in My account. |
| Tlačidlá | Nastaviť / Preskočiť | Nastavit / Přeskočit | Set up / Skip |

Prvá veta je dnešná, druhá nahrádza dnešný toast po preskočení.

**Čo potom**
- Miesta označené pred preskočením ostanú uložené.
- *Môj účet:* karta namiesto riadku Preferencie akcií (7d.6).
- *Pre teba:* dnešná správa s „Nastaviť“ (080).
- Onboarding sa už sám neotvorí, ani na inom telefóne. Príznak „onboarding hotový“ preto treba uložiť aj na účet (`user_settings`), nie len do telefónu.
- Kto appku počas onboardingu len zavrie, uvidí ho pri ďalšom otvorení znova (ako dnes, `onboardingPending`).

### 7d.12 Okrajové prípady
Nepotrebuje novú obrazovku, len pravidlá. Spojenie údajov telefónu a účtu a zdieľaný odkaz: potvrdené 2026-12-25 21:13. Ostatné pravidlá sú technický návrh.

**Čie sú údaje v telefóne**
- Pri údajoch v telefóne je uložené aj ID účtu, ktorému patria. Údaje spred prihlásenia nemajú žiadne.
- Prihlási sa **ten istý účet** (napr. po vypršaní): neodoslané zmeny sa odošlú.
- Prihlási sa **iný účet**: údaje predošlého účtu sa z telefónu najprv vymažú, nič sa nenahrá. Inak by sa miesta jedného človeka dostali do účtu druhého. To isté chráni pred tým, aby sa údaje zrušeného účtu vrátili do nového.
- Údaje **bez účtu** sa nahrajú na prvý účet, ktorý sa prihlási.

**Keď má údaje telefón aj účet** (prvé prihlásenie na telefóne)
- Obľúbené miesta a uložené akcie: spoja sa, nič sa nestratí. Minulé akcie sa nenahrávajú.
- Preferencie: platí účet. Z telefónu sa použijú, len ak účet žiadne nemá. Nespájajú sa (žánrov môže byť najviac 5).
- Jazyk: ostáva ten, ktorý je v telefóne.

**Poradie po prihlásení:** najprv nahratie a spojenie, až potom rozhodnutie, či ukázať onboarding. Opačne by ho videl aj človek, ktorý už preferencie v telefóne má. Ak zistenie zlyhá, onboarding sa neukáže a ide sa do Akcií.

**„Onboarding hotový“ na účte:** v `user_settings` naň dnes nie je pole, treba ho pridať migráciou.

**Otvorenie cez zdieľaný odkaz** (akcia alebo miesto)
- Úvodná obrazovka sa neukáže, otvorí sa rovno akcia alebo miesto. Ukáže sa až pri ďalšom bežnom otvorení appky.
- Dnes sa po skončení onboardingu ide vždy do Akcií a odkaz sa stratí.

**Odkaz otvorený v Instagrame, Messengeri a podobne:** Google v takomto vstavanom prehliadači prihlásenie blokuje (`legal.md`). Ak ho appka rozpozná, použije variant bez Google. Rozpoznanie nie je stopercentné, e-mail funguje vždy.

**E-mail a kód**
- Pokračovať s tou istou adresou do 60 s: nový kód sa neposiela, otvorí sa obrazovka kódu s bežiacim odpočtom. Bez toho by Supabase vrátil „Priveľa pokusov“.
- Google aj e-mail s rovnakou adresou vedú do jedného účtu (Supabase ich spája sám).
- Server neodpovedá, hoci internet je: „Niečo sa nepodarilo. Skús to znova.“ (7d.7) na mieste chyby. Prehliadanie akcií funguje ďalej.

**Systémové Späť**

| Kde | Kam |
|---|---|
| E-mail, kód | o krok späť |
| Panel „Prihlás sa“, potvrdzovací panel | zatvorí panel, okrem práve bežiaceho mazania |
| Miesta (prvý krok onboardingu) | otvorí „Preskočiť nastavenie?“ |
| Typy, Žánre, Hotovo | predošlý krok |

**Správa po Preskočiť a „Je dostupná nová verzia“** sú na tom istom mieste. Najprv správa, nová verzia až po nej.

**Prihlásenie cez Google a adresy appky:** appka používa adresy s `#/`. Supabase treba nastaviť na PKCE (návrat s `?code=`), aby sa návrat z Google nebil s adresou obrazovky. Po prihlásení sa `?code=` z adresy odstráni.

### 7d.13 Nastavenia (zmena 2026-12-26, Matej) – platí pred 7d.5 a 7d.6, kde sa líšia
**Prečo:** Môj účet miešal obsah (uložené akcie), personalizáciu (preferencie) a nastavenia (jazyk, účet, právne texty). Podľa Instagramu, Spotify a Vintedu sa nastavenia presúvajú na samostatnú podstránku za ikonou ozubeného kolieska. Žiadna nová funkcia, len presun.

**Môj účet (prihlásený)**, zhora:
1. Riadok nadpisu: vľavo „Môj účet“ (Bricolage 32/700, bez zmeny), vpravo na tej istej výške **tlačidlo Nastavenia**: kruh 44 × 44, výplň `#23232F`, ikona ozubeného kolieska 22 px, ťah 2, `#F4F2FF`, v strede (rovnaký vzhľad ako ostatné okrúhle tlačidlá appky, napr. fajka v Preferenciách akcií). `aria-label` SK Nastavenia, CS Nastavení, EN Settings. Posúva sa so stránkou.
2. E-mail 4 px pod nadpisom (bez zmeny 7d.6).
3. Preferencie akcií / karta „Nastav si…“ (bez zmeny 7d.6).
4. Uložené akcie (bez zmeny).
5. **Nič ďalšie** – jazyk, sekcia Účet, Podmienky, Zásady, odhlásenie, zrušenie a podpis sa presúvajú do Nastavení.

**Môj účet (neprihlásený):** nadpis s tým istým tlačidlom Nastavenia, pod ním karta „Prihlásiť sa“ (7d.5), nič ďalšie.

**Podstránka Nastavenia** (`#111118`, okraje 16 px, prechod ako pri Preferenciách akcií):
1. **Hlavička:** šípka späť vľavo (24 px, ťah 2,2, `#F4F2FF`, dotyková plocha 44 × 44, ako 7d.2), 12 px pod „vrchom“; pod ňou 8 px nadpis „Nastavenia“ Bricolage 32/700 (CS Nastavení, EN Settings). Systémové Späť = šípka.
2. **Skupiny** ako zoskupené zoznamy v nastaveniach iOS/Spotify: každá skupina je karta `#1C1C27`, zaoblenie 20, bez obrysu; nad kartou nadpis skupiny Outfit 13/600, `#8E8AA6`, veľké písmená, rozostup písmen 0,04 em, 8 px nad kartou, 28 px medzi skupinami (prvý nadpis 24 px pod nadpisom stránky).
3. **Riadok v karte:** výška aspoň 52, okraje 16 vľavo a vpravo, vľavo ikona 20 px ťah 2 `#B9B6CC`, 12 px medzera, text Outfit 16/500 `#F4F2FF`; vpravo šípka 18 px `#8E8AA6` len pri riadku, ktorý otvára ďalšiu stránku; oddeľovač 1 px `#2A2838` od začiatku textu (nie pod ikonou) po pravý okraj, pri poslednom riadku nie je. Stlačenie: pozadie riadku `#23232F`, zaoblenie karty sa zachová.

| Skupina (SK / CS / EN) | Riadky (ikona) | Kto vidí |
|---|---|---|
| Jazyk / Jazyk / Language | dnešný výber jazyka vložený do karty: tri riadky Slovenčina, Čeština, English, vpravo fajka 18 px `#FF4D8D` pri vybranom (bez ikon vľavo); správanie bez zmeny | všetci |
| Účet / Účet / Account | Stiahnuť moje dáta (šípka dole do lišty) – stav ako 7d.9 | prihlásený |
| Informácie / Informace / About | Podmienky (dokument), Zásady ochrany súkromia (štít) – so šípkou vpravo | všetci |
| bez nadpisu | **Odhlásiť sa** (dvere so šípkou von) – text `#F4F2FF` | prihlásený |
| bez nadpisu, 12 px pod predošlou | **Zrušiť účet** (kôš) – text a ikona `#B9B6CC`, sivé ako v 7d.6 | prihlásený |

4. **Podpis** „fuzzer“ a verzia (bez zmeny vzhľadu) 32 px pod poslednou kartou, aj diagnostika 103 (5 ťukov na podpis) ostáva.
5. Potvrdzovacie panely, toasty a stavy (7d.7, 7d.8, 7d.9, 7d.10) bez zmeny; po odhlásení a zrušení účtu sa appka vráti z Nastavení na **Môj účet (neprihlásený)** s toastom (7d.7, 7d.8 „ostáva Môj účet“ platí).
6. Ikony: jednotný ťahový štýl (inline SVG ako ostatné ikony appky, ťah 2, zaoblené konce; tvary podľa Lucide `settings`, `download`, `file-text`, `shield`, `log-out`, `trash-2` – prekresliť, bez novej knižnice), žiadne farebné ikony.

Texty skupín a riadkov SK/CS/EN sú v 7d.5, 7d.6 a v tabuľke vyššie; nové len „Nastavenia / Nastavení / Settings“ a „Informácie / Informace / About“.

### 7d.14 Úvodná obrazovka ružová a potvrdenie pri Preskočiť (zmena 2026-12-26, Matej) – platí pred 7d.1, kde sa líši
**Prečo:** čierna úvodná obrazovka pôsobila nudne (Matej). Ružová plocha značky nadväzuje na ružovú úvodnú obrazovku pri štarte (099); vzor Tinder (farba značky na celej ploche). Preskočiť dostane potvrdenie, aby sa ľudia radšej prihlásili.

**Farby úvodnej obrazovky (7d.1)** – rozloženie, rozmery a texty bez zmeny, mení sa len toto:
| Prvok | Predtým | Teraz |
|---|---|---|
| Pozadie celej obrazovky | `#111118` | `#FF4D8D` |
| Logo | `fuzzer-icon.svg` 72 px | **`docs/design/brand/fuzzer/fuzzer-mark-black.svg`** – len čierny znak `#0B0A0F` **bez nápisu „fuzzer“** (Matej 01:04), výška 80 px, na stred |
| Nadpis „Kam dnes večer?“ | `#F4F2FF` | `#0B0A0F`, 24 px pod logom |
| Preskočiť | `#B9B6CC` | `#0B0A0F`, nepriehľadnosť 0,7 |
| Pokračovať cez Google | tmavá varianta Google | **bez zmeny** (`#131314`, obrys `#8E918F`, text `#E3E3E3` – pravidlá Google, na ružovej dobre vidieť) |
| Pokračovať e-mailom | `#2A2838`, text `#F4F2FF` | výplň `#0B0A0F`, text a ikona `#FFFFFF` (rovnaká veľkosť a tvar) |
| Drobný text | `#8E8AA6`, odkazy `#B9B6CC` | `#0B0A0F` nepriehľadnosť 0,72, odkazy `#0B0A0F` podčiarknuté, 600 |
| Chyba (napr. Google zlyhal) | `#FF8FB0` | `#0B0A0F`, ikona „!“ `#0B0A0F` (ružová na ružovej by nebola vidieť) |
| Krúžok čakania v tlačidle Google | bez zmeny | bez zmeny |
| Variant bez Google (7d) | e-mail ružový | e-mail ostáva `#0B0A0F` s bielym textom (ružové tlačidlo na ružovom pozadí nie) |

- Farba stavového riadku (Android `theme-color`) je počas úvodnej obrazovky `#FF4D8D`, po odchode späť `#111118`. Ikony stavového riadku tmavé, ak to systém dovolí.
- Prechod z ružovej úvodnej obrazovky pri štarte (099) na túto obrazovku má byť plynulý – žiadne čierne bliknutie medzi nimi.
- E-mail (7d.2) a kód (7d.3) ostávajú tmavé `#111118`.

**Preskočiť (mení 7d.1 „bez otázky“ a toast po Preskočiť; mení rozhodnutia 2026-12-25 20:20 a 21:13):**
- Ťuk na Preskočiť (aj systémové Späť) otvorí **potvrdzovací panel „Pokračovať bez účtu?“** – to je nakreslený variant B zo 7d.1 (texty SK/CS/EN tam), vzhľad „Spoločné: potvrdzovací panel“ (tmavý panel `#1C1C27` nad ružovou plochou, stmavenie ako inde).
- Horné tlačidlo **„Späť na prihlásenie“** – ružové hlavné (`#FF4D8D`, text `#1A0710`) – zatvorí panel. Dolné **„Preskočiť“** (`#2A2838`) → Akcie (Dnes).
- Ťuk mimo panela, potiahnutie dole = Späť na prihlásenie.
- **Toast po Preskočiť sa ruší** (nie oboje naraz).
- Panel sa ukáže pri každom Preskočiť na úvodnej obrazovke; úvodná obrazovka sama sa ukáže len raz (7d.1 „videl“ bez zmeny).

### 7d.15 Čeština vždy prvá a Môj účet bez prihlásenia v strede (zmena 2026-12-26, Matej) – platí pred 7d.5 a 7d.13, kde sa líšia
**Poradie jazykov:** všade, kde appka ponúka jazyky (Nastavenia 7d.13, onboarding, ktorýkoľvek iný výber), je poradie **Čeština, Slovenčina, English**. Appka je postavená pre Prahu. Opravuje poradie z tabuľky 7d.13 (chyba hlavného chatu). Predvolený jazyk podľa telefónu (`detectLanguage`) sa nemení.

**Môj účet bez prihlásenia:** po presune nastavení (7d.13) ostala karta hore a pod ňou prázdna plocha. Namiesto karty je **prázdny stav v strede voľnej plochy** (zvislo aj vodorovne medzi nadpisom a spodnou lištou), v štýle prázdnych stavov appky (prázdny filter, Pre teba bez preferencií z 080) – použi ten istý komponent / rozmery, nevymýšľaj nový. Vzor: prázdne stavy „Uložené / Wishlists“ v Airbnb a podobných appkách (veta + tlačidlo), u nás v strede ako ostatné prázdne stavy.
- Nadpis „Môj účet“ a koliesko Nastavení hore bez zmeny (7d.13).
- V strede pod sebou: znak Fuzzer (`fuzzer-mark-black.svg` prefarbený na `#F4F2FF`, alebo existujúca ikona osoby z lišty – vyber to, čo sedí s ostatnými prázdnymi stavmi; 48 px), 16 px pod ním veta z 7d.5 („S účtem si uložíš místa a akce a najdeš, co tě baví ✦“ / SK / EN) na stred, Outfit 16/22, `#B9B6CC`, šírka najviac 280 px; 20 px pod ňou ružové tlačidlo „Přihlásit se / Prihlásiť sa / Log in“ – rovnaká veľkosť ako tlačidlo v prázdnom stave filtra. Otvorí panel 7d.4 (bez zmeny).
- **Má pôsobiť prirodzene (Matej):** blok je v **optickom strede**, nie v matematickom – asi 45 % výšky voľnej plochy (mierne nad stredom, ako prázdne stavy v iOS appkách), aby neplával nízko pri lište. Žiadny rámik ani karta okolo, len ikona, veta a tlačidlo na pozadí stránky. Na malom a veľkom telefóne rovnako (počítať z voľnej plochy, nie pevné px).
- Karta zo 7d.5 sa ruší (len pre neprihláseného; karta „Nastav si, čo ťa baví“ prihláseného bez preferencií ostáva).

### 7d.16 Iskry „Pre teba“ v textoch (zmena 2026-12-26, Matej)
Znak **„✦“ v textoch tohto dokumentu znamená ikonu Pre teba** (`SparkleIcon` – dve iskry, tá istá ako v čipe Pre teba a v odznaku na akcii), **nie znak písma ✦**. Matej: v appke boli dve rôzne „iskry“ a pôsobilo to chaoticky.
- Všade, kde je v texte appky (všetky jazyky) znak ✦, sa vykreslí ikona `SparkleIcon` vnútri vety: výška 1 em textu, zvislo zarovnaná na stred riadku, pred ňou pevná medzera (nezalomí sa sama na nový riadok), ťah ako v čipe.
- Farba v textoch: **`#FF4D8D`** (ako odznak Pre teba na akcii); na ružovom pozadí (úvodná obrazovka) `#0B0A0F`.
- Týka sa najmenej: veta v Môj účet bez prihlásenia a v paneli „Pokračovať bez účtu?“, „Nastav si, čo ťa baví… ✦“ (Pre teba bez preferencií, karta v Môj účet), „Pridaj obľúbené žánre… ✦“, Hotovo v onboardingu („…pod ✦ Pre teba“), a akékoľvek ďalšie miesto, kde sa znak nájde.
- Znak ✦ v čistom texte ostáva len tam, kde ikona vykresliť nejde (napr. `aria-label`, `title`, notifikácie) – tam ho nahradiť slovom alebo vynechať, nie písmom ✦.

## 8. Čo nie je nakreslené (navrhni v rovnakom štýle a ukáž Matejovi)
Výber dňa a kalendár (urobené v 028/029 bez kresby), Môj účet / zoznam Idem, onboarding, prázdne stavy (žiadne akcie v deň, žiadne obľúbené), načítavanie a offline.

### Animácie (081, Matej 2026-11-20)
Appka má byť hravá, ale **nesmie sa pozorovateľne spomaliť**. Len `transform`/`opacity`, obsah hneď použiteľný, časté akcie ≤ ~250 ms, pri `prefers-reduced-motion` nič, každá animácia s vypínačom. Hotové pred 081: panel Filtra zdola, piny (objavenie/zmiznutie, pulz vybratého), karta na mape, pulz „práve beží“, karty Akcií pri načítaní, hľadanie, onboarding. **081:** panel dátumu (obdobie, deň na mape, kalendár) zdola ako Filter; srdiečko poskočí + vibrácia; Pre teba – iskra sa zatrblieta, odznaky naskočia postupne; stlačenie kariet a tlačidiel (0,97); odznak Filtra poskočí; počet akcií sa vysunie; pilulka v lište sa presunie; piny padnú pri zmene dňa/filtra (nie pri posune mapy); Idem – fajka + malý výbuch bodiek. **Odložené (riziko spomalenia):** obrázok do detailu (View Transitions), preskladanie zoznamu, kostry s leskom, animované prázdne stavy (potrebujú ilustráciu).
