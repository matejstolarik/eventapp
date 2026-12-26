# 109: Bezpečnostný audit účtov a appky (len čítanie)

## Zadanie

Zadal: hlavný chat (Matej), 2026-12-26. **Robí nová session Code, ktorá nepísala 104–108** – nezávislý pohľad. **Nič sa nemení ani nenasadzuje:** žiadny commit do kódu, migrácie, `deploy-app`, pipeline, zmena nastavení Supabase / Google / GitHub. Jediný výstup je tento súbor s reportom (a prípadné testovacie skripty v `tests/security/`, ak ich treba na dôkaz – bez kľúčov). Môže bežať súbežne so 108.

**Prečo:** účty (104–107) manipulujú s osobnými údajmi a vznikli za dva dni. Matej: „bezpečnosť je prvoradá“. Testy jednotlivých úloh existujú, celkový bezpečnostný pohľad nie.

**Rámec:** OWASP ASVS 4/5 (úroveň 1, vybrané body úrovne 2 pre autentifikáciu a session) a OWASP WSTG ako kontrolný zoznam; Supabase „Production Checklist“ a „Security“ dokumentácia; pravidlá Google pre OAuth. Fakty o službách len z oficiálnej dokumentácie, uveď zdroj.

**Čítaj:** `docs/data-model.md` sekcia Účty; `supabase/migrations/` (všetky); Edge Function `delete-account`; `web/src/core/account.ts`, `sync.ts`, klient Supabase, komponenty prihlásenia, vykreslenie `docs/legal/` (Markdown), Nastavenia; `.github/workflows/` (`daily.yml`, `deploy-app.yml`, `supabase-check.yml`); reporty 104–107 (len `## Report`); `docs/legal/privacy.sk.md` (čo sľubujeme).

**Pracovný režim:** na začiatku naraz napíš Matejovi, čo potrebuješ (napr. prihlásenie Supabase CLI, výstup Security Advisor z dashboardu, snímky nastavení Auth), a počkaj. Potom pracuj bez otázok.

### Čo preveriť
1. **Databáza a RLS:** RLS zapnuté na všetkých tabuľkách v `public`; politiky (`USING` aj `WITH CHECK`), `grant`/`revoke` pre `anon`, `authenticated`, `service_role`; či `authenticated` nevie meniť `user_id` na cudzí, čítať cudzie riadky cez `join`/views/RPC; funkcie `SECURITY DEFINER` (pevný `search_path`, kto ich smie volať); trigger v schéme `auth` (nemôže zlyhať tak, že zablokuje prihlásenie; nevracia dáta); Supabase **Security Advisor / Performance Advisor** (ak ich CLI vie vypísať, inak výstup od Mateja).
2. **Auth nastavenia (len čítať, cez dashboard/Management API GET):** platnosť a dĺžka kódu, počet pokusov a limity (`/auth/v1/otp`, `/verify`), prezradenie existencie účtu (rovnaká odpoveď pre existujúci a nový e-mail), dĺžka session a rotácia refresh tokenov, PKCE, povolené Redirect URLs (žiadne zástupné znaky, ktoré by pustili cudzí web), vypnuté nepoužívané spôsoby prihlásenia (heslo, magic link, anonymné, telefón), „Secure email change“.
3. **Edge Function `delete-account`:** overenie JWT, CORS (len naše adresy), opakovanie a limity, čo vracia pri chybe, logovanie (žiadne tokeny a e-maily v logoch).
4. **Appka (klient):** XSS – hlavne vlastný prevodník Markdownu pre Podmienky/Zásady, `dangerouslySetInnerHTML`, odkazy (`javascript:`), texty z `events.json` (názvy, popisy, URL zo zdrojov – zobrazujú sa bezpečne?); kde sa drží session (`localStorage`) a čo by z toho vyplynulo pri XSS; možnosť CSP cez `<meta>` na GitHub Pages; tretie skripty (Google); odkazy `target=_blank` s `rel=noopener`; žiadne tajomstvá v balíku; čo appka ukladá v telefóne a či odhlásenie/zrušenie naozaj všetko zmaže.
5. **Závislosti:** `npm audit --omit=dev` (web) a `pip-audit` alebo ekvivalent (pipeline), len vysoké a kritické s posúdením, či sa nás týkajú.
6. **GitHub Actions:** práva `GITHUB_TOKEN` (`permissions:`), secrets len tam, kde treba, žiadny výpis kľúčov do logu, akcie tretích strán pripnuté (verzia/hash), `pull_request_target` a podobné riziká.
7. **Súkromie a sľuby v Zásadách:** export obsahuje všetko, čo ukladáme; zrušenie zmaže všetko (vrátane `auth.identities`, `consents`); čo ukladajú logy Supabase (IP, e-maily) a ako dlho; mazanie neaktívnych účtov po 24 mesiacoch a `notifications_sent` po 30 dňoch – existuje? (ak nie, nález s termínom); zálohy (Free ich nemá, vlastné ešte nie sú) – riziko straty dát.
8. **Prevádzkové účty (len zoznam pre Mateja, nič neoveruj sám):** dvojstupňové overenie na GitHube, Supabase, Google Cloud, `fuzzer.team@gmail.com`; kto je vlastník projektov; heslo pre aplikácie Gmail – kde je a čo by umožnilo.

### Ako testovať
- Útoky len na **náš** projekt a appku, nikdy na Google, GitHub, Supabase ako službu ani cudzie weby. Žiadne záťažové testy (najviac pár desiatok požiadaviek na overenie limitu).
- Skúšobné účty cez admin API so serverovým kľúčom **len v pamäti príkazu**; po teste **0 skúšobných účtov** (over a uveď dotaz).
- Žiadne skutočné e-maily (kódy cez admin API).

### Report
Do `## Report` v tomto súbore:
- Tabuľka nálezov: ID, **závažnosť** (kritická / vysoká / stredná / nízka / informatívna), oblasť, popis, **dôkaz** (príkaz, odpoveď, riadok kódu), dopad, **navrhovaná oprava**, odhad práce. Zoradené podľa závažnosti.
- Čo je v poriadku (krátko, s dôkazom), aby bolo jasné, čo sa preverilo.
- Zoznam pre Mateja (bod 8) a nastavenia, ktoré musí zmeniť ručne.
- Čo sa nedalo preveriť a prečo.
- **Nič neopravuj.** Opravy pôjdu do ďalšej úlohy po schválení Matejom.

**Stop a opýtaj sa**, ak test vyžaduje zmenu nastavení, ďalší secret alebo by mohol zasiahnuť skutočných používateľov.

## Report

**2026-12-26** · hotovo (audit), nič sa neopravovalo. V commite je len tento report a dva testovacie skripty v `tests/security/`. Kód, migrácie, nastavenia ani nasadenie sa nemenili, pipeline som nespúšťal (dátové čísla sa preto neuvádzajú).

**Výsledok: 0 kritických, 0 vysokých, 7 stredných, 13 nízkych, 3 informatívne.** Cudzie údaje sa mi nepodarilo prečítať ani zmeniť. Stredné nálezy sú o zneužití bez limitov, platnosti kódu, zálohách, sľuboch v Zásadách a nastavení počítača.

**Pozor, repo je verejné** (`gh repo view --json visibility` → `PUBLIC`), teda aj tento report.

Dôkazy „skript“ = `tests/security/audit_109.mjs` proti nášmu projektu, 2 behy (celý a len časť `auth`). Odhad práce: malá = jedno nastavenie alebo pár riadkov, stredná = samostatná malá úloha.

### Nálezy

| ID | Závažnosť | Oblasť | Popis | Dôkaz | Dopad | Navrhovaná oprava | Práca |
|---|---|---|---|---|---|---|---|
| S1 | stredná | Auth, e-maily | Posielanie kódov nemá CAPTCHA a limit 30 e-mailov za hodinu je spoločný pre celý projekt. | `supabase config pull` (do dočasného priečinka): `email_sent: 30`, časť captcha chýba. Limit na IP je 30 požiadaviek za 5 min ([Rate limits](https://supabase.com/docs/guides/auth/rate-limits)). Naživo neskúšané (posielalo by e-maily). | Ktokoľvek s verejným kľúčom z appky minie limit a hodinu sa nikto neprihlási e-mailom. Zároveň vie z nášho Gmailu posielať kódy cudzím ľuďom, čo hrozí obmedzením schránky. Google prihlásenie ide ďalej. | Zapnúť CAPTCHA v Supabase (Cloudflare Turnstile, [návod](https://supabase.com/docs/guides/auth/auth-captcha)) a pridať ju do prihlásenia. Nová služba, treba súhlas a doplniť do Zásad. | stredná |
| S2 | stredná | Databáza | Prihlásený používateľ môže uložiť neobmedzene veľa a neobmedzene dlhé údaje. | Skript: `title` s 1 MB → 201; 3000 obľúbených miest v jednej požiadavke → 201. | Jeden účet vie zaplniť Free databázu. Pri 95 % disku (2 GB) prejde do režimu len na čítanie, pri plnom sa zastaví ([zdroj](https://supabase.com/docs/guides/platform/database-size)). Prestane ukladanie všetkým. | Migrácia: `check` na dĺžku textov a polí, trigger s najvyšším počtom riadkov na účet. | stredná |
| S3 | stredná | Auth, kód | Kód má 6 číslic a platí 60 minút. Limit pokusov je len na IP adresu, nie na účet. | `otp_length: 6`, `otp_expiry: 3600`, `token_verifications: 30` za 5 min. Skript: 429 po vyčerpaní limitu, vymyslená hlavička `X-Forwarded-For` ho neobíde. OWASP ASVS 4.0.3 bod 2.7.2 (úroveň 1) žiada najviac 10 minút. | Z jednej IP najviac asi 360 pokusov za hodinu, teda šanca 0,036 % na kód. Z tisíca adries už asi 36 % za hodinu proti jednému účtu. | `Email OTP expiration` = 600 s, zároveň `CODE_VALID_MS` v `web/src/core/account.ts` a text „platí hodinu“, ak v šablónach alebo appke je. Treba zmeniť aj návrh 7d.3. | malá |
| S4 | stredná | Prevádzka | Neexistuje žiadna záloha účtov. | Free plán nemá zálohy na stiahnutie ([Production checklist](https://supabase.com/docs/guides/deployment/going-into-prod)). V repe žiadna nie je. | Chybná migrácia, zmazaný projekt alebo stratený prístup = trvalá strata obľúbených, uložených akcií a záznamov o súhlase. | Pravidelný šifrovaný `supabase db dump` mimo verejného repa, s krátkym uchovaním (zrušené účty v ňom ostanú, treba uviesť v Zásadách), a raz vyskúšať obnovu. | stredná |
| S5 | stredná | Súkromie, uchovanie | Sľúbené mazanie neexistuje: neaktívne účty po 24 mesiacoch s upozornením, `notifications_sent` po 30 dňoch. Navyše sa nikdy nezmažú nedokončené registrácie: zadanie e-mailu vytvorí účet hneď, aj bez zadania kódu. | `grep last_active_at` v `pipeline/`, `supabase/`, `web/src/`: len zápis, žiadne mazanie. `pg_namespace` nemá `cron`. `shouldCreateUser: true` (`web/src/core/auth.ts`). | Nesplnený sľub v Zásadách. Adresy ľudí, ktorí sa nikdy neprihlásili (aj cudzie, zadané niekým iným), ostávajú natrvalo. | Denný job: nepotvrdené účty po napr. 7 dňoch, neaktívne po 24 mesiacoch s e-mailom vopred, `notifications_sent` po 30 dňoch. **Termíny:** nepotvrdené pred zdieľaním; `notifications_sent` spolu s notifikáciami (dnes je prázdna); neaktívne najneskôr do novembra 2028 (prvé účty sú z 12/2026). | stredná |
| S6 | stredná | Súkromie, Zásady | Zásady nevymenúvajú všetkých, komu telefón pri používaní prezradí IP adresu. | `web/index.html:29-31` Google Fonts; `web/src/map/mapStyle.ts:249` OpenFreeMap; `image_url` v živom `events.json` vedie na 38 cudzích serverov. Logy Supabase obsahujú e-mail aj IP adresu (skript + `supabase logs --service auth --search audit109`), uchovanie 1 deň na Free ([zdroj](https://supabase.com/docs/guides/telemetry/logs)). | Text „bez účtu“ pôsobí, že sa nikam nič neposiela. Zákonnú stránku nech posúdi právnik. | Písma uložiť do appky (Google Fonts zmizne úplne), obrázky brať z našej kópie, kde existuje. Do Zásad doplniť mapu, obrázky podnikov a jednodňové logy. | stredná |
| S7 | stredná | Počítač Mateja | npm sťahuje informácie o balíkoch nešifrovane. | `npm config get registry` → `http://registry.npmjs.org/` (v `C:\Users\matej\.npmrc`). `npm audit` preto vracia 426. | Kto ovláda sieť (cudzia Wi-Fi), môže pri `npm install` alebo `npx supabase` podstrčiť iný balík. Ten by bežal s prihláseným Supabase aj GitHubom. `npm ci` je chránené: `package-lock.json` má 478 z 478 adries https a kontrolné súčty. GitHub Actions sa to netýka. | `npm config delete registry` | malá |
| N1 | nízka | Auth | Prihlásený používateľ si vie nastaviť heslo, hoci appka heslá nemá. | Skript: `PUT /auth/v1/user {password}` → 200, prihlásenie heslom → 200. `secure_password_change: false`, minimum 6 znakov. Dnes má heslo 0 účtov. | Kto by na chvíľu získal cudzie prihlásenie, spraví si trvalý vstup, ktorý odhlásenie nezruší a majiteľ ho nevidí. | Trigger na `auth.users`, ktorý heslo zahodí, prípadne aj zapnúť „Secure password change“. | malá |
| N2 | nízka | Závislosti | `maplibre-gl` 4.7.1 má **kritickú** XSS (GHSA-jrc7-96c5-q579). | `npm audit --omit=dev --registry https://registry.npmjs.org/` → 1 critical. Chyba je v popise zdrojov mapy (attribution); my ho máme vypnutý: `attributionControl: false` (`web/src/pages/MapPage.tsx:298`), `setHTML` sa nepoužíva. | Dnes sa nás netýka. Bola by nebezpečná, keby niekto popis mapy zapol. | Prejsť na 5.24.1 alebo novšiu, vyskúšať mapu. | stredná |
| N3 | nízka | Appka | Chýba CSP a prihlásenie je v `localStorage` (`fuzzer-auth`). | `curl -I` živej stránky: žiadne CSP ani `X-Frame-Options`. Hlavičky sa na GitHub Pages nastaviť nedajú. | Miesto na XSS som nenašiel. Keby vzniklo, skript by prečítal prihlásenie a nič by ho nezastavilo. | `<meta>` CSP: skripty len vlastné (vložený skript v `index.html` cez hash), `connect-src` len Supabase, mapa a písma. `frame-ancestors` cez `<meta>` nefunguje. | stredná |
| N4 | nízka | Auth, adresy | Návrat po prihlásení povoľuje viac, než treba. | Skript: `…github.io/other/`, `…/eventapp/../other/` aj `http://localhost:5173/x` sú prijaté; `evil.example` a `…github.io.evil.example` nie. Celý web z Site URL povoľuje Supabase vždy ([kód](https://github.com/supabase/auth/blob/master/internal/utilities/request.go)). | Malý: iný web na našej doméne nemáme (`gh api users/…/repos`: Pages má len `eventapp`), appka používa PKCE. | Namiesto `/**` presná adresa `https://matejstolarik.github.io/eventapp/` ([odporúčanie](https://supabase.com/docs/guides/auth/redirect-urls)); `localhost` nechať len pri vývoji. | malá |
| N5 | nízka | GitHub | Vypnuté sú Dependabot upozornenia, secret scanning aj ochrana pred nahratím kľúča; `main` nie je chránený. | `gh api repos/matejstolarik/eventapp` → `security_and_analysis` všetko `disabled`; `branches/main/protection` → 404. | Omylom nahratý kľúč vo verejnom repe nikto nezachytí, o zraniteľnej knižnici sa nedozvieme. | Zapnúť všetky tri. Na `main` zakázať force push a zmazanie. | malá |
| N6 | nízka | GitHub Actions | Python balíky nie sú pripnuté (`requirements.txt` má `>=`) a akcie sú pripnuté len na verziu (`@v4`), nie na hash. V `daily.yml` bežia s právom nasadiť web, zapisovať issues a s kľúčmi AI. | `requirements.txt`, `.github/workflows/*.yml`; všetky akcie sú od GitHubu (`actions/*`). | Napadnutý balík by mohol zmeniť web, a tým sa dostať k prihláseniam. | Presné verzie s hashmi, akcie na hash. Nasadenie do samostatného jobu, aby `pages: write` a `id-token: write` nemal job s pipeline. | stredná |
| N7 | nízka | Dáta zo zdrojov | Pipeline ani appka spoločne nekontrolujú, že odkaz začína `http`. Väčšina adaptérov áno, nie všetky (`html_akropolis.py`, `api.py`). Súbor `.ics` neošetruje zvláštne znaky v názve. | `pipeline/normalize.py:95-96`, `web/src/pages/EventPage.tsx:119`, `web/src/core/calendar.ts`. V živom `events.json` sú len `http`/`https`. `tests/security/js_url_109.mjs`: `javascript:` odkaz sa pri `noopener` nespustil v Chromiu ani WebKite (bez `noopener` áno). | Dnes žiadny, drží to len na `noopener`. | Jedna kontrola v `normalize.py` a v appke pred otvorením; ošetriť znaky v `.ics`. | malá |
| N8 | nízka | `delete-account` | CORS povoľuje všetky weby (`*`) a funkcia nemá vlastný limit. | `index.ts:8`; skript: preflight z `evil.example` → `*`; 10 požiadaviek za sebou → 10× 401, bez 429. | Zneužiť na zmazanie sa nedá, treba platné prihlásenie. Dá sa míňať mesačný limit volaní. | CORS len `https://matejstolarik.github.io`. Limit neriešiť, kým sa zneužitie neukáže. | malá |
| N9 | nízka | Databáza | Čas a verziu súhlasu a poslednú aktivitu určuje telefón, server ich neoveruje. | Skript: `accepted_at` 2099 a `version: nonsense` → 201; `last_active_at` 2099 → 201. | Záznam súhlasu je slabší dôkaz. Účet s dátumom 2099 by sa nikdy nezmazal ako neaktívny. | Čas nastaví databáza (trigger), `version` obmedziť na známe hodnoty. | malá |
| N10 | nízka | Export | „Stiahnuť moje dáta“ neobsahuje všetko. | `web/src/core/accountData.ts`: chýba `last_active_at`, `notify_enabled`, `onboarding_done`, `notifications_sent`; pri zariadeniach adresa doručenia (zámer, 7d.9). | Neúplná odpoveď na právo na prístup. | Doplniť polia; adresu a kľúče zariadenia stačí spomenúť textom. | malá |
| N11 | nízka | Auth, session | Použitie starého refresh tokenu neukončilo celú session. | Skript, 2 behy: starý token po 11 s → 400 `refresh_token_already_used`, ale najnovší token z tej istej session → 200. [Dokumentácia](https://supabase.com/docs/guides/auth/sessions) hovorí, že sa má ukončiť celá. | Ukradnutý token, ktorý zlodej použil prvý, sa pri konflikte nezneplatní. | Overiť v Auth → Sessions „Detect and revoke compromised refresh tokens“, prípadne sa opýtať podpory Supabase. | malá |
| N12 | nízka | Supabase | Staré kľúče `anon` a `service_role` sú stále platné. Pripojenie k databáze nevynucuje SSL a je povolené z celého sveta. | Oba kľúče → HTTP 200 (vypísaný len kód); `ssl-enforcement get` → `database: false`; `network-restrictions get` → `0.0.0.0/0`. | `service_role` je zbytočný hlavný kľúč navyše. Priame pripojenie chráni len heslo databázy. | Vypnúť legacy kľúče (appka ani workflow ich nepoužívajú), zapnúť SSL enforcement. | malá |
| N13 | nízka | Závislosti, vývoj | Vývojové nástroje majú 4 kritické a 7 stredných hlásení (vite, vitest, tinypool, cross-spawn…). | `npm audit` cez https: 12 spolu, z toho 1 je `maplibre-gl`. | Do nasadenej appky sa nedostanú. Riziko je len pri spustenom `npm run dev`. | Povýšiť vite a vitest. | stredná |
| I1 | info | Google | Appka je v stave „Testing“, tlačidlo Publish je neaktívne, kým sa nedoplní Branding. Napriek tomu sa cez Google prihlási ktokoľvek. | Snímky od Mateja. Google robí výnimku pre appky, ktoré žiadajú len e-mail, profil a `openid` ([zdroj](https://support.google.com/cloud/answer/15549945)). Rozsahy sú práve tieto. | Žiadny. **Opravuje report 105**, podľa ktorého by sa prihlásili len pridaní testeri. | Doplniť Branding a prepnúť na „In production“, zdieľanie to však neblokuje. | malá |
| I2 | info | Zásady | Dve nepresnosti. „Od Googlu dostaneme len tvoj e-mail“: dostaneme aj meno a fotku, len ich neuložíme (rozsah `profile` pridáva Supabase vždy, [kód](https://github.com/supabase/auth/blob/master/internal/api/provider/google.go)). „Zrušiť v appke (Môj účet)“: od úlohy 107 je to v Nastaveniach. | `docs/legal/privacy.*.md`, `terms.*.md` | Malý. | Opraviť spolu so S6, nová verzia Zásad. | malá |
| I3 | info | Appka | Po odhlásení platí prístupový token ešte najviac hodinu, takisto po zrušení účtu. | Skript: po odhlásení čítanie → 200; po zrušení účtu 0 riadkov a zápis → 409. Refresh token je neplatný hneď. | Bežné správanie Supabase. | Netreba nič. | – |

### Čo je v poriadku
- **RLS:** zapnuté na všetkých 6 tabuľkách, 16 politík, každá `user_id = auth.uid()` (`USING` aj `WITH CHECK`). Účet A proti účtu B: čítanie 0 riadkov; vloženie, prepísanie cez upsert, zmena aj zmazanie odmietnuté alebo 0 riadkov; presun vlastného riadku na B → 403. B mal po útokoch všetky riadky.
- **Neprihlásený:** všetkých 6 tabuliek → 401 na čítanie aj zápis. Smie len `health_check`.
- **Obchádzky:** žiadne views, `SECURITY DEFINER` funkcie v `public` ani dostupné mimo neho; schéma `auth` cez REST → 406; GraphQL vypnutý; žiadne úložisko súborov ani realtime publikácie. Všetky 4 funkcie majú pevný `search_path`, triggerové sa nedajú zavolať (404).
- **Trigger v `auth`:** nečíta tabuľky a pracuje len s JSON objektom. Oba skutočné účty (Google) majú uložené len povolené polia, bez mena a fotky (čítané len názvy polí, nie hodnoty).
- **Security Advisor:** 1 varovanie (kontrola uniknutých hesiel, heslá nepoužívame). Performance Advisor: 2× nepoužitý index, bez významu.
- **Auth:** zapnutý len e-mail a Google; anonymné, telefón, web3 vypnuté; zmena e-mailu sa potvrdzuje na oboch adresách; PKCE pri Google; rotácia refresh tokenov zapnutá; kód funguje raz.
- **Vopred pripravený účet:** útočník založí účet na cudzí e-mail s heslom, majiteľ sa prihlási kódom → útočníkovo heslo prestane platiť (`invalid_credentials`).
- **Existencia účtu:** `/otp` nový e-mail zaregistruje a pošle kód rovnako ako existujúcemu, odpoveď sa podľa zdrojového kódu Supabase nelíši. Naživo neskúšané (e-maily).
- **`delete-account`:** bez prihlásenia, s verejným kľúčom, s `alg=none` aj so zmeneným ID → 401. Zmaže len volajúceho. V logu funkcie som videl len štart a vypnutie, v kóde sa loguje stav a text chyby, nie token ani e-mail.
- **Zrušenie účtu v databáze:** všetky naše tabuľky aj `auth.identities`, `sessions`, `one_time_tokens` majú `on delete cascade`. Databázový audit log je prázdny.
- **XSS v appke:** Markdown sa vykresľuje ako text cez React, odkazy nepodporuje. `dangerouslySetInnerHTML` a `innerHTML` dostávajú len vlastné ikony. Odkazy majú `noopener`.
- **Balík a repo:** v `assets/index-BYiU-o06.js` je len verejný kľúč, mapa zdrojov nie je zverejnená (404). V histórii gitu nie sú naše tajné kľúče; 4 nájdené Google Maps kľúče patria webom podnikov (uložené ukážky stránok).
- **GitHub Actions:** predvolené práva `read`, `permissions:` v každom workflow, žiadne `pull_request` ani `pull_request_target`, kľúče len v krokoch, kde treba. Jediný spolupracovník je Matej, žiadne deploy kľúče.
- **Python:** `pip-audit` → 1 hlásenie (Pillow, stredné, `ImageMath`), nepoužívame.
- **Odhlásenie a zrušenie v telefóne:** zmaže všetky kľúče podľa tabuľky v `data-model.md`. Medzipamäť obsahuje len verejné akcie, písma a mapu.

### Pre Mateja
**Nastavenia, ktoré treba zmeniť ručne** (po schválení, žiadne som nemenil):
1. Tento počítač: `npm config delete registry` (S7).
2. Supabase → Auth → Email: platnosť kódu 600 s (S3, spolu s appkou), „Secure password change“ (N1).
3. Supabase → Auth → URL Configuration: presná adresa namiesto `/**` (N4). Auth → Sessions: skontrolovať N11.
4. Supabase → API Keys: vypnúť legacy kľúče. Database → Settings: SSL enforcement (N12).
5. GitHub → Settings → Advanced Security: Dependabot, secret scanning, push protection. Rules pre `main` (N5).
6. Google Cloud → Branding, potom Publish (I1).

**Skontroluj si sám (neoveroval som):**
- Dvojstupňové overenie: GitHub, Supabase, účet Google, ktorý vlastní projekt v Google Cloud, `fuzzer.team@gmail.com`. Najdôležitejší je GitHub: kto ho získa, zmení appku, a tým sa dostane k prihláseniam.
- Kto je vlastníkom projektu v Supabase a Google Cloud, a či máš uložené záložné kódy a druhú možnosť obnovy.
- **Heslo aplikácie Gmail** má byť len v Supabase (SMTP) a v správcovi hesiel. Kto ho má, vie čítať aj posielať poštu za `fuzzer.team@gmail.com` bez dvojstupňového overenia, teda aj čítať žiadosti používateľov. Dá sa kedykoľvek zrušiť v účte Google.
- Priečinok **Odoslané** v `fuzzer.team@gmail.com`: ak tam ostávajú e-maily s kódmi, adresy ľudí tam prežijú aj zrušenie účtu. Vtedy ich treba pravidelne mazať alebo prejsť na službu na odosielanie.

### Čo sa nedalo preveriť
- Spoločný limit e-mailov (S1) a rovnosť odpovedí `/otp`: vyžadovali by skutočné e-maily.
- Rozdiel v čase odpovede medzi novým a existujúcim e-mailom: z toho istého dôvodu.
- Prihlásenie cez Google od začiatku do konca a správanie na skutočnom iPhone.
- `javascript:` odkaz vo Firefoxe (nie je nainštalovaný).
- Nastavenie zisťovania ukradnutých tokenov a priečinok Odoslané: CLI ich neukazuje.
- Právne posúdenie Zásad.

### Testovacie účty
Vznikli cez admin API (`audit109-…@example.com`), žiadny e-mail neodišiel, serverový kľúč bol len v pamäti príkazu. Po teste:
`select count(*) filter (where email like 'audit109-%') as test_users, count(*) as all_users from auth.users` → `test_users 0`, `all_users 2` (pred testom tiež 2). Testovacie riadky v `saved_events` a `favorite_venues`: 0.

### Navrhované poradie opráv
1. **Hneď, bez kódu:** S7, N5, N12, N4.
2. **Pred zdieľaním s ľuďmi:** S1, S2, S3, N1, N9 a nepotvrdené účty zo S5; Zásady S6 + I2.
3. **Potom:** S4 zálohy, N3 CSP, N2 mapa, ostatné nízke; zvyšok S5 podľa termínov.
