// One-shot CLI:  node shot.mjs out=/abs/out.png [path='/?aqi=55'] [lang=en] [scale=1] [scroll=0|end|600] [framed=1] [onboard=1] [wait=3000] [reduced=1]
import { openApp, snap, scrollTo } from './lib.mjs';
const a = Object.fromEntries(
  process.argv.slice(2).map((x) => {
    const i = x.indexOf('=');
    return [x.slice(0, i), x.slice(i + 1)];
  }),
);
if (!a.out) throw new Error('out= required');
const app = await openApp({
  path: a.path || '/',
  lang: a.lang || 'en',
  scale: Number(a.scale || 1),
  framed: a.framed === '1',
  onboarded: a.onboard !== '1',
  wait: Number(a.wait || 3000),
  reduced: a.reduced === '1',
});
if (a.scroll)
  await scrollTo(app.page, a.scroll === 'end' ? 'end' : Number(a.scroll));
await snap(app.page, a.out);
if (app.errors.length) console.log('PAGE ERRORS:\n' + app.errors.join('\n'));
console.log('saved ' + a.out);
await app.close();
