# 112: Bezpečnostné opravy – databáza, účty, zálohy (z auditu 109)

## Zadanie

Zadal: hlavný chat (Matej), 2026-12-26. Matej: „poďme najprv na tie opravy“. Podklad: **`docs/tasks/109-security-audit.md` (`## Report`)** – ID nálezov nižšie odkazujú naň. Druhá časť opráv (appka, písma, CSP, závislosti, workflow) je **úloha 113** – rob ju až po 112, nie súbežne (dva nasadenia).

**Mení:** Supabase (nové migrácie, Edge Function), GitHub Actions (nový workflow záloh), appku len tam, kde to vyžaduje oprava (CAPTCHA, ak áno; export). **Nemení `events.json`** – pipeline sa nespúšťa. Na konci jeden `deploy-app`, ak sa appka zmenila; pred ním over, že nebeží denný beh.

**Pracovný režim:** na začiatku **naraz** napíš Matejovi všetko, čo od neho potrebuješ (nižšie „Od Mateja“), a počkaj. Potom pracuj bez otázok. Zastav sa len pri „Stop a opýtaj sa“.

**Čítaj:** report 109 (nálezy S1, S2, S4, S5, N1, N8, N9, N10, N12, I3 a „Pre Mateja“); `supabase/migrations/`; `supabase/functions/delete-account/`; `web/src/core/auth.ts`, `account.ts`, `accountData.ts`; `docs/data-model.md` sekcia Účty; `docs/legal/privacy.sk.md` (čo sľubujeme); `CLAUDE.md` (secrets, nikdy `supabase config push`).

### Od Mateja (jeden zoznam na začiatku)
1. **CAPTCHA (S1):** opýtaj sa „Cloudflare Turnstile áno/nie?“ (nová služba, zadarmo, pôjde do Zásad; Matej zatiaľ výslovne neodpovedal). Pri **áno**: Matej založí bezplatný účet Cloudflare a widget Turnstile (presné kroky od teba), site key pôjde do appky (verejný), secret key **len** do nastavení Supabase (Auth → Attack Protection), nie do repa ani GitHubu. Pri **nie**: časť 1 vynechaj a v reporte napíš, aké riziko ostáva.
2. **Zálohy (S4):** nové GitHub Secrets – pripojenie k databáze len na čítanie (navrhni najužšie: samostatná rola s `select` / `pg_dump` právami, ak to Supabase Free dovolí; inak connection string a povedz, čo z toho plynie) a verejný kľúč na šifrovanie (`age`), ktorý Matej vygeneruje u seba; **súkromný kľúč ostáva len u Mateja** (správca hesiel + záloha mimo počítača). Daj presné príkazy pre Windows.
3. Ručné nastavenia z reportu 109 „Pre Mateja“ body 2–5 (platnosť kódu 600 s, Secure password change, presná Redirect URL, legacy kľúče, SSL, GitHub Advanced Security a ochrana `main`, `npm config delete registry`) – vypíš ako jeden kontrolný zoznam s presným miestom v dashboarde. **Ty ich nemeníš.**

### 1. CAPTCHA – len ak Matej povie áno (S1)
- Turnstile v Supabase Auth; v appke widget pred odoslaním e-mailu (7d.2) – nenápadne, podľa odporúčania Cloudflare pre mobil (Managed / Invisible). Google prihlásenie bez CAPTCHA.
- Ak by widget menil vzhľad 7d.2 viac než o jeden riadok, **stop a opýtaj sa**.
- Over: bez tokenu `/auth/v1/otp` → odmietnuté; s tokenom prejde.

### 2. Limity dát (S2)
- Migrácia: `check` na dĺžku textových polí (`title`, `venue_id`, `event_id`, `kind`, `language`, `version`…) a na počet prvkov polí (`pref_*`), rozumné hranice podľa dnešných dát (zisti max. dĺžky v `events.json` a `venues.json`, pridaj rezervu).
- Trigger: najviac N riadkov na účet v `favorite_venues`, `saved_events`, `push_subscriptions` (navrhni N, napr. 500 / 2000 / 10; zdôvodni).
- Test: 1 MB `title` → odmietnuté; nad limit riadkov → odmietnuté; bežné použitie prejde.

### 3. Mazanie a uchovanie (S5)
- **Nepotvrdené účty** (zadaný e-mail, kód nikdy nepotvrdený) zmazať po 7 dňoch – denne. Vyber spôsob dostupný na Free (pg_cron, ak je; inak GitHub Actions s najužším oprávnením – v tom prípade **stop a opýtaj sa** kvôli secretu `service_role`).
- **Neaktívne 24 mesiacov a `notifications_sent` 30 dní:** zatiaľ nerob (termín: notifikácie, najneskôr 11/2028 – report 109). Zapíš do `docs/status.md` ako otvorenú povinnosť s termínom.

### 4. Zálohy (S4)
- Nový workflow (napr. `backup.yml`): denne `pg_dump` schém `public` a `auth` (bez hesiel/tokenov, ak to ide oddeliť; inak celé, zašifrované), **overenie obnovou** do dočasného Postgresu v tom istom jobe (service container), potom šifrovanie `age` verejným kľúčom a uloženie ako artefakt s **uchovaním 7 dní**. Nezašifrovaný súbor nikdy neopustí job, do logu nič z obsahu.
- Repo je verejné: artefakty si môžu stiahnuť prihlásení používatelia GitHubu – preto len zašifrované. Ak nájdeš lepšie miesto zadarmo (bez karty), navrhni, nerob.
- Postup obnovy pre Mateja do `docs/` (krok za krokom, Windows).
- Alert pri zlyhaní ako ostatné alerty.

### 5. Ďalšie opravy
- **N1:** trigger, ktorý zahodí nastavenie hesla (`encrypted_password`) pri vytvorení/aktualizácii používateľa – appka heslá nemá. Over, že prihlásenie kódom a Google ďalej funguje a že `PUT /auth/v1/user {password}` heslo neuloží.
- **N8:** CORS `delete-account` len `https://matejstolarik.github.io` a `http://localhost:5173`.
- **N9:** `accepted_at`, `last_active_at` (a `created_at`/`updated_at`) nastavuje databáza (trigger, nie hodnota od klienta; `last_active_at` najviac „teraz“); `consents.version` len zo zoznamu známych verzií (dnes `2026-12`; nová verzia = migrácia).
- **N10:** export doplniť o `last_active_at`, `notify_enabled`, `onboarding_done`, `notifications_sent`; adresy a kľúče zariadení len popisom.
- Testy RLS z 104/109 spustiť znova po migráciách; skúšobné účty po teste **0**.

### 6. Dokumentácia a report
- `docs/data-model.md` (limity, triggery, zálohy), `docs/decisions.md` (riadok), `docs/status.md` (otvorené povinnosti).
- Report: pre každé ID z 109 – opravené / nie a prečo, dôkaz (príkaz → výsledok). Zoznam, čo musí hlavný chat zmeniť v Zásadách (zálohy 7 dní, Cloudflare, mazanie nepotvrdených účtov…). **Texty Zásad nemeň** – upraví ich hlavný chat po 113.

**Stop a opýtaj sa**, ak: treba `service_role` v GitHube, platenú službu alebo kartu; oprava by mohla zablokovať prihlásenie existujúcich účtov; Free plán niečo nedovolí.

## Report

**2026-12-26** · hotové okrem častí 1 (CAPTCHA) a 4 (zálohy), obe Matej odložil: „teraz nie“. Commit práce: `603cb2a`. Pipeline sa nespúšťala, `events.json` sa nemenil (dátové čísla sa preto neuvádzajú).

### Nálezy z 109

| ID | Stav | Dôkaz |
|---|---|---|
| S1 | **neopravené** (Matej „teraz nie“) | Riziko ostáva: ktokoľvek s verejným kľúčom vie minúť spoločný limit 30 e-mailov za hodinu (hodinu sa nikto neprihlási kódom, Google ide) a posielať kódy cudzím ľuďom z nášho Gmailu. Vyriešiť pred zdieľaním. |
| S2 | opravené | `audit_109.mjs rls`: 1 MB `title` → 400 `23514` (predtým 201); 3000 miest naraz → 400 `23514` (predtým 201); bežné zápisy → 201. |
| S4 | **neopravené** (Matej „teraz nie“) | Žiadna záloha neexistuje. Workflow, rola ani postup obnovy sa nerobili. |
| S5 | nepotvrdené účty opravené, zvyšok podľa zadania odložený | `cron.job`: `delete-unconfirmed-users`, `23 2 * * *`, aktívny. `limits_112.sql`: 8 dní starý nepotvrdený účet sa zmazal; 6-dňový, 8-dňový s novým kódom a starý potvrdený ostali. Prvý nočný beh ešte neprebehol. |
| N1 | opravené | `audit_109.mjs auth`: `PUT /user {password}` → 200, prihlásenie tým heslom → 400 `invalid_credentials` (predtým 200). Prihlásenie kódom → 200. |
| N8 | opravené | Preflight: `matejstolarik.github.io` a `localhost:5173` → povolené, `evil.example` → bez `Access-Control-Allow-Origin`. Zrušenie účtu → 200, účet potom 404. |
| N9 | opravené | Súhlas s verziou `nonsense` → 400 `23514`; `limits_112.sql`: `accepted_at`, `last_active_at`, `created_at`, `updated_at` z roku 2099 → uloží sa čas servera. |
| N10 | opravené | `accountData.test.ts`, `screens-106`: súbor má `last_active_at`, `onboarding_done`, `notifications_enabled`, `notifications_sent` a vetu o adrese a kľúčoch zariadení. |
| N12 | čaká na Mateja | Ručné nastavenia, nemenil som ich. |
| I3 | netreba nič | – |

### Testy
- Pred nasadením: migrácie aj testy v jednej transakcii s vrátením späť → prešli.
- Po nasadení: `npx supabase db query --remote -f tests/supabase/{limits_112,rls_104,google_profile_106}.sql` → všetky „finished without FAIL“. V `rls_104.sql` sa zmenila verzia súhlasu na `2026-12`, lebo `2027-01` už databáza odmietne.
- `node tests/security/audit_109.mjs rls | auth | fn` proti živému projektu; čítanie a zmena cudzích riadkov ostávajú odmietnuté. Časť `brute` (hádanie kódu) som nespúšťal, úloha ju nemenila.
- `npm test`: 329 passed. `playwright test screens-106`: 2 passed. Build prešiel.
- Skúšobné účty po teste: **0**. Účty 2, obľúbené miesta 5, uložené akcie 1: rovnako ako pred zmenami.
- **Neoverené:** skutočné prihlásenie cez Google od začiatku do konca. Overené je len to, že databáza prijme údaje účtu z Googlu.

### Rozhodnuté samostatne
- **Limity riadkov 500 / 2000 / 10:** podnikov je dnes 31, takže 500 je veľká rezerva; 2000 akcií stačí na roky; 10 zariadení na človeka. Dĺžky sú 3- až 5-násobok dnešných maxím.
- **Mazanie cez `pg_cron`** v databáze, takže v GitHube nie je `service_role`. Sedem dní sa počíta od posledného odoslaného kódu, aby sa účet nezmazal práve počas prihlasovania.
- **Vlastné časy smie zapísať len server**, kvôli budúcej obnove zo zálohy.

### Dôležité pre ďalšie úlohy
- **Nová verzia Zásad alebo Podmienok:** najprv migrácia, ktorá pridá verziu do `consents_version_check`, až potom appka s novým `CONSENT_VERSION`. Opačné poradie zastaví synchronizáciu.
- Keby účet prekročil limit, appka zápis potichu opakuje a nič neukáže.

### Pre hlavný chat
**Zásady:** doplniť, že účet s nepotvrdeným e-mailom sa zmaže 7 dní po poslednom kóde. Cloudflare a zálohy zatiaľ **nedopĺňať**, neexistujú. S6 a I2 z 109 ostávajú na 113.
**`design.md` 7d.9:** zoznam obsahu súboru doplniť o polia z N10.

### Otvorené
- S1, S4 a zvyšok S5: `docs/status.md`, „Otvorené povinnosti – účty“.
- Matej ručne: `npm config delete registry`; platnosť kódu 600 s a Secure password change; presná Redirect URL; „Detect and revoke compromised refresh tokens“ (N11); legacy kľúče; Enforce SSL; Dependabot, secret scanning, push protection; na `main` zakázať force push a zmazanie.

### Nasadenie
`deploy-app` beh [51975905639](https://github.com/matejstolarik/eventapp/actions/runs/51975905639) úspešný; živý `assets/index-CjOMWTMJ.js` obsahuje `notification_devices_note` (`curl … | grep -c` → 1).
