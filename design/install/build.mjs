// Builds the install screenshots in public/screenshots, the ones listed in vite.config.ts.
// Run: VAYU_URL=http://localhost:5173 node design/install/build.mjs
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { firstLine, openApp } from '../phone.mjs';

const out = join(
  dirname(fileURLToPath(import.meta.url)),
  '../../public/screenshots',
);

// A phone runs the app full screen (1170 x 2532). A desktop shows it in its own frame (1920 x 1200).
const narrow = {
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 3,
  isMobile: true,
  hasTouch: true,
};
const wide = {
  viewport: { width: 1280, height: 800 },
  deviceScaleFactor: 1.5,
};

const app = await openApp();
try {
  for (const [name, shot] of [
    ['today-narrow', { ...narrow, query: 'tab=today', steps: firstLine }],
    ['trends-narrow', { ...narrow, query: 'tab=trends' }],
    ['today-wide', { ...wide, query: 'tab=today', steps: firstLine }],
  ])
    await sharp(await app.capture(shot))
      .webp({ quality: 90 })
      .toFile(join(out, `${name}.webp`));
} finally {
  await app.close();
}
