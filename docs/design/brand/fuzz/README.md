# Fuzz – ikony a logo (2026-12-04)

Ikona: dve „z“ nad sebou spojené do blesku, čierne (#0B0A0F) na ružovej (#FF4D8D).
Nápis: „fuzz“, Syne ExtraBold (OFL), bez vibrácie, prevedený do kriviek.

| Súbor | Použitie |
|---|---|
| fuzz-icon.svg | zdroj, zaoblená ikona (purpose "any") |
| icon-192.png, icon-512.png | PWA manifest, purpose "any" |
| fuzz-icon-maskable.svg, icon-maskable-192.png, icon-maskable-512.png | PWA manifest, purpose "maskable" (plný štvorec, znak v bezpečnej zóne 58 %) |
| apple-touch-icon.png | iOS, 180 px, plný štvorec (iOS si zaobľuje sám) |
| favicon.svg, favicon.ico | prehliadač (ico obsahuje 16, 32, 48 px) |
| fuzz-logo-lockup-white.svg / -black.svg | ikona + nápis, na tmavé / svetlé pozadie |
| fuzz-mark-black.svg | samotný znak bez pozadia |

## manifest.json (výrez)
```json
"icons": [
  { "src": "/icon-192.png", "sizes": "192x192", "type": "image/png", "purpose": "any" },
  { "src": "/icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any" },
  { "src": "/icon-maskable-192.png", "sizes": "192x192", "type": "image/png", "purpose": "maskable" },
  { "src": "/icon-maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable" }
],
"theme_color": "#0B0A0F",
"background_color": "#0B0A0F"
```

## <head>
```html
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
```
