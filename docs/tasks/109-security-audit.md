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
