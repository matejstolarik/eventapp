# 106: Zrušenie účtu, stiahnutie dát, meno a fotka z Google

## Zadanie

Zadal: hlavný chat (Matej), 2026-12-25. Mení appku (`web/`) a Supabase (migrácia, Edge Function). **Nemení `events.json`** – pipeline sa nespúšťa. Na konci jeden `deploy-app`; pred ním over, že nebeží denný beh (ten teraz stavia appku tiež, 105) ani iný deploy.

**Čítaj:** `docs/design.md` **7d.6, „Spoločné: potvrdzovací panel“, 7d.7, 7d.9, 7d.10**; `docs/tasks/105-login-sync.md` (len `## Report`: „Problém: meno a fotka z Google“, „Otvorené“ – `service_role` bez práv); `docs/data-model.md` sekcia Účty; `supabase/migrations/`; `web/src/core/account.ts`, `sync.ts`, `MyAccountPage.tsx`; `docs/legal/privacy.sk.md`.

**Pracovný režim (Matej):** na začiatku **naraz** napíš všetko, čo od Mateja potrebuješ (presné kroky), a počkaj. Potom pracuj do konca bez otázok; rozhodnutia podľa zadania a 7d zapíš do reportu. Zastav sa len pri „Stop a opýtaj sa“.

### 0. Otázka na začiatku (v tom istom zozname pre Mateja)
- **Meno a fotka z Google (report 105):** Zásady sľubujú „meno ani fotku neukladáme“. Hlavný chat odporúča **databázový trigger**, ktorý pri vzniku/aktualizácii identity Google zahodí meno a fotku (`auth.identities.identity_data`, prípadne `raw_user_meta_data`) – nechá len e-mail a údaje, ktoré Supabase Auth na fungovanie potrebuje (over v dokumentácii, čo nesmie zmiznúť). Spýtaj sa Mateja „trigger áno/nie“. Pri **nie** nerob nič a v reporte uveď, že treba upraviť text Zásad (hlavný chat). Pri **áno**: migrácia + vyčistenie existujúcich riadkov + test, že prihlásenie cez Google ďalej funguje (aspoň simulovaný záznam identity v teste).

### 1. Zrušenie účtu (7d.7)
- Edge Function (napr. `delete-account`): overí JWT volajúceho a zmaže **len jeho** používateľa (`auth.admin.deleteUser`) → cascade zmaže riadky (104). Serverový kľúč len v prostredí funkcie (Supabase ho funkciám dáva sám) – **žiadny nový secret v GitHube ani v appke**. Ak by bol potrebný, stop a opýtaj sa.
- Ak funkcia potrebuje práva `service_role` na tabuľky (report 105: REST 403), daj ich migráciou len v rozsahu, ktorý treba, a zapíš do `data-model.md`.
- Nasadenie funkcie cez Supabase CLI z Matejovho počítača (prihlásenie z 104). **Nikdy `supabase config push`.**
- Appka: riadok „Zrušiť účet“ v 7d.6 (sivý, posledný), potvrdzovací panel, texty, stav „mažem“, chyba, offline, potom vymazanie údajov z telefónu až po úspešnej odpovedi a Môj účet (neprihlásený) s toastom – všetko podľa 7d.7.
- Test: účet zmazaný cez funkciu → 0 riadkov vo všetkých tabuľkách účtov; iný používateľ funkciou zmazať nejde; bez prihlásenia 401. Testovacie účty po teste 0.

### 2. Stiahnuť moje dáta (7d.9)
- Údaje stačí zostaviť v appke z vlastných riadkov (RLS ich dovolí) – bez serverovej funkcie, ak to ide. Obsah súboru podľa 7d.9 (e-mail, dátum založenia, obľúbené, uložené akcie, preferencie, jazyk, záznamy o súhlase, zariadenia s notifikáciami – prázdne pole, kým notifikácie nie sú).
- Android/prehliadač: stiahnutie `fuzzer-data.json` + toast. iPhone z plochy: panel „Súbor je pripravený“ a systémové zdieľanie (`navigator.share` s `canShare`, fallback `.txt`), podľa 7d.9.
- Test: obsah súboru proti testovaciemu účtu (jednotkový test zostavenia), detekcia iPhonu z plochy.

### 3. Overenie a dokumentácia
- `npm test -- --reporter=dot`; screenshoty (Playwright, JPEG q80, 390 × 844, `docs/tasks/106/`, SK): `01-ucet-prihlaseny.jpg` (7d.6 s novými riadkami), `02-zrusit-panel.jpg` (7d.7), `03-data-iphone-panel.jpg` (7d.9 panel). Nič viac.
- `deploy-app` 1× na konci, over nasadenú verziu.
- `docs/decisions.md` (riadok), `docs/data-model.md` (trigger, práva, funkcia).
- Report: čo má Matej otestovať na Androide a iPhone (zrušenie skúšobného účtu, stiahnutie dát).

**Stop a opýtaj sa**, ak: treba nový secret, platenú službu alebo zmenu dátového modelu nad rámec tohto zadania; Edge Functions na Free niečo nedovolia; trigger by mohol rozbiť prihlásenie.


## Report

**2026-12-26** · commit `062aedf` (appka, migrácia, funkcia, testy, docs), report v nasledujúcom commite. **Hotovo.**

### Hotové
1. **Meno a fotka z Google** (Matej: „trigger áno“): migrácia `20261225200000_drop_google_profile.sql`, nasadená. Pri vložení aj zmene ostane v `auth.identities.identity_data` (Google) a `auth.users.raw_user_meta_data` len `iss`, `sub`, `provider_id`, `email`, `email_verified`, `phone_verified`. V projekte nebol žiadny účet, takže nebolo čo čistiť.
2. **Zrušenie účtu** (7d.7): Edge Function `delete-account`, nasadená cez `functions deploy --use-api`, `verify_jwt` zapnuté. Bez nového secretu.
3. **Stiahnuť moje dáta** (7d.9): súbor skladá appka z vlastných riadkov. Android a prehliadač: stiahnutie a toast. iPhone z plochy: panel a systémové zdieľanie, `.json`, inak `.txt`.
4. Text Zásad netreba meniť.

### Rozhodnutia samostatne
- **Zoznam povolených polí, nie zakázaných:** neuloží sa ani pole, ktoré Google pridá neskôr. Podľa zdrojového kódu Supabase Auth (https://github.com/supabase/auth/blob/master/internal/models/identity.go) je nutné `sub`; `email` a `email_verified` používa tiež.
- **Práva `service_role` sa nepridali:** účet maže Supabase Auth a riadky `on delete cascade`, funkcia tabuľky nečíta. Job notifikácií ich bude potrebovať.
- **Opakované zrušenie** (odpoveď sa cestou stratila) vráti úspech, inak by človek so zrušeným účtom videl chybu.
- **Pred stiahnutím** sa odošlú neuložené zmeny z telefónu.
- **Zariadenia s notifikáciami** sú v súbore bez doručovacej adresy a šifrovacích kľúčov. Čas poslednej aktivity a odoslané upozornenia v súbore nie sú, 7d.9 ich nemenuje.
- **iPhone, ktorý nevie zdieľať ani `.txt`:** toast s chybou, obyčajné stiahnutie sa nepoužije.

### Čísla
Úloha nemení `events.json`, pipeline som nespúšťal, dátové čísla sa neuvádzajú.
- `npm test -- --reporter=dot`: 327 passed (24 súborov), z toho 5 nových.
- `npx playwright test account-real-106`: 2 passed. `screens-106`: 2 passed. `screens-105`: 5 passed.

### Overenie proti projektu Supabase
- **Trigger** (`tests/supabase/google_profile_106.sql`, simulovaná identita Google, vloženie aj zmena): bez chyby, `test_users_left: 0`. Účet s menom a fotkou vytvorený cez Supabase Auth ich v profile nemal a prihlásil sa kódom.
- **Funkcia:** bez prihlásenia, s neplatným alebo pozmeneným tokenom a len s verejným kľúčom → 401. Používateľ A, ktorý v požiadavke uviedol ID používateľa B, zmazal len seba; B ostal aj s riadkami.
- **Appka:** obsah stiahnutého súboru sedí s účtom; offline chyba nechá údaje v telefóne; po zrušení sú údaje z telefónu preč a v tabuľkách účtov 0 riadkov. `notifications_sent` bola prázdna aj predtým, zapisuje do nej len server.
- Po testoch (`supabase db query … --read-only`): `auth.users` 0, riadky účtov 0.
- Serverový kľúč bol len v pamäti testovacieho príkazu.
- `tests/supabase/rls_104.sql` som znova nespúšťal, pravidlá prístupu sa nemenili.
- Screenshoty `docs/tasks/106/01`–`03` vznikli skriptom s podvrhnutým serverom. Neprezeral som ich.

### Nasadená verzia
Run https://github.com/matejstolarik/eventapp/actions/runs/51861267270 → success (jediný deploy, pred ním nič nebežalo). https://matejstolarik.github.io/eventapp/ načítava `assets/index-DC0WpHbg.js`, v ktorom sú texty zrušenia účtu a stiahnutia dát aj volanie `delete-account`; tajný kľúč v ňom nie je. `events.json` HTTP 200.

### Neoverené
- Skutočné prihlásenie cez Google s triggerom (potrebuje tvoj účet).
- Zdieľanie súboru na skutočnom iPhone.

### Návod na test (Matej)
Použi skúšobný účet, zrušenie sa nedá vrátiť.

**Android, Chrome**
1. Prihlás sa **cez Google**, ulož miesto a akciu.
2. Môj účet → Stiahnuť moje dáta → otvor `fuzzer-data.json` a skontroluj obsah.
3. Zrušiť účet → Ponechať účet (nič sa nestane) → znova Zrušiť účet → potvrď. Má sa ukázať „Účet je zrušený“ a Môj účet bez prihlásenia.
4. Prihlás sa znova tou istou adresou: účet má byť prázdny.

**iPhone, appka z plochy**
1. Stiahnuť moje dáta → panel „Súbor je pripravený“ → Uložiť súbor → Uložiť do Súborov. Over, či je to `.json` alebo `.txt` a či sa appka po zavretí dá ďalej používať.
2. Zrušiť účet ako na Androide.
