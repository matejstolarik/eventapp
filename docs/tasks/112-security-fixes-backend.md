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
