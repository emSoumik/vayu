import { act, cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { EdgeChrome } from './EdgeChrome';
import { acquireBackgroundInert, releaseBackgroundInert, resetDialogInertForTest } from './sheetDialog';
import { MAP_GROUND, resolveEdgePalette } from './skyPalette';
import { todayHeroH, todayScrollY } from './skyScroll';
import { SHEET, COLORS } from '../theme';

describe('EdgeChrome', () => {
  let meta: HTMLMetaElement;

  beforeEach(() => {
    document.head.innerHTML = '';
    meta = document.createElement('meta');
    meta.name = 'theme-color';
    meta.content = '#123456';
    document.head.appendChild(meta);
    document.documentElement.style.backgroundColor = 'rgb(1, 2, 3)';
    document.body.style.backgroundColor = 'rgb(4, 5, 6)';
    todayScrollY.set(0);
    todayHeroH.set(400);
    resetDialogInertForTest();
  });

  afterEach(() => {
    cleanup();
    resetDialogInertForTest();
    document.documentElement.style.backgroundColor = '';
    document.body.style.backgroundColor = '';
    document.documentElement.style.removeProperty('--edge-top-background');
    document.documentElement.style.removeProperty('--edge-bottom-background');
  });

  it('portals aria-hidden .edge-top and .edge-bottom to document.body and syncs all chrome surfaces', () => {
    const { container, rerender, unmount } = render(
      <EdgeChrome active aqi={27} tab="today" onboarding={false} />,
    );

    expect(container.querySelector('.edge-top')).toBeNull();
    const topStrip = document.body.querySelector('.edge-top');
    const bottomStrip = document.body.querySelector('.edge-bottom');
    expect(topStrip?.parentElement).toBe(document.body);
    expect(bottomStrip?.parentElement).toBe(document.body);
    expect(topStrip).toHaveAttribute('aria-hidden', 'true');
    expect(bottomStrip).toHaveAttribute('aria-hidden', 'true');

    const expectedToday = resolveEdgePalette({
      theme: 'calm',
      aqi: 27,
      hour: new Date().getHours() + new Date().getMinutes() / 60,
      tab: 'today',
      onboarding: false,
      scrollY: 0,
      heroH: 400,
      viewportH: window.innerHeight,
      modalOpen: false,
    });
    expect(document.documentElement.style.getPropertyValue('--edge-top-background')).toBe(expectedToday.top);
    expect(document.documentElement.style.getPropertyValue('--edge-bottom-background')).toBe(expectedToday.bottom);
    expect(meta.content).toBe(expectedToday.top);

    rerender(<EdgeChrome active aqi={27} tab="routes" onboarding={false} />);
    expect(document.documentElement.style.getPropertyValue('--edge-top-background')).toBe(MAP_GROUND.toLowerCase());
    expect(document.documentElement.style.getPropertyValue('--edge-bottom-background')).toBe(COLORS.white.toLowerCase());
    expect(meta.content).toBe(MAP_GROUND.toLowerCase());

    act(() => acquireBackgroundInert());
    expect(document.documentElement.style.getPropertyValue('--edge-bottom-background')).toBe(
      SHEET.surface.background.toLowerCase(),
    );
    act(() => releaseBackgroundInert());

    unmount();
    expect(document.body.querySelector('.edge-top')).toBeNull();
    expect(document.body.querySelector('.edge-bottom')).toBeNull();
    expect(document.documentElement.style.backgroundColor).toBe('rgb(1, 2, 3)');
    expect(document.body.style.backgroundColor).toBe('rgb(4, 5, 6)');
    expect(document.documentElement.style.getPropertyValue('--edge-top-background')).toBe('');
    expect(document.documentElement.style.getPropertyValue('--edge-bottom-background')).toBe('');
    expect(meta.content).toBe('#123456');
  });

  it('does not touch document styles or portal strips when inactive', () => {
    render(<EdgeChrome active={false} aqi={27} tab="today" onboarding={false} />);
    expect(document.body.querySelector('.edge-top')).toBeNull();
    expect(document.documentElement.style.backgroundColor).toBe('rgb(1, 2, 3)');
    expect(meta.content).toBe('#123456');
  });
});
