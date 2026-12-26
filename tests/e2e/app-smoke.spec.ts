import { expect, test, type Page } from '@playwright/test';

// Smoke tests for the phone app as it ships: onboarding, Today, the dock, Routes and You. They run against plain Vite (no /api
// functions) with the public air provider blocked, so they are offline-safe and deterministic: the app falls back to labelled demo
// readings and says so.

// MapLibre needs WebGL in headless Chromium; force the software renderer for reproducible desktop and Pixel runs.
test.use({
  launchOptions: {
    args: [
      '--enable-webgl',
      '--ignore-gpu-blocklist',
      '--use-angle=swiftshader',
    ],
  },
});

test.beforeEach(async ({ page }) => {
  await page.route('**/air-quality-api.open-meteo.com/**', (route) =>
    route.abort('failed'),
  );
});

const ONBOARDED = 'vayu.onboarded';

/** A clean device that has finished onboarding. */
async function openApp(page: Page, path = '/') {
  await page.addInitScript((key) => {
    if (!sessionStorage.getItem('e2e-seeded')) {
      localStorage.clear();
      localStorage.setItem(key, '1');
      sessionStorage.setItem('e2e-seeded', '1');
    }
  }, ONBOARDED);
  await page.goto(path);
}

const dock = (page: Page) =>
  page.getByRole('navigation', { name: 'Main navigation' });

test('a first visit opens onboarding', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.goto('/');
  await expect(
    page.getByRole('heading', { level: 1, name: /Know your air/ }),
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Use my location' }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Skip setup' }).click();
  await expect(dock(page)).toBeVisible();
});

test('an approximate location is enough to start', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['geolocation']);
  await context.setGeolocation({
    latitude: 12.9166,
    longitude: 77.6101,
    accuracy: 5000,
  });
  await page.route('**/photon.komoot.io/**', (route) => route.abort('failed'));
  await page.goto('/');
  await page.getByRole('button', { name: 'Use my location' }).click();
  await expect(dock(page)).toBeVisible({ timeout: 10_000 });
  await expect(
    page.getByRole('button', { name: /^Change location: My location/ }),
  ).toBeVisible();
});

test('Today shows the air for the active place and labels demo data as demo', async ({
  page,
}) => {
  await openApp(page);
  await expect(
    page.getByRole('heading', { level: 1, name: 'Today' }),
  ).toBeAttached();
  await expect(
    page.getByRole('button', { name: /^Change location:/ }),
  ).toBeVisible();
  await expect(
    page.getByRole('img', { name: /^AQI \d+ of 500/ }),
  ).toBeVisible();
  // The live provider is blocked: the reading must not pass itself off as live.
  await expect(
    page.getByRole('button', { name: /^Demo\. Data freshness/ }),
  ).toBeVisible();
});

test('the dock switches tabs and keeps ?tab= in sync', async ({ page }) => {
  await openApp(page);
  // Only the current tab shows its name; the others are icons named for assistive tech.
  await expect(dock(page).getByRole('tab')).toHaveCount(4);
  for (const name of ['Today', 'Routes', 'Trends', 'You'])
    await expect(dock(page).getByRole('tab', { name })).toBeVisible();
  await expect(dock(page).getByRole('tab', { name: 'Today' })).toHaveAttribute(
    'aria-selected',
    'true',
  );

  await dock(page).getByRole('tab', { name: 'Trends' }).click();
  await expect(page).toHaveURL(/tab=trends/);
  await expect(dock(page).getByRole('tab', { name: 'Trends' })).toHaveAttribute(
    'aria-selected',
    'true',
  );

  await dock(page).getByRole('tab', { name: 'You' }).click();
  await expect(page).toHaveURL(/tab=you/);
  await expect(
    page.getByRole('heading', { level: 1, name: 'You' }),
  ).toBeVisible();
});

test('?tab=routes asks where you are going instead of inventing a trip', async ({
  page,
}) => {
  await openApp(page, '/?tab=routes');
  await expect(dock(page).getByRole('tab', { name: 'Routes' })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  await expect(page.getByRole('heading', { name: 'Where to?' })).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Start: Choose a start' }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Choose a destination' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
});

test('You remembers a changed setting after a reload', async ({ page }) => {
  await openApp(page, '/?tab=you');
  const units = page.getByRole('radiogroup', { name: 'Units' });
  await expect(units.getByRole('radio', { name: 'km' })).toBeChecked();
  await units.getByRole('radio', { name: 'mi' }).click();
  await expect(units.getByRole('radio', { name: 'mi' })).toBeChecked();

  await page.reload();
  await expect(
    page
      .getByRole('radiogroup', { name: 'Units' })
      .getByRole('radio', { name: 'mi' }),
  ).toBeChecked();
});
