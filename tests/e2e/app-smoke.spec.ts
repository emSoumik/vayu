import { expect, test, type Page } from '@playwright/test';
import {
  deriveRouteMapData,
  routeCoordinateAtProgress,
} from '../../src/app/lib/map-data';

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

// The air provider is a public API; keep the suite offline-safe and deterministic.
test.beforeEach(async ({ page }) => {
  await page.route('**/air-quality-api.open-meteo.com/**', (route) =>
    route.abort('failed'),
  );
});

const CLEAN_ROUTE_GEOMETRY = [
  [77.6408, 12.9784],
  [77.6315, 12.9812],
  [77.6177, 12.9793],
  [77.6047, 12.9758],
  [77.5929, 12.9763],
] as const;

const CLEAN_SEGMENT_MAP_DATA = deriveRouteMapData({
  routeId: 'park-clean',
  geometry: CLEAN_ROUTE_GEOMETRY,
  generatedAt: '2026-08-13T05:12:00.000Z',
  expiresAt: '2099-08-13T05:27:00.000Z',
  uncertaintyLevel: 'high',
  samples: [
    [0, 14],
    [0.25, 20],
    [0.75, 32],
    [1, 46],
  ].map(([progress, pm25], index) => ({
    coordinate: routeCoordinateAtProgress(CLEAN_ROUTE_GEOMETRY, progress)!,
    progress,
    weight: 0.25,
    evidence: {
      selectedSource: 'observed',
      observed: {
        kind: 'observed',
        pm25,
        measuredAt: '2026-08-13T05:00:00.000Z',
        sourceIds: [`cpcb-${(index % 2) + 1}`],
      },
      modelled: null,
    },
  })),
});

const ROAD_ROUTE_FIXTURE = {
  routes: [
    {
      id: 'park-clean',
      name: 'Park-side streets',
      geometry: CLEAN_ROUTE_GEOMETRY,
      durationSeconds: 1740,
      distanceMeters: 6900,
      durationMinutes: 29,
      distanceKm: 6.9,
      pollution: {
        pm25: 18,
        sourceMix: 'observed',
        confidence: 'high',
        sampleCount: 4,
        observedSampleCount: 4,
        modelledSampleCount: 0,
        unratedSampleCount: 0,
        monitorCount: 2,
        timestamps: {
          observedAt: '2026-08-13T05:00:00.000Z',
          modelledAt: null,
        },
      },
      mapData: CLEAN_SEGMENT_MAP_DATA,
      flags: { cleanest: true, fastest: false, direct: false },
      visualRole: 'cleanest',
      attribution: 'openrouteservice · CPCB',
    },
    {
      id: 'mg-fast',
      name: 'MG Road direct',
      geometry: [
        [77.6408, 12.9784],
        [77.631, 12.9779],
        [77.6167, 12.9769],
        [77.604, 12.9764],
        [77.5929, 12.9763],
      ],
      durationSeconds: 1320,
      distanceMeters: 5800,
      durationMinutes: 22,
      distanceKm: 5.8,
      pollution: {
        pm25: 40,
        sourceMix: 'observed',
        confidence: 'medium',
        sampleCount: 6,
        observedSampleCount: 4,
        modelledSampleCount: 0,
        unratedSampleCount: 2,
        monitorCount: 1,
        timestamps: {
          observedAt: '2026-08-13T05:00:00.000Z',
          modelledAt: null,
        },
      },
      flags: { cleanest: false, fastest: true, direct: true },
      visualRole: 'fastest',
      attribution: 'openrouteservice · CPCB',
    },
    {
      id: 'neighbourhood-unrated',
      name: 'Neighbourhood streets',
      geometry: [
        [77.6408, 12.9784],
        [77.6384, 12.9706],
        [77.624, 12.9689],
        [77.607, 12.9726],
        [77.5929, 12.9763],
      ],
      durationSeconds: 1500,
      distanceMeters: 6200,
      durationMinutes: 25,
      distanceKm: 6.2,
      pollution: {
        pm25: null,
        sourceMix: 'unrated',
        confidence: 'unrated',
        sampleCount: 6,
        observedSampleCount: 0,
        modelledSampleCount: 0,
        unratedSampleCount: 6,
        monitorCount: 0,
        timestamps: { observedAt: null, modelledAt: null },
      },
      flags: { cleanest: false, fastest: false, direct: false },
      visualRole: 'unrated',
      attribution: 'openrouteservice',
    },
    {
      id: 'market-alternate',
      name: 'Market road alternate',
      geometry: [
        [77.6408, 12.9784],
        [77.637, 12.974],
        [77.619, 12.973],
        [77.603, 12.979],
        [77.5929, 12.9763],
      ],
      durationSeconds: 1620,
      distanceMeters: 6400,
      durationMinutes: 27,
      distanceKm: 6.4,
      pollution: {
        pm25: 28,
        sourceMix: 'modelled',
        confidence: 'low',
        sampleCount: 6,
        observedSampleCount: 0,
        modelledSampleCount: 5,
        unratedSampleCount: 1,
        monitorCount: 0,
        timestamps: {
          observedAt: null,
          modelledAt: '2026-08-13T05:10:00.000Z',
        },
      },
      flags: { cleanest: false, fastest: false, direct: false },
      visualRole: 'standard',
      attribution: 'openrouteservice · Open-Meteo',
    },
  ],
  fetchedAt: '2026-08-13T05:12:00.000Z',
  attribution:
    'openrouteservice routing; CPCB observed monitors; Open-Meteo modelled PM2.5',
};

const PARTIAL_ALTERNATIVE_FIXTURE = {
  ...ROAD_ROUTE_FIXTURE,
  routes: ROAD_ROUTE_FIXTURE.routes.slice(0, 2),
  alternatives: {
    requested: 3,
    returned: 2,
    warning: 'Provider returned 2 of 3 requested routes.',
  },
};

async function mockRoutes(page: Page, status: number, body: unknown) {
  await page.route('**/api/routes', async (route) => {
    if (route.request().method() !== 'POST') return route.fallback();
    await route.fulfill({
      status,
      contentType: 'application/json',
      body: JSON.stringify(body),
    });
  });
}

async function openFresh(page: Page, path = '/') {
  await page.goto(path);
  await page.evaluate(() => window.localStorage.clear());
  await page.goto(path);
}

test('opens on Summary with Summary, Routes and Trends tabs and switches between them', async ({
  page,
}) => {
  await openFresh(page);
  const tabs = page.getByRole('tablist', { name: 'Vayu' });
  await expect(tabs.getByRole('tab')).toHaveCount(3);
  await expect(tabs.getByRole('tab', { name: /^Summary/ })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  await expect(
    page.getByRole('heading', { level: 1, name: 'Summary' }),
  ).toBeVisible();

  await tabs.getByRole('tab', { name: /^Trends/ }).click();
  await expect(
    page.getByRole('heading', { level: 1, name: 'Trends' }),
  ).toBeVisible();

  // The tab is part of the URL, so a reload (or an installed-app shortcut) lands in the same place.
  await expect(page).toHaveURL(/tab=trends/);
  await page.reload();
  await expect(
    page.getByRole('heading', { level: 1, name: 'Trends' }),
  ).toBeVisible();
});

test('the Summary shortcut and the legacy ?tab=now both open Summary', async ({
  page,
}) => {
  for (const tab of ['summary', 'now']) {
    await page.goto(`/?tab=${tab}`);
    await expect(
      page.getByRole('heading', { level: 1, name: 'Summary' }),
    ).toBeVisible();
  }
});

test('Routes shows the not-configured state when the route service answers 503', async ({
  page,
}) => {
  await mockRoutes(page, 503, { error: 'Routing is not configured.' });
  await openFresh(page, '/?tab=routes');
  await expect(page.getByRole('tab', { name: /^Routes/ })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  await expect(
    page.getByText('Routing is not set up on this server'),
  ).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText('OPENROUTESERVICE_API_KEY')).toBeVisible();
});

test('Routes shows an unavailable state, not invented routes, when /api is absent (plain vite dev)', async ({
  page,
}) => {
  await openFresh(page, '/?tab=routes');
  await expect(
    page.getByText(
      /Routes could not be loaded|Routing is not set up on this server/,
    ),
  ).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText('Cleanest', { exact: false })).toHaveCount(0);
});

test('Routes ranks returned alternatives and never calls an unrated route clean', async ({
  page,
}) => {
  test.setTimeout(60_000);
  await mockRoutes(page, 200, ROAD_ROUTE_FIXTURE);
  await openFresh(page, '/?tab=routes');
  await expect(page.getByText('Park-side streets').first()).toBeVisible({
    timeout: 30_000,
  });
  const unrated = page
    .getByRole('radio', { name: /Neighbourhood streets/ })
    .first();
  await expect(unrated).toBeVisible();
  await expect(unrated).not.toContainText(/cleanest/i);
});

test('Profile adds a place and keeps it after a refresh', async ({ page }) => {
  await openFresh(page);
  await page.getByRole('button', { name: 'Open profile' }).click();
  const sheet = page.getByRole('dialog', { name: 'Profile' });
  await expect(sheet).toBeVisible();

  await sheet.getByRole('button', { name: 'Add a place' }).click();
  const form = sheet.getByRole('form', { name: 'Add a place' });
  await form.getByLabel(/^Name/).fill('Park');
  await form.getByRole('radio', { name: 'Lalbagh' }).click();
  await form.getByRole('button', { name: 'Add place' }).click();
  await expect(
    sheet.getByRole('button', { name: /^Park, Lalbagh/ }),
  ).toBeVisible();

  await page.keyboard.press('Escape');
  await expect(sheet).toBeHidden();

  await page.reload();
  await page.getByRole('button', { name: 'Open profile' }).click();
  await expect(
    page.getByRole('button', { name: /^Park, Lalbagh/ }),
  ).toBeVisible();
});

test('Profile switches the second language and remembers it', async ({
  page,
}) => {
  await openFresh(page);
  await page.getByRole('button', { name: 'Open profile' }).click();
  const sheet = page.getByRole('dialog', { name: 'Profile' });
  await sheet.getByRole('radio', { name: /Kannada/ }).click();
  await expect(sheet.getByRole('radio', { name: /Kannada/ })).toHaveAttribute(
    'aria-checked',
    'true',
  );
  await page.reload();
  await page.getByRole('button', { name: 'Open profile' }).click();
  await expect(page.getByRole('radio', { name: /Kannada/ })).toHaveAttribute(
    'aria-checked',
    'true',
  );
});

test('Profile clear local data asks for confirmation inside the sheet', async ({
  page,
}) => {
  await openFresh(page);
  await page.getByRole('button', { name: 'Open profile' }).click();
  const sheet = page.getByRole('dialog', { name: 'Profile' });
  await sheet.getByRole('radio', { name: /Kannada/ }).click();
  await sheet.getByText('Clear local data').click();
  await expect(sheet.getByRole('alertdialog')).toContainText(
    'Clear all local data?',
  );
  await sheet.getByRole('button', { name: 'Cancel' }).last().click();
  await expect(sheet.getByRole('alertdialog')).toHaveCount(0);
  await sheet.getByText('Clear local data').click();
  await sheet.getByRole('button', { name: 'Clear data' }).click();
  await page.waitForLoadState('load');
  // The app reloads with defaults: the Kannada choice is gone and Hindi is back.
  await expect
    .poll(() =>
      page.evaluate(() => window.localStorage.getItem('vayu.language')),
    )
    .toBe('hindi');
});

test('shows the offline banner without claiming live data', async ({
  page,
}) => {
  await openFresh(page);
  await expect(
    page.getByRole('heading', { level: 1, name: 'Summary' }),
  ).toBeVisible();
  await page.context().setOffline(true);
  await page.evaluate(() => window.dispatchEvent(new Event('offline')));
  try {
    await expect(page.getByText(/You’re offline/)).toBeVisible();
    await expect(page.getByText('LIVE', { exact: true })).toHaveCount(0);
  } finally {
    await page.context().setOffline(false);
    await page.evaluate(() => window.dispatchEvent(new Event('online')));
  }
});

test('#/watch opens the watch companion with Sample tags and a link back to the phone app', async ({
  page,
}) => {
  await openFresh(page, '/#/watch');
  await expect(
    page.getByRole('tablist', { name: 'Watch screens' }),
  ).toBeVisible();
  await expect(page.getByText('Sample', { exact: true }).first()).toBeVisible();
  await expect(
    page.getByText(/Modelled|Loading|Demo|Offline|Cached|No data/).first(),
  ).toBeVisible();

  await page.getByRole('radio', { name: 'Galaxy Watch' }).click();
  await expect(
    page.getByRole('radio', { name: 'Galaxy Watch' }),
  ).toHaveAttribute('aria-checked', 'true');

  await page.getByRole('link', { name: /phone app/i }).click();
  await expect(
    page.getByRole('heading', { level: 1, name: 'Summary' }),
  ).toBeVisible();
});
