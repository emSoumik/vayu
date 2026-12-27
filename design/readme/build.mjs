// Builds the README pictures in docs/images from the running app.
// Run: VAYU_URL=http://localhost:5173 node design/readme/build.mjs
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { firstLine, openApp, PHONE } from '../phone.mjs';

const out = join(dirname(fileURLToPath(import.meta.url)), '../../docs/images');
const app = await openApp();

/** Phones side by side on a clear background, so they sit well on GitHub's light and dark pages. */
async function row(name, shots, { width, gap, crop = 1 }) {
  const w = Math.floor((width - gap * (shots.length - 1)) / shots.length);
  const h = Math.round((w * PHONE.height) / PHONE.width);
  const height = Math.round(h * crop);
  const phones = await Promise.all(shots.map((s) => app.shoot(s)));
  const layers = await Promise.all(
    phones.map(async (phone, i) => ({
      input: await sharp(await sharp(phone).resize(w, h).png().toBuffer())
        .extract({ left: 0, top: 0, width: w, height })
        .toBuffer(),
      left: i * (w + gap),
      top: 0,
    })),
  );
  await sharp({
    create: {
      width,
      height,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite(layers)
    .webp({ quality: 90 })
    .toFile(join(out, name));
}

/** Routes opens by asking where you're going: pick two saved places, then wait for the options and the map. */
async function trip(page) {
  await page.getByRole('button', { name: 'Choose a destination' }).click();
  await page.getByRole('option', { name: /^Home/ }).click();
  // Let the search card close first: a click that lands on it makes Playwright scroll the screen to get round it.
  await page.getByRole('dialog').waitFor({ state: 'detached' });
  await page.getByRole('button', { name: 'Start: Choose a start' }).click();
  await page.getByRole('option', { name: /^Work/ }).click();
  await page
    .getByRole('radio', { name: /\bmin\b/ })
    .first()
    .waitFor({ timeout: 60000 });
  await page.waitForTimeout(8000);
}

try {
  // ?aqi= is the dev switch that shows any air level.
  await row(
    'skies.webp',
    [32, 78, 165, 240, 340].map((aqi) => ({
      query: `tab=today&aqi=${aqi}`,
      steps: firstLine,
    })),
    { width: 2000, gap: 40, crop: 0.5 },
  );
  // The four tabs, in the order of the README's table.
  await row(
    'screens.webp',
    [
      { query: 'tab=today', steps: firstLine },
      { query: 'tab=routes', steps: trip },
      { query: 'tab=trends' },
      { query: 'tab=you' },
    ],
    { width: 2000, gap: 48 },
  );
} finally {
  await app.close();
}
