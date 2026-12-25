# 104: Účty – databáza na Supabase (tabuľky, prístupové pravidlá, kontrola pozastavenia)

## Zadanie

Zadal: hlavný chat (Matej), 2026-12-25. **Nemení appku (`web/`) ani dáta `events.json`** – pipeline (`daily.yml`) sa nespúšťa, `deploy-app` tiež nie. Prihlásenie v appke je až úloha 105 (čaká na návrh obrazoviek).

**Rozhodnutia Mateja:** účty na **Supabase, región Frankfurt (eu-central-1), Free** (2026-12-13, `docs/tasks/100-accounts-research.md` Report sekcia 4–5); **do Supabase sa nikdy nezadáva platobná karta**; prihlásenie kód z e-mailu (6 číslic) + Google, odkaz v e-maile nie; appka od 16 rokov; zálohy vlastné zadarmo (samostatná úloha). **Dátový model z reportu 100 schválený 2026-12-25 s doplnkami 1–4 nižšie** – je to schválená zmena dátového modelu, zapíš ju do `docs/data-model.md`.

**Čítaj:** `docs/tasks/100-accounts-research.md` (len `## Report`, sekcie 4 a 5), `grep -n "Supabase\|účt" docs/decisions.md`, `.github/workflows/daily.yml` (len krok „Alerts“ a `pipeline/alerts.py` – ako sa zakladá alert issue). Oficiálna dokumentácia Supabase (RLS, CLI migrácie, pozastavenie Free projektov) – fakty o službe ber len z nej.

### 0. Matej pred začatím (Code mu na začiatku napíše presný postup a počká)
- Účet na supabase.com (cez GitHub), nový projekt: názov `fuzzer`, región **Frankfurt (eu-central-1)**, plán Free, **bez karty**. Heslo databázy len do jeho správcu hesiel.
- Prihlásenie Supabase CLI na jeho počítači (`npx supabase login` – interaktívne, robí Matej) a prepojenie repa s projektom. Heslo DB a kľúče iba v premenných prostredia v jeho termináli, **nikdy v repe ani v chate**.
- Do GitHub Secrets pre časť 3: `SUPABASE_URL` a verejný kľúč (`anon`/publishable). Kľúč `service_role` sa do GitHubu **zatiaľ nedáva** (prvý ho bude potrebovať job notifikácií).

### 1. Tabuľky (SQL migrácia v `supabase/migrations/`)
Všetko s RLS, `user_id` → `auth.users(id) on delete cascade`. Časy `timestamptz`; dátum akcie ako v `events.json` (`YYYY-MM-DD` Praha, typ `date` alebo text – rozhodni a zapíš).

| Tabuľka | Polia | Prístup prihláseného používateľa |
|---|---|---|
| `favorite_venues` | `user_id`, `venue_id`, `created_at`; PK (`user_id`,`venue_id`) | čítať/pridať/zmazať svoje |
| `saved_events` | `user_id`, `event_id`, `status` (`going`, rozšíriteľné), `event_date`, **`venue_id`, `title`** (doplnok 1), `created_at`; PK (`user_id`,`event_id`) | čítať/pridať/meniť/zmazať svoje |
| `user_settings` | `user_id` PK, `language`, `pref_types[]`, `pref_subtypes[]`, `pref_genres[]` (max 5 – kontrola v DB), `notify_enabled` bool (default `false`, zatiaľ jediný vypínač), **`last_active_at`** (doplnok 4), `created_at`, `updated_at` | čítať/vložiť/meniť svoj riadok |
| **`consents`** (doplnok 2) | `user_id`, `kind` (`privacy`, `terms`, `age_16`), `version` (text, napr. `2027-01`), `accepted_at`; PK (`user_id`,`kind`,`version`) | čítať a **len pridať** svoje (bez úprav a mazania – dôkaz súhlasu; zmaže sa len so zrušením účtu) |
| `push_subscriptions` | ako v reporte 100 | čítať/pridať/zmazať svoje |
| **`notifications_sent`** (doplnok 3) | `id`, `user_id`, `kind` (text: neskôr napr. nová akcia v obľúbenom, pre teba, pripomienka), `event_id` (nullable), `sent_at` | len **čítať** svoje; zapisuje iba server (`service_role`) |

- **Doplnok 1 – kópia `venue_id` a `title`:** `event_id` je odvodené z názvu a dátumu; keď sa zmení, uložená akcia sa podľa kópie dá znova spárovať alebo ukázať ako zmenená. Párovanie samotné rieši úloha synchronizácie, tu len polia.
- **Doplnok 3:** typy notifikácií sa navrhnú v samostatnej úlohe; `kind` je preto voľný text, žiadny pevný zoznam. Mazanie záznamov starších ako **30 dní** bude robiť job notifikácií – tu len index na `sent_at` a poznámka v `data-model.md`.
- **Doplnok 4 + uchovanie:** neaktívny účet sa po **24 mesiacoch** zmaže, vopred príde upozornenie e-mailom (Matej 2026-12-25). Tu len pole `last_active_at` (appka ho bude meniť najviac raz denne – úloha synchronizácie); samotné mazanie a e-mail = samostatná úloha neskôr.
- **Neukladá sa:** meno (aj keď ho Google ponúkne), poloha, história prezerania, filtre obrazoviek (`filter`, `eventsPeriod`, `eventsFilters` ostávajú lokálne). Žiadna analytika. Sledovaní umelci / skryté akcie zámerne nie – pridajú sa s návrhom „Pre teba“.
- Anonymný (neprihlásený) prístup: žiadny prístup k žiadnej tabuľke.

### 2. Test prístupových pravidiel
- Dva testovacie účty: každý vidí a mení len svoje riadky; anonym nevidí nič; `consents` nejde upraviť ani zmazať; do `notifications_sent` nejde zapisovať ako používateľ; zrušenie účtu zmaže všetky jeho riadky (cascade).
- Spôsob vyber sám (napr. `supabase test db` ak je Docker, inak SQL skript proti projektu s nastavením roly a `request.jwt.claims`). Testy v repe, bez kľúčov. **Testovacie účty po teste zmaž.**

### 3. Kontrola pozastavenia (samostatný workflow, nie `daily.yml`)
Rozhodnutie 2026-12-13: denne skutočný dotaz do DB + alert, ak je projekt pozastavený. Nový `.github/workflows/supabase-check.yml`: raz denne (mimo času denného behu) + `workflow_dispatch`; jeden dotaz do DB (napr. malá funkcia / tabuľka určená na kontrolu – vyber podľa dokumentácie, čo Supabase počíta ako aktivitu, a uveď zdroj); pri chybe alert issue rovnakým spôsobom ako dnešné alerty. Žiadne osobné údaje v dotaze ani v logu. Overenie: 1× `workflow_dispatch` úspešne + test, že pri zlej URL vznikne alert (lokálne alebo prepínačom).

### 4. Dokumentácia
- `docs/data-model.md`: nová sekcia „Účty (Supabase)“ – tabuľky, polia, kto čo smie, uchovanie (24 mesiacov neaktivity, `notifications_sent` 30 dní), čo sa neukladá.
- `docs/decisions.md`: riadok 2026-12-25 (Supabase, dátový model, doplnky 1–4, uchovanie, kontrola pozastavenia).
- Do reportu: čo presne musí Matej spraviť pred úlohou 105 (Gmail SMTP v nastaveniach Supabase, šablóna e-mailu s kódom, Google OAuth klient) – len zoznam, nič z toho nenastavuj.

**Stop a opýtaj sa**, ak: Free projekt vyžaduje kartu; dokumentácia ukáže, že niečo z návrhu na Free nejde; treba ďalší secret alebo platenú službu.

## Report

**2026-12-25** · commity `5c75a32` (migrácia, test, workflow, docs), report v nasledujúcom commite.

### Hotové
1. **Projekt** (Matej): `Fuzzer`, ref `iybbqtogzqgvcdzbvqit`, `eu-central-1`, Free, bez karty. `npx supabase projects list`: `status ACTIVE_HEALTHY`, Postgres 17. Repo je prepojené (`npx supabase link`, CLI 3.8.0). Stačil token z `supabase login`, heslo DB nebolo treba (nikde ho nemám).
2. **Tabuľky + RLS** – `supabase/migrations/20261225000000_accounts.sql`, nasadené `npx supabase db push --remote`. Obsah:
   - tabuľky `favorite_venues`, `saved_events`, `user_settings`, `consents`, `push_subscriptions`, `notifications_sent` presne podľa zadania (doplnky 1–4);
   - 16 politík RLS;
   - rola `anon` má odobraté všetky práva na tabuľky; `authenticated` má len práva podľa stĺpca „Prístup“;
   - `consents` bez `update`/`delete`, `notifications_sent` len `select`;
   - `pref_genres` max 5 (check), `updated_at` mení trigger;
   - index na `notifications_sent.sent_at`.
3. **Test pravidiel** – `tests/supabase/rls_104.sql`, spúšťa sa `npx supabase db query -f tests/supabase/rls_104.sql --remote`. Docker tu nie je, preto nie `supabase test db`.
   - Test je jeden `DO` blok, teda jedna transakcia. Založí 2 testovacích používateľov v `auth.users`, prepína rolu (`authenticated`/`anon`) a `request.jwt.claims` a robí 45 kontrol.
   - Kontroly: každý vidí a mení len svoje; A nevie zapisovať za B; B nevie meniť ani mazať riadky A ani presunúť svoj riadok na A; anonym nečíta žiadnu tabuľku ani nezapisuje; `consents` nejde upraviť ani zmazať; do `notifications_sent` nejde zapisovať ako používateľ; 6 žánrov je odmietnutých; zmazanie používateľov cez cascade vyčistí všetkých 6 tabuliek.
   - Testovacie účty test na konci sám zmaže; pri chybe sa všetko vráti (rollback).
4. **Kontrola pozastavenia** – `.github/workflows/supabase-check.yml` + `pipeline/supabase_check.py`. Beží denne `37 11 * * *` UTC a dá sa spustiť cez `workflow_dispatch` (prepínač `bad_url` na test).
   - Robí jeden dotaz `POST /rest/v1/rpc/health_check` (`select 1`, bez tabuľky a osobných údajov) s hlavičkou `apikey` = `SUPABASE_PUBLISHABLE_KEY`.
   - Pri chybe otvorí alert issue `supabase:check` cez `alerts.sync`, rovnako ako dnešné alerty, a po úspešnom behu ho zavrie. Do logu ide len `OK` / `FAILED (<typ chyby>)`.
5. **Dokumentácia** – `docs/data-model.md` sekcia „Účty (Supabase …)“, `docs/decisions.md` riadok 2026-12-25.

### Rozhodnutia samostatne
- **`event_date` je typ `date`:** Postgres ho vracia ako `YYYY-MM-DD` bez časovej zóny a dá sa podľa neho mazať skončené akcie.
- **`status` check len `going`:** rozšírenie sa urobí novou migráciou.
- **Kľúč `SUPABASE_PUBLISHABLE_KEY` (`sb_publishable_…`) namiesto legacy `anon`:** dokumentácia uvádza koniec kľúčov `anon` začiatkom 2027 (https://supabase.com/docs/guides/api/api-keys).
- **Kontrola cez REST RPC namiesto priameho pripojenia do DB:** podľa https://supabase.com/docs/guides/platform/free-project-pausing pozastaveniu bránia „API calls to your project“ a „a few user requests to the database each day“. RPC je skutočný dotaz do DB a nepotrebuje heslo ani `service_role`.
- **Okrem RLS aj odobraté práva (`revoke`) pre `anon`:** Supabase dáva na nové tabuľky v `public` predvolene všetky práva rolám `anon` aj `authenticated`. Druhá vrstva ochrany pre prípad chybnej politiky.
- **`push_subscriptions`:** pridal som `unique (user_id, endpoint)`, aby jedno zariadenie nemalo dva odbery.
- **Čas behu kontroly 11:37 UTC:** mimo `daily.yml` (04:17) a `weekly-report.yml` (05:43).
- **Súbory z `supabase init`:** `supabase/config.jsonc` a `README.md` ostali predvolené; `.temp` je v `.gitignore`.

### Čísla
Úloha nemení `events.json` ani appku; podľa pravidla pipeline ani `deploy-app` neboli spustené, dátové čísla sa neuvádzajú. Čísla z DB:
- Test pravidiel: `npx supabase db query -f tests/supabase/rls_104.sql --remote` vrátil `RLS 104: finished without FAIL`, `test_users_left: 0`.
- Kontrolný beh testu: kópia s chybnou podmienkou (`n <> 99`) skončila `FAIL: B sees 1 rows in favorite_venues`. Test teda naozaj beží a po zlyhaní zostalo 0 používateľov.
- `select count(*) from auth.users` = 0 a `select count(*) from pg_policies where schemaname='public'` = 16 (`npx supabase db query "…" --remote`).
- REST s verejným kľúčom bez prihlásenia: `GET /rest/v1/<tabuľka>?select=*` vrátil HTTP 401 pre všetkých 6 tabuliek; `rpc/health_check` vrátil `1`.
- `pytest -q tests/test_supabase_check_104.py tests/test_alerts_098.py`: 6 passed.

### Overenie
- `workflow_dispatch` normálny: run https://github.com/matejstolarik/eventapp/actions/runs/51829215580 → success, `supabase check: OK`.
- `workflow_dispatch` s `bad_url=true`: run https://github.com/matejstolarik/eventapp/actions/runs/51829277341 → failure, `supabase check: FAILED (URLError)`, `open #43 supabase:check`.
- Ďalší normálny beh 51829330846 → success, `close #43 supabase:check`; issue #43 je `CLOSED`.

### Pred úlohou 105 musí Matej (nič z toho nie je nastavené)
1. **Gmail SMTP v Supabase** (Authentication → Emails → SMTP Settings): `smtp.gmail.com`, port 587, používateľ = Gmail adresa, heslo = **heslo aplikácie** Google (vyžaduje dvojstupňové overenie), meno odosielateľa „fuzzer“. Heslo aplikácie len do Supabase a do správcu hesiel.
2. **Šablóna e-mailu s kódom** (Authentication → Emails → Templates, „Magic Link“, prípadne aj „Confirm signup“): namiesto odkazu `{{ .ConfirmationURL }}` dať kód `{{ .Token }}`. Text v CZ/SK/EN dodá úloha 105. Dĺžku kódu (6 číslic) skontrolovať v nastaveniach poskytovateľa Email (neoverené, kde presne v aktuálnom dashboarde).
3. **Google OAuth klient** (Google Cloud Console → APIs & Services → Credentials → OAuth client ID, typ Web application):
   - authorized redirect URI `https://iybbqtogzqgvcdzbvqit.supabase.co/auth/v1/callback`;
   - OAuth consent screen (názov appky, e-mail, odkaz na zásady ochrany súkromia);
   - Client ID a Client secret zadať do Supabase → Authentication → Providers → Google.
4. **Site URL a Redirect URLs** v Supabase (Authentication → URL Configuration): adresa appky na GitHub Pages a `http://localhost:<port>` na vývoj.

### Otvorené
- Mazanie neaktívnych účtov po 24 mesiacoch + e-mail, mazanie `notifications_sent` po 30 dňoch, párovanie `saved_events`, zálohy – samostatné úlohy podľa zadania.
- `service_role` / `sb_secret_…` zatiaľ nie je v GitHube (podľa zadania).
- Či denná RPC požiadavka stačí proti pozastaveniu, sa ukáže až v prevádzke. Ak by sa projekt aj tak pozastavil, `supabase:check` otvorí alert.
