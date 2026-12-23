// Vayu app icon. One render, every size. Run: node design/icon/build.mjs
//
// render.mjs paints the icon; this exports it at each size (about a minute).
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { render } from './render.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const pub = join(here, '../../public');

const paint = (size, samples, options) =>
  sharp(render(size, samples, options), {
    raw: { width: size, height: size, channels: 3 },
  })
    .png()
    .toBuffer();

// Apple's continuous corner, for places that do not mask the icon themselves.
const TILE = (() => {
  const r = 1024 * 0.2237;
  const corner = [
    ['L', 1.5287, 0],
    ['C', 1.0885, 0, 0.8684, 0, 0.6315, 0.0749],
    ['C', 0.3728, 0.1567, 0.1567, 0.3728, 0.0749, 0.6315],
    ['C', 0, 0.8684, 0, 1.0885, 0, 1.5287],
  ];
  const turn = [
    (a, b) => [1024 - a, b],
    (a, b) => [1024 - b, 1024 - a],
    (a, b) => [a, 1024 - b],
    (a, b) => [b, a],
  ];
  const n = (v) => +v.toFixed(2);
  const path = turn.flatMap((t) =>
    corner.map(([cmd, ...v]) => {
      const pts = [];
      for (let i = 0; i < v.length; i += 2)
        pts.push(
          t(v[i] * r, v[i + 1] * r)
            .map(n)
            .join(' '),
        );
      return cmd + pts.join(' ');
    }),
  );
  return `M${path[0].slice(1)}${path.slice(1).join('')}Z`;
})();

const full = await paint(1024, 2, { radius: 410 });
const safe = await paint(1024, 2, { radius: 370 }); // inside Android's safe zone
const small = await paint(144, 3, { radius: 480, weight: 16, halo: false }); // 16-48 px

const square = (src, size) =>
  sharp(src)
    .resize(size, size, { kernel: 'lanczos3' })
    .png({ compressionLevel: 9 })
    .toBuffer();
const rounded = async (src, size) => {
  const mask = await sharp(
    Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="${size}" height="${size}"><path d="${TILE}"/></svg>`,
    ),
  )
    .png()
    .toBuffer();
  return sharp(await square(src, size))
    .ensureAlpha()
    .composite([{ input: mask, blend: 'dest-in' }])
    .png({ compressionLevel: 9 })
    .toBuffer();
};

// ICO container holding PNG images.
const ico = (images) => {
  const head = Buffer.alloc(6 + 16 * images.length);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(images.length, 4);
  let at = head.length;
  images.forEach(({ size, data }, i) => {
    const o = 6 + 16 * i;
    head.writeUInt8(size, o);
    head.writeUInt8(size, o + 1);
    head.writeUInt16LE(1, o + 4);
    head.writeUInt16LE(32, o + 6);
    head.writeUInt32LE(data.length, o + 8);
    head.writeUInt32LE(at, o + 12);
    at += data.length;
  });
  return Buffer.concat([head, ...images.map((i) => i.data)]);
};

const save = (path, data) => writeFileSync(path, data);
save(join(here, 'vayu-icon-1024.png'), await square(full, 1024));
// Square and opaque: iOS and Android cut the corners themselves.
save(join(pub, 'icons/vayu-apple-180.png'), await square(full, 180));
save(join(pub, 'icons/vayu-maskable-192.png'), await square(safe, 192));
save(join(pub, 'icons/vayu-maskable-512.png'), await square(safe, 512));
// Rounded: shown as is.
save(join(pub, 'icons/vayu-192.png'), await rounded(full, 192));
save(join(pub, 'icons/vayu-512.png'), await rounded(full, 512));
save(join(pub, 'icons/vayu-32.png'), await rounded(small, 32));
save(join(pub, 'icons/vayu-48.png'), await rounded(small, 48));
save(
  join(pub, 'favicon.ico'),
  ico(
    await Promise.all(
      [16, 32, 48].map(async (size) => ({
        size,
        data: await rounded(small, size),
      })),
    ),
  ),
);
