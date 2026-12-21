import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import pkg from '../../package.json';

const readPublic = (file: string) =>
  readFileSync(resolve(process.cwd(), 'public', file), 'utf8');

describe('public/llms.txt and public/llms-full.txt', () => {
  const llms = readPublic('llms.txt');
  const llmsFull = readPublic('llms-full.txt');
  const shortVersion = `v${pkg.version.replace(/^v/, '').replace(/\.0$/, '')}`;

  it('follows the llmstxt.org hierarchy with H1, blockquote summary, curated links, and Optional section', () => {
    const lines = llms.trim().split('\n');
    expect(lines[0]).toBe('# Vayu (वायु)');
    const firstNonEmpty = lines.slice(1).find((line) => line.trim().length > 0);
    expect(firstNonEmpty?.startsWith('> ')).toBe(true);
    expect(llms).toContain('\n## Optional\n');

    // Every bullet inside an H2 section must use Markdown link syntax with no bare URLs.
    const sections = llms.split(/\n## /).slice(1);
    expect(sections.length).toBeGreaterThanOrEqual(3);
    for (const section of sections) {
      const bullets = section
        .split('\n')
        .filter((line) => line.startsWith('- '));
      expect(bullets.length).toBeGreaterThan(0);
      for (const bullet of bullets) {
        expect(bullet).toMatch(/^- \[[^\]]+\]\(https:\/\/[^)]+\)(?:: .+)?$/);
      }
    }

    for (const path of [
      '/privacy',
      '/terms',
      '/llms-full.txt',
      '/sitemap.xml',
    ]) {
      expect(llms).toContain(`https://vayu.soumik.design${path}`);
    }
  });

  it('stays factually accurate about modes, languages, non-medical scope, and version', () => {
    for (const doc of [llms, llmsFull]) {
      expect(doc).toContain(shortVersion);
      expect(doc).toMatch(/not a medical device/i);
      expect(doc).not.toMatch(/\bdrive\b|\bdriving\b/i);
      expect(doc).toMatch(/English.*Hindi/i);
      expect(doc).toMatch(/walking.*cycling/i);
    }
  });
});
