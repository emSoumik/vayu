// Shared Playwright helpers for Vayu screenshots. Import from your own script:  import { openApp, snap, scrollTo } from '/private/tmp/claude-501/-Users-soumik-code-vayu/3bcb4dcd-9e43-4094-a21b-87070437b7cc/scratchpad/shot/lib.mjs'
import { chromium } from '/Users/soumik/code/vayu/node_modules/playwright-core/index.mjs';

export const BASE = process.env.VAYU_URL || 'http://localhost:5173';
const ONBOARD_KEYS = [
  'vayu.v3.onboarded.v2',
  'vayu.v3.onboarded.v3',
  'vayu.v3.onboarded.v4',
];

/** Open the app. lang: en|hi|kn. onboarded:false shows first-run. scale: multiply every Open-Meteo value (3 = ~3x dirtier air) to test red/purple bands.
 *  framed:true uses a 1280x1000 desktop viewport (phone bezel, what the owner sees). Default: 390x844 phone, DPR 2. */
export async function openApp({
  path = '/',
  lang = 'en',
  onboarded = true,
  scale = 1,
  framed = false,
  wait = 3000,
  reduced = false,
  geo = null,
} = {}) {
  const browser = await chromium.launch({
    executablePath:
      process.env.CHROME_PATH ||
      '/Users/soumik/Library/Caches/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-mac-arm64/chrome-headless-shell',
  });
  const ctx = await browser.newContext({
    viewport: framed
      ? { width: 1280, height: 1000 }
      : { width: 390, height: 844 },
    deviceScaleFactor: framed ? 1 : 2,
    isMobile: !framed,
    hasTouch: !framed,
    locale: lang === 'en' ? 'en-IN' : lang + '-IN',
    timezoneId: 'Asia/Kolkata',
    reducedMotion: reduced ? 'reduce' : 'no-preference',
    ...(geo
      ? {
          geolocation: { latitude: geo[0], longitude: geo[1] },
          permissions: ['geolocation'],
        }
      : {}),
  });
  await ctx.addInitScript(
    ([lang, onboarded, keys]) => {
      try {
        localStorage.setItem('vayu.language', lang);
        if (onboarded) keys.forEach((k) => localStorage.setItem(k, '1'));
      } catch {
        // Storage can be blocked: the app then starts un-onboarded, which is fine for a screenshot.
      }
    },
    [lang, onboarded, ONBOARD_KEYS],
  );
  if (scale !== 1) {
    await ctx.route('**/air-quality-api.open-meteo.com/**', async (route) => {
      const res = await route.fetch();
      const json = await res.json();
      const mul = (o) => {
        if (!o) return;
        for (const k of Object.keys(o)) {
          if (k === 'time' || k === 'interval') continue;
          if (Array.isArray(o[k]))
            o[k] = o[k].map((v) =>
              typeof v === 'number' ? Math.round(v * scale * 10) / 10 : v,
            );
          else if (typeof o[k] === 'number')
            o[k] = Math.round(o[k] * scale * 10) / 10;
        }
      };
      mul(json.current);
      mul(json.hourly);
      await route.fulfill({ response: res, json });
    });
  }
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => {
    if (
      m.type() === 'error' &&
      !/proxy|502|503|Failed to load resource/.test(m.text())
    )
      errors.push('console: ' + m.text());
  });
  await page.goto(BASE + path, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(wait);
  return { browser, ctx, page, errors, close: () => browser.close() };
}

/** Screenshot to a file (creates dirs). */
export async function snap(page, out) {
  const fs = await import('node:fs/promises');
  const p = await import('node:path');
  await fs.mkdir(p.dirname(out), { recursive: true });
  await page.screenshot({ path: out });
  return out;
}

/** Scroll the visible V3 tab scroller (Today etc.) to y px, or 'end'. */
export async function scrollTo(page, y) {
  await page.evaluate((y) => {
    const els = [...document.querySelectorAll('.v3-scroll')].filter(
      (e) =>
        e.offsetParent !== null && getComputedStyle(e).visibility !== 'hidden',
    );
    const el = els.find((e) => e.scrollHeight > e.clientHeight) || els[0];
    if (el) el.scrollTop = y === 'end' ? el.scrollHeight : y;
  }, y);
  await page.waitForTimeout(500);
}
