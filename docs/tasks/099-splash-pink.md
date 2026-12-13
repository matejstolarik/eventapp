# 099: Úvodná obrazovka celá ružová

## Zadanie

Zadal: hlavný chat (Matej), 2026-12-13. **Len appka** (`web/`) – pipeline nespúšťaj, over `deploy-app`. Spustiť **až po dokončení 098** (nasadenia sa nesmú prekrývať – pozri 098).

**Rozhodnutie (Matej 2026-12-13 21:15):** pri otvorení appky z plochy (Android) je dnes úvodná obrazovka tmavá `#111118` a ružová je len štvorec okolo „zz“ v strede. Má byť **celá obrazovka ružová `#FF4D8D`** s čiernym „zz“ v strede (ako Tinder). Rieši otvorené rozhodnutie z 095 o `background_color`.

### Zmena
- `web/vite.config.ts`, manifest: `background_color: '#FF4D8D'`. Nič iné.
- `theme_color` ostáva `#111118` (horný pruh a appka bez zmeny).
- Pozadie appky po načítaní (`design.md`, `#111118`) sa nemení – ružová je len systémová úvodná obrazovka.
- Ak Android na úvodnej obrazovke berie ikonu, ktorej ružový štvorec sa nezlije s pozadím (viditeľný okraj, iný odtieň, zaoblené rohy), uveď to v reporte; ikony nemeň bez súhlasu Mateja.

### Overenie
- `deploy-app` prešiel; `manifest.webmanifest` na Pages má `background_color` `#FF4D8D` (príkaz do reportu).
- Poznámka pre Mateja do reportu: zmena sa na telefóne prejaví až po aktualizácii manifestu (Chrome ho obnovuje sám, môže trvať aj dni; rýchlo = odstrániť ikonu z plochy a pridať znova). iPhone úvodnú obrazovku z manifestu nemá – tam zmena nebude viditeľná.
- Zápis do `docs/decisions.md`.
