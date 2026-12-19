#!/usr/bin/env node
/**
 * Builds or updates static language packs in public/locales/<code>.json.
 * Usage:
 *   node scripts/build-locale-pack.mjs --lang kn                 # Extracts handcrafted Kannada from repo sources
 *   node scripts/build-locale-pack.mjs --lang ja --libre http://localhost:5000  # Translates via local LibreTranslate
 *   node scripts/build-locale-pack.mjs --lang zh --ollama llama3.2              # Translates via local Ollama
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'public', 'locales');

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) args[a.slice(2)] = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : 'true';
  }
  return args;
}

async function loadCatalog() {
  const entry = `
    import { STRINGS } from './src/app/i18n/strings.ts';
    import { getSourceCatalog } from './src/app/i18n/sourceCatalog.ts';
    import { LEDGER_COPY } from './src/app/mobile/prototype/V3/bottom/a/copy.ts';
    import { COPY as B_COPY } from './src/app/mobile/prototype/V3/bottom/b/copy.ts';
    import { COPY as C_COPY } from './src/app/mobile/prototype/V3/bottom/c/copy.ts';
    import { UCOPY } from './src/app/mobile/prototype/V3/bottom/u/copy.ts';
    import { CHART_COPY } from './src/app/mobile/prototype/V3/chart/impl/copy.ts';
    import {
      ADVICE_TEMPLATES, FOLLOW_TEMPLATES, LEAD_TEMPLATES, WHEN_NOW, WHEN_PART, WHEN_STATIC,
    } from './src/app/mobile/prototype/V3/headline/copy.ts';
    import { ONB } from './src/app/mobile/prototype/V3/onboarding/copy.ts';
    import { ROUTE_COPY } from './src/app/mobile/prototype/V3/routes/copy.ts';
    import { ROUTES_COVERAGE_COPY, SEARCH_COPY } from './src/app/mobile/prototype/V3/search/copy.ts';
    import { THEME_COPY } from './src/app/mobile/prototype/V3/themes/copy.ts';
    import { YOU_COPY } from './src/app/mobile/prototype/V3/you/copy.ts';
    export const catalog = getSourceCatalog();
    export const strings = STRINGS;
    export const tables = [
      LEDGER_COPY, B_COPY, C_COPY, UCOPY, CHART_COPY, ONB, ROUTE_COPY,
      ROUTES_COVERAGE_COPY, SEARCH_COPY, THEME_COPY, YOU_COPY,
    ];
    export const headline = [
      ...WHEN_NOW,
      ...Object.values(WHEN_PART).flat(),
      ...Object.values(WHEN_STATIC),
      ...Object.values(LEAD_TEMPLATES).flat(),
      ...Object.values(FOLLOW_TEMPLATES).flat(),
      ...Object.values(ADVICE_TEMPLATES).flat(),
    ];
  `;
  const result = await build({
    stdin: { contents: entry, resolveDir: root, loader: 'ts' },
    bundle: true,
    write: false,
    format: 'esm',
    platform: 'node',
  });
  const code = result.outputFiles[0].text;
  const mod = await import(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`);
  return mod;
}

function extractBundledLocale(mod, code) {
  const strings = {};
  const entries = {};
  for (const [key, item] of Object.entries(mod.strings)) {
    if (item[code]) {
      strings[key] = item[code];
      entries[item.en] = item[code];
    }
  }
  for (const table of mod.tables) {
    for (const item of Object.values(table)) {
      if (item[code]) entries[item.en] = item[code];
    }
  }
  for (const item of mod.headline) {
    if (item[code]) entries[item.en] = item[code];
  }
  return { strings, entries };
}

async function translateLibre(baseUrl, target, texts) {
  const endpoint = `${baseUrl.replace(/\/+$/, '')}/translate`;
  const entries = {};
  for (const en of texts) {
    const tokens = [];
    const masked = en.replace(/\{(\w+)\}/g, (m) => {
      const idx = tokens.length;
      tokens.push(m);
      return `[[${idx}]]`;
    });
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ q: masked, source: 'en', target, format: 'text' }),
    });
    if (!res.ok) throw new Error(`LibreTranslate HTTP ${res.status}`);
    const data = await res.json();
    let translated = String(data.translatedText || en);
    let ok = true;
    for (let i = 0; i < tokens.length; i++) {
      const re = new RegExp(`\\[\\[\\s*${i}\\s*\\]\\]`, 'g');
      if (!re.test(translated)) ok = false;
      translated = translated.replace(re, tokens[i]);
    }
    entries[en] = ok ? translated.trim() : en;
  }
  return entries;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const lang = (args.lang || '').trim().toLowerCase();
  if (!lang) {
    console.error('Usage: node scripts/build-locale-pack.mjs --lang <code|kn> [--libre <url>]');
    process.exit(1);
  }
  const mod = await loadCatalog();
  fs.mkdirSync(outDir, { recursive: true });
  const targetFile = path.join(outDir, `${lang}.json`);
  let strings;
  let entries;

  if (lang === 'kn') {
    ({ strings, entries } = extractBundledLocale(mod, 'kn'));
  } else if (args.libre) {
    entries = await translateLibre(args.libre, lang, mod.catalog.uniqueTexts);
  } else {
    console.error('For non-kn languages, pass --libre <libretranslate-url> (or let the app download via Chrome Translator / Cloudflare Workers AI).');
    process.exit(1);
  }

  const pack = {
    code: lang,
    version: mod.catalog.version,
    source: 'static',
    updatedAt: new Date().toISOString(),
    ...(strings && Object.keys(strings).length > 0 ? { strings } : {}),
    entries,
  };
  fs.writeFileSync(targetFile, `${JSON.stringify(pack, null, 2)}\n`, 'utf8');
  console.log(`Wrote ${targetFile} (${Object.keys(entries).length} entries, version ${pack.version})`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
