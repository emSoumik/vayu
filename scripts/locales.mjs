/**
 * Keeps the language packs in public/locales in step with the app's English text.
 *
 *   npm run locales                      sync every pack: drop stale texts, stamp the version, report what is missing
 *   npm run locales -- ta                the same for one language
 *   npm run locales -- ta --todo         print the missing texts as JSON, ready to fill in
 *   npm run locales -- ta filled.json    add translations ({ "English": "translation" }), then sync
 *
 * It never translates. It refuses a translation that loses a placeholder such as {city} or its *emphasis*.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createServer } from 'vite';

const args = process.argv.slice(2);
const todo = args.includes('--todo');
const [only, file] = args.filter((a) => !a.startsWith('--'));

const vite = await createServer({
  configFile: false,
  appType: 'custom',
  logLevel: 'error',
  server: { middlewareMode: true, hmr: false, ws: false },
  optimizeDeps: { noDiscovery: true },
});
let failed = false;
try {
  const { getSourceCatalog, missingTexts, packProblem } =
    await vite.ssrLoadModule('/src/app/i18n/sourceCatalog.ts');
  const { AVAILABLE_LANGS } = await vite.ssrLoadModule(
    '/src/app/i18n/catalog.ts',
  );
  const catalog = getSourceCatalog();
  const codes = AVAILABLE_LANGS.map((l) => l.code);
  if (only && !codes.includes(only))
    throw new Error(`Unknown language "${only}". Offered: ${codes.join(', ')}`);

  for (const code of only ? [only] : codes) {
    const path = resolve('public/locales', `${code}.json`);
    const pack = existsSync(path)
      ? JSON.parse(readFileSync(path, 'utf8'))
      : { reviewed: false, entries: {} };
    if (todo) {
      const missing = missingTexts(pack.entries);
      console.log(
        JSON.stringify(
          Object.fromEntries(missing.map((t) => [t, ''])),
          null,
          2,
        ),
      );
      continue;
    }
    const added = file ? JSON.parse(readFileSync(resolve(file), 'utf8')) : {};
    const all = { ...pack.entries, ...added };
    const entries = {};
    for (const en of catalog.uniqueTexts) {
      if (!all[en]) continue;
      const problem = packProblem(en, all[en]);
      if (problem) {
        failed = true;
        console.error(`${code}: ${problem} in "${en}"`);
      } else entries[en] = all[en];
    }
    const known = new Set(catalog.uniqueTexts);
    const stale = Object.keys(all).filter((t) => !known.has(t));
    const missing = missingTexts(entries);
    if (missing.length) failed = true;
    writeFileSync(
      path,
      `${JSON.stringify(
        {
          code,
          version: catalog.version,
          reviewed: pack.reviewed === true,
          entries,
        },
        null,
        2,
      )}\n`,
    );
    console.log(
      `${code}: ${Object.keys(entries).length} texts, ${missing.length} missing, ${stale.length} stale removed`,
    );
    for (const t of missing) console.log(`  missing: ${t}`);
  }
} finally {
  await vite.close();
}
process.exitCode = failed ? 1 : 0;
