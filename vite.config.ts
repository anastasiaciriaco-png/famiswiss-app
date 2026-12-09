import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

// BASE_PATH is set by the GitHub Pages workflow to "/<repo>/"; locally the app runs at "/".
const base = process.env.BASE_PATH ?? '/';

export default defineConfig({
  base,
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/*.png', 'icons/*.svg', 'data/index.json', 'data/ch-base.json'],
      manifest: {
        name: 'famiswiss – Familienkarte der Schweiz',
        short_name: 'famiswiss',
        description: 'Ausflüge, Events und Hilfe für Familien in der ganzen Schweiz.',
        lang: 'de-CH',
        start_url: base,
        scope: base,
        display: 'standalone',
        background_color: '#ffffff',
        theme_color: '#DA291C',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        navigateFallback: `${base}index.html`,
        globPatterns: ['**/*.{js,css,html,svg,png}', '**/*latin-*.woff2', '**/*latin-wght*.woff2'],
        runtimeCaching: [
          {
            // Entry data per canton: show the last copy at once, refresh in the background.
            urlPattern: ({ url }) => url.pathname.includes('/data/'),
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'famiswiss-data', expiration: { maxEntries: 60 } },
          },
          {
            // swisstopo style, sprites, fonts and vector tiles (vectortiles.geo.admin.ch and vectortiles0-4): keep what was viewed for offline use.
            urlPattern: ({ url }) => /^vectortiles\d*\.geo\.admin\.ch$/.test(url.hostname),
            handler: 'CacheFirst',
            options: { cacheName: 'swisstopo-tiles', expiration: { maxEntries: 3000, maxAgeSeconds: 60 * 60 * 24 * 30 } },
          },
        ],
      },
    }),
  ],
  // MapLibre alone is about 1 MB; it is loaded lazily after the first paint.
  build: { chunkSizeWarningLimit: 1100 },
  test: { environment: 'node' },
});
