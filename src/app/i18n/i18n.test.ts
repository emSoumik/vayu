import { beforeEach, describe, expect, it } from 'vitest';
import { STRINGS } from './strings';
import { LANGS, normalizeLang, translate } from './translate';
import { STORAGE_KEYS, readStorage } from '../lib/storage';

describe('i18n strings', () => {
  const entries = Object.entries(STRINGS);

  it('has non-empty copy for every language', () => {
    for (const [key, copy] of entries) {
      for (const { code } of LANGS) {
        expect(copy[code].trim(), key + '.' + code).not.toBe('');
      }
    }
  });

  it('keeps English free of Devanagari', () => {
    for (const [key, copy] of entries) {
      expect(copy.en, key).not.toMatch(/[\u0900-\u097F]/);
    }
  });

  it('interpolates variables and leaves unknown ones intact', () => {
    expect(translate('en', 'greetMorning', { name: 'Asha' })).toBe(
      'Good morning, Asha',
    );
    expect(translate('hi', 'greetMorning', { name: 'Asha' })).toContain('Asha');
    expect(translate('hi', 'greetMorning', {})).toContain('{name}');
  });
});

describe('language storage migration', () => {
  beforeEach(() => window.localStorage.clear());

  it('maps legacy values', () => {
    expect(normalizeLang('hindi')).toBe('hi');
    expect(normalizeLang('hi')).toBe('hi');
    expect(normalizeLang('junk')).toBe('en');
    // A saved language the app no longer has falls back to English.
    expect(normalizeLang('kn')).toBe('en');
    window.localStorage.setItem(STORAGE_KEYS.language, 'hindi');
    expect(readStorage(STORAGE_KEYS.language, 'en', normalizeLang)).toBe('hi');
  });
});
