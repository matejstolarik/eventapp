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
