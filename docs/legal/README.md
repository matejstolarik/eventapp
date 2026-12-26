# Právne texty v appke

Podmienky (`terms.*.md`) a Zásady ochrany súkromia (`privacy.*.md`) v jazykoch appky (sk, cs, en). Appka ich zobrazuje ako vlastné stránky (úloha 105, odkazy z drobného textu pri prihlásení a z Môj účet).

- **Verzia:** `2026-12` – zapisuje sa do tabuľky `consents` (`kind` = `terms` / `privacy`, `version` = `2026-12`) pri prvom prihlásení. Pri každej obsahovej zmene: nová verzia (napr. `2027-03`), nový dátum v texte, záznam v `docs/decisions.md`.
- **Stav:** jednoduchá verzia na test s kamarátmi, napísaná hlavným chatom 2026-12-25 (nie právnik). Pred verejným spustením prejsť znova (`claude/legal.md`, `claude/legal-2.md`): adresa správcu, živnosť, podmienky obchodov, notifikácie, zálohy.
- `fuzzer.team@gmail.com` = e-mail appky (doplní hlavný chat podľa Mateja).
- Zdroj pravdy je slovenská verzia; české a anglické sú preklady.
- **Kde sa zobrazujú:** okrem appky aj na `https://fuzzer.cz/podminky/` a `/soukromi/` (aj `/sk/…`, `/en/…`), generuje `landing/build.py` (úloha 115). Po zmene textu spusti `gh workflow run deploy.yml -R matejstolarik/fuzzer-web`, inak sa zverejní do dňa.
