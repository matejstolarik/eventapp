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
