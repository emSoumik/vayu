// Opens the running app in its own desktop iPhone frame and returns cut-out phones. Shared by the cover and the README.
// Needs the dev server; set VAYU_URL when it is not on :5173.
import { chromium } from '@playwright/test';
import sharp from 'sharp';

const BASE = process.env.VAYU_URL || 'http://localhost:5173';
const SITE = 'https://vayu.soumik.design';
const SCALE = 3;
/** Where the phone sits in a 1280 x 1000 window. */
export const PHONE = { left: 432, top: 62, width: 417, height: 876 };

export async function openApp() {
  const browser = await chromium.launch();

  /** One phone as a PNG with clear corners. `scroll` is in CSS px, `storage` is written before the app starts. */
  const shoot = async ({ query = '', scroll = 0, storage = {} } = {}) => {
    const context = await browser.newContext({
      viewport: { width: 1280, height: 1000 },
      deviceScaleFactor: SCALE,
      locale: 'en-IN',
      timezoneId: 'Asia/Kolkata',
      serviceWorkers: 'block',
    });
    await context.addInitScript(
      (entries) => entries.forEach(([k, v]) => localStorage.setItem(k, v)),
      Object.entries({ 'vayu.onboarded': '1', ...storage }),
    );
    // Live data from production, so the pictures never depend on local API keys.
    await context.route('**/api/**', async (route) => {
      const { pathname, search } = new URL(route.request().url());
      const headers = {
        ...route.request().headers(),
        origin: SITE,
        referer: `${SITE}/`,
      };
      delete headers.host;
      await route
        .fetch({ url: SITE + pathname + search, headers, timeout: 40000 })
        .then((response) => route.fulfill({ response }))
        .catch(() => route.abort());
    });
    const page = await context.newPage();
    await page.goto(`${BASE}/?${query}`);
    await page.waitForTimeout(6000);
    if (scroll) {
      await page.mouse.move(640, 700);
      await page.mouse.wheel(0, scroll);
      await page.waitForTimeout(2500);
    }
    const window = await page.screenshot();
    await context.close();

    const [w, h] = [PHONE.width * SCALE, PHONE.height * SCALE];
    const mask = Buffer.from(
      `<svg width="${w}" height="${h}"><rect width="${w}" height="${h}" rx="${w * 0.156}"/></svg>`,
    );
    return sharp(window)
      .extract({
        left: PHONE.left * SCALE,
        top: PHONE.top * SCALE,
        width: w,
        height: h,
      })
      .ensureAlpha()
      .composite([{ input: mask, blend: 'dest-in' }])
      .png()
      .toBuffer();
  };

  return { shoot, close: () => browser.close() };
}
