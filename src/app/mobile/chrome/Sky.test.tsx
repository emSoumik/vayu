import { cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PREFS_KEY } from '../../hooks/usePrefs';
import { Sky } from './Sky';
import { arcText } from './skyPalette';
import { setThemePreview } from '../themes/store';

function setStoredTheme(theme: 'calm' | 'bloom' | 'horizon') {
  window.localStorage.setItem(PREFS_KEY, JSON.stringify({ homeTheme: theme }));
  window.dispatchEvent(new StorageEvent('storage', { key: PREFS_KEY }));
}

describe('Sky theme switching', () => {
  beforeEach(() => {
    window.localStorage.clear();
    setStoredTheme('calm');
    setThemePreview(null);
  });
  afterEach(() => {
    cleanup();
    setThemePreview(null);
    vi.restoreAllMocks();
  });

  it('keeps warmed themes mounted, promotes active theme z-index monotonically, and pauses inactive bloom', () => {
    const { container, rerender } = render(<Sky aqi={83} tab={0} />);
    const layer = (theme: string) =>
      container.querySelector<HTMLElement>(`[data-sky-theme="${theme}"]`);

    expect(layer('calm')).not.toBeNull();
    expect(layer('calm')?.getAttribute('data-sky-active')).toBe('true');

    // Warm all 3 themes during preview.
    setThemePreview('bloom');
    rerender(<Sky aqi={83} tab={0} />);
    const bloomEl = layer('bloom');
    const calmEl = layer('calm');
    const horizonEl = layer('horizon');
    expect(bloomEl).not.toBeNull();
    expect(calmEl).not.toBeNull();
    expect(horizonEl).not.toBeNull();
    expect(Number(bloomEl!.style.zIndex)).toBeGreaterThan(
      Number(calmEl!.style.zIndex),
    );
    expect(bloomEl!.style.opacity).toBe('1');
    expect(
      bloomEl!.querySelector('.sky-bloom')?.getAttribute('style'),
    ).toContain('running');

    // Switch to Horizon: Bloom stays mounted, hidden, and paused.
    setThemePreview('horizon');
    rerender(<Sky aqi={83} tab={0} />);
    expect(layer('bloom')).toBe(bloomEl);
    expect(Number(horizonEl!.style.zIndex)).toBeGreaterThan(
      Number(bloomEl!.style.zIndex),
    );
    expect(bloomEl!.style.opacity).toBe('0');
    expect(
      bloomEl!.querySelector('.sky-bloom')?.getAttribute('style'),
    ).toContain('paused');

    // Switch back to Bloom: same DOM node, strictly highest z-index, opacity 1, animation resumed.
    setThemePreview('bloom');
    rerender(<Sky aqi={83} tab={0} />);
    expect(layer('bloom')).toBe(bloomEl);
    expect(Number(bloomEl!.style.zIndex)).toBeGreaterThan(
      Number(horizonEl!.style.zIndex),
    );
    expect(bloomEl!.style.opacity).toBe('1');
    expect(
      bloomEl!.querySelector('.sky-bloom')?.getAttribute('style'),
    ).toContain('running');
  });

  it('keeps stored theme switching consistent and resolves arcText cleanly', () => {
    setStoredTheme('bloom');
    const { container } = render(<Sky aqi={320} tab={0} />);
    expect(
      container
        .querySelector('[data-sky-theme="bloom"]')
        ?.getAttribute('data-sky-active'),
    ).toBe('true');
    expect(arcText(320, 'calm')).toBe('#FFFFFF');
  });
});
