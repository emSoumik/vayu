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
    ).toEqual({
      units: 'imperial',
      aqiAlerts: false,
      alertLevel: 150,
      sampleData: false,
      homeTheme: 'horizon',
    });
    expect(parsePrefs('{"sampleData":true}').sampleData).toBe(true);
    expect(parsePrefs('{"sampleData":"yes"}').sampleData).toBe(false);
    expect(parsePrefs('{"units":"parsecs","alertLevel":7}')).toEqual(
      DEFAULT_PREFS,
    );
  });

  it('defaults the home theme to horizon and only accepts the known themes', () => {
    expect(DEFAULT_PREFS.homeTheme).toBe('horizon');
    expect(parsePrefs('{"units":"metric"}').homeTheme).toBe('horizon');
    expect(parsePrefs('{"homeTheme":"bloom"}').homeTheme).toBe('bloom');
    expect(parsePrefs('{"homeTheme":"calm"}').homeTheme).toBe('calm');
    expect(parsePrefs('{"homeTheme":"orb"}').homeTheme).toBe('horizon');
    expect(parsePrefs('{"homeTheme":7}').homeTheme).toBe('horizon');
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
      sampleData: false,
      homeTheme: 'horizon',
    });
    expect(
      JSON.parse(window.localStorage.getItem(PREFS_KEY) ?? '{}'),
    ).toMatchObject({ units: 'imperial', aqiAlerts: false });
  });

  it('persists the home theme and shares it between consumers', () => {
    const a = renderHook(() => usePrefs());
    const b = renderHook(() => usePrefs());
    expect(b.result.current.prefs.homeTheme).toBe('horizon');

    act(() => a.result.current.update({ homeTheme: 'bloom' }));

    expect(b.result.current.prefs.homeTheme).toBe('bloom');
    expect(
      JSON.parse(window.localStorage.getItem(PREFS_KEY) ?? '{}'),
    ).toMatchObject({ homeTheme: 'bloom' });
    // A fresh read from storage (a reload) keeps the choice.
    expect(parsePrefs(window.localStorage.getItem(PREFS_KEY)).homeTheme).toBe(
      'bloom',
    );
  });
});
