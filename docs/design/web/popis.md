# Predstavovacia stránka fuzzer.cz – popis pre Code

Dátum: 2026-12-26. Vybraný smer: **A** (telefón vedľa textu). Dizajn, texty aj animácie Matej schválil 2026-12-26. Otvorené ostáva len to, či sa má zobrazovať odznak App Store (časť 7).
Návrh na pozretie: https://claude.ai/artifact/T9DS6pBbcQzvAfztSEb1cq (súkromný, vidí ho len Matej).
Živá predloha s animáciami: `Fuzzer-web-s-animaciami.html` (HTML, CSS aj skript sa dajú prevziať). Pri rozdiele platí táto predloha.
Obrázky: `Fuzzer-web-obrazky.zip`.

## 1. Čo to je

Jedna statická stránka v troch jazykoch, HTML a CSS, bez frameworku. Malý vložený skript spúšťa animácie (časť 8). Bez neho sa stránka zobrazí celá, len bez pohybu.

| Adresa | Obsah |
|---|---|
| `fuzzer.cz/` | čeština (predvolená) |
| `fuzzer.cz/sk/`, `fuzzer.cz/en/` | slovenčina, angličtina |
| `/podminky/`, `/soukromi/` a `/sk/…`, `/en/…` | Podmienky a Zásady z `docs/legal/*.{cs,sk,en}.md`, generované pri builde z tých istých súborov ako v appke |

- Jazyk sa mení len odkazmi CS / SK / EN. Žiadne automatické presmerovanie podľa jazyka: Google pri overení značky chce domovskú stránku bez presmerovania.
- Bez analytiky, cookies, `localStorage` a akýchkoľvek cudzích požiadaviek. Písma, obrázky aj QR lokálne. Preto netreba cookie lištu.
- Všetky hlavné tlačidlá vedú na `https://app.fuzzer.cz`. Stránku nespúšťať, kým tá adresa nebeží.

## 2. Sekcie

1. **Hlavička:** logo `fuzzer-logo-lockup-white.svg`, vpravo CS / SK / EN. Nie je prilepená.
2. **Úvod:** h1, podnadpis, tlačidlo, odznaky. Desktop: vpravo telefón Akcie, za ním telefón Mapa. Mobil: všetko na stred, pod tým telefón Akcie orezaný zdola.
3. **Tri bloky:** 1 Pre teba, 2 Mapa, 3 Miesta. Desktop: text a telefón, strany sa striedajú (blok 2 má telefón vľavo). Mobil: text, pod ním telefón. Telefón nemá kartu, je priamo na pozadí s farebným svetlom ako v úvode a dole sa stráca do pozadia.
4. **Záver:** karta s nadpisom, textom a tlačidlom. Desktop má vpravo QR kód na `https://app.fuzzer.cz`, mobil ho nemá.
5. **Pätička:** odkazy, krátky popis, drobný text.

## 3. Texty

Lomka je zalomenie riadku (`<br>`).

| Miesto | CS | SK | EN |
|---|---|---|---|
| Nadpis (h1) | Kam dnes večer? | Kam dnes večer? | Where to tonight? |
| Podnadpis | Od velkých koncertů po sklepní párty. / Praha po setmění v jedné aplikaci. | Od veľkých koncertov po pivničné párty. / Praha po zotmení v jednej aplikácii. | From big gigs to basement parties. / Prague after dark, in one app. |
| Hlavné tlačidlo | Otevřít aplikaci | Otvoriť aplikáciu | Open the app |
| Odznaky | Google Play brzy, App Store brzy | Google Play čoskoro, App Store čoskoro | Google Play soon, App Store soon |
| Blok 1 nadpis (h2) | Vybráno pro tebe | Vybrané pre teba | Picked for you |
| Blok 1 text | Tvoje žánry, tvůj vkus. Fuzzer najde, co ti sedne. | Tvoje žánre, tvoj vkus. Fuzzer nájde, čo ti sadne. | Your genres, your taste. Fuzzer finds your kind of night. |
| Blok 2 nadpis (h2) | Město jako na dlani | Mesto ako na dlani | The city at your fingertips |
| Blok 2 text | Objev, co se děje kolem tebe. | Objav, čo sa deje okolo teba. | Discover what’s on around you. |
| Blok 3 nadpis (h2) | Najdi svůj podnik | Nájdi svoj podnik | Find your spot |
| Blok 3 text | Oblíbené kluby, bary a scény na jednom místě. | Obľúbené kluby, bary a scény na jednom mieste. | Your favourite clubs, bars and stages in one place. |
| Záver nadpis (h2) | Praha čeká. | Praha čaká. | Prague is waiting. |
| Záver text | Zdarma na Androidu i iPhonu. | Zadarmo na Androide aj iPhone. | Free on Android and iPhone. |
| Pri QR kóde (len desktop) | Vezmi si Fuzzer / do telefonu. | Vezmi si Fuzzer / do telefónu. | Take Fuzzer / with you. |
| Pätička odkazy | Podmínky používání, Zásady ochrany soukromí, fuzzer.team@gmail.com | Podmienky používania, Zásady ochrany súkromia, fuzzer.team@gmail.com | Terms of Use, Privacy Policy, fuzzer.team@gmail.com |
| Pätička popis | Fuzzer je aplikace s programem pražských klubů, barů, divadel a koncertních sálů. Účet slouží k uložení oblíbených míst, akcí a preferencí. | Fuzzer je aplikácia s programom pražských klubov, barov, divadiel a koncertných sál. Účet slúži na uloženie obľúbených miest, akcií a preferencií. | Fuzzer is an app with what’s on at Prague’s clubs, bars, theatres and concert halls. An account lets you save favourite venues, events and preferences. |
| Pätička drobný text | © 2026 Fuzzer. Akce a podniky na ukázkách jsou smyšlené. Mapa © OpenStreetMap, OpenFreeMap. | © 2026 Fuzzer. Akcie a podniky na ukážkach sú vymyslené. Mapa © OpenStreetMap, OpenFreeMap. | © 2026 Fuzzer. Events and venues in the previews are fictional. Map © OpenStreetMap, OpenFreeMap. |

Popis v pätičke je tam zámerne: hlavné texty sú abstraktné, ale Google pri overení prihlásenia chce, aby domovská stránka jasne povedala, čo appka robí a načo sú údaje.

## 4. Rozmery

Zlom na **900 px**. Pod ním mobilné rozloženie, obsah najviac 480 px široký a na strede. Nad ním obsah najviac 1120 px. Medzi 900 a 1280 px zmenšiť telefóny a h1 plynule (`clamp`), nič nesmie pretekať. Kontrola pri 320, 390, 768, 1024, 1280 a 1920 px.

| Prvok | Desktop (1280) | Mobil (390) |
|---|---|---|
| Okraje strán | 80 | 20 |
| Hlavička výška, logo výška | 88, 32 | 64, 26 |
| h1 | 88 / 0.98 | 52 / 1 |
| Podnadpis | 20 / 30 | 17 / 25 |
| h2 v blokoch | 48 / 1.05 | 32 / 1.05 |
| Text v blokoch | 19 / 29, šírka 440 | 17 / 26 |
| h2 v závere | 64 / 1 | 38 / 1 |
| Tlačidlo | výška 56, okraj 32, polomer 28, text 17/700 | to isté, celá šírka |
| Odznak | výška 36, polomer 18, rámik 1,5 px, text 14 | to isté |
| Telefón v úvode | Akcie 290, Mapa 250 (posun dole 76, prekrytie 60) | Akcie 270, viditeľných 470 |
| Telefón v bloku | plocha 560 × 520, telefón 300, spodných 28 % prechádza do pozadia | celá šírka × 460, telefón 260, spodných 28 % prechádza do pozadia |
| Svetlo za telefónom | 2 kruhy 460, rozmazanie 70, krytie 0,22 a 0,16 | 2 kruhy 320 |
| Medzera medzi blokmi | 88 | 64 |
| Záver | okraj vnútri 64, polomer 28 | 40 × 24 |

Rám telefónu: okraj 3 % šírky, polomer displeja 15 % šírky, farba `#0B0A0F`, vnútorná linka 1,5 px `#3A3A50`.

**Farby:** pozadie `#111118`, karta v závere `#1C1C27`, text `#F4F2FF`, vedľajší text `#B9B6CC`, drobný text `#8E8AA6`, tlačidlo `#FF4D8D` s textom `#1A0710`, rámik odznaku `#5D5677`.
**Písma:** Bricolage Grotesque 700 (nadpisy, `letter-spacing: -0.02em`, os `opsz`), Outfit 400 / 600 / 700. Lokálne `woff2`, časti latin a latin-ext, `font-display: swap`, prednačítať len nadpisové.

## 5. Obrázky

Telefóny na stránke sú v predlohe poskladané z HTML, aby sa v nich dal animovať obsah. Obrázky webp sú len záloha a na náhľad odkazu slúžia súbory `og-*.png`.

- `akce-*.webp`, `pro-tebe-*.webp`, `mapa-*.webp`, `mista-*.webp` (cs, sk, en), 780 × 1688 px, bez rámu telefónu. Rám robí CSS.
- Vzhľad je podľa živej appky z 2026-12-26. Akcie, podniky aj obrázky akcií sú vymyslené a nakreslené, nič cudzie.
- Podklad mapy je z našej appky, preto je v pätičke uvedené OpenStreetMap a OpenFreeMap. Je v nižšom rozlíšení, na displejoch s vysokou hustotou bude mierne mäkší.
- `alt`: obrázky v úvode a blokoch sú ozdoba k textu, `alt=""`. QR má `alt` „QR kód na app.fuzzer.cz“. Všetkým dať `width` a `height`. Obrázky pod úvodom `loading="lazy"`.
- Keď sa appka výrazne zmení, obrázky treba vymeniť.

## 6. Hlavička dokumentu a náhľad odkazu

| | CS | SK | EN |
|---|---|---|---|
| `title`, `og:title` | Fuzzer – kam dnes večer v Praze | Fuzzer – kam dnes večer v Prahe | Fuzzer – where to tonight in Prague |
| `description`, `og:description` | Koncerty, párty, DJ a kultura v pražských klubech, barech a divadlech. Najdi, co ti sedne, a vyraz. | Koncerty, párty, DJ a kultúra v pražských kluboch, baroch a divadlách. Nájdi, čo ti sadne, a vyraz. | Gigs, parties, DJs and culture in Prague’s clubs, bars and theatres. Find your kind of night and go. |
| `og:url`, canonical | https://fuzzer.cz/ | https://fuzzer.cz/sk/ | https://fuzzer.cz/en/ |
| `og:image` | og-cs.png | og-sk.png | og-en.png |
| `og:locale` | cs_CZ | sk_SK | en_GB |

- `og:type` = `website`, `og:site_name` = `Fuzzer`, `og:image:width` 1200, `og:image:height` 630, `og:image` s celou adresou, `twitter:card` = `summary_large_image`.
- `hreflang` pre cs, sk, en a `x-default` na češtinu. `<html lang>` podľa jazyka.
- `theme-color` `#111118`. Ikony z `docs/design/brand/fuzzer/`: `favicon.svg`, `favicon.ico`, `apple-touch-icon.png`.
- Bez manifestu a bez service workera, aby sa dala nainštalovať len appka, nie táto stránka.

## 7. Odznaky obchodov

Len text v rámiku, bez odkazu a bez log. Oficiálny odznak Google Play sa smie použiť, až keď je appka v obchode, Apple povoľuje len vlastné hotové odznaky. Po vydaní ich nahradia oficiálne. Otvorené: či od začiatku ukazovať aj App Store (najskôr február 2027), alebo len Google Play. Kým Matej nerozhodne, platí zadanie, teda oba. Odznak App Store urobiť tak, aby sa dal odstrániť jedným riadkom.

## 8. Animácie

Všetky bežia len s triedou `m` na `<html>`. Triedu nastaviť v hlavičke dokumentu pred vykreslením, aby obsah neblikol.

| Miesto | Pohyb |
|---|---|
| Logo | znak vyskočí, blesk zabliká, nápis sa odkryje zľava; pri prejdení myšou blesk zabliká |
| Nadpisy | písmená vychádzajú zdola jedno po druhom |
| Texty | slová sa postupne zaostria |
| Tlačidlo | vyskočí, každých 5 s po ňom prejde odlesk, pri myši sa zväčší |
| Úvod | telefóny priletia, jemne sa vznášajú a nakláňajú za myšou, v pozadí sa hýbu farebné svetlá |
| Akcie v úvode | riadky prídu sprava, zoznam sa sám posúva a hlavička sa zmenší ako v appke |
| Pre teba | ťuknutie na čip, ostatné akcie sa zbalia, zostanú vybrané |
| Mapa | špendlíky padajú, prebiehajúce pulzujú, ťuknutie na Obľúbené nechá len obľúbené |
| Miesta | riadky prídu sprava, dve srdiečka sa po ťuknutí vyplnia |
| Bloky | telefón vyjde zdola, farebné svetlo za ním sa rozsvieti, pláva a ide za myšou |
| Záver | karta sa zväčší, posledné slovo poskočí, QR kód sa poskladá |
| Zmena jazyka | plynulé prelnutie. Pri samostatných stránkach použiť `@view-transition { navigation: auto }` |

- Animovať hlavne `transform`, `translate`, `scale` a `opacity`. Výnimka je zbalenie riadkov v bloku Pre teba.
- Ukážky v blokoch bežia, len keď ich vidno.
- Pri zapnutom obmedzení pohybu v systéme (`prefers-reduced-motion`) sa nič nehýbe. V pätičke je prepínač „Vypnout animace“, lebo pohyb dlhší než 5 sekúnd sa má dať zastaviť (WCAG 2.2.2).
- QR kód sa musí poskladať do 1,5 s a potom sa už nehýbať, inak sa nedá naskenovať.
- V obsahu telefónov sú vymyslené akcie a podniky, nenahrádzať ich skutočnými.

## 9. Hotové, keď

- Tri jazyky majú presne texty z tabuľky a odkazy na Podmienky a Zásady fungujú bez prihlásenia.
- V sieťových požiadavkách nie je žiadna cudzia doména a stránka neukladá cookies.
- Pri 320 px nič nepreteká, tlačidlá a odkazy majú dotykovú plochu aspoň 44 px, klávesnicou vidno, kde som.
- Animácie sú plynulé aj na bežnom Androide a s vypnutým pohybom alebo bez skriptu je vidno celý obsah.
- Náhľad odkazu má správny obrázok a text pre každý jazyk.
