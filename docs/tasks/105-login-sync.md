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
- Podľa 7d.5 a 7d.6 (bez riadkov zo 106). Riadky Podmienky a Zásady otvoria **stránky v appke** s textom z `docs/legal/{terms,privacy}.{sk,cs,en}.md` podľa jazyka (import pri builde ako `genre_hierarchy.json`; jednoduché vykreslenie Markdownu – nadpisy, odseky, zoznamy, tučné; bez novej knižnice, ak to ide). V textoch je zástupný `{{CONTACT_EMAIL}}` – **ak ho v čase tvojej práce hlavný chat ešte nenahradil, stop a opýtaj sa**, nevymýšľaj.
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
