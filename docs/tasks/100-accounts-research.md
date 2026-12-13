# 100: Účty používateľov – prieskum a návrh (bez kódu)

## Zadanie

Zadal: hlavný chat (Matej), 2026-12-13. **Len prieskum a návrh** – žiadny kód, žiadne registrácie v službách, žiadne kľúče, pipeline nespúšťaj. Výstup je report v tomto súbore (+ prípadne `docs/tasks/100/` s prílohami). Rozhodne Matej. Môže bežať popri 098/099 (nič nenasadzuje).

**Rozhodnutie Mateja (log `claude/decisions-log-7.md` 2026-12-13 21:29):** v2 má účty. **Účet dáva:** zálohu a synchronizáciu medzi zariadeniami, notifikácie, „Pre teba“, ukladanie akcií („Idem“ atď.), obľúbené podniky (srdiečko) a všetky preferencie – **len pre registrovaných**. **Bez registrácie** ostáva prehliadanie akcií ako dnes. Registrácia sa ponúka hneď na začiatku (ako onboarding), pri zatvorení upozornenie; neregistrovaným sa srdiečko nezobrazí; „Pre teba“ a Môj účet majú výzvu na registráciu. **Prenos dnešných lokálnych dát do účtu sa nerieši.** Neskôr (nie teraz): zabalenie do natívnej appky a obchody – návrh má byť s tým kompatibilný (Capacitor aj React Native sú otvorené).

Toto je **prvá databáza a prvé osobné údaje** v projekte (dnes statický `events.json` na GitHub Pages, žiadny server). Cieľ nákladov: nula alebo jednotky eur mesačne.

**Čítaj:** `docs/project.md` (rozsah), `docs/data-model.md` – len časti, kde sú uložené preferencie a obľúbené v appke (ak tam sú; inak `grep -rn "localStorage\|indexedDB\|idb" web/src` a zisti, čo appka dnes ukladá lokálne), `grep -n "localStorage\|účet\|account" docs/decisions.md`.

### 1. Čo appka dnes ukladá lokálne
Zoznam všetkých lokálnych údajov (kľúč, obsah, kde sa používa) – podklad pre dátový model účtu.

### 2. Porovnanie služieb
Minimálne **Supabase** a **Firebase**; pridaj 1–3 ďalšie, ak dávajú zmysel (napr. Appwrite Cloud, PocketBase na lacnom hostingu, Cloudflare D1 + auth). Pre každú z **oficiálnych stránok** (URL + dátum overenia, citát pri limitoch a cenách):
- bezplatná úroveň: limity (používatelia/MAU, veľkosť DB, prenosy, požiadavky), čo sa stane pri prekročení, pozastavenie neaktívneho projektu;
- odhad ceny pri 100 / 1 000 / 10 000 registrovaných;
- **región dát v EÚ** a GDPR (DPA, subprocesori);
- prihlásenie: e-mail (heslo / magic link), Google, **Sign in with Apple**; funguje to zo statického frontendu na GitHub Pages bez vlastného servera;
- bezpečnosť dát používateľa bez vlastného backendu (napr. row-level security / pravidlá);
- **zrušenie účtu** používateľom (Apple 5.1.1(v)) a export/zmazanie dát (GDPR);
- notifikácie: web push (Android Chrome, iOS PWA z plochy) a neskôr natívne (FCM/APNs) – čo služba ponúka, čo by sme riešili inak;
- kompatibilita s neskorým zabalením (Capacitor aj React Native/Expo);
- závislosť od služby (lock-in) a ako ťažko sa odchádza.

### 3. Notifikácie – návrh mechanizmu
Kto a kedy ich posiela bez vlastného servera (napr. denný beh pipeline v GitHub Actions po zápise `events.json` porovná nové akcie s obľúbenými podnikmi používateľov). Čo to znamená pre pipeline, kľúče (GitHub Secrets) a limity. Len návrh.

### 4. Návrh dátového modelu účtu
Tabuľky/kolekcie a polia (používateľ, obľúbené podniky, uložené akcie, preferencie pre „Pre teba“, nastavenia notifikácií, push odbery). **Návrh do reportu, `docs/data-model.md` nemeň** (zmena dátového modelu = rozhodnutie Mateja). Ktoré osobné údaje ukladáme a prečo (minimalizácia).

### 5. Odporúčanie a plán
- Odporúčaná služba a dôvod; čo by sa muselo stať, aby sme ju zmenili.
- Rozdelenie implementácie na úlohy (poradie, odhad rozsahu, čo sa dá overiť na kamarátoch).
- Čo treba od Mateja: registrácia v službe, kľúče, platobná karta (áno/nie), Apple/Google nastavenia pre prihlásenie.
- Právne minimum pred spustením účtov: zásady ochrany súkromia, súhlas, zrušenie účtu, kde sú dáta (odkaz na `claude/legal.md` bod 20 – súbor nie je v repe, len zmienka pre Mateja).

### Report
Podľa `docs/tasks/README.md`; čísla a ceny len z oficiálnych stránok s URL a dátumom; čo sa nepodarilo overiť, napíš ako neoverené. Zápis do `docs/decisions.md` len ako „prieskum 100 hotový, rozhodnutie čaká na Mateja“.

## Report

**Dátum:** 2026-12-13. Commit: pozri koniec reportu. Len prieskum – žiadny kód, žiadne registrácie, pipeline sa nespúšťal.

Všetky ceny a limity sú z oficiálnych stránok, overené **2026-12-13** (čítané nástrojom WebFetch). Citáty sú krátke (originál v angličtine). Čo sa nepodarilo prečítať, je označené **NEOVERENÉ**.

### 1. Čo appka dnes ukladá lokálne

Všetko je v `localStorage` cez `web/src/core/store.ts` (iné úložisko – IndexedDB, sessionStorage – appka nepoužíva; cache obrázkov/dát rieši service worker `vite-plugin-pwa`/workbox, to nie sú dáta používateľa).

| Kľúč | Obsah | Kde sa používa | Do účtu? |
|---|---|---|---|
| `favorites` | JSON pole `venue_id` (srdiečko) | `toggleFavorite`, Pre teba (`getForYouPrefs`), Miesta, profil miesta, mapa (`markers.ts`) | **áno** (obľúbené podniky) |
| `going` | JSON pole `event id` („Idem“) | `toggleGoing`, stránka akcie, Môj účet → Akcie; `pruneGoing` maže skončené akcie | **áno** (uložené akcie) |
| `preferences` | `{types, subtypes, genres}` (max 5 žánrov) | onboarding, Tvoje preferencie, Pre teba | **áno** |
| `language` | `sk`/`cs`/`en` | celá appka | áno (preferencia) |
| `filter` | `EventFilter` JSON (typy, podtypy, žánre, `cultureGenres`, charakter, veľkosť, `free`, …) | Mapa + Akcie | voliteľne (pracovný stav, odporúčam nesynchronizovať) |
| `eventsPeriod` | zvolené obdobie (okrem `custom`) | Akcie | nie (stav obrazovky) |
| `eventsFilters` | `{forYou, isNew}` | Akcie | nie (stav obrazovky) |
| `eventsLastFetched` | timestamp posledného stiahnutia | karta aktualizácie | nie (technické, per zariadenie) |
| `onboardingPending`, `onboardingDone` | `'1'` | onboarding | nie (per zariadenie) |

Poloha používateľa sa neukladá (len v pamäti, `setLastKnownLocation`).

### 2. Porovnanie služieb

#### Supabase (Postgres + Auth)
- **Free:** 50 000 MAU, „500 MB database size“, 5 GB egress, 1 GB storage, 500 000 Edge Function volaní, „Limit of 2 active projects“ – https://supabase.com/pricing, https://supabase.com/docs/guides/platform/billing-on-supabase
- **Pozastavenie:** „Free projects are paused after 1 week of inactivity“ (pricing); „may pause applications on the Free Plan that exhibit low activity in a 7-day period“, obnovenie z dashboardu – https://supabase.com/docs/guides/platform/going-into-prod. Čo presne je „aktivita“, **NEOVERENÉ** (denný dotaz z pipeline by to pravdepodobne riešil, nie je to garantované).
- **Prekročenie Free:** e-mail a „grace period“, ďalej Fair Use Policy (nečítaná) – https://supabase.com/docs/guides/platform/manage-your-usage/monthly-active-users
- **Pro:** „from $25/month“ (vrátane $10 compute kreditu), 100 000 MAU (potom $0.00325/MAU), 8 GB DB, 250 GB egress; „Spend caps are on by default on the Pro Plan“; platené projekty sa nepozastavujú – pricing.
- **Odhad ceny:** 100 / 1 000 / 10 000 registrovaných → **0 €** (všetko pod 50 000 MAU a 500 MB; odhad dát: 10 000 používateľov × ~60 riadkov × ~150 B ≈ 90 MB). Jediný dôvod platiť: ak by sa projekt pozastavoval → Pro ~25 $/mes.
- **EÚ:** „Central EU (Frankfurt), eu-central-1“, aj Írsko, Paríž, Štokholm; región sa nedá zmeniť – https://supabase.com/docs/guides/platform/regions. DPA súčasťou ToS, SCC prijaté prijatím zmluvy (12.2), dáta a zálohy ostávajú v regióne (6.1) – https://supabase.com/legal/dpa. Postup podpisu DPA a zoznam subprocesorov **NEOVERENÉ**.
- **Prihlásenie:** e-mail+heslo, magic link, Google, Apple; Apple „on the web and in native apps“, ale „Apple requires you to generate a new secret key every 6 months“ – https://supabase.com/docs/guides/auth/social-login/auth-apple. Funguje zo statického frontendu (JS klient + redirect URL), vlastný server netreba. Limit odosielania e-mailov vstavaným SMTP **NEOVERENÉ** (pravdepodobne nízky → vlastný SMTP).
- **Bezpečnosť bez backendu:** Row Level Security; „Enable RLS on every table in an exposed schema“, bez politík nie sú dáta cez API dostupné – https://supabase.com/docs/guides/database/postgres/row-level-security
- **Zrušenie účtu:** `auth.admin.deleteUser` „Requires a service_role key“ a „should only be called on a server“ – https://supabase.com/docs/reference/javascript/auth-admin-deleteuser. Bez servera: Edge Function (v cene Free) alebo SQL funkcia `security definer` volaná prihláseným používateľom (bežný postup, z oficiálnej dokumentácie **NEOVERENÉ**). Export = `select` vlastných riadkov (RLS) → JSON v appke.
- **Notifikácie:** natívny push Supabase nemá (v cenníku ani dokumentácii, ktorú som čítal, nie je; **NEOVERENÉ** úplne). Web push riešime sami (VAPID), natívne cez FCM/APNs.
- **Natívna appka:** JS klient funguje v Capacitore aj React Native/Expo; OAuth cez deep link.
- **Lock-in:** nízky – štandardný Postgres (`pg_dump`), RLS je čisté SQL. Auth sa dá exportovať (tabuľka `auth.users`), heslá ako bcrypt hash (detail **NEOVERENÉ**).

#### Firebase (Firestore + Auth + FCM)
- **Spark (free):** Firestore „1 GiB“, „50,000 per day“ čítaní, 20 000 zápisov/deň, 20 000 mazaní/deň, 10 GiB/mes. egress – https://firebase.google.com/docs/firestore/quotas. Bez karty („No payment method needed“). Cloud Functions na Spark nie sú („Not applicable“) – https://firebase.google.com/pricing
- **Auth:** 50 000 MAU zdarma (s Identity Platform) – pricing; **na Spark len „5 emails/day“ pre prihlásenie odkazom v e-maile** – https://firebase.google.com/docs/auth/limits (magic link je teda na Spark prakticky nepoužiteľný). Cena Identity Platform nad 50k **NEOVERENÉ** (stránka sa nenačítala).
- **Prekročenie:** „If you need more quota, you must enable billing“ (quotas) – na Spark sa služba zastaví, nič sa neúčtuje (vyvodené, nie citované).
- **Blaze:** pay-as-you-go, vyžaduje fakturačný účet (karta – vyvodené); ceny Firestore za operácie **NEOVERENÉ** (odkaz na cloud.google.com nečítaný).
- **Odhad ceny:** 100 / 1 000 → 0 €; 10 000 → pravdepodobne 0 € na Spark (50 000 čítaní/deň stačí, ak appka číta ~5 dokumentov na otvorenie), ale magic link nie; s Blaze jednotky € (**NEOVERENÉ**).
- **EÚ / GDPR:** Firestore `eur3` alebo `europe-west3` (Frankfurt) – https://firebase.google.com/docs/firestore/locations. **Firebase Authentication „run only from US data centers“** – https://firebase.google.com/support/privacy (e-maily používateľov by boli v USA; Google je v Data Privacy Framework). DPA: Firebase Data Processing and Security Terms (nečítané); subprocesori **NEOVERENÉ**.
- **Prihlásenie:** e-mail/heslo, odkaz, Google, Apple (web cez `OAuthProvider('apple.com')`, vyžaduje Apple Developer Program) – https://firebase.google.com/docs/auth/web/apple
- **Bezpečnosť:** Security Rules (vlastný jazyk).
- **Zrušenie účtu:** `deleteUser(user)` priamo z klienta, „the user must have signed in recently“ – https://firebase.google.com/docs/auth/web/manage-users. Dáta vo Firestore treba zmazať zvlášť (bez Functions = klient).
- **Notifikácie:** FCM „No-cost“ (pricing), web cez VAPID a `firebase-messaging-sw.js`, len HTTPS – https://firebase.google.com/docs/cloud-messaging/js/client. iOS PWA cez FCM na stránke **NEOVERENÉ**. Natívne FCM + APNs – najsilnejšia stránka Firebase.
- **Natívna appka:** Capacitor aj React Native majú pluginy (komunitné, **NEOVERENÉ**).
- **Lock-in:** vysoký – Firestore je proprietárna NoSQL, export len vlastnými nástrojmi Google.

#### Appwrite Cloud
- Free: 1 organizácia, 2 projekty; pri limite „Your project will freeze“ – https://appwrite.io/docs/advanced/billing/free, https://appwrite.io/pricing. **Číselné limity, cena Pro a región Frankfurt NEOVERENÉ** (tabuľka cien sa renderuje v JS, stránka regiónov bez zoznamu).
- Push: Messaging cez FCM a APNs – https://appwrite.io/docs/products/messaging/fcm, https://appwrite.io/docs/products/messaging/apns (výhoda: hotové odosielanie natívnych notifikácií).
- Pre neoverené ceny/región ho neodporúčam ako prvú voľbu.

#### PocketBase (vlastný hosting)
- „Open Source backend in 1 file“, „self-hosted only“; „full backward compatibility is not guaranteed before reaching v1.0.0“, „NOT recommended for production critical applications yet“ (v0.43.1) – https://pocketbase.io/docs/, https://pocketbase.io/faq/. OAuth2 vrátane Apple a Google.
- Vyžaduje vlastný server (VPS jednotky € – cena hostingu neoverovaná), zálohy, aktualizácie, bezpečnosť = práca pre Mateja. Pre malý projekt bez servera nevhodné.

#### Cloudflare D1 + Workers
- D1 free: 5 M čítaných riadkov/deň, 100 000 zapísaných/deň, 5 GB – https://developers.cloudflare.com/d1/platform/pricing/; Workers free 100 000 požiadaviek/deň, platené min. $5/mes – https://developers.cloudflare.com/workers/platform/pricing/
- Prihlásenie koncových používateľov Cloudflare nemá (Access je pre tímy; **NEOVERENÉ** stránkou) → auth by sme písali sami vo Workeri = vlastný backend. Nevhodné.

#### Apple pravidlá (pre neskoršiu natívnu appku)
- 5.1.1(v): appka s registráciou musí umožniť „initiate deletion of their account within the app“; deaktivácia nestačí; môže to byť odkaz priamo na stránku zmazania – https://developer.apple.com/support/offering-account-deletion-in-your-app/
- 4.8: ak appka používa prihlásenie cez tretiu stranu (Google), musí ponúknuť aj rovnocennú „súkromnú“ možnosť (v praxi Sign in with Apple) – https://developer.apple.com/app-store/review/guidelines/ (text 4.8 len zo zhrnutia, nie doslovne).
- Apple Developer Program „$99 annual membership“ – https://developer.apple.com/programs/. Sign in with Apple (aj na webe) ho vyžaduje (podľa https://firebase.google.com/docs/auth/web/apple; stránka Apple sa nenačítala).
- iOS web push od iOS/iPadOS 16.4, len appka pridaná na plochu, povolenie len po ťuknutí používateľa, štandardné Push API; „You do not need to be a member of the Apple Developer Program“ – https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/

### 3. Notifikácie – návrh mechanizmu (bez vlastného servera)

1. **Odber:** appka po ťuknutí na „Zapnúť notifikácie“ (iOS: len z plochy) zavolá `pushManager.subscribe` s verejným VAPID kľúčom a uloží odber (`endpoint`, `p256dh`, `auth`) do tabuľky `push_subscriptions` (RLS: len vlastné riadky).
2. **Odoslanie:** nový krok v `daily.yml` **po** zápise `events.json`: Python skript `pipeline/notify.py` (nie adaptér, nič nesťahuje z webov) cez Supabase REST API so `service_role` kľúčom načíta obľúbené podniky + nastavenia + odbery, vyberie akcie „nové dnes“ (`first_seen == dnes` a pravidlo `first_loaded` ako v appke) v obľúbených podnikoch, zoskupí ich **do jednej notifikácie na používateľa za deň** a pošle ich knižnicou `pywebpush` (VAPID podpis). Odbery s odpoveďou 404/410 zmaže.
3. **Kľúče (GitHub Secrets):** `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `VAPID_PRIVATE_KEY` (+ verejný VAPID kľúč a `anon` kľúč v appke – tie sú verejné). Service role kľúč obchádza RLS → nikdy do appky ani do logov.
4. **Limity:** 1 notifikácia/deň/používateľ; 10 000 používateľov = 10 000 HTTP požiadaviek na push služby (Google/Mozilla/Apple) – pár minút; notify krok má vlastný timeout a jeho chyba nesmie zhodiť zverejnenie `events.json`. Denný beh zároveň udržiava Supabase projekt aktívny (či to stačí proti pozastaveniu, **NEOVERENÉ**).
5. **Neskôr natívne:** ten istý krok pošle aj FCM (Android) / APNs alebo FCM pre iOS; tabuľka odberov má stĺpec `platform` (`web`/`fcm`/`apns`). FCM je zdarma, ale potrebuje Firebase projekt a service account (nový secret).
6. Nová závislosť pipeline: `pywebpush` (+ `py-vapid`).

### 4. Návrh dátového modelu účtu (len návrh, `docs/data-model.md` nezmenené)

Supabase/Postgres, všetky tabuľky s RLS `user_id = auth.uid()`, `on delete cascade` z `auth.users`.

| Tabuľka | Polia | Poznámka |
|---|---|---|
| `auth.users` (spravuje Supabase) | `id`, `email`, poskytovateľ prihlásenia, časy | jediný osobný identifikátor = e-mail |
| `favorite_venues` | `user_id`, `venue_id`, `created_at`; PK (`user_id`,`venue_id`) | = `favorites` |
| `saved_events` | `user_id`, `event_id`, `status` (`going`, rozšíriteľné), `event_date` (`YYYY-MM-DD`), `created_at`; PK (`user_id`,`event_id`) | = `going`; `event_date` na mazanie skončených (dnes `pruneGoing`) |
| `user_settings` | `user_id` PK, `language`, `pref_types[]`, `pref_subtypes[]`, `pref_genres[]` (max 5), `notify_favorites` bool, `notify_time` (voliteľné), `updated_at` | = `preferences` + `language` + nastavenia notifikácií |
| `push_subscriptions` | `id`, `user_id`, `platform`, `endpoint`/`token`, `p256dh`, `auth`, `user_agent` (krátky, napr. „iOS Safari“), `created_at`, `last_ok_at` | viac zariadení na používateľa |

**Minimalizácia:** ukladáme len e-mail (prihlásenie), obľúbené, uložené akcie, preferencie, push odbery. **Neukladáme** meno (Apple/Google ho ponúkajú – zahodíme), polohu, históriu prezerania, `filter`/`eventsPeriod`/`eventsFilters` (stav obrazovky ostáva lokálne). Žiadna analytika.

Riziko: `event_id` je odvodené z názvu/dátumu; ak sa v pipeline zmení, uložená akcia „zmizne“ – rovnaké ako dnes v `localStorage`.

### 5. Odporúčanie a plán

**Odporúčam Supabase, región Frankfurt (eu-central-1), Free plán.** Dôvody: 0 € do 50 000 MAU; všetky dáta vrátane e-mailov v EÚ (Firebase Auth je len v USA); magic link a Google bez obmedzenia 5 e-mailov/deň; RLS v SQL je prehľadné; štandardný Postgres = nízky lock-in; funguje zo statickej appky na GitHub Pages aj neskôr v Capacitore/Expo. Push si riešime sami (VAPID z GitHub Actions) – je to jednoduché a zdarma.

**Zmenili by sme, ak:** sa Free projekt napriek dennej aktivite pozastavuje a 25 $/mes nechceme (→ Firebase s Auth v USA, alebo Appwrite po overení EÚ regiónu); natívna appka bude potrebovať hotové odosielanie FCM/APNs vo veľkom (→ doplniť Firebase len pre FCM, nie meniť DB); Supabase výrazne zmení Free podmienky.

**Úlohy (poradie, rozsah):**
1. **Nastavenie Supabase** (Matej + Code, malá): projekt Frankfurt, tabuľky + RLS politiky ako SQL migrácia v repe (`supabase/migrations/`), test politík na dvoch testovacích účtoch.
2. **Prihlásenie v appke** (stredná): magic link + Google; onboarding s ponukou registrácie, upozornenie pri zatvorení, výzvy v Pre teba a Môj účet; srdiečko len pre registrovaných. Vyžaduje návrh obrazoviek v `docs/design.md` (dnes chýba). Overiť na kamarátoch: registrácia na Android Chrome a iPhone z plochy.
3. **Synchronizácia** (stredná): obľúbené, Idem, preferencie, jazyk zo servera; lokálne ako cache pre offline. (Prenos dnešných lokálnych dát sa nerieši – rozhodnutie Mateja.)
4. **Zrušenie účtu + export** (malá): v Môj účet; Edge Function alebo SQL funkcia; export JSON.
5. **Web push** (stredná): odber v appke, `pipeline/notify.py` v `daily.yml`, secrets. Overiť na kamarátoch: Android Chrome a iOS 16.4+ z plochy.
6. **Právne stránky** (malá, Matej): zásady ochrany súkromia, odkaz z registrácie.
7. Neskôr pri natívnej appke: Sign in with Apple (Apple Developer Program), FCM/APNs.

**Od Mateja treba:**
- registráciu na supabase.com (GitHub účet stačí), projekt vo Frankfurte; **platobná karta nie** (Free);
- do GitHub Secrets: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `VAPID_PRIVATE_KEY` (VAPID kľúče vygenerujeme lokálne);
- Google Cloud Console: OAuth klient (zdarma) s redirectom na Supabase;
- Apple: až pri natívnej appke – Apple Developer Program 99 $/rok, Services ID, kľúč .p8, rotácia tajomstva každých 6 mesiacov;
- voliteľne vlastný SMTP pre magic link e-maily (limity vstavaného SMTP neoverené);
- rozhodnutie o dátovom modeli (sekcia 4) – zmena dátového modelu.

**Právne minimum pred spustením účtov** (pozri `claude/legal.md` bod 20 – súbor nie je v repe): zásady ochrany súkromia (správca = Matej, aké údaje, účel, Supabase ako sprostredkovateľ vo Frankfurte, doba uchovania, práva podľa GDPR, kontakt); súhlas so zásadami pri registrácii; súhlas s notifikáciami = systémové povolenie + prepínač; zrušenie účtu priamo v appke (GDPR čl. 17, Apple 5.1.1(v)) a export (čl. 20); prijatie DPA Supabase (súčasť ToS).

### Rozhodnutia samostatne
- Odporúčanie Supabase (rozhodne Matej).
- `filter`, `eventsPeriod`, `eventsFilters` navrhujem nechať lokálne (stav obrazovky, nie preferencia).
- Notifikácie zoskupené 1×/deň/používateľ.

### Čísla
n/a – prieskum, pipeline sa nespúšťal (zadanie).

### Overenie na webe
Všetky URL a hodnoty vyššie, overené 2026-12-13.

### Otvorené / neoverené
- Supabase: čo presne je „aktivita“ proti pozastaveniu; limity vstavaného SMTP; postup podpisu DPA a subprocesori; mazanie účtu SQL funkciou bez servera (nie z oficiálnej stránky); export hesiel pri odchode.
- Firebase: ceny Blaze, cena Identity Platform nad 50k MAU, subprocesori, FCM web push na iOS PWA.
- Appwrite: číselné limity Free, cena Pro, región Frankfurt.
- Cloudflare: end-user auth (predpoklad, že nie je).
- Apple: text 4.8 nie doslovne; požiadavka členstva pre Sign in with Apple na webe len z dokumentácie Firebase.
- Návrh obrazoviek účtu v `docs/design.md` chýba – potrebný pred úlohou 2.
