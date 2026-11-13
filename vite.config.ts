import { defineConfig } from 'vite';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

const rootDir = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [
    // The React and Tailwind plugins are both required for Make, even if
    // Tailwind is not being actively used – do not remove them
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/vayu-icon.svg'],
      manifest: {
        name: 'Vāyu — Air & Routes for Bengaluru',
        short_name: 'Vāyu',
        description:
          'Modelled air quality and cleaner-route comparison for Bengaluru. Not medical advice.',
        theme_color: '#F6F3FA',
        background_color: '#F6F3FA',
        display: 'standalone',
        start_url: '/',
        shortcuts: [
          { name: 'Air summary', short_name: 'Summary', url: '/?tab=summary' },
          { name: 'Compare routes', short_name: 'Routes', url: '/?tab=routes' },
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
            src: '/icons/vayu-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        navigateFallback: '/index.html',
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
        // MapLibre's lazy vendor and worker bundles are intentionally fetched on
        // demand. They are large and versioned, while live tiles and provider
        // data remain network-only.
        globIgnores: [
          '**/assets/map-vendor-*.js',
          '**/assets/map-vendor-*.css',
          '**/assets/maplibre-gl-worker-*.js',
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
        manualChunks(id) {
          if (id.includes('maplibre-gl')) return 'map-vendor';
          if (id.includes('recharts') || id.includes('d3-'))
            return 'chart-vendor';
          if (id.includes('motion')) return 'motion-vendor';
          if (id.includes('node_modules')) return 'vendor';
          return undefined;
        },
      },
    },
  },

  // File types to support raw imports. Never add .css, .tsx, or .ts files to this.
  assetsInclude: ['**/*.svg', '**/*.csv'],
});
