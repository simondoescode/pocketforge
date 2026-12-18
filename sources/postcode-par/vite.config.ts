import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// VITE_SINGLE=1 builds a single self-contained file without a service worker.
// VITE_FORGE=1 is the PocketForge build (packed by scripts/forge-pack.mjs, which writes its own sw.js).
const single = !!process.env.VITE_SINGLE;
const forge = !!process.env.VITE_FORGE;

export default defineConfig({
  base: './',
  build: forge ? { outDir: 'dist-forge', assetsInlineLimit: 0, chunkSizeWarningLimit: 1200 } : single ? { assetsInlineLimit: 100_000_000, cssCodeSplit: false, outDir: 'dist-single' } : { chunkSizeWarningLimit: 1200 },
  plugins: single || forge ? [] : [
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/*.png'],
      manifest: {
        name: 'Postcode Par', short_name: 'Postcode Par',
        description: 'Golf on your own streets. Any UK postcode becomes a 9-hole model-village course.',
        theme_color: '#1d2b44', background_color: '#1d2b44', display: 'fullscreen', orientation: 'any',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        maximumFileSizeToCacheInBytes: 6_000_000,
        globPatterns: ['**/*.{js,css,html,png,woff2}'],
        runtimeCaching: [
          { urlPattern: /\/api\/interpreter/, handler: 'NetworkFirst', options: { cacheName: 'osm', expiration: { maxEntries: 20 } } },
          { urlPattern: /api\.postcodes\.io/, handler: 'NetworkFirst', options: { cacheName: 'geocode', expiration: { maxEntries: 50 } } },
          { urlPattern: /api\.open-meteo\.com/, handler: 'NetworkFirst', options: { cacheName: 'weather', expiration: { maxEntries: 20 } } },
        ],
      },
    }),
  ],
});
