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
