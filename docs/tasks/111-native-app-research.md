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

## Report

2026-12-26, commit `524c13f`. **Hotovo** (len prieskum; kód, účty ani závislosti sa nemenili). Všetky odkazy čítané 2026-12-26, ak nie je uvedené inak. Rozhodnutie čaká na Mateja.

### Záver
1. **Odporúčam C (Capacitor) pre oba obchody, PWA ostáva na webe.** Jeden kód, najmenej práce, rovnaká cesta pre Android aj iPhone.
2. **Tvrdenie „natívny prepis je najzložitejší, ale do budúcna najlepšie udržiavateľný“ pre nás neplatí v druhej časti.** Web musí ostať (zdieľané odkazy, ľudia bez appky), takže E znamená tri UI a D v praxi dve. Každá zmena dizajnu by sa robila 2–3×.
3. **Hlavné riziko C je zamietnutie podľa Apple 4.2.** Preto: najprv Android, na iPhone ísť až s natívnymi notifikáciami, a D nechať ako záložný plán.
4. **Notifikácie robiť rovno na FCM**, ak Matej chce ísť do obchodov. Odosielanie zo servera potom ostane rovnaké pre web, Android aj iPhone.
5. **C je v rozpore s rozhodnutím z 2026-10-29** („natívna appka až neskôr, nie zabalená PWA“, dôvod Apple 4.2). Voľba C by ho nahradila; dôvod toho rozhodnutia stále platí ako riziko.

### Porovnanie

| | A: len PWA | B: TWA + PWA na iPhone | C: Capacitor | D: React Native / Expo | E: Kotlin + Swift |
|---|---|---|---|---|---|
| **1. Náklady** | 0 | 25 $ raz | 25 $ raz + 99 $/rok | ako C | ako C |
| Mac / iOS build | netreba | netreba | cloud: GitHub Actions macOS (verejné repo zdarma) alebo Codemagic (250 min/mes. zdarma) | cloud: Expo 15 iOS buildov/mes. zdarma | cloud build ide, ale vývoj a ladenie iOS bez Macu nepraktické |
| **2. Prácnosť** | 0 | malá | stredná: UI ostáva | veľká: prepis UI | veľmi veľká: 2× všetko vrátane logiky |
| **3. Údržba** | 1 kód, oprava hneď | 1 kód, oprava hneď | 1 kód + 2 natívne obaly; web hneď, appka cez obchod alebo OTA | spoločná logika, 2 UI (web + RN) | 3 UI, logika 3× |
| **4. Notifikácie** | Web Push; iPhone 16.4+ len z plochy | Web Push cez Chrome; iPhone ako A | FCM → Android a APNs | FCM/APNs alebo Expo služba | FCM/APNs |
| **5. Obchody** | netýka sa | Play: test 12 ľudí / 14 dní; v App Store nie sme | Play ako B; **Apple 4.2 reálne riziko**; 4.8 | Play ako B; 4.2 menšie riziko; 4.8 | ako D |
| **6. Navyše oproti PWA** | – | ikona v Play | spoľahlivejší push na iPhone, haptika; widget len dopísaním natívneho kódu | to isté + natívna mapa a gestá; widget | všetko |
| **7. Hlavné riziko** | iPhone: ručné pridanie na plochu | iPhone nerieši, nie je „konzistentné“ | zamietnutie Apple; výkon WebView na slabých telefónoch | mapa a animácie nanovo; častý upgrade SDK | neudržateľné pre jedného človeka |

Zdroje k tabuľke: [Apple program 99 $/rok](https://developer.apple.com/programs/), [Play 25 $ raz](https://support.google.com/googleplay/android-developer/answer/6112435?hl=en), [GitHub Actions – štandardné runnery vo verejných repách zdarma](https://docs.github.com/en/billing/concepts/product-billing/github-actions), [Codemagic](https://codemagic.io/pricing/), [Expo](https://expo.dev/pricing), [Web Push na iOS](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/), [test 12/14](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en).

### 1. Náklady (malý počet používateľov)

| Položka | Cena |
|---|---|
| Google Play | 25 $ jednorazovo |
| Apple Developer Program | 99 $/rok (≈ 8,25 $/mes.); nutný aj na push v natívnej iOS appke ([Capacitor](https://capacitorjs.com/docs/guides/push-notifications-firebase), [Expo](https://docs.expo.dev/push-notifications/push-notifications-setup/)) |
| GitHub Actions macOS | 0 (repo je verejné); súkromné repo [0,062 $/min](https://docs.github.com/en/billing/reference/actions-runner-pricing) |
| Codemagic | 0 do 250 min/mes. (osobný účet), potom 0,095 $/min (Mac M2) |
| Expo Build / Update | 0: 15 Android + 15 iOS buildov, aktualizácie pre 1 000 MAU; ďalší plán 19 $/mes. + spotreba |
| Xcode Cloud | [25 h/mes. v cene Apple programu](https://developer.apple.com/xcode-cloud/) |
| FCM | [bez poplatku](https://firebase.google.com/pricing) |
| OTA pre Capacitor | [Capgo](https://capgo.app/pricing/) od 12 $/mes. pri ročnej platbe; Codemagic uvádza prvých 100 000 MAU zdarma. Na začiatok netreba |
| **Spolu C alebo D** | **≈ 124 $ prvý rok, potom 99 $/rok** (bez Macu, domény a daní) |

- **Mac nie je nutný na zostavenie, chýbať bude pri ladení.** [Capacitor](https://capacitorjs.com/docs/getting-started/environment-setup) na iOS vyžaduje macOS a pri cloudových buildoch aj tak odporúča lokálne nástroje. Bez Macu treba skúšať cez TestFlight na skutočnom iPhone.
- **Ionic Appflow nevoliť:** [nový predaj skončil 11. 2. 2025, prístup do 31. 12. 2027](https://ionic.io/blog/important-announcement-the-future-of-ionics-commercial-products). Samotný Capacitor pokračuje (dnes verzia 9).

### 2. Meranie kódu

Počty riadkov vrátane prázdnych a komentárov, `web/src`:

| Časť | Súbory | Riadky | C | D | E |
|---|---|---|---|---|---|
| `core/` – čistá logika (aj jej importy) | 16 | 1 536 | 1:1 | 1:1 | prepis 2× |
| `core/` – používa prehliadač alebo React | 16 | 1 596 | väčšinou 1:1 | upraviť / nahradiť | prepis 2× |
| `i18n/` | 4 | 735 | 1:1 | 1:1 | konverzia |
| `components/` | 29 | 3 112 | 1:1 | prepis | prepis 2× |
| `pages/` | 9 | 3 212 | 1:1 | prepis | prepis 2× |
| `map/` | 9 | 1 514 | 1:1 | prepis, okrem štýlu mapy (272 r.) | prepis 2× |
| `icons/`, `styles/`, koreň | 5 | 1 159 | 1:1 | prepis | prepis 2× |
| **Kód spolu** | **88** | **12 864** | | | |
| Jednotkové testy | 25 | 2 664 | 1:1 | 1:1 pre čistú logiku | prepis |
| `tests/playwright/` | 56 | 5 129 | ostávajú | ostávajú len pre web | ostávajú len pre web |

- **Priamo prenositeľné do RN: 2 271 z 12 864 riadkov (18 %)** (čistá logika + preklady). S úpravou úložiska, synchronizácie a prihlásenia najviac okolo 30 %. `core/` teda splnilo účel, ale väčšina appky je UI.
- **Čo sťažuje D:** 443 riadkov so `style={{`, 25 `@keyframes`, 111 riadkov s prechodmi/animáciami v 24 súboroch, 10 riadkov s `createPortal`. Piny na mape sú HTML prvky (`maplibregl.Marker` s vlastným DOM), nie vrstvy mapy.
- **Čo treba riešiť pri C:** `localStorage` je len v 4 súboroch, service worker v 1, zdieľanie v 2, `.ics` cez `<a download>`, Android kalendár cez `intent:` odkaz, relatívna adresa `events.json`, zdieľaný odkaz z `window.location`, návrat z Google.
- `events.json` (5,2 MB) aj OpenFreeMap vracajú `access-control-allow-origin: *` (overené `curl -I`), takže ich obal môže čítať z iného pôvodu.

Príkazy (z koreňa repa, Git Bash):
```bash
for d in core components pages map i18n icons styles; do echo "$d $(git ls-files web/src/$d | grep -E '\.(ts|tsx|css)$' | grep -v '\.test\.' | xargs cat | wc -l)"; done
git ls-files web/src | grep '\.test\.' | xargs cat | wc -l
git ls-files tests/playwright | xargs cat | wc -l
git grep -n 'style={{' -- web/src | wc -l
git grep -n '@keyframes' -- web/src | wc -l
```
Delenie `core/` na čistú a nečistú časť: jednorazový skript (hľadal `window`, `document`, `navigator`, `localStorage`, `history`, `import.meta`, React a prešiel aj importy); v repe nie je.

### Odhad prechodu

Vlastný odhad, nie meranie. „Čistá práca“ = čas Code vrátane buildov a opráv. Kalendár určuje hlavne Matejova kontrola, skúšanie na telefónoch a obchody. Pre porovnanie: dnešný `web/src` vznikal od 2026-11-09 v 16 dňoch s commitmi.

| | Úlohy | Čistá práca Code | Kalendár | Neistota |
|---|---|---|---|---|
| **C** | 5–7: obal + buildy (stredná), prihlásenie a odkazy (stredná), notifikácie (stredná), úložisko/offline/kalendár/zdieľanie (stredná), Play (malá), App Store (stredná) | 1–2 dni | 3–6 týždňov vrátane 14 dní testu | stredná; hlavne posudzovanie Apple |
| **D** | 14–20: základ, navigácia, mapa (veľká), každá obrazovka (stredná–veľká), animácie, účet, notifikácie, testy, obchody | 3–6 dní | 2–3 mesiace | vysoká; mapa a dizajn 1:1 |
| **E** | 30–45: D dvakrát + logika v Kotline a Swifte | 6–12 dní | 4–8 mesiacov | veľmi vysoká; bez Macu nereálne |

**Trvalá cena súbehu:** C ≈ 1 UI plus údržba obalov (cieľová verzia Androidu každý rok, Xcode, pluginy). D ≈ 2× každá zmena UI. E ≈ 3×.

### 3. Údržba
- **Web sa opraví hneď, obchod nie.** OTA môže meniť JS časť v C aj D, no [Apple 2.5.2](https://developer.apple.com/app-store/review/guidelines/) zakazuje sťahovať kód, ktorý mení funkcie, a [Expo](https://docs.expo.dev/eas-update/introduction/) upozorňuje, že zmeny správania zvyčajne musia prejsť kontrolou.
- **Povinné aktualizácie platia pre B–E:** Play od 31. 8. 2026 [API 36](https://support.google.com/googleplay/android-developer/answer/11926878?hl=en), Apple od 28. 4. 2026 [Xcode 26](https://developer.apple.com/news/upcoming-requirements/). Expo vydáva [tri SDK ročne](https://docs.expo.dev/versions/latest/), každé viazané na jednu verziu RN.
- **Code na Sonnete** bude podľa môjho úsudku najspoľahlivejší v C: známy kód, Playwright testy ďalej platia a chyba sa dá overiť z Windowsu. Pri iOS v D a najmä E chýba lokálna spätná väzba.

### 4. Notifikácie: začať na FCM?
**Áno, ak padne rozhodnutie ísť do obchodov. Ak ostane A, jednoduchší je Web Push s VAPID podľa reportu 100.**

- FCM doručuje na web cez Web Push, na Android vlastnou cestou a na iOS cez APNs ([architektúra](https://firebase.google.com/docs/cloud-messaging/fcm-architecture)). Funguje aj v [PWA na iPhone pridanej na plochu](https://firebase.blog/posts/2023/08/fcm-for-safari) (2023-08).
- **Pri prechode ostáva:** výber akcií, texty, odosielanie, tabuľka odberov. **Mení sa:** získanie adresy zariadenia, natívne povolenie, APNs kľúč, otvorenie akcie po ťuknutí.
- **Používateľ musí notifikácie v appke povoliť znova** (nová inštalácia = nový odber). Kto má PWA aj appku, dostal by ich dvakrát; treba posielať len na jedno.
- **Pozor, FCM práve mení adresovanie:** rozhrania s registračnými tokenmi (`getToken()`) sú zastarané na všetkých platformách a nahrádza ich Firebase Installation ID ([migrácia](https://firebase.google.com/docs/cloud-messaging/migrate/tokens-to-fids)). Začať rovno na FID. Plugin [`@capacitor-firebase/messaging`](https://github.com/capawesome-team/capacitor-firebase/tree/main/packages/messaging) má `register()` pre FID.
- **Vo WebView web push nepočítať**; C potrebuje natívny plugin.
- **Treba:** Firebase projekt, service account ako nový GitHub Secret, doplniť Google/Firebase do zásad súkromia. Dnešná `push_subscriptions` (`platform`, `endpoint`, voliteľné `p256dh`/`auth`) na to podľa schémy stačí.
- **iPhone PWA:** 16.4+, pridať na plochu, povoliť po ťuknutí. Toto je najväčší praktický dôvod ísť do App Store.

### 5. Pravidlá obchodov
- **Apple 4.2:** appka musí ponúkať viac než „a repackaged website“. Pravidlo 4.2.2 navyše menuje agregátory obsahu, čo sa nás môže týkať pri každej ceste, nielen pri C.
  - Vo fórach Apple sú zamietnuté Capacitor appky aj s natívnou polohou a zdieľaním ([812889](https://developer.apple.com/forums/thread/812889), [816069](https://developer.apple.com/forums/thread/816069)). Poznám ich len zo zhrnutia vyhľadávania; priradenie detailov ku konkrétnym vláknam je neoverené.
  - Opačná skúsenosť: [FreeCo](https://freeco.cc/en/blog/capacitor-app/) (2025-11-04, agentúra, predáva vývoj) prešla do oboch obchodov s Capacitorom, push a predplatným.
  - **Znížiť riziko:** appka pribalená v balíku (nie načítaná z URL), natívny push, offline, natívny kalendár a zdieľanie, haptika, prípadne widget „dnes v mojich podnikoch“; v poznámke pre kontrolu opísať osobné funkcie. Schválenie to nezaručí.
- **Apple 4.8 (Google prihlásenie):** ak je v appke Google, treba aj rovnocennú možnosť, ktorá okrem iného dovolí skryť e-mail. **Kód na e-mail to doslovne nespĺňa, výklad Apple je neistý.** Bezpečné možnosti: a) pridať Sign in with Apple, alebo b) **v iOS appke Google nezobraziť** – potom ostáva len vlastné prihlásenie a platí výnimka. Variant b je lacnejší; Supabase [automaticky spája identity s rovnakým e-mailom](https://supabase.com/docs/guides/auth/auth-identity-linking), takže používateľ z Google by sa mal dostať do účtu kódom (treba vyskúšať).
- **Apple 5.1.1(v):** zrušenie účtu v appke máme. Prehliadanie bez účtu tiež.
- **Apple 5.2.2:** obsah tretích strán treba mať dovolené použiť a na vyžiadanie to doložiť. Týka sa programov a obrázkov podnikov; **platí pre C, D aj E** a nie je doriešené.
- **Google Play:** nový osobný účet = uzavretý test s aspoň 12 ľuďmi nepretržite 14 dní. K zrušeniu účtu treba aj [webový odkaz](https://support.google.com/googleplay/android-developer/answer/13327111?hl=en). [Data safety](https://support.google.com/googleplay/android-developer/answer/10787469?hl=en) aj [App Privacy](https://developer.apple.com/app-store/app-privacy-details/) sú povinné.
- **Zverejní sa Matejovo meno:** [Play](https://support.google.com/googleplay/android-developer/answer/13628312?hl=en) ukazuje právne meno, krajinu a e-mail vývojára (pri zarábaní aj adresu); [Apple](https://developer.apple.com/programs/enroll/) meno ako predajcu.

### 6. Čo reálne posúva pointu
- **Áno:** spoľahlivejšie notifikácie na iPhone, nájdenie v obchode bez návodu „pridať na plochu“, widget s dnešnými akciami (neskôr).
- **Možno:** plynulejšia mapa v D/E. Že je dnes mapa problém, nemáme zmerané.
- **Nie:** poloha na pozadí. „Čo je okolo mňa“ stačí pri otvorenej appke.

### 7. Riziká a slepé uličky
- **Koreň domény:** TWA vyžaduje `/.well-known/assetlinks.json` [v koreni domény](https://developer.chrome.com/docs/android/trusted-web-activity/integration-guide); odkazy otvárané v appke pri C–E tiež súbory v `/.well-known/`. Naša appka je v `/eventapp/` a koreň `matejstolarik.github.io` dnes vracia 404. Riešenie: samostatné repo `matejstolarik.github.io` alebo vlastná doména. **Doménu treba zvoliť pred obchodmi**; neskoršia zmena pôvodu oddelí uložené dáta.
- **Google prihlásenie vo WebView je [zakázané](https://developers.google.com/identity/protocols/oauth2/native-app)** (`disallowed_useragent`): v C/D cez systémový prehliadač s návratom alebo natívne. Kód z e-mailu funguje bez toho.
- **Service worker v iOS obale nepredpokladať:** `events.json` a posledné dáta ukladať v appke.
- **MapLibre v RN:** [MIT](https://github.com/maplibre/maplibre-react-native), len Android a iOS (nie web), od v11 iba nová architektúra a RN ≥ 0.80, nejde v Expo Go. Naše HTML piny, žiara a kolízie sa musia urobiť nanovo.
- **Úložisko:** prihlásenie a dáta z PWA sa do appky neprenesú; po prihlásení ich vráti synchronizácia.
- **Preklady** nie sú prekážka; pribudnú len texty do obchodov.

### F: ďalšie možnosti

| Možnosť | Verdikt |
|---|---|
| **Expo s webom zo spoločného kódu** (React Native for Web) | Jediný vážny kandidát, variant D. [Podporované](https://docs.expo.dev/workflow/web/), jedno UI pre tri platformy. Prepísal by sa však aj fungujúci web a mapa by mala aj tak dve implementácie. Zvážiť len pri veľkom redizajne. |
| **Expo + „use dom“** | [React DOM komponenty v Expo appke](https://docs.expo.dev/guides/dom-components/). Dobrý postupný prechod z C na D (napr. mapa ostane webová), no 4.2 riziko pri veľkom podiele webu ostáva. |
| Flutter | Nie: Dart, nulové využitie React kódu; web neodporúčajú na textový obsah ([FAQ](https://docs.flutter.dev/platform-integration/web/faq)). |
| Kotlin / Compose Multiplatform | Nie: [Android a iOS stabilné, web Beta](https://kotlinlang.org/docs/multiplatform/supported-platforms.html), prepis všetkého do Kotlinu. |
| Ionic Framework | Nie: len UI komponenty nad Capacitorom, vlastný dizajn už máme. |
| NativeScript | Nie: prepis UI ako D, menší ekosystém (môj úsudok, neoverené). |
| Tauri 2 mobile | Nie: tiež WebView ako C, navyše Rust; [oficiálny plugin](https://v2.tauri.app/plugin/notification/) opisuje notifikácie z appky, vzdialený push som v ňom nenašiel. |
| Lynx | Nie zatiaľ: [iOS, Android, web](https://lynxjs.org/), ale prepis UI a mapu by sme riešili sami (neoverené). |
| PWABuilder pre iOS | Nie: [repo archivované 11. 9. 2025](https://github.com/pwa-builder/pwabuilder-ios), projekt sa zostavuje na Macu; 4.2 riziko aspoň ako C. |
| Hotwire Native | Nie: stavané na webe zo servera, my máme statickú React appku. |

### Prípady z praxe

| Kto | Odkiaľ → kam | Prečo a výsledok | Zdroj |
|---|---|---|---|
| **Partiful** (akcie, malý tím) | web → Expo, web ostal | Chceli appku bez veľkého tímu; do App Store za 6 mesiacov. Zdieľané odkazy ľudí bez appky otvárajú web. | [Expo](https://expo.dev/customers/partiful) – **marketing**, dátum neuvedený |
| **Indico check-in, CERN** (akcie, malý tím) | Cordova appka → PWA | Stará appka sa ťažko udržiavala; RN zvážili a zamietli kvôli jednej báze a bez obchodov. Najviac trápil Safari/Apple. | [prednáška](https://indico.cern.ch/event/1503347/contributions/6466312/attachments/3061219/5413272/PWA_Talk.pdf), 2025-05 |
| **Rosebud** (malý tím) | React PWA → Expo | Natívna appka bola najčastejšia žiadosť. Beta za 2 mesiace, vydanie za 5. Capacitor zvážili. D7 retencia 40 %, takmer 2× web. | [článok CEO na blogu Expo](https://expo.dev/blog/how-rosebud-decided-to-go-native-with-expo), 2024 – **nie nezávislý** |
| **Chavah Messianic Radio** (1 človek) | PWA → 3 obchody (iOS cez Cordova) | Mesiac práce a pár sto dolárov. Najhoršie bolo overenie u Apple; aspoň týždeň na úpravách pre iOS. | [freeCodeCamp](https://www.freecodecamp.org/news/i-built-a-pwa-and-published-it-in-3-app-stores-heres-what-i-learned-7cb3f56daf9b/), 2018-04-26 |
| **Found** (fintech) | Cordova → Capacitor, web UI ostalo | Lepší natívny obal bez prepisu UI, prechod bez výpadku. Automatický migračný nástroj zlyhal, začali načisto. | [blog](https://found.com/engineering/migrating-from-cordova-to-capacitor), 2025-06-02 |
| **Notion** | web v RN obale → web v natívnom obale | RN most brzdil, najmä lokálnu cache. Domovská obrazovka je natívna, editor ostal webový. | [komentár vývojára na HN](https://news.ycombinator.com/item?id=34203332), 2023-01-01 |
| **Airbnb** | natívne → čiastočne RN → natívne | RN bol len malá časť appky, udržiavali tri platformy namiesto dvoch. 63 % inžinierov by RN zvolilo znova. | [blog](https://medium.com/airbnb-engineering/sunsetting-react-native-1868ba28e30a), 2018-06-19 |
| **Discord** | iOS RN + Android natívne → RN aj na Androide | Dvaja ľudia robili iOS appku; Android zaostával za ostatnými, preto zjednotenie. | [blog](https://discord.com/blog/why-discord-is-sticking-with-react-native) 2018-07-26, [Android](https://discord.com/blog/android-react-native-framework-update) 2022-08-01 |
| **Shopify** | natívne → RN, časť obrazoviek WebView | Všetky appky prešli počas 5 rokov, parita platforiem prestala byť problém. Natívnych vývojárov stále potrebujú. Menej dôležité obrazovky ostali vo WebView. | [5 rokov RN](https://shopify.engineering/five-years-of-react-native-at-shopify), [Mobile Bridge](https://shopify.engineering/mobilebridge-native-webviews) 2025-04-25 |
| **37signals** (Basecamp, HEY) | web + natívne obaly | Na dobré appky majú 9 natívnych vývojárov; malým B2B firmám autor odporúča PWA. | [DHH](https://world.hey.com/dhh/native-mobile-apps-are-optional-for-b2b-startups-in-2024-4c870d3e), 2023-12-17 (názor) |
| **Pinterest** | starý mobilný web → PWA popri natívnej | Prepis za 3 mesiace, čas v appke +40 %. | [prípadová štúdia](https://medium.com/dev-channel/a-pinterest-progressive-web-app-performance-case-study-3bd6ed2e6154), dátum neoverený |

**Poučenia pre nás**
1. **Eventové appky si web nechávajú.** Pozvánka alebo odkaz musí fungovať bez inštalácie (Partiful).
2. **Najdrahší je stav „niečo také, niečo onaké“** (Airbnb). Nerobiť pol appky v RN a pol inak bez cieľa.
3. **Prepis do RN trval malým tímom 5–6 mesiacov**, hoci React poznali. Code píše rýchlejšie, no kontrola, telefóny a obchody ostávajú.
4. **Web v dobrom obale je legitímny dlhodobý stav** (Notion, Found, Shopify). Natívne spraviť len to, čo je cítiť najviac.
5. **Pri obchodoch bolí administratíva**, nielen kód (Chavah).
6. V prípadoch som nenašiel malý tím, ktorý by odišiel z webu na dve samostatné natívne appky a chválil si údržbu.

### Odporúčanie a podmienky
- **C, ak** Matej chce oba obchody rovnakou cestou a prijme riziko Apple. Poradie: 1) doména, 2) FCM notifikácie na webe, 3) Capacitor Android + test 12 ľudí, 4) iOS cez TestFlight, 5) App Store. Apple 99 $ platiť až pri kroku 4.
- **D, ak** Apple zamietne C aj po odvolaní a doplnení natívnych funkcií, **alebo** je mapa v obale na bežnom Androide citeľne pomalá, **alebo** sa appka osvedčí a chystá sa veľký redizajn. Notifikácie, účty a `core/` sa prenesú.
- **B, ak** App Store nie je cieľ v najbližšom roku. Najlacnejší Play, ale pri neskoršom C sa obal vymení.
- **A, ak** ide zatiaľ len o Mateja a kamarátov.
- **E neodporúčam.**

### Čo musí rozhodnúť Matej
1. C, a tým nahradiť rozhodnutie z 2026-10-29 („nie zabalená PWA“)?
2. App Store teraz, alebo najprv len Play?
3. 99 $ ročne Apple a 25 $ Google: áno/nie?
4. Má iPhone na testovanie? Vie si občas požičať Mac?
5. Firebase projekt a nový secret pre FCM: áno/nie?
6. Vlastná doména, alebo repo `matejstolarik.github.io`?
7. iOS appka bez Google prihlásenia, alebo pridať Sign in with Apple?
8. Nájde 12 ľudí s Androidom na 14 dní?
9. Prekáža mu zverejnené právne meno v obchodoch?

### Neoverené
- Či Apple schváli práve našu appku a či uzná kód z e-mailu ako rovnocennú možnosť podľa 4.8.
- Obsah vlákien na fóre Apple (stránka sa cez `curl` nenačítala, len výsledky vyhľadávania).
- Notifikácie v TWA na Androide 13+: Bubblewrap má voľbu `enableNotifications`, správanie som neskúšal.
- Výkon našej mapy v Android WebView a WKWebView; service worker v iOS obale; FID na všetkých troch platformách v praxi.
- Dátum, kedy FCM prestane prijímať staré tokeny (v podkladoch som ho nenašiel).
- Podmienky podnikov na použitie programov a obrázkov (Apple 5.2.2).
- Cena domény, ceny s DPH, dĺžka schvaľovania v obchodoch v roku 2026.
- Bezplatný limit OTA od Codemagic platí podľa cenníka; podmienky pre osobný účet som neoveroval.

**Pipeline a deploy:** nespúšťané, dáta ani appka sa nemenili.
