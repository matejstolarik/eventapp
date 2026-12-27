# 117: Capacitor – Android appka pre Google Play (pripravená aj na iOS)

## Zadanie

Zadal: hlavný chat (Matej), 2026-12-27 17:30. Podklad: report 111 (Capacitor), rozhodnutia 2026-12-26 10:50 a 2026-12-27 17:25–17:30 (Matej potvrdil názov balíka, pribalenú appku, zostavenie v GitHub Actions s novým secretom).

**Cieľ:** podpísaný balík (AAB) pre Google Play z dnešnej appky, ktorý Matej nahrá do interného/uzavretého testu, a debug APK na rýchle vyskúšanie v jeho telefóne. **Neskôr príde iOS (App Store, február 2027)** – všetko rob tak, aby sa iOS dal pridať bez prerábania (pozri časť 8). PWA na `app.fuzzer.cz` ostáva a musí fungovať ako doteraz.

**Mení:** appku (`web/`), nový priečinok platformy Android, nový workflow, `app.fuzzer.cz/.well-known/`. Pipeline **nespúšťaj**. Dátové úlohy neprebiehajú.

**Pracovný režim:** úloha beží v pozadí. **Na začiatku** sa Mateja opýtaj na všetko, čo potrebuješ (napr. súhlas s `gh secret set`), potom pracuj bez otázok; zastav sa len pri „Stop a opýtaj sa“. Ručné kroky Mateja (Google Cloud, Play Console) daj do reportu ako návod krok za krokom, nečakaj na ne – časti, ktoré od nich závisia, priprav a označ v reporte.

**Čítaj:** report `docs/tasks/111-native-app-research.md` (časť Capacitor), `docs/decisions.md` (grep: Capacitor, FCM, Sign in with Apple, 114, GIS), `docs/design.md` 1 a 7d.14 (úvodná obrazovka), `web/src/core/googleButton.ts`, `web/src/core/account.ts`, `web/vite.config.ts`, `web/src/map/useUserLocation.ts`.

## Pevne dané (rozhodol Matej)
- **ID appky / názov balíka: `cz.fuzzer.app`** – rovnaké neskôr pre iOS (bundle ID). Nemeniteľné po prvom nahratí.
- **Názov appky:** „Fuzzer“.
- **Appka pribalená v balíku** (zostavený `web/dist`), nie vzdialená URL v okne. Dáta a obrázky sa ďalej sťahujú z `https://app.fuzzer.cz/` (`events.json`, `/img/…`, CORS `*` overené v 111), takže denné dáta nepotrebujú novú verziu v obchode.
- **Zostavenie v GitHub Actions**, nie lokálne v Android Studiu. Podpisový kľúč na nahrávanie (upload key) len v GitHub Secrets; **podpis appky drží Google (Play App Signing)**.

## 1. Capacitor
- Aktuálna stabilná verzia Capacitoru (over na capacitorjs.com, zapíš verziu). Konfigurácia (`capacitor.config.ts`) spoločná pre obe platformy; pridaj len platformu `android`.
- V natívnej appke **vypni service worker** (PWA ho ďalej má); cesty k dátam a obrázkom musia smerovať na `https://app.fuzzer.cz/`, nie na lokálny pôvod. Jedno miesto v kóde, ktoré rozhodne „web vs natívne“ (`Capacitor.isNativePlatform()`), žiadne rozhadzovanie podmienok.
- Úvodná obrazovka (splash) a ikona podľa 7d.14: ružové `#FF4D8D`, čierny znak `fuzzer-mark-black.svg`; adaptívna ikona Androidu zo `icon-maskable-512.png` / `fuzzer-icon.svg`. Farba lišty stavu a navigácie podľa `theme_color` (`#111118`), obsah pod výrezmi a lištami (safe areas) ako na iPhone z plochy.
- **Systémové tlačidlo späť** na Androide = späť v histórii appky (zatvoriť panel, potom stránka späť, na koreni appku minimalizovať, nie zatvoriť stav).
- **Odkazy von** (zdroj akcie, Instagram, RA, mapy, Podmienky ak vedú mimo appky) otvárať v systémovom prehliadači / Custom Tabs, nie v okne appky.
- **Poloha:** natívny plugin Geolocation s textom žiadosti o povolenie (cs/sk/en podľa jazyka systému, krátko: na čo – mapa a zoradenie podľa vzdialenosti). Len približná + presná poloha pri používaní, nie na pozadí.
- **Cieľová verzia Androidu (targetSdk)** podľa aktuálnej požiadavky Google Play (over na support.google.com / developer.android.com, zapíš zdroj). `versionCode` = číslo zvyšované workflowom, `versionName` = verzia appky.

## 2. Prihlásenie v natívnej appke
- **E-mail s kódom** má fungovať bez zmeny (over).
- **Google:** tlačidlo GIS v natívnej appke nebeží. Použi natívny plugin, ktorý vráti **ID token** pre existujúci `signInWithIdToken` (s nonce ako v 114) a **podporuje Android aj iOS a zároveň Sign in with Apple** (iOS 4.8 – Apple príde vo februári; na Androide Apple nezobrazuj). Vyber udržiavaný plugin (posledné vydanie, kompatibilita s verziou Capacitoru), voľbu a dôvod zapíš do `decisions.md`. Tlačidlo vyzerá ako dnes (7d, 114).
- Ručné kroky pre Mateja v reporte: v Google Cloud vytvoriť **Android OAuth klienta** (`cz.fuzzer.app` + SHA-1 upload kľúča **aj** kľúča Play App Signing – ten Matej uvidí v Play Console po prvom nahratí), ak treba doplniť ID klienta do Supabase (Google provider → Client IDs). Žiadne `supabase config push`.
- iPhone z plochy (PWA) ostáva ako je (`HIDE_GOOGLE_ON_IOS_HOME_SCREEN`).

## 3. Odkazy `app.fuzzer.cz` otvárané v appke (App Links)
- Intent filter pre `https://app.fuzzer.cz/` (akcie, podniky, ostatné cesty appky) s `autoVerify`.
- `/.well-known/assetlinks.json` na `app.fuzzer.cz` (súbor v `web/public/.well-known/`, skontroluj, že ho Pages servíruje – priečinok s bodkou, `.nojekyll` ak treba). Odtlačok SHA-256 **kľúča Play App Signing** doplní Matej po prvom nahratí – priprav súbor s upload kľúčom a jasným miestom na doplnenie, návod do reportu.
- Pre iOS neskôr `apple-app-site-association` – teraz nepridávaj, len over, že tomu nič nebráni (rovnaký priečinok, správny Content-Type sa rieši pri iOS).

## 4. Podpisový kľúč a workflow
- Vygeneruj **upload kľúč** (keystore) lokálne mimo repa. Do repa ani do chatu nikdy. Na začiatku sa opýtaj Mateja na súhlas a potom ho ulož cez `gh secret set` (napr. `ANDROID_UPLOAD_KEYSTORE_B64`, `ANDROID_UPLOAD_KEYSTORE_PASSWORD`, `ANDROID_UPLOAD_KEY_ALIAS`, `ANDROID_UPLOAD_KEY_PASSWORD`). Do reportu návod, ako si Matej kľúč a heslá **zálohuje** (správca hesiel / offline), a čo robiť pri strate (žiadosť o reset upload kľúča v Play Console).
- Nový workflow `.github/workflows/android.yml`: ručné spustenie (`workflow_dispatch`), zostaví `web` (s kľúčmi Supabase ako `deploy-app.yml`), `cap sync android`, podpísaný **AAB** (release) + **debug APK**, oboje ako artefakt behu. Žiadne automatické nahrávanie do Play (služobný účet = ďalší secret, neskôr). Akcie v workflow pripnuté na commit SHA ako ostatné (pravidlo z 112/113, ak platí).
- Kľúče, heslá a tokeny sa nesmú objaviť v logoch.

## 5. Stránka na zrušenie účtu (požiadavka Google Play)
- Google Play chce **webovú adresu**, kde sa dá požiadať o zrušenie účtu aj bez appky. Pridaj do `landing/build.py` stránku **`fuzzer.cz/zruseni-uctu/`** (cs; sk `/sk/zrusenie-uctu/`, en `/en/delete-account/`) v štýle `/podminky/`: ako zrušiť účet v appke (Môj účet → Nastavenia → Zrušiť účet), že sa zmažú všetky údaje okamžite (podľa 106), a že bez appky stačí napísať z e-mailu účtu na `fuzzer.team@gmail.com`. Texty ber z `docs/legal/` a 7d, nevymýšľaj nové sľuby (napr. lehoty, ktoré nie sú v Zásadách). Odkaz v pätičke webu pri Podmienkach a Zásadách.
- Nasadenie webu: workflow v `matejstolarik/fuzzer-web` (Deploy, ručne) – spusti ho po pushi.

## 6. Overenie
- `npm test -q`, existujúce testy prechádzajú; PWA build a `deploy-app` bez zmeny správania (snímka `akcie-pwa.jpg` z Playwrightu na kontrolu, že sa nič nerozbilo).
- Beh `android.yml` úspešný, artefakty existujú, AAB je podpísaný upload kľúčom (`jarsigner -verify` alebo `apksigner`), `applicationId` = `cz.fuzzer.app`, targetSdk podľa časti 1.
- Ak sa dá, spusti debug APK v Android emulátore v GitHub Actions alebo lokálne a sprav snímky (JPEG 80, 390 × 844 alebo natívne rozlíšenie emulátora, do `docs/tasks/117/`): `splash.jpg`, `akcie.jpg`, `mapa.jpg`, `prihlasenie.jpg`. Ak emulátor nejde spoľahlivo po 2 pokusoch, napíš to a pokračuj.
- `fuzzer.cz/zruseni-uctu/` (a sk, en) vracia 200.

## 7. Report – čo urobí Matej (návod krok za krokom)
1. Stiahnuť debug APK z artefaktu a nainštalovať do telefónu (povoliť inštaláciu z neznámych zdrojov), **zoznam vecí na vyskúšanie** (prihlásenie e-mailom, Google, poloha, späť, odkaz z WhatsAppu na akciu, offline spustenie).
2. Play Console: založiť appku „Fuzzer“, zapnúť Play App Signing, nahrať AAB do **interného testovania**, skopírovať SHA-1 a SHA-256 kľúča Play App Signing → Google Cloud (Android klient) a `assetlinks.json` (Matej pošle hodnoty, Code ich doplní v ďalšom kroku – odtlačky nie sú tajné).
3. Čo ešte chýba do uzavretého testu s 12 ľuďmi (formuláre Play: Data safety, hodnotenie obsahu, cieľová skupina, Zásady, stránka zrušenia účtu, materiály obchodu) – len zoznam, vypĺňať sa bude s hlavným chatom.

## 8. Pripravenosť na iOS (Matej: „nech nemusíme veľa meniť zbytočne“)
- Všetky natívne pluginy vyber tak, aby podporovali **Android aj iOS** (poloha, prihlásenie Google + Apple, neskôr notifikácie FCM `@capacitor-firebase/messaging`, prehliadač, splash, status bar). Ak niečo existuje len pre Android, **stop a opýtaj sa**.
- Žiadny kód viazaný len na Android mimo priečinka platformy; rozdiely platforiem cez `Capacitor.getPlatform()` na jednom mieste.
- `capacitor.config.ts`, ikony a splash zo spoločných zdrojov (aby `cap add ios` + generovanie ikon stačilo).
- V reporte krátky zoznam „čo bude treba pre iOS“ (Mac + Xcode, Apple Developer 99 $/rok, Sign in with Apple, `apple-app-site-association`, App Store Connect), bez implementácie.

## Stop a opýtaj sa
- Ak by natívna appka potrebovala meniť dátový model, Supabase nastavenia mimo pridania ID klienta Google, alebo platenú službu.
- Ak plugin pre Google + Apple s ID tokenom pre `signInWithIdToken` neexistuje v udržiavanej podobe pre obe platformy.
- Ak by pribalená appka nemohla načítať `events.json` / obrázky z `app.fuzzer.cz`.

## Report
