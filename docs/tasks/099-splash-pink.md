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

## Report

**2026-12-13, commit `8c45b0f` (zmena + decisions), report v ďalšom commite.** Hotovo.

### Čo je hotové
- `web/vite.config.ts`, manifest: `background_color: '#FF4D8D'` (predtým `#111118`). `theme_color` ostáva `#111118`, nič iné sa nemenilo.
- Zápis do `docs/decisions.md` (riadok 2026-12-13, 099).
- Push až po skončení denného behu 49158992204 (098, success), aby sa nasadenia neprekrývali.

### Overenie
- Lokálny build (`npm run build`): `dist/manifest.webmanifest` má `"background_color":"#FF4D8D"`.
- `deploy-app` 49160474772: 1. pokus zlyhal v kroku „Deploy to GitHub Pages“ (`deployment_queued` → „Deployment failed, try again later“, chyba na strane Pages, build OK); rerun (attempt 2) **success**. V logu `Empty files deleted: 0` (kontrola z 098).
- Pages:
  ```
  curl -s "https://matejstolarik.github.io/eventapp/manifest.webmanifest?nc=$RANDOM" | grep -o '"background_color":"[^"]*"\|"theme_color":"[^"]*"'
  → "background_color":"#FF4D8D"  "theme_color":"#111118"
  ```
- Pipeline sa nespúšťal (len appka), dátové čísla sa neuvádzajú.

### Ikony (úvodná obrazovka Android)
- Kontrola pixelov (PIL): ružová v `icon-192/512.png` (`any`) aj `icon-maskable-*.png` je presne `#FF4D8D` (255, 77, 141). Ikony `any` majú priehľadné rohy (zaoblený štvorec) → na ružovom pozadí sa zlejú, okraj ani iný odtieň by nemal byť viditeľný. Ikony sa nemenili.

### Poznámka pre Mateja
- Na telefóne sa zmena prejaví až po aktualizácii manifestu: Chrome ho obnovuje sám, môže to trvať aj dni. Rýchlo = odstrániť ikonu z plochy a pridať znova.
- iPhone úvodnú obrazovku z manifestu nepoužíva – tam zmena viditeľná nebude.

### Otvorené
- Na skutočnom Android telefóne nebolo overené (screenshot úloha nežiadala).
