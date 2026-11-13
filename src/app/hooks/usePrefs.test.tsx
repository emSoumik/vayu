import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  DEFAULT_PREFS,
  PREFS_KEY,
  formatDistance,
  parsePrefs,
  usePrefs,
} from './usePrefs';

describe('parsePrefs', () => {
  it('falls back to defaults for missing or broken data', () => {
    expect(parsePrefs(null)).toEqual(DEFAULT_PREFS);
    expect(parsePrefs('{nope')).toEqual(DEFAULT_PREFS);
    expect(parsePrefs('null')).toEqual(DEFAULT_PREFS);
  });

  it('keeps valid values and ignores unknown ones', () => {
    expect(
      parsePrefs('{"units":"imperial","aqiAlerts":false,"alertLevel":150}'),
    ).toEqual({ units: 'imperial', aqiAlerts: false, alertLevel: 150 });
    expect(parsePrefs('{"units":"parsecs","alertLevel":7}')).toEqual(
      DEFAULT_PREFS,
    );
  });
});

describe('formatDistance', () => {
  it('formats km and miles', () => {
    expect(formatDistance(8.1, 'metric')).toEqual({ value: '8.1', unit: 'km' });
    expect(formatDistance(8.1, 'imperial')).toEqual({
      value: '5.0',
      unit: 'mi',
    });
  });
});

describe('usePrefs', () => {
  beforeEach(() => window.localStorage.clear());

  it('stores updates under vayu.prefs and shares them between consumers', () => {
    const a = renderHook(() => usePrefs());
    const b = renderHook(() => usePrefs());
    expect(a.result.current.prefs).toEqual(DEFAULT_PREFS);

    act(() => a.result.current.update({ units: 'imperial' }));
    act(() => a.result.current.update({ aqiAlerts: false }));

    expect(b.result.current.prefs).toEqual({
      units: 'imperial',
      aqiAlerts: false,
      alertLevel: 100,
    });
    expect(
      JSON.parse(window.localStorage.getItem(PREFS_KEY) ?? '{}'),
    ).toMatchObject({ units: 'imperial', aqiAlerts: false });
  });
});
