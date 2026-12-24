import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { usePrefs } from '../../hooks/usePrefs';
import { arcText, skyText } from '../chrome/skyPalette';
import {
  getThemePreview,
  setThemePreview,
  useHomeTheme,
  useThemePreview,
} from './store';

describe('home theme store', () => {
  beforeEach(() => window.localStorage.clear());
  afterEach(() => {
    cleanup();
    setThemePreview(null);
  });

  it('is horizon until a theme is saved, and follows the saved theme after that', () => {
    const theme = renderHook(() => useHomeTheme());
    const prefs = renderHook(() => usePrefs());
    expect(theme.result.current).toBe('horizon');
    act(() => prefs.result.current.update({ homeTheme: 'calm' }));
    expect(theme.result.current).toBe('calm');
  });

  it('shows the preview over the saved theme without saving it, and drops back when the preview ends', () => {
    const theme = renderHook(() => useHomeTheme());
    const preview = renderHook(() => useThemePreview());
    const prefs = renderHook(() => usePrefs());
    expect(preview.result.current).toBeNull();

    act(() => setThemePreview('bloom'));
    expect(theme.result.current).toBe('bloom');
    expect(preview.result.current).toBe('bloom');
    expect(prefs.result.current.prefs.homeTheme).toBe('horizon');
    expect(window.localStorage.getItem('vayu.prefs')).toBeNull();

    act(() => setThemePreview(null));
    expect(theme.result.current).toBe('horizon');
    expect(getThemePreview()).toBeNull();
  });

  it('ignores a preview that changes nothing', () => {
    let renders = 0;
    renderHook(() => {
      renders += 1;
      return useThemePreview();
    });
    const before = renders;
    act(() => setThemePreview(null));
    expect(renders).toBe(before);
  });
});

describe('text on the sky', () => {
  it('uses ink on the numeral in every theme at every band', () => {
    for (const aqi of [25, 75, 125, 175, 250, 350]) {
      expect(skyText(aqi, 'calm')).toBe('#10162B');
      expect(skyText(aqi, 'bloom')).toBe('#10162B');
    }
    expect(
      [25, 75, 125, 175, 250, 350].map((aqi) => skyText(aqi, 'horizon')),
    ).toEqual([
      '#10162B',
      '#10162B',
      '#10162B',
      '#10162B',
      '#10162B',
      '#10162B',
    ]);
    expect(skyText(null, 'horizon')).toBe('#10162B');
  });

  it('turns the small text high on the sky white only in the hazardous band of calm', () => {
    expect(arcText(350, 'calm')).toBe('#FFFFFF');
    expect(arcText(350, 'bloom')).toBe('#10162B');
    expect(arcText(250, 'calm')).toBe('#10162B');
    expect(arcText(250, 'bloom')).toBe('#10162B');
    expect(arcText(null, 'calm')).toBe('#10162B');
    expect(arcText(250, 'horizon')).toBe(skyText(250, 'horizon'));
  });
});
