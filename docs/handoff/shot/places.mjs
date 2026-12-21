import { openApp, snap } from './lib.mjs';
const out = process.argv[2];
const lang = process.argv[3] || 'en';
const log = [];
const app = await openApp({
  path: '/?tab=routes',
  lang,
  wait: 5000,
  geo: [12.97841, 77.64082],
});
const p = app.page;
try {
  await p
    .locator('button[aria-haspopup="dialog"]')
    .nth(1)
    .click({ timeout: 5000 }); // destination row
  await p.waitForTimeout(1200);
  await snap(p, out + '/pl0.png');
  const input = p.getByRole('combobox').first();
  await input.fill('indiranagar metro');
  await p.waitForTimeout(3500);
  await snap(p, out + '/pl1.png');
  await input.fill('truffles');
  await p.waitForTimeout(3500);
  await snap(p, out + '/pl2.png');
  await input.fill('cubbon park');
  await p.waitForTimeout(3500);
  await snap(p, out + '/pl3.png');
  await p.getByRole('option').nth(0).click();
  await p.waitForTimeout(2500);
  await snap(p, out + '/pl4.png');
  // origin via GPS
  await p
    .locator('button[aria-haspopup="dialog"]')
    .nth(0)
    .click({ timeout: 5000 });
  await p.waitForTimeout(1000);
  await p
    .getByRole('option')
    .filter({ hasText: /location|स्थान|ಸ್ಥಳ/i })
    .first()
    .click();
  await p.waitForTimeout(4000);
  await snap(p, out + '/pl5.png');
} catch (e) {
  log.push('ERR ' + String(e.message).slice(0, 220));
}
log.push(...app.errors);
await app.close();
console.log(log.join('\n') || 'ok');
