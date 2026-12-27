// Builds public/cover.png (1200 x 630) from live app captures.
// Run: VAYU_URL=http://localhost:5173 node design/cover/build.mjs
//
// Three upright phones on a clear sky. Today is centred on the canvas;
// Trends and the rest of Today stand behind it, evenly spaced, a step smaller and dimmer.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import sharp from 'sharp';
import { firstLine, openApp } from '../phone.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const pub = join(here, '../../public');
const [W, H] = [1200, 630];

const uri = (data) => `data:image/png;base64,${data.toString('base64')}`;

const app = await openApp();
const phone = async (name, shot) =>
  `<div class="phone ${name}"><img src="${uri(await app.shoot(shot))}"></div>`;
let phones;
try {
  phones = [
    await phone('side left', { query: 'tab=trends' }),
    // Further down Today: the cleanest hours and the day's chart. The scroll leaves no half line under the island.
    await phone('side right', {
      query: 'tab=today',
      steps: firstLine,
      scroll: 548,
    }),
    await phone('front', { query: 'tab=today', steps: firstLine }),
  ];
} finally {
  await app.close();
}

const html = `<!doctype html><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Geist:wght@500;600&display=block">
<style>
*{box-sizing:border-box;margin:0}
body{width:${W}px;height:${H}px;overflow:hidden;position:relative;font-family:Geist,sans-serif;color:#fff;background:linear-gradient(#0B55E8,#1C74F6 30%,#3F9BFF 58%,#7CC3FF 80%,#C4E8FF);-webkit-font-smoothing:antialiased}
header{position:absolute;inset:34px 0 auto;text-align:center}
.brand{display:inline-flex;align-items:center;gap:12px;font-size:28px;font-weight:600;letter-spacing:-.025em}
.brand img{width:48px;height:48px;filter:drop-shadow(0 4px 10px rgb(6 40 130/.4))}
h1{font-size:60px;line-height:1.1;font-weight:600;letter-spacing:-.045em;margin-top:12px}
.phone{position:absolute;overflow:hidden;border-radius:15.6%/7.45%}
.phone img{display:block;width:100%}
.front{width:352px;left:424px;top:186px;box-shadow:0 0 0 1px rgb(150 180 230/.35),0 10px 24px rgb(4 30 100/.35),0 30px 80px rgb(4 30 100/.55)}
.side{width:302px;top:246px;box-shadow:0 0 0 1px rgb(150 180 230/.25),0 24px 60px rgb(4 30 100/.4)}
.side::after{content:'';position:absolute;inset:0;background:rgb(24 84 190/.13)}
.left{left:104px}.right{right:104px}
</style>
<header><div class="brand"><img src="${uri(readFileSync(join(pub, 'icons/vayu-192.png')))}">Vayu</div>
<h1>Clear AQI readings. Hours ahead.</h1></header>
${phones.join('')}`;

const browser = await chromium.launch({ args: ['--mute-audio'] });
let shot;
try {
  const page = await browser.newPage({
    viewport: { width: W, height: H },
    deviceScaleFactor: 2,
  });
  await page.setContent(html, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  shot = await page.screenshot();
} finally {
  await browser.close();
}
await sharp(shot)
  .resize(W, H, { kernel: 'lanczos3' })
  .png({ compressionLevel: 9 })
  .toFile(join(pub, 'cover.png'));
