// Captures the live app inside its own desktop iPhone frame, for the cover.
// Needs the dev server: VAYU_URL=http://localhost:5173 node design/cover/capture.mjs
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const here = dirname(fileURLToPath(import.meta.url));
const base = process.env.VAYU_URL || 'http://localhost:5173';
const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: 1280, height: 1000 },
  deviceScaleFactor: 3,
  locale: 'en-IN',
  timezoneId: 'Asia/Kolkata',
  serviceWorkers: 'block',
});
await context.addInitScript(() => localStorage.setItem('vayu.onboarded', '1'));
// Live data from production, so the cover never depends on local API keys.
await context.route('**/api/**', async (route) => {
  const { pathname, search } = new URL(route.request().url());
  const site = 'https://vayu.soumik.design';
  const headers = {
    ...route.request().headers(),
    origin: site,
    referer: `${site}/`,
  };
  delete headers.host;
  await route
    .fetch({ url: site + pathname + search, headers, timeout: 40000 })
    .then((response) => route.fulfill({ response }))
    .catch(() => route.abort());
});
for (const tab of ['today', 'hours', 'trends']) {
  const page = await context.newPage();
  await page.goto(`${base}/?tab=${tab === 'hours' ? 'today' : tab}`);
  await page.waitForTimeout(6000);
  if (tab === 'hours') {
    // Further down Today: the cleanest hours and the day's chart.
    await page.mouse.move(640, 700);
    await page.mouse.wheel(0, 703);
    await page.waitForTimeout(2500);
  }
  await page.screenshot({ path: join(here, `screen-${tab}.png`) });
}
await browser.close();
