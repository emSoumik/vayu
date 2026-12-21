import { describe, expect, it } from 'vitest';
import {
  BLOOM,
  HORIZON,
  MAP_GROUND,
  blendSrgb,
  resolveEdgePalette,
  sampleSkyColorAt,
} from './skyPalette';
import { SHEET, COLORS } from '../theme';

const BASE = {
  theme: 'calm' as const,
  aqi: 27,
  hour: 12,
  tab: 'today' as const,
  onboarding: false,
  scrollY: 0,
  heroH: 400,
  viewportH: 800,
  modalOpen: false,
};

describe('skyPalette', () => {
  it('composites sRGB alpha cleanly and clamps out-of-range alpha', () => {
    expect(blendSrgb('#000000', '#ffffff', 0)).toBe('#000000');
    expect(blendSrgb('#000000', '#ffffff', 1)).toBe('#ffffff');
    expect(blendSrgb('#000000', '#ffffff', -1)).toBe('#000000');
    expect(blendSrgb('#000000', '#ffffff', 2)).toBe('#ffffff');
    expect(blendSrgb('#000000', '#ffffff', 0.5)).toBe('#808080');
  });

  it('samples calm, bloom, and horizon day/night colors down to ground', () => {
    expect(sampleSkyColorAt('bloom', 0, 12, 0)).toBe(
      BLOOM[0].field.toLowerCase(),
    );
    expect(sampleSkyColorAt('bloom', 0, 12, 100)).toBe(
      COLORS.ground.toLowerCase(),
    );

    const calmTop = sampleSkyColorAt('calm', 0, 12, 0);
    const calmBottom = sampleSkyColorAt('calm', 0, 12, 100);
    expect(calmTop).not.toBe(calmBottom);
    expect(calmBottom).toBe(COLORS.ground.toLowerCase());

    const nightTop = sampleSkyColorAt('horizon', 0, 2, 0);
    expect(nightTop).toBe(HORIZON[0].night.toLowerCase());
    expect(sampleSkyColorAt('horizon', 0, 2, 50, true)).toBe(
      COLORS.ground.toLowerCase(),
    );
  });

  it('resolves routes, onboarding, today scroll, trends/you, and modal scrim palettes', () => {
    const onboarding = resolveEdgePalette({
      ...BASE,
      onboarding: true,
      scrollY: 500,
    });
    expect(onboarding.top).toBe(sampleSkyColorAt('calm', 0, 12, 0));
    expect(onboarding.bottom).toBe(COLORS.ground.toLowerCase());

    const routes = resolveEdgePalette({ ...BASE, tab: 'routes' });
    expect(routes.top).toBe(MAP_GROUND.toLowerCase());
    expect(routes.bottom).toBe(COLORS.white.toLowerCase());

    const scrolledToday = resolveEdgePalette({ ...BASE, scrollY: 600 });
    expect(scrolledToday.top).toBe(COLORS.ground.toLowerCase());
    expect(scrolledToday.bottom).toBe(COLORS.ground.toLowerCase());

    const trends = resolveEdgePalette({
      ...BASE,
      tab: 'trends',
      theme: 'horizon',
      hour: 2,
    });
    expect(trends.top).toBe(sampleSkyColorAt('horizon', 0, 2, 0.42 * 74, true));
    expect(trends.top).not.toBe(HORIZON[0].night.toLowerCase());

    const modal = resolveEdgePalette({
      ...BASE,
      tab: 'routes',
      modalOpen: true,
    });
    expect(modal.top).toBe(blendSrgb(MAP_GROUND, COLORS.ink, 0.2));
    expect(modal.bottom).toBe(SHEET.surface.background.toLowerCase());
  });
});
