# 115: Predstavovacia stránka fuzzer.cz

## Zadanie

Zadal: hlavný chat (Matej), 2026-12-26. **Dizajn, texty aj animácie Matej schválil 2026-12-26** (vedľajší chat, smer A). Stránka je samostatná od appky: `fuzzer.cz` = táto stránka, `app.fuzzer.cz` = appka (rozhodnutie 2026-12-26, `claude/decisions-log-9.md`).

**Poradie:** až po 112 a **114** (113 Matej odložil na neskôr, 2026-12-26) (presun appky na `app.fuzzer.cz`). Všetky tlačidlá vedú na `https://app.fuzzer.cz` – **stránku nezverejňuj (DNS, Pages), kým tá adresa nebeží**. Postaviť a otestovať lokálne sa dá skôr.

**Podklady v repe – záväzné:**
- `docs/design/web/popis.md` – sekcie, texty CS/SK/EN, rozmery, náhľad odkazu, animácie, kontrola „Hotové, keď“;
- `docs/design/web/predloha.html` – **živá predloha, pri rozdiele platí ona**, HTML, CSS aj skript sa dajú prevziať;
- `docs/design/web/obrazky/` – `og-*.png` (náhľady odkazu) a záložné `*.webp`;
- `docs/legal/*.{cs,sk,en}.md` – Podmienky a Zásady;
- `docs/design/brand/fuzzer/` – logo a ikony.

**Pokyny Mateja:**
- Predloha má tri jazyky v jednom súbore. **Rozdeľ ju na `/`, `/sk/` a `/en/`** (čeština predvolená, bez automatického presmerovania podľa jazyka).
- **Podmienky a Zásady generuj z `docs/legal/`** (`/podminky/`, `/soukromi/` a `/sk/…`, `/en/…` podľa `popis.md` časť 1) – v predlohe odkazy nikam nevedú. Generovať pri builde z tých istých súborov ako appka, žiadna kópia textu ručne.
- **Písma, mapu a obrázky daj do vlastných súborov**, nič z cudzích domén (predloha má písma a obrázky vložené v sebe – vytiahni ich do `woff2`/`webp`/`png`).
- **Texty, rozloženie ani animácie nemeň.** Ak niečo nesedí alebo nejde, napíš to do reportu, neopravuj potichu.
- Mená vymyslených akcií a podnikov v ukážkach **ostávajú** (Matej 2026-12-26).
- Odznak App Store podľa `popis.md` časť 7 (zatiaľ oba, App Store odstrániteľný jedným riadkom).

**Pracovný režim:** na začiatku naraz napíš Matejovi, čo potrebuješ (nižšie), a počkaj. Potom pracuj bez otázok. Zastav sa len pri „Stop a opýtaj sa“.

### Od Mateja
- **Nové verejné repo pre stránku** (navrhni názov, napr. `matejstolarik/fuzzer-web`; GitHub Pages = jedna stránka na repo). Ak ho vieš založiť cez `gh` pod Matejovým účtom, opýtaj sa, či smieš; inak daj kroky. Zdroj stránky môže žiť v tomto repe (`site/` alebo podobne) a nové repo len publikovať – navrhni jednoduchšie riešenie **bez nového tajného kľúča** (napr. workflow v novom repe, ktorý pri builde stiahne verejné `docs/legal/` a `docs/design/web/` z `matejstolarik/eventapp`). Ak to bez secretu nejde, **stop a opýtaj sa**.
- **DNS vo Wedos** (`fuzzer.cz` je overená v GitHube): presné záznamy pre koreň domény (A/AAAA na GitHub Pages podľa oficiálnej dokumentácie, prípadne `www` CNAME) a **zmazanie predvolených záznamov Wedos vrátane `*`** (aby žiadna poddoména neukazovala inam; `app` CNAME rieši 114). Vypnúť WEDOS Protection, ak by prekážala certifikátu. Ty ich nemeníš, napíšeš kroky.

### Overenie
- Kontrola z `popis.md` časť 9 („Hotové, keď“) bod po bode, s dôkazom.
- Playwright: snímky CS pri 390 a 1280 px (`docs/tasks/115/01-cs-390.jpg`, `02-cs-1280.jpg`, JPEG q80) a `03-podminky-390.jpg`; sieťové požiadavky len na `fuzzer.cz` (vypíš zoznam domén); bez skriptu a s `prefers-reduced-motion` je vidno celý obsah; QR kód sa dá naskenovať (dekóduj ho programovo a over `https://app.fuzzer.cz`).
- Po zverejnení: `https://fuzzer.cz/`, `/sk/`, `/en/`, `/podminky/`, `/soukromi/` vracajú 200 cez HTTPS, `www` presmeruje na koreň, náhľad odkazu (Open Graph) pre každý jazyk.
- Po zverejnení dokonči s Matejom **overenie značky v Google** podľa postupu z reportu 114 (Search Console pre `fuzzer.cz`, odkazy na stránku a Zásady) a napíš, čo odoslať.
- `docs/decisions.md`: riadok (repo stránky, štruktúra adries). Do `docs/legal/README.md` doplň, že texty sa zobrazujú aj na `fuzzer.cz`.

**Stop a opýtaj sa**, ak: treba nový secret alebo platenú službu; predloha sa nedá rozdeliť bez zmeny vzhľadu alebo animácií; `app.fuzzer.cz` ešte nebeží a chceš zverejniť.

## Report

**2026-12-26, priebežný stav: stránka je hotová a nasadená na GitHube, verejne nebeží, kým Matej nezmení DNS.** Commit `a5a0cef` (`eventapp`), repo `matejstolarik/fuzzer-web` (beh Deploy 51982240184, úspešný).

### Hotové
- `landing/build.py` (len štandardná knižnica) rozdelí `predloha.html` na `/`, `/sk/`, `/en/`, písma a mapu uloží do vlastných súborov, Podmienky a Zásady vygeneruje z `docs/legal/`. Ak sa predloha zmení tak, že niektorá úprava nesedí, build spadne.
- Repo `fuzzer-web` založené so súhlasom Mateja, Pages zapnuté, doména `fuzzer.cz` nastavená (stav `verified`). Bez tajného kľúča.

### Kontrola podľa `popis.md` časť 9
Príkazy: `python landing/build.py`, `node tests/playwright/landing-115.mjs`, `python tests/playwright/landing-115.py`. Výsledok 62 kontrol ok, 0 chýb (lokálny build).

| Bod | Dôkaz |
|---|---|
| Texty presne z tabuľky | všetkých 16 riadkov tabuľky nájdených v CS, SK aj EN |
| Odkazy na Podmienky a Zásady | klik v pätičke otvorí `/podminky/` a `/soukromi/`, bez prihlásenia |
| Žiadna cudzia doména, žiadne cookies | 9 stránok, domény požiadaviek: len vlastný server; cookies 0, úložisko 0 |
| Nič nepreteká, plochy aspoň 44 px | 5 stránok × 320, 390, 768, 899, 901, 1024, 1280, 1920 px |
| Klávesnica | prvý Tab má viditeľný obrys |
| Bez skriptu, s `prefers-reduced-motion` | 0 skrytých prvkov, 0 bežiacich animácií |
| Prepínač animácií | 75 bežiacich → 0 |
| QR | dekódované OpenCV 1,5 s po zobrazení: `https://app.fuzzer.cz` (CS, SK, EN) |
| Zhoda s predlohou | CS/SK/EN × 390, 1024, 1280 px bez animácií: rozdiel 0 pixelov |
| Náhľad odkazu | značky a obrázok pre každý jazyk sú v HTML; na živej adrese **zatiaľ neoverené** |
| Plynulosť na bežnom Androide | **neoverené**, treba skúsiť v telefóne |

Priamo na serveri GitHubu (`curl --resolve fuzzer.cz:80:185.199.108.153`): `/`, `/sk/`, `/en/`, `/podminky/`, `/soukromi/`, `/sk/soukromi/`, `/en/podminky/` vracajú 200, `www` 301 na `fuzzer.cz`, úvodná stránka je zhodná s lokálnym buildom.

Snímky: `docs/tasks/115/01-cs-390.jpg`, `02-cs-1280.jpg` (celá stránka, bez animácií), `03-podminky-390.jpg`.

### Rozhodnuté samostatne
- **Podmienky a Zásady nemajú v predlohe vzhľad.** Použil som hlavičku a pätičku stránky, štýl textu a šípku späť z appky (`LegalPage.tsx`). Nemajú skript, animácie ani prepínač animácií, a nemajú `description`, lebo text k nemu zadanie nedáva.
- Anglické stránky majú tiež adresy `/en/podminky/` a `/en/soukromi/` (doslovne podľa `popis.md` časť 1).
- Pridané `font-display: swap` a prednačítanie nadpisového písma (`popis.md` časť 4). Skript ostal vložený v stránke, aby pri nenačítaní neostal obsah skrytý.
- Záložné `*.webp` sa nezverejňujú, stránka ich nepoužíva.
- App Store sa odstráni jedným riadkom: `APP_STORE_BADGE = False` v `landing/build.py`.

### Čo nesedí s popisom (nezmenené, platí predloha)
- QR kód má popis pre čítačky „QR app.fuzzer.cz“, `popis.md` uvádza „QR kód na app.fuzzer.cz“.
- Vypnutie animácií sa pri prechode na iný jazyk nepamätá: v predlohe to bola jedna stránka, `localStorage` je zakázaný. Systémové obmedzenie pohybu platí všade.
- Bez skriptu je v pätičke vidno tlačidlo „Vypnout animace“, ktoré vtedy nič nerobí.

### Ostáva
1. Matej: DNS vo Wedose.
2. Potom: certifikát a vynútené HTTPS, `BASE=https://fuzzer.cz node tests/playwright/landing-115.mjs`, `www`, Open Graph na živej adrese.
3. Overenie značky v Google. Postup má byť v reporte 114, ten zatiaľ v repe nie je.

### Doplnenie po zverejnení (2026-12-26): stránka je verejná

Matej zmenil DNS vo Wedose. Certifikát pre `fuzzer.cz` a `www.fuzzer.cz` je vydaný (platí do 2027-03-26), HTTPS je vynútené. GitHub oň sám nepožiadal, pomohlo doménu v nastavení Pages odobrať a znova pridať.

| Čo | Výsledok |
|---|---|
| `https://fuzzer.cz/`, `/sk/`, `/en/`, `/podminky/`, `/soukromi/` a tie isté pod `/sk/`, `/en/` | 200 (9 adries) |
| `https://www.fuzzer.cz/`, `http://fuzzer.cz/` | 301 na `https://fuzzer.cz/` |
| `https://app.fuzzer.cz/` | 200, appka beží ďalej |
| neexistujúca poddoména (`xyztest.fuzzer.cz`) | neexistuje, `*` je zmazaná |
| Open Graph CS / SK / EN | `og:title`, `og:description`, `og:url`, `og:locale` podľa `popis.md` časť 6; `og-cs/sk/en.png` 200, 1200 × 630, zhodné so súbormi v repe |
| `BASE=https://fuzzer.cz node tests/playwright/landing-115.mjs` | 62 kontrol ok, 0 chýb; domény požiadaviek: len `fuzzer.cz` |

**QR kód, oprava tvrdenia vyššie:** skladá sa približne 1,9 s (9 meraní: 1,86–2,10 s), nie do 1,5 s, ako chce `popis.md` časť 8. Je to tak v schválenej predlohe, preto som to nemenil. Snímka 1,5 s po zobrazení sa raz nedala dekódovať (EN). Po poskladaní sa už nehýbe a dekódoval sa vo všetkých pokusoch. Kontrola teraz čaká 2,5 s.

**Overenie značky v Google – čo odoslať** (postup z reportu 114, doplnený podľa pomoci Google: support.google.com/cloud/answer/13464321, 15549049, 13807376):
1. Search Console: vlastníctvo typu Doména `fuzzer.cz`, TXT záznam do Wedosu. Účet musí byť vlastník alebo editor projektu v Google Cloud.
2. Google Auth Platform → Branding: App name `Fuzzer`; home page `https://fuzzer.cz/`; privacy policy `https://fuzzer.cz/soukromi/`; terms `https://fuzzer.cz/podminky/`; authorized domain `fuzzer.cz`; logo zatiaľ nie.
3. „Verify Branding“. Automatická kontrola trvá väčšinou pár minút. Pri „Ready to publish“ treba **do 7 dní** kliknúť „Publish branding“.
4. Riziko: Google chce overené vlastníctvo všetkých domén v projekte a `supabase.co` (náhradné prihlásenie na iPhone z plochy) overiť nevieme. Pomoc Google tento prípad nerieši.

**Ostáva (Matej):** overenie značky podľa krokov vyššie; plynulosť animácií na bežnom Androide.

### Overenie značky v Google (2026-12-26): hotové

Kroky robil Matej, stav je podľa jeho správ, sám som ho v Google nevidel.
- Appka bola v Google Auth Platform v stave **Testing**, preto Branding tlačidlo „Verify Branding“ neukazoval. Po prepnutí v Audience („Publish app“) sa dalo overenie spustiť.
- Výsledok z Branding: „Your branding has been verified, but is not yet being shown to users. Publish it before the verified result expires in 7 days.“ Potom mal Matej kliknúť „Publish branding“ a skúsiť prihlásenie; odpovedal „je to fajn“.
- Riziko z reportu 114 a z bodu 4 vyššie (`supabase.co` medzi doménami) sa pri overení neprejavilo.
- Logo sa nenahrávalo. Dá sa doplniť neskôr (`docs/design/brand/fuzzer/icon-512.png`), značku potom treba overiť znova.

**Ostáva:** plynulosť animácií na bežnom Androide (Matej ju výslovne nepotvrdil).
