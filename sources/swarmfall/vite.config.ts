import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// VITE_SINGLE=1 builds a single self-contained file without a service worker.
const single = !!process.env.VITE_SINGLE;
const forge = !!process.env.VITE_FORGE;

export default defineConfig({
  base: './',
  build: forge ? { outDir: 'dist-forge', assetsInlineLimit: 0 } : single ? { assetsInlineLimit: 100_000_000, cssCodeSplit: false, outDir: 'dist-single' } : {},
  plugins: single || forge ? [] : [
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/*.png'],
      manifest: {
        name: 'Swarmfall', short_name: 'Swarmfall',
        description: 'Survive the drone swarm in your real town.',
        theme_color: '#0b0f1a', background_color: '#0b0f1a', display: 'fullscreen', orientation: 'any',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        maximumFileSizeToCacheInBytes: 6_000_000,
        globPatterns: ['**/*.{js,css,html,png}'],
        runtimeCaching: [
          { urlPattern: /\/api\/interpreter/, handler: 'NetworkFirst', options: { cacheName: 'osm', expiration: { maxEntries: 20 } } },
          { urlPattern: /nominatim\.openstreetmap\.org/, handler: 'NetworkFirst', options: { cacheName: 'geocode', expiration: { maxEntries: 50 } } },
          { urlPattern: /fonts\.(googleapis|gstatic)\.com/, handler: 'CacheFirst', options: { cacheName: 'fonts' } },
        ],
      },
    }),
  ],
});
