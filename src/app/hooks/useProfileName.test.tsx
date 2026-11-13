import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  DEFAULT_PROFILE_NAME,
  PROFILE_NAME_KEY,
  initials,
  normaliseProfileName,
  useProfileName,
} from './useProfileName';

describe('initials', () => {
  it('uses the first and last word', () => {
    expect(initials('Arjun Kumar')).toBe('AK');
    expect(initials('anita rao menon')).toBe('AM');
  });

  it('uses one letter for one word and the default name', () => {
    expect(initials('Meera')).toBe('M');
    expect(initials(DEFAULT_PROFILE_NAME)).toBe('Y');
  });

  it('ignores leading punctuation and extra spaces', () => {
    expect(initials('  (dev)   sharma ')).toBe('DS');
    expect(initials('   ')).toBe('Y');
  });

  it('keeps whole graphemes (consonant plus vowel sign) for Devanagari and Kannada', () => {
    expect(initials('अर्जुन कुमार')).toBe('अकु');
    expect(initials('ಸುಮಾ')).toBe('ಸು');
  });
});

describe('normaliseProfileName', () => {
  it('trims, collapses whitespace and falls back when empty', () => {
    expect(normaliseProfileName('  Arjun   Kumar ')).toBe('Arjun Kumar');
    expect(normaliseProfileName('   ')).toBe(DEFAULT_PROFILE_NAME);
  });

  it('caps the length', () => {
    expect(Array.from(normaliseProfileName('a'.repeat(100)))).toHaveLength(40);
  });
});

describe('useProfileName', () => {
  beforeEach(() => window.localStorage.clear());

  it('defaults to You and persists changes, updating every consumer', () => {
    const a = renderHook(() => useProfileName());
    const b = renderHook(() => useProfileName());
    expect(a.result.current.name).toBe('You');
    expect(a.result.current.initials).toBe('Y');

    act(() => a.result.current.setName('Asha Nair'));
    expect(window.localStorage.getItem(PROFILE_NAME_KEY)).toBe('Asha Nair');
    expect(b.result.current.name).toBe('Asha Nair');
    expect(b.result.current.initials).toBe('AN');
  });

  it('reads a stored name on mount', () => {
    window.localStorage.setItem(PROFILE_NAME_KEY, 'Ravi');
    const { result } = renderHook(() => useProfileName());
    expect(result.current.name).toBe('Ravi');
  });
});
