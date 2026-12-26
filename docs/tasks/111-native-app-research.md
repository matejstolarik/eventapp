# 111: Prieskum – PWA, zabalenie alebo natívna appka (len prieskum, bez kódu)

## Zadanie

Zadal: hlavný chat (Matej), 2026-12-26. **Len prieskum a meranie nášho kódu.** Žiadne zmeny kódu, žiadne nové účty ani služby, nič neinštalovať do projektu (skúšobné inštalácie mimo repa sú v poriadku, po sebe uprac). Výstup = report v tomto súbore.

**Prečo:** Matej chce appku v Google Play aj App Store, oboje rovnakou cestou („konzistentné“). Pred notifikáciami treba vedieť, ktorou cestou ide, aby sa notifikácie nerobili dvakrát (Web Push vs. natívne). Matej: „porovnaj rozdiely možností, koľko by to stálo a aké komplikované by bolo kompletne prepísať do natívnej appky – asi najzložitejšie, ale do budúcna najlepšie udržiavať“. Posúď aj to – nepredpokladaj, že je to pravda.

**Čítaj:** `docs/project.md` (rozsah), `claude`-strana nie je v repe – rozhodnutia o platforme sú v `docs/decisions.md` (`grep -n "PWA\|natív\|Capacitor\|Expo\|App Store\|Play"`); štruktúra `web/src` (čo je v `core/` – logika bez UI – a čo v `components/`, `pages/`), `web/package.json`; `docs/design.md` sekcia 1 a 8 (animácie, mapa).

**Fakty o službách (ceny, podmienky, limity, pravidlá obchodov) len z oficiálnych zdrojov s odkazom a dátumom.** Čo sa nedá overiť, označ „neoverené“.

### Možnosti na porovnanie
- **A – len PWA** (dnešný stav) – ako referencia.
- **B – Play cez TWA (Bubblewrap / PWABuilder) + iPhone ostáva PWA.**
- **C – Capacitor pre Android aj iOS** nad dnešným React kódom.
- **D – React Native / Expo** – prepis UI, logika z `core/` čo najviac znovu použitá.
- **E – plne natívne** (Kotlin/Jetpack Compose + Swift/SwiftUI) – dve samostatné appky.
- **F – všetky ďalšie reálne možnosti**, ktoré nájdeš (napr. Flutter, Kotlin Multiplatform / Compose Multiplatform, Ionic, NativeScript, Tauri 2 mobile, Lynx, React Native for Web / Expo Router s webom zo spoločného kódu, PWABuilder pre iOS…). Krátko vyraď tie, ktoré pre nás nedávajú zmysel, a povedz prečo; vážne kandidáti idú do tabuľky ako ostatné. (Matej 10:30: „research všetkých možností, ktoré sú“.)
- Pri C, D, E: ostáva PWA na webe súbežne (zdieľané odkazy na akcie, ľudia bez appky)? Koľko stojí udržiavať dve/tri verzie.

### Kritériá (pre každú možnosť)
1. **Náklady:** poplatky obchodov (Apple Developer, Google Play), potreba **Macu** na zostavenie iOS (Matej pracuje na Windowse) a alternatívy (Expo EAS Build, Codemagic, GitHub Actions macOS runner – bezplatné limity, cena nad limit), ďalšie služby (FCM, aktualizácie bez obchodu – Expo Updates, Capgo…). Mesačne a ročne, pri malom počte používateľov.
2. **Prácnosť prechodu:** odhad na základe **merania nášho kódu** (počet súborov/riadkov v `core/` vs. UI, čo sa dá prevziať 1:1, čo treba prepísať – mapa MapLibre, animácie, Supabase klient, prihlásenie Google/kód, `localStorage` → úložisko v appke, service worker, `.ics`, zdieľanie, Playwright testy). Odhad v rozsahu úloh pre Code (malá/stredná/veľká) a hrubo v dňoch práce Code, s neistotou.
3. **Udržiavanie do budúcna:** jedna alebo viac kódových báz, rýchlosť opráv (webová aktualizácia hneď vs. schvaľovanie v obchode), aktualizácie OS a knižníc, testovanie, kto to bude robiť (Code na Sonnete – v čom je spoľahlivejší).
4. **Notifikácie:** ako sa doručujú (Web Push / FCM / APNs), či sa dá **od začiatku stavať na FCM** pre PWA aj natívnu verziu, čo sa pri prechode mení (len získanie tokenu?), obmedzenia na iPhone.
5. **Pravidlá obchodov:** Apple 4.2 (minimálna funkcionalita / zabalený web) – reálne riziko zamietnutia pre C; **4.8 – prihlásenie cez Google vyžaduje aj ďalšiu rovnocennú možnosť (Sign in with Apple?)** – platí pre nás pri prihlásení e-mailom s kódom?; 5.1.1(v) zrušenie účtu v appke (máme); Google Play: nový osobný účet – uzavretý test 12 testerov 14 dní; vek, obsah, zásady súkromia, údaje o zbere dát (Data safety / App Privacy).
6. **Funkcie, ktoré PWA nevie a natívna áno:** widget, spoľahlivé notifikácie na iPhone, poloha na pozadí (nepotrebujeme?), rýchlosť mapy, „pridať na plochu“ odpadá. Čo z toho reálne posúva pointu (dnes večer, moje podniky, telefón).
7. **Riziká a slepé uličky:** napr. Capacitor a prihlásenie Google/Supabase (deep linky), Expo a MapLibre, licencie knižníc, Matejova potreba Macu, preklady.

### Prípady z praxe (Matej 10:30: „pozri na nete aplikácie, ktoré takto prechádzali, a inšpiruj sa“)
- Nájdi **aspoň 8 reálnych prípadov** firiem/appiek, ktoré prechádzali medzi webom/PWA, zabalením a natívnou appkou (oboma smermi – aj tie, čo z natívnej odišli späť alebo z React Native na natívne, napr. Airbnb, Discord, Shopify, Starbucks, Pinterest, Twitter/X Lite, Uber, Duolingo… – len ak to overíš zo zdroja). Uprednostni malé tímy a eventové / lokálne appky, nie len veľké firmy.
- Pri každom: odkiaľ → kam, prečo, čo to stálo / ako dlho to trvalo, čo sa pokazilo, čo by spravili inak, zdroj (inžiniersky blog, prednáška, rozhovor) s dátumom. Marketingové stránky frameworkov nie sú nezávislý zdroj – označ ich.
- Zhrň **poučenia pre nás** (jeden človek + Code, React kód, Praha, malý počet používateľov).

### Report
Do `## Report`:
- **Tabuľka A–E (+ vážni kandidáti z F) × kritériá 1–7** (stručne v bunkách) + odkazy na zdroje.
- Meranie nášho kódu (čísla, príkazy).
- Prípady z praxe (tabuľka) a poučenia.
- **Odhad prechodu pre C, D, E** (čo, koľko úloh, neistota).
- **Odporúčanie** s dôvodmi a podmienkami („D, ak…“, „C, ak…“), vrátane toho, či má zmysel robiť notifikácie hneď na FCM.
- Čo musí rozhodnúť Matej (zoznam otázok, napr. Mac áno/nie, 99 $ ročne áno/nie, App Store teraz alebo neskôr).
- Neoverené veci.

**Stop a opýtaj sa**, ak by prieskum vyžadoval založiť účet, zadať kartu alebo pridať secret.
