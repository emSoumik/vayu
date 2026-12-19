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

  it('keeps English free of Devanagari and Kannada', () => {
    for (const [key, copy] of entries) {
      expect(copy.en, key).not.toMatch(/[\u0900-\u097F\u0C80-\u0CFF]/);
    }
  });

  it('keeps Hindi and Kannada free of the other scripts', () => {
    for (const [key, copy] of entries) {
      expect(copy.hi, key).not.toMatch(/[\u0C80-\u0CFF]/);
      expect(copy.kn, key).not.toMatch(/[\u0900-\u097F]/);
    }
  });

  it('interpolates variables and leaves unknown ones intact', () => {
    expect(translate('en', 'greetMorning', { name: 'Asha' })).toBe(
      'Good morning, Asha',
    );
    expect(translate('hi', 'greetMorning', { name: 'Asha' })).toContain('Asha');
    expect(translate('kn', 'v3RtCount', {})).toContain('{count}');
  });
});

describe('language storage migration', () => {
  beforeEach(() => window.localStorage.clear());

  it('maps legacy values', () => {
    expect(normalizeLang('hindi')).toBe('hi');
    expect(normalizeLang('kannada')).toBe('kn');
    expect(normalizeLang('hi')).toBe('hi');
    expect(normalizeLang('junk')).toBe('en');
    window.localStorage.setItem(STORAGE_KEYS.language, 'kannada');
    expect(readStorage(STORAGE_KEYS.language, 'en', normalizeLang)).toBe('kn');
  });
});
