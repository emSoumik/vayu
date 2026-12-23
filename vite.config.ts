import { defineConfig } from 'vite';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

const rootDir = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  // Dev: /api goes to the Pages Functions served by `wrangler pages dev` on :8788 (OpenRouteService key from .dev.vars).
  server: {
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8788',
        configure: (proxy) => {
          // Without the API server the app falls back to modelled data; say so once instead of a stack trace per request.
          let warned = false;
          proxy.on('error', (_err, _req, res) => {
            if (!warned) {
              warned = true;
              console.warn(
                '[vayu] /api proxy: nothing on :8788. Start it with "npm run dev" (runs wrangler + vite) or "npx wrangler pages dev --port 8788".',
              );
            }
            const r = res as import('node:http').ServerResponse;
            if (r.writeHead && !r.headersSent) {
              r.writeHead(503, { 'content-type': 'application/json' });
              r.end(
                JSON.stringify({ error: 'API server not running on :8788' }),
              );
            }
          });
        },
      },
    },
  },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      // Registered in src/pwa.ts, which also checks for a new version whenever the app comes back to the foreground.
      injectRegister: false,
      includeAssets: ['favicon.ico'],
      manifest: {
        name: 'Vayu · Clear AQI readings, hours ahead',
        short_name: 'Vayu',
        description:
          'See your AQI clearly, spot what is coming hours ahead, and compare walking or cycling routes by air quality. Honest source labels. Not medical advice.',
        theme_color: '#F3F5F9',
        background_color: '#F3F5F9',
        id: '/',
        scope: '/',
        display: 'standalone',
        display_override: ['standalone', 'minimal-ui'],
        lang: 'en-IN',
        categories: ['weather', 'health', 'lifestyle'],
        // Opening Vayu again (an icon, a shortcut, a link) brings back the open window instead of starting a second one.
        launch_handler: { client_mode: ['navigate-existing', 'auto'] },
        // Android shows these in its install sheet (narrow on phones, wide on desktop).
        screenshots: [
          {
            src: '/screenshots/today-narrow.webp',
            sizes: '1170x2532',
            type: 'image/webp',
            form_factor: 'narrow',
            label: 'Today: the air right now and the hours ahead',
          },
          {
            src: '/screenshots/trends-narrow.webp',
            sizes: '1170x2532',
            type: 'image/webp',
            form_factor: 'narrow',
            label: 'Trends: the next three days and the best time to go out',
          },
          {
            src: '/screenshots/today-wide.webp',
            sizes: '1920x1200',
            type: 'image/webp',
            form_factor: 'wide',
            label: 'Vayu on a desktop',
          },
        ],
        start_url: '/',
        shortcuts: [
          { name: 'Air right now', short_name: 'Today', url: '/?tab=today' },
          { name: 'Cleaner routes', short_name: 'Routes', url: '/?tab=routes' },
        ],
        icons: [
          {
            src: '/icons/vayu-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/icons/vayu-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/icons/vayu-maskable-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'maskable',
          },
          {
            src: '/icons/vayu-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        navigateFallback: '/index.html',
        // The app only lives at /. Every other address goes to the network.
        navigateFallbackAllowlist: [/^\/(?:index\.html)?(?:\?|$)/],
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
        // MapLibre's lazy vendor and worker bundles are intentionally fetched on
        // demand. They are large and versioned, while live tiles and provider
        // data remain network-only.
        globIgnores: [
          '**/assets/map-vendor-*.js',
          '**/assets/map-vendor-*.css',
          '**/assets/maplibre-gl-worker-*.js',
          '**/assets/Admin-*.js',
        ],
        runtimeCaching: [
          {
            urlPattern: ({ url }) =>
              url.origin === self.location.origin &&
              /^\/assets\/(map-vendor-|maplibre-gl-worker-)/.test(url.pathname),
            handler: 'CacheFirst',
            options: {
              cacheName: 'vayu-map-assets',
              expiration: {
                maxEntries: 4,
                maxAgeSeconds: 60 * 60 * 24 * 30,
              },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),
  ],
  resolve: {
    alias: {
      // Alias @ to the src directory
      '@': path.resolve(rootDir, './src'),
    },
  },
  build: {
    rollupOptions: {
      output: {
        // Only packages every screen needs get a named chunk. Anything else from node_modules stays with the lazy
        // chunk that imports it, so a Routes- or Trends-only dependency never lands in the first load.
        manualChunks(id) {
          if (!id.includes('/node_modules/')) return undefined;
          if (id.includes('/node_modules/maplibre-gl/')) return 'map-vendor';
          if (/\/node_modules\/(recharts|d3-[^/]+)\//.test(id))
            return 'chart-vendor';
          if (
            /\/node_modules\/(motion|motion-dom|motion-utils|framer-motion)\//.test(
              id,
            )
          )
            return 'motion-vendor';
          if (/\/node_modules\/(react|react-dom|scheduler)\//.test(id))
            return 'vendor';
          return undefined;
        },
      },
    },
  },

  // File types to support raw imports. Never add .css, .tsx, or .ts files to this.
  assetsInclude: ['**/*.svg', '**/*.csv'],
});
