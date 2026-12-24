import { act, cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { EdgeChrome } from './EdgeChrome';
import {
  acquireBackgroundInert,
  releaseBackgroundInert,
  resetDialogInertForTest,
} from './sheetDialog';
import { MAP_GROUND, resolveEdgePalette } from './skyPalette';
import { skyGate, skyLift, todayHeroH, todayScrollY } from './skyScroll';
import { SHEET, COLORS } from '../theme';

describe('EdgeChrome', () => {
  let meta: HTMLMetaElement;

  beforeEach(() => {
    document.head.innerHTML = '';
    window.localStorage.setItem(
      'vayu.prefs',
      JSON.stringify({ homeTheme: 'calm' }),
    );
    meta = document.createElement('meta');
    meta.name = 'theme-color';
    meta.content = '#123456';
    document.head.appendChild(meta);
    document.documentElement.style.backgroundColor = 'rgb(1, 2, 3)';
    document.body.style.backgroundColor = 'rgb(4, 5, 6)';
    todayScrollY.set(0);
    todayHeroH.set(400);
    skyLift.jump(0);
    skyGate.jump(1);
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

  it('portals an aria-hidden .edge-top to document.body, adds no bottom strip, and syncs all chrome surfaces', () => {
    const { container, rerender, unmount } = render(
      <EdgeChrome active aqi={27} tab="today" onboarding={false} />,
    );

    expect(container.querySelector('.edge-top')).toBeNull();
    const topStrip = document.body.querySelector('.edge-top');
    expect(topStrip?.parentElement).toBe(document.body);
    expect(topStrip).toHaveAttribute('aria-hidden', 'true');
    // Safari's toolbar is glass: the page shows through it, so nothing paints a band there.
    expect(document.body.querySelector('.edge-bottom')).toBeNull();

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
    const top = () =>
      (topStrip as HTMLElement).style.getPropertyValue('--edge-top-background');
    const bottom = () => document.body.style.backgroundColor;
    const css = (c: string) => {
      const d = document.createElement('div');
      d.style.backgroundColor = c;
      return d.style.backgroundColor;
    };
    // One palette, four surfaces: the top strip, html, body, theme-color.
    expect(top()).toBe(expectedToday.top);
    expect(bottom()).toBe(css(expectedToday.bottom));
    expect(meta.content).toBe(expectedToday.top);
    expect(document.documentElement.style.backgroundColor).not.toBe(
      'rgb(1, 2, 3)',
    );
    expect(document.documentElement).toHaveClass('vy-locked');

    rerender(<EdgeChrome active aqi={27} tab="routes" onboarding={false} />);
    expect(top()).toBe(MAP_GROUND.toLowerCase());
    expect(bottom()).toBe(css(COLORS.white));
    expect(meta.content).toBe(MAP_GROUND.toLowerCase());

    act(() => acquireBackgroundInert());
    expect(bottom()).toBe(css(SHEET.surface.background));
    act(() => releaseBackgroundInert());

    unmount();
    expect(document.body.querySelector('.edge-top')).toBeNull();
    expect(document.documentElement.style.backgroundColor).toBe('rgb(1, 2, 3)');
    expect(document.body.style.backgroundColor).toBe('rgb(4, 5, 6)');
    expect(document.documentElement).not.toHaveClass('vy-locked');
    expect(meta.content).toBe('#123456');
  });

  it('follows the sky while it lifts between tabs, frame by frame', async () => {
    render(<EdgeChrome active aqi={27} tab="trends" onboarding={false} />);
    const strip = document.body.querySelector<HTMLElement>('.edge-top')!;
    const at = (lift: number) =>
      resolveEdgePalette({
        theme: 'calm',
        aqi: 27,
        hour: 12,
        tab: 'trends',
        onboarding: false,
        scrollY: 0,
        heroH: 400,
        viewportH: window.innerHeight,
        modalOpen: false,
        lift,
        gate: 0,
      }).top;
    act(() => {
      skyGate.jump(0);
      skyLift.jump(10);
    });
    await act(() => new Promise((r) => requestAnimationFrame(() => r(null))));
    expect(strip.style.getPropertyValue('--edge-top-background')).toBe(at(10));
    act(() => skyLift.jump(31));
    await act(() => new Promise((r) => requestAnimationFrame(() => r(null))));
    expect(strip.style.getPropertyValue('--edge-top-background')).toBe(at(31));
    expect(at(10)).not.toBe(at(31));
  });

  it('does not touch document styles or portal strips when inactive', () => {
    render(
      <EdgeChrome active={false} aqi={27} tab="today" onboarding={false} />,
    );
    expect(document.body.querySelector('.edge-top')).toBeNull();
    expect(document.documentElement.style.backgroundColor).toBe('rgb(1, 2, 3)');
    expect(meta.content).toBe('#123456');
  });
});
