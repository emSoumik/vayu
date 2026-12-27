import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  outputDir: '../test-results',
  fullyParallel: true,
  use: {
    baseURL: 'http://127.0.0.1:4173',
    trace: 'on-first-retry',
    // The service worker would answer requests before page.route() can mock them.
    serviceWorkers: 'block',
  },
  // The production build, as it ships: no on-demand compiling of lazy tabs, and no /api functions (the app falls back to labelled
  // demo data, which the smoke tests rely on).
  retries: process.env.CI ? 1 : 0,
  webServer: {
    cwd: '..',
    command:
      'npx vite build --logLevel warn && npx vite preview --host 127.0.0.1 --port 4173 --strictPort',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: !process.env.CI,
    timeout: 180000,
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'mobile-chromium',
      use: { ...devices['Pixel 7'] },
    },
  ],
});
