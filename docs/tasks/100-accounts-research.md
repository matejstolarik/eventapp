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
