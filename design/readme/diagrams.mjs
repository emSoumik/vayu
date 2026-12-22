// Draws the README diagrams in docs/images, once for GitHub's light theme and once for dark.
// The app's own code places the sample points and works out the rating.
// Run: node design/readme/diagrams.mjs
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { sampleRouteEvenly } from '../../src/app/lib/routes/sampling.ts';
import { scoreRoutePollution } from '../../src/app/lib/routes/scoring.ts';

const out = join(dirname(fileURLToPath(import.meta.url)), '../../docs/images');
const W = 800;
const FONT = `-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif`;
const THEMES = {
  light: {
    ink: '#10162B',
    soft: '#5A6176',
    line: '#C9D3E4',
    panel: '#F3F6FB',
    road: '#DCE4F0',
    page: '#FFFFFF',
    accent: '#2F6FDB',
  },
  dark: {
    ink: '#F0F3FA',
    soft: '#A3ACC2',
    line: '#3A4560',
    panel: '#161D2C',
    road: '#2A3448',
    page: '#0D1117',
    accent: '#7DB5F0',
  },
};
/** The same PM2.5 steps as pm25Tone in the app. */
const tone = (v) =>
  v <= 30 ? '#3DB079' : v <= 60 ? '#E3B62F' : v <= 90 ? '#EE8A3C' : '#DC5050';

const text = (x, y, s, { size = 16, fill, weight = 400, anchor = 'start' }) =>
  `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}">${s}</text>`;
const svg = (height, label, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${height}" width="${W}" height="${height}" font-family="${FONT}" role="img" aria-label="${label}">${body}</svg>\n`;

// Example values, start to end. Stations cover the first half, the model the rest.
const OBSERVED = [46, 52, 64, 58, 41];
const MODELLED = [33, 29, null, 26, 24, null, 28];
const samples = [
  ...OBSERVED.map((pm25) => ({ observed: { pm25, measuredAt: '' } })),
  ...MODELLED.map((pm25) => ({
    modelled: pm25 === null ? null : { pm25, timestamp: '' },
  })),
];

function rating(t) {
  const road = Array.from({ length: 401 }, (_, i) => {
    const p = i / 400;
    return [
      40 + p * 720,
      118 + 34 * Math.sin(p * Math.PI * 2.6) - 16 * Math.sin(p * Math.PI * 5),
    ];
  });
  const points = sampleRouteEvenly(road);
  const score = scoreRoutePollution(
    samples.map((s, i) => ({ ...s, weight: points[i].weight })),
  );
  const covered = points.reduce(
    (sum, p, i) =>
      sum + (samples[i].observed || samples[i].modelled ? p.weight : 0),
    0,
  );
  const d = `M${road.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}`;
  let b = `<path d="${d}" fill="none" stroke="${t.road}" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>`;
  points.forEach(({ coordinate: [x, y] }, i) => {
    const { observed, modelled } = samples[i];
    const v = (observed ?? modelled)?.pm25;
    if (v === undefined) {
      b += `<circle cx="${x}" cy="${y}" r="10" fill="${t.page}" stroke="${t.soft}" stroke-width="2" stroke-dasharray="3 3.3"/>`;
      return;
    }
    b += observed
      ? `<circle cx="${x}" cy="${y}" r="12" fill="${tone(v)}"/>`
      : `<circle cx="${x}" cy="${y}" r="10" fill="${t.page}" stroke="${tone(v)}" stroke-width="4"/>`;
    b += text(x, y - 24, v, {
      size: 18,
      weight: 600,
      fill: t.ink,
      anchor: 'middle',
    });
  });
  const key = [
    [
      `<circle cx="48" cy="0" r="8" fill="${t.soft}"/>`,
      'Station reading',
      score.observedSampleCount,
    ],
    [
      `<circle cx="48" cy="0" r="6.5" fill="none" stroke="${t.soft}" stroke-width="3"/>`,
      'Model estimate',
      score.modelledSampleCount,
    ],
    [
      `<circle cx="48" cy="0" r="7" fill="none" stroke="${t.soft}" stroke-width="2" stroke-dasharray="2.4 3"/>`,
      'No data',
      score.unratedSampleCount,
    ],
  ];
  b += `<rect x="20" y="206" width="760" height="124" rx="20" fill="${t.panel}"/>`;
  key.forEach(([mark, label, n], i) => {
    const y = 240 + i * 29;
    b += `<g transform="translate(0 ${y})">${mark}</g>`;
    b += text(68, y + 6, label, { size: 17, fill: t.ink });
    b += text(222, y + 6, n, { size: 17, weight: 600, fill: t.ink });
  });
  b += `<path d="M272 228V308" stroke="${t.line}"/>`;
  b += text(304, 262, `${Math.round(covered * 100)}%`, {
    size: 30,
    weight: 600,
    fill: t.ink,
  });
  b += text(304, 292, 'has data, 60% needed', { size: 16, fill: t.soft });
  b += `<path d="M508 228V308" stroke="${t.line}"/>`;
  b += `<text x="540" y="262" font-size="30" font-weight="600" fill="${t.ink}">${score.pm25}<tspan font-size="17" font-weight="400" fill="${t.soft}" dx="6">µg/m³</tspan></text>`;
  b += text(540, 292, `Rated, ${score.confidence} confidence`, {
    size: 16,
    fill: t.soft,
  });
  return svg(
    344,
    `Twelve points along an example route average ${score.pm25} micrograms of PM2.5 per cubic metre`,
    b,
  );
}

function flow(t) {
  const box = (x, y, w, h) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="20" fill="${t.panel}"/>`;
  const link = (x1, y1, x2, y2, color = t.line) => {
    const mid = (x1 + x2) / 2;
    return `<path d="M${x1} ${y1}C${mid} ${y1} ${mid} ${y2} ${x2} ${y2}" fill="none" stroke="${color}" stroke-width="2"/><circle cx="${x2}" cy="${y2}" r="4" fill="${color}"/>`;
  };
  const sources = [
    ['Open-Meteo', 'Modelled air'],
    ['CPCB stations', 'Measured air'],
    ['OpenRouteService', 'Roads, with Valhalla'],
    ['Photon', 'Place search'],
  ];
  const rowY = (i) => 20 + i * 82;
  let b = box(20, 102, 206, 148);
  b += text(42, 138, 'Your phone', { size: 20, weight: 600, fill: t.ink });
  ['Saved places', 'Settings', 'Last good reading'].forEach((s, i) => {
    b += text(42, 170 + i * 26, s, { size: 17, fill: t.soft });
  });
  b += box(300, 184, 206, 148);
  b += text(322, 220, 'Cloudflare', { size: 20, weight: 600, fill: t.ink });
  ['API keys', 'Route rating', 'Short-lived cache'].forEach((s, i) => {
    b += text(322, 252 + i * 26, s, { size: 17, fill: t.soft });
  });
  sources.forEach(([name, what], i) => {
    b += box(580, rowY(i), 200, 66);
    b += text(600, rowY(i) + 29, name, {
      size: 17,
      weight: 600,
      fill: t.ink,
    });
    b += text(600, rowY(i) + 51, what, { size: 16, fill: t.soft });
  });
  b += link(226, 130, 580, rowY(0) + 24, t.accent);
  b += link(226, 210, 300, 258, t.accent);
  sources.forEach((_, i) => {
    b += link(506, 258, 580, rowY(i) + 42);
  });
  return svg(
    352,
    'The phone reads Open-Meteo directly and everything else through Cloudflare, which holds the API keys',
    b,
  );
}

for (const [name, theme] of Object.entries(THEMES)) {
  writeFileSync(join(out, `rating-${name}.svg`), rating(theme));
  writeFileSync(join(out, `flow-${name}.svg`), flow(theme));
}
