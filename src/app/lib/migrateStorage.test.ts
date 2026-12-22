import { beforeEach, describe, expect, it } from 'vitest';
import { migrateStorageKeys } from './migrateStorage';

describe('migrateStorageKeys', () => {
  beforeEach(() => window.localStorage.clear());

  it('moves numbered keys to their plain names and leaves the rest alone', () => {
    window.localStorage.setItem('vayu.v9.onboarded.v9', '1');
    window.localStorage.setItem('vayu.v9.dialHint', '1');
    window.localStorage.setItem('vayu.prefs', '{}');
    migrateStorageKeys();
    expect(window.localStorage.getItem('vayu.onboarded')).toBe('1');
    expect(window.localStorage.getItem('vayu.dialHint')).toBe('1');
    expect(window.localStorage.getItem('vayu.prefs')).toBe('{}');
    expect(window.localStorage.length).toBe(3);
  });

  it('never overwrites a plain key that already exists', () => {
    window.localStorage.setItem('vayu.dialHint', 'new');
    window.localStorage.setItem('vayu.v9.dialHint', 'old');
    migrateStorageKeys();
    expect(window.localStorage.getItem('vayu.dialHint')).toBe('new');
    expect(window.localStorage.getItem('vayu.v9.dialHint')).toBeNull();
  });
});
