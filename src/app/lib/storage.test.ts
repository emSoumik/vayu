import { describe, expect, it, beforeEach, vi } from 'vitest';
import { readStorage, STORAGE_KEYS, writeStorage } from './storage';

describe('storage helpers', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('writes and reads persisted string values', () => {
    writeStorage(STORAGE_KEYS.language, 'english');

    const value = readStorage(STORAGE_KEYS.language, 'hindi', (stored) =>
      stored === 'english' ? 'english' : 'hindi',
    );

    expect(value).toBe('english');
  });

  it('survives disabled browser storage and reports failed writes', () => {
    const get = vi
      .spyOn(window.localStorage, 'getItem')
      .mockImplementation(() => {
        throw new Error('Denied');
      });
    const set = vi
      .spyOn(window.localStorage, 'setItem')
      .mockImplementation(() => {
        throw new Error('Denied');
      });
    expect(readStorage('test', [])).toEqual([]);
    expect(writeStorage('test', 'value')).toBe(false);
    get.mockRestore();
    set.mockRestore();
  });

  it('falls back safely for invalid JSON', () => {
    window.localStorage.setItem(STORAGE_KEYS.onboardingComplete, '{broken');

    expect(readStorage(STORAGE_KEYS.onboardingComplete, false)).toBe(false);
  });
});
