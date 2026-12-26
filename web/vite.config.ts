/// <reference types="vitest" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// Task 095: build date in Prague local time (sv-SE gives YYYY-MM-DD), shown as the app version
const BUILD_DATE = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Prague' })

export default defineConfig({
  base: '/',
  define: { __BUILD_DATE__: JSON.stringify(BUILD_DATE) },
  // Task 075: the app imports data/genre_hierarchy.json from the repo root
  // Task 105: the Google logo in the bundle, so the login buttons are complete offline too
  build: { assetsInlineLimit: file => file.endsWith('google-g.png') || undefined },
  server: { fs: { allow: ['..'] } },
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['icons/*.svg', 'icons/*.png', 'icons/*.ico'],
      manifest: {
        name: 'Fuzzer',
        short_name: 'Fuzzer',
        description: 'Akcie v obľúbených podnikoch v Prahe',
        theme_color: '#111118',
        background_color: '#FF4D8D',
        display: 'standalone',
        orientation: 'portrait',
        id: '/', // task 114: fixed identity, so start_url may change later
        start_url: '/',
        scope: '/',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'icons/icon-maskable-192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
          { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          { src: 'icons/fuzzer-icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,woff2}'],
        runtimeCaching: [
          {
            urlPattern: /events\.json$/,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'events-data',
              networkTimeoutSeconds: 8,
              cacheableResponse: { statuses: [0, 200] },
              expiration: { maxAgeSeconds: 60 * 60 * 24 * 7 }
            }
          },
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com/,
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'google-fonts-stylesheets' }
          },
          {
            urlPattern: /^https:\/\/fonts\.gstatic\.com/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-webfonts',
              expiration: { maxAgeSeconds: 60 * 60 * 24 * 365 }
            }
          },
          {
            urlPattern: /^https:\/\/tiles\.openfreemap\.org/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'map-tiles',
              expiration: { maxEntries: 500, maxAgeSeconds: 60 * 60 * 24 * 7 }
            }
          }
        ]
      }
    })
  ],
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts']
  }
})
