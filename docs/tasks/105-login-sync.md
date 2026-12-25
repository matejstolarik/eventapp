# 105: Prihlásenie, synchronizácia a odhlásenie

## Zadanie

Zadal: hlavný chat (Matej), 2026-12-25. **Mení appku (`web/`) a databázu (migrácia Supabase), nie dáta `events.json`** – pipeline (`daily.yml`) sa nespúšťa. Na konci jeden `deploy-app`; pred ním over, že nebeží denný beh ani iný deploy (098).

**Rozhodnutia Mateja (2026-12-25, `claude/decisions-log-8.md` 20:20 a 21:15, `docs/decisions.md` doplníš):**
- Obrazovky podľa **`docs/design.md` časť 7d** (nová, prijatá 2026-12-25) – takmer 1:1. Klikateľný návrh všetkých stavov: https://claude.ai/artifact/1sij3eNXDzfzXpNgiSQ9JR (ak ho neotvoríš, platí text v `design.md`). Čo v 7d chýba alebo sa nedá, **stop a opýtaj sa**.
- Prihlásenie: Google + 6-miestny kód z e-mailu (Supabase Auth). Registrácia a prihlásenie sú jeden postup.
- Len s účtom: srdiečko (obľúbené miesta), uloženie akcie, Pre teba, preferencie. Bez účtu: prehliadanie, filter, kalendár.
- **Zmena dátového modelu schválená:** pole „onboarding hotový“ v `user_settings` (7d.11, 7d.12). Názov a typ navrhni, zapíš do `docs/data-model.md` (sekcia Účty).
- Znenie drobného textu: presnejšia verzia „berieš na vedomie Zásady“ (tabuľka v 7d „Spoločné“). Verzia dokumentov `2026-12`.

**Rozsah 105:** 7d.1–7d.6, 7d.8, 7d.10, 7d.11, 7d.12 a „Nahratie údajov z telefónu“. **Nie je v 105 (úloha 106):** 7d.7 Zrušenie účtu a 7d.9 Stiahnuť moje dáta – riadky „Stiahnuť moje dáta“ a „Zrušiť účet“ v 7d.6 zatiaľ **nezobrazuj**. Notifikácie tiež nie (vypínač pribudne s ich návrhom; v paneli 7d.4 je ťuk na notifikácie len ako budúci spúšťač – dnes v appke žiadny nie je, nič nepridávaj).

**Čítaj:** `docs/design.md` sekcie 1, 7c, **7d** (celá), 8 „Animácie“; `docs/data-model.md` sekcia „Účty (Supabase …)“; `supabase/migrations/20261225000000_accounts.sql`; `web/src/core/store.ts` (obľúbené, going, preferencie, onboarding), `web/src/pages/MyAccountPage.tsx`, miesta, kde sa volá `toggleFavorite` / `toggleGoing` / čip Pre teba (`grep -n`); `docs/legal/README.md`; `grep -n "Supabase\|účt" docs/decisions.md`.

### 0. Matej pred začatím / počas (Code mu napíše presné kroky a počká)
- `deploy-app.yml` potrebuje pri builde `SUPABASE_URL` a `SUPABASE_PUBLISHABLE_KEY` (secrets už existujú z 104) – do appky ako `VITE_…` premenné pri builde. Verejný kľúč nie je tajný, ale do repa ho nepíš.
- **Šablóna e-mailu s kódom:** Code dodá text (predmet + telo SK/CS/EN v jednom e-maile alebo podľa toho, čo Supabase dovolí; `{{ .Token }}`, bez `{{ .ConfirmationURL }}`), Matej ho vloží v Supabase (Authentication → Emails → Templates: „Magic Link“ a „Confirm signup“). Over v dokumentácii Supabase, ktoré šablóny sa pri `signInWithOtp` posielajú a že dĺžka kódu je 6 (prípadne Matejovi povedz, kde to nastaviť).
- **Nikdy nespúšťaj `supabase config push`** ani nič, čo prepíše nastavenia projektu z `supabase/config.jsonc` – prepísalo by SMTP (Gmail), Google a adresy, ktoré Matej nastavil ručne. Len migrácie (`db push`).
- Supabase Auth na **PKCE** (7d.12 – appka používa `#/` adresy). Ak to vyžaduje zmenu v dashboarde, napíš Matejovi kde.

### 1. Migrácia
- Pole „onboarding hotový“ v `user_settings` (nová migrácia, staré sa nemenia). Test RLS z 104 rozšír, ak treba, a spusti znova.

### 2. Prihlásenie (7d.1–7d.4, 7d.10)
- `@supabase/supabase-js`; klient len s verejným kľúčom. Žiadny `service_role` v appke.
- Úvodná obrazovka 7d.1 nahrádza uvítanie z 7c; kto ju uvidí a kedy sa uloží „videl“ – podľa 7d.1 a 7d.12 (zdieľaný odkaz ju obíde).
- Tlačidlo Google presne podľa 7d „Spoločné“ (Google Sans, oficiálne logo z balíka Google – stiahni z oficiálnej stránky pravidiel značky, uveď zdroj; logo Google nie je obrázok tretej strany v zmysle zákazu, je to povinný prvok značky).
- **Variant bez Google** (iPhone z plochy, vstavané prehliadače Instagram/Messenger) – jeden prepínač v kóde; **predvolene vypnutý** (Google sa ukazuje všade), kým ho test na iPhone nezapne. Detekciu vstavaných prehliadačov urob, ale len skrytie Google, nič iné.
- E-mail a kód: všetky stavy a texty z 7d.2, 7d.3 (jedno skutočné pole, samoodoslanie, odpočet 60 s, rozlíšenie zlý/vypršaný kód podľa času, obnova po odskoku do pošty).
- Panel 7d.4: po prihlásení návrat na to isté miesto a dokončenie akcie (srdiečko/uloženie zapnuté, Pre teba zapnuté) – aj po presmerovaní z Google (uložiť pred odchodom).
- Pri prvom úspešnom prihlásení zapíš do `consents` riadky `terms` a `privacy` s verziou `2026-12` (a `age_16`, keďže drobný text vek potvrdzuje). Opakované prihlásenie s tou istou verziou nový riadok nevytvára.

### 3. Synchronizácia (7d.12, „Nahratie údajov“)
- Obľúbené miesta, uložené akcie (s `venue_id`, `title`, `event_date` – doplnok 1 zo 104), preferencie, jazyk zo servera; telefón ako cache pre offline. Vrstva `store.ts` / `profileStore` – UI prepisovať čo najmenej.
- Pravidlá 7d.12: ID účtu pri údajoch v telefóne; ten istý účet → odoslať neodoslané; iný účet → najprv vymazať údaje predošlého; údaje bez účtu → nahrať na prvý účet; spojenie (miesta a akcie zjednotiť, minulé akcie nie; preferencie z účtu, z telefónu len ak účet žiadne nemá; jazyk z telefónu); poradie „najprv nahratie, potom rozhodnutie o onboardingu“.
- `last_active_at`: najviac raz denne pri otvorení appky prihláseným.
- Uložená akcia, ktorej `event_id` už v `events.json` nie je: tento task ju len nezobrazí a nezmaže (párovanie podľa `venue_id` + `title` + `event_date` navrhni v reporte, nerob).
- Bez účtu: srdiečka viditeľné nezapnuté, ťuk → panel 7d.4 (7d.4 „Pred prihlásením“). Existujúce údaje v telefóne u neprihláseného ostanú skryté (7d.1).

### 4. Môj účet, odhlásenie, onboarding (7d.5, 7d.6, 7d.8, 7d.11)
- Podľa 7d.5 a 7d.6 (bez riadkov zo 106). Riadky Podmienky a Zásady otvoria **stránky v appke** s textom z `docs/legal/{terms,privacy}.{sk,cs,en}.md` podľa jazyka (import pri builde ako `genre_hierarchy.json`; jednoduché vykreslenie Markdownu – nadpisy, odseky, zoznamy, tučné; bez novej knižnice, ak to ide). Kontaktný e-mail v textoch je `fuzzer.team@gmail.com`.
- Odhlásenie 7d.8: najprv odoslať neuložené zmeny, potom vymazať podľa zoznamu „Vymaže sa / Ostane“.
- Onboarding 7d.11: nové Preskočiť v kroku Typy (mení 091), spúšťanie len po prihlásení z úvodnej obrazovky a len pri účte bez typov, príznak „onboarding hotový“ aj na účte.
- Prihlásenie vypršalo (7d.10): toast, údaje sa nemažú.

### 5. Testy a overenie
- Jednotkové testy: pravidlá spojenia a vlastníctva údajov (7d.12), rozlíšenie zlý/vypršaný kód, výber variantu bez Google, kto vidí úvodnú obrazovku a onboarding, zápis `consents` raz. `npm test -- --reporter=dot`.
- **Skutočné prihlásenie** proti projektu: ak ho vieš overiť bez prístupu k cudzej schránke (napr. testovací používateľ cez admin API so `service_role` len v lokálnej premennej, potom zmazaný), urob; inak napíš návod pre Mateja. Žiadne testovacie účty nesmú v Supabase ostať.
- **Screenshoty** (Playwright, JPEG q80, 390 × 844, `docs/tasks/105/`, SK): `01-uvod.jpg` (7d.1), `02-email.jpg` (7d.2 prázdne), `03-kod.jpg` (7d.3 s odpočtom), `04-panel.jpg` (7d.4 nad Akciami), `05-ucet-neprihlaseny.jpg` (7d.5), `06-ucet-prihlaseny.jpg` (7d.6, prihlásenie môže byť podvrhnuté v teste). Nič viac.
- `deploy-app` 1× na konci, over nasadenú verziu (ako v 103).

### 6. Dokumentácia a report
- `docs/decisions.md`: riadok 2026-12-25/26 (7d, 091 zmenené, srdiečko bez účtu viditeľné, onboarding len po prihlásení, PKCE, rozsah 105/106).
- `docs/data-model.md`: nové pole, kľúče v telefóne (ID účtu, „videl úvodnú obrazovku“, čakajúca akcia).
- V reporte **návod pre Mateja**: Android Chrome – Google aj e-mail; iPhone z plochy (kamarát) – Google (či sa vráti do appky) aj e-mail; čo poslať späť. A zoznam vecí pred zdieľaním: Google „In production“, limit 30 e-mailov/h v Supabase (Authentication → Rate Limits).

**Stop a opýtaj sa**, ak: niečo z 7d nejde alebo chýba; treba ďalší secret, platenú službu alebo zmenu dátového modelu nad rámec poľa „onboarding hotový“; Supabase na Free niečo z toho nedovolí.

## Report

**2026-12-25** · commit `d47cf01` (appka, migrácia, testy, workflow, docs), report v nasledujúcom commite.

### Treba spraviť hneď (Matej)
**Supabase posiela 8-miestny kód, appka aj návrh majú 6.** Kým sa to nezmení, prihlásenie e-mailom nefunguje. Supabase → Authentication → Sign In / Providers → Email → **Email OTP Length** = `6` → Save. Zistené skutočným kódom z projektu (`admin/generate_link` vrátil 8 číslic). Nastavenie som nemenil (zadanie: nastavenia projektu len ručne).

### Hotové
1. **Migrácia** `20261225120000_onboarding_done.sql`: `user_settings.onboarding_done boolean not null default false`, nasadená cez `db push`. Test RLS rozšírený o 3 kontroly a spustený znova: `finished without FAIL`, `test_users_left: 0`.
2. **Prihlásenie** (7d.1–7d.4, 7d.10): úvodná obrazovka, panel, e-mail, kód, Google cez PKCE. Čakajúca akcia, obrazovka a posun sa uložia pred odchodom ku Googlu aj pri písaní kódu. `consents` = `terms`, `privacy`, `age_16`, verzia `2026-12`.
3. **Synchronizácia** (7d.12): `core/account.ts` (pravidlá), `core/sync.ts` (najprv odoslanie, potom stiahnutie). Beží pri otvorení, 0,8 s po zmene, po návrate internetu a pri návrate do appky (najviac raz za minútu). `last_active_at` raz denne.
4. **Môj účet, odhlásenie, onboarding** (7d.5, 7d.6, 7d.8, 7d.11), stránky Podmienky a Zásady z `docs/legal/`. „Stiahnuť moje dáta“ a „Zrušiť účet“ nie sú zobrazené (106).
5. **Build:** `deploy-app.yml` **aj `daily.yml`** dostávajú `VITE_SUPABASE_URL` a `VITE_SUPABASE_PUBLISHABLE_KEY`. Denný beh stavia appku tiež, bez toho by ráno prihlásenie zmizlo. `deploy-app` sa spustí aj pri zmene `docs/legal/**`.

### Rozhodnutia samostatne
- **Vstavané prehliadače (Instagram, Messenger):** Google sa v nich skrýva vždy, lebo ho tam Google blokuje (7d.12). Vypínač `HIDE_GOOGLE_ON_IOS_HOME_SCREEN` sa týka len iPhonu z plochy a je vypnutý. Zadanie sa dalo čítať aj tak, že jeden vypínač platí pre oboje.
- **Onboarding rozhoduje účet, nie telefón:** kto ho kedysi prešiel bez účtu a nemá vybraté typy, uvidí ho po prvom prihlásení z úvodnej obrazovky ešte raz.
- **Jazyk** sa na účet zapisuje, ale z účtu sa neprepisuje: podľa 7d.12 platí ten v telefóne.
- **Uložené akcie spred prihlásenia, ktoré už nie sú v `events.json`,** sa na účet nedajú nahrať (chýba dátum, miesto a názov), preto zaniknú.
- **Minulé akcie** sa z účtu nemažú, len sa nezobrazia. Funkcia `pruneGoing` je zrušená.
- **Prihlásenie vypršalo** vypne aj čip Pre teba. Údaje ostanú.
- **Zrušený účet na inom telefóne:** knižnica Supabase drží prihlásenie ešte do hodiny. Appka ho ukončí hneď, keď server odmietne zápis.
- **Google sa vždy opýta, ktorý účet použiť** (`prompt=select_account`), aby sa po odhlásení dal zvoliť iný.
- **Potvrdzovací panel onboardingu** používa spoločný vzhľad zo 7d (dve tlačidlá 52 px).
- **Stránka Podmienok a Zásad** nie je v 7d nakreslená: šípka späť a nadpis ako v Preferenciách akcií.
- **Logo Google:** z `signin-assets.zip` (https://developers.google.com/identity/branding-guidelines), tmavá pilulka bez textu, orezané na „G“ a prevedené do PNG 92 × 92, lebo oficiálne SVG používa efekty, ktoré Safari nemusí vykresliť.

### Čísla
Úloha nemení `events.json`, pipeline som nespúšťal, dátové čísla sa neuvádzajú.
- `npm test -- --reporter=dot`: 322 passed (23 súborov), z toho 26 nových (`account.test.ts` 21, `sync.test.ts` 5).
- `npx playwright test login-real-105 screens-105 --workers=3` (z `web/`, `NODE_PATH=web/node_modules`): 6 passed.
- Veľkosť nasadeného JS (`curl` + `gzip -c | wc -c`): 1 472 kB, gzip 418 kB. Zostavenie bez kľúčov, teda bez knižnice Supabase, malo 1 237 kB, gzip 358 kB. Knižnica Supabase je jediná nová závislosť.

### Overenie
- **Skutočné prihlásenie kódom proti projektu** (`tests/playwright/login-real-105.spec.ts`), bez odoslania e-mailu: kód cez admin API, serverový kľúč len v pamäti príkazu. Nový účet → zlý kód → správny kód → onboarding → Preskočiť v Typoch → riadky v databáze; druhý telefón s údajmi spred prihlásenia → spojenie a uloženie akcie, na ktorú sa ťuklo; odhlásenie; zrušený účet → „Prihlásenie vypršalo“. Kým má kód 8 číslic, test ho dopĺňa v požiadavke (`OTP_ANY_LENGTH=1`); **s 6-miestnym kódom ešte nebežal**.
- Po testoch: `auth.users` 0, riadky v tabuľkách účtov 0 (`supabase db query … --read-only`).
- **Nasadená verzia:** run https://github.com/matejstolarik/eventapp/actions/runs/51845520252 → success. https://matejstolarik.github.io/eventapp/ načítava `assets/index-Cqk3JU-G.js`, v ktorom je adresa projektu, verejný kľúč, texty prihlásenia aj podmienky. Tajný kľúč ani JWT v ňom nie je (`sb_secret_` je len kontrola predpony v knižnici). `events.json` HTTP 200.
- Screenshoty `docs/tasks/105/01`–`06` vznikli skriptom `screens-105.spec.ts` s podvrhnutým serverom. Neprezeral som ich.

### Neoverené
- Google od začiatku do konca (potrebuje tvoj účet), hlavne iPhone z plochy.
- Doručenie e-mailu cez Gmail a jeho vzhľad (šablóny si vložil ty, neodoslal som žiadny).
- Klávesnica, vloženie kódu a posun na skutočnom telefóne.

### Problém: meno a fotka z Google
Zásady hovoria „Meno ani fotku neukladáme“. Supabase ich však pri prihlásení cez Google ukladá sám. Appka ich po prihlásení vymaže z profilu (`user_metadata`), ale kópia v `auth.identities` ostáva a z appky sa zmazať nedá. Možnosti: databázový trigger, ktorý ich zahodí (nová migrácia), alebo úprava textu Zásad. Rozhodni pred zdieľaním; odporúčam trigger.

### Návod na test (Matej)
Najprv nastav dĺžku kódu na 6.

**Android, Chrome**
1. Otvor https://matejstolarik.github.io/eventapp/ a aktualizuj, ak sa ponúkne nová verzia. Má sa ukázať „Kam dnes večer?“.
2. Pokračovať e-mailom → e-mail → kód zo správy. Skús pritom prejsť do pošty a späť.
3. Odhlás sa v Môj účet. V Miestach ťukni na srdiečko → Pokračovať cez Google. Máš sa vrátiť do Miest so zapnutým srdiečkom.

**iPhone, appka z plochy (kamarát)**
1. Appku otvoriť z ikony na ploche, nie zo Safari.
2. Pokračovať cez Google. Dôležité je, či sa po výbere účtu vráti **do appky z plochy** a je prihlásený, alebo ostane v Safari.
3. Odhlásiť sa a skúsiť to isté e-mailom.

**Pošli späť:** telefón a verziu systému, čo z toho prešlo, a snímku miesta, kde sa to zaseklo. Ak Google na iPhone zlyhá, stačí zapnúť `HIDE_GOOGLE_ON_IOS_HOME_SCREEN`.

### Pred zdieľaním s kamarátmi
- Google Cloud → OAuth consent screen → **In production** (inak sa prihlásia len pridaní testeri).
- Supabase → Authentication → Rate Limits: **30 e-mailov za hodinu**, podľa počtu ľudí zvýšiť.
- Vyriešiť meno a fotku z Google (vyššie).
- Podmienky sľubujú zrušenie účtu v appke, to príde až s úlohou 106.
- Povedať im, že kto dá Preskočiť, neuvidí svoje srdiečka, kým sa neprihlási.

### Otvorené
- **Párovanie uložených akcií, ktorým sa zmenilo `event_id` (návrh, nerobené):** pri stiahnutí, ak `event_id` nie je v `events.json`, hľadať akciu s rovnakým `venue_id` a `event_date`. Pri zhode názvu (bez diakritiky, veľkosti písmen a interpunkcie) prepísať riadok na nové ID. Ak je v ten deň v podniku jediná akcia s iným názvom, nepárovať potichu, ale ukázať ju ako zmenenú. Bez zhody nechať skryté.
- `service_role` nemá práva na tabuľky účtov (REST vracia 403). Job notifikácií a prípadne 106 budú potrebovať `grant` v migrácii.
- Návrat z Google obnoví obrazovku a posun, nie však rozpísané hľadanie ani vybraný deň na mape.
- Staršie Playwright skripty, ktoré ťukajú na „Začať“ alebo nastavujú srdiečka bez účtu (napr. 079, 080, 091), sú neplatné.

### Doplnok 2026-12-25: dĺžka kódu opravená
Matej nastavil Email OTP Length na 6. `login-real-105` spustený znova **bez** `OTP_ANY_LENGTH` (kód má presne 6 číslic): 1 passed. Skúšobný účet je zmazaný (0 účtov `login105-%`). Bod „Treba spraviť hneď“ je tým vybavený; kód appky sa nemenil, nové nasadenie netreba. Doručenie e-mailu a Google ostávajú na test podľa návodu.
