// Opens the running app in a headless browser with live data. Shared by the cover, the README and the install screenshots.
// Needs the dev server; set VAYU_URL when it is not on :5173.
import { chromium } from '@playwright/test';
import sharp from 'sharp';

const BASE = process.env.VAYU_URL || 'http://localhost:5173';
const SITE = 'https://vayu.soumik.design';
const SCALE = 3;
/** Where the phone sits in a 1280 x 1000 window. */
export const PHONE = { left: 432, top: 62, width: 417, height: 876 };

/** The usual wait before a shot: long enough for the data and the entrance to finish. */
const settle = (page) => page.waitForTimeout(6000);

/** Today tells the day in turns. Wait for the first line, give it time to fade in, and shoot before the next one. */
export async function firstLine(page) {
  await page.waitForLoadState('networkidle');
  const line = page.locator('[data-story="0"]');
  do {
    await line.waitFor({ timeout: 90000 });
    await page.waitForTimeout(3000);
  } while (!(await line.count()));
}

export async function openApp() {
  const browser = await chromium.launch({ args: ['--mute-audio'] });

  /**
   * The whole window as a PNG. `steps(page)` is what happens before the shot, `scroll` is in CSS px,
   * `storage` is written before the app starts. Anything else goes to the browser context.
   */
  const capture = async ({
    query = '',
    scroll = 0,
    storage = {},
    steps = settle,
    ...options
  } = {}) => {
    const context = await browser.newContext({
      viewport: { width: 1280, height: 1000 },
      deviceScaleFactor: SCALE,
      locale: 'en-IN',
      timezoneId: 'Asia/Kolkata',
      serviceWorkers: 'block',
      ...options,
    });
    await context.addInitScript(
      (entries) => entries.forEach(([k, v]) => localStorage.setItem(k, v)),
      Object.entries({ 'vayu.onboarded': '1', ...storage }),
    );
    // The dev server's note-taking toolbar stays out of the pictures.
    await context.route('**/agentation.js*', (route) =>
      route.fulfill({
        contentType: 'text/javascript',
        body: 'export const Agentation = () => null;',
      }),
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
    await steps(page);
    if (scroll) {
      await page.mouse.move(640, 700);
      await page.mouse.wheel(0, scroll);
      await page.waitForTimeout(2500);
    }
    const window = await page.screenshot();
    await context.close();
    return window;
  };

  /** One phone as a PNG with clear corners. Takes what `capture` takes. */
  const shoot = async (shot) => {
    const window = await capture(shot);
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

  return { capture, shoot, close: () => browser.close() };
}
