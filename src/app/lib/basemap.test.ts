import { describe, expect, it } from 'vitest';
import {
  FAULT_MS,
  NOISE_LAYER,
  REFUSAL_MS,
  STYLES,
  chooseProvider,
  isCartoStyleUrl,
  judgeCarto,
  parseRemembered,
  rememberedFor,
  withCartoKey,
} from './basemap';

const NOW = 1_000_000;
const tile = (status?: number) => ({
  kind: 'request-failed' as const,
  url: 'https://tiles.basemaps.cartocdn.com/x/1/2/3.mvt',
  status,
  isTile: true,
});

describe('chooseProvider', () => {
  const base = {
    setting: 'auto' as const,
    remembered: null,
    fellBack: false,
    now: NOW,
  };
  it('starts auto on CARTO', () => expect(chooseProvider(base)).toBe('carto'));
  it('uses the remembered window, then returns to CARTO after it', () => {
    const remembered = rememberedFor('refused', NOW);
    expect(chooseProvider({ ...base, remembered })).toBe('openfreemap');
    expect(
      chooseProvider({ ...base, remembered, now: NOW + REFUSAL_MS + 1 }),
    ).toBe('carto');
    expect(rememberedFor('fault', NOW).until).toBe(NOW + FAULT_MS);
  });
  it('never goes back to CARTO after a switch, even when forced', () => {
    expect(chooseProvider({ ...base, fellBack: true })).toBe('openfreemap');
    expect(chooseProvider({ ...base, setting: 'carto', fellBack: true })).toBe(
      'openfreemap',
    );
  });
  it('forced settings win over the memory', () => {
    const remembered = rememberedFor('refused', NOW);
    expect(chooseProvider({ ...base, setting: 'carto', remembered })).toBe(
      'carto',
    );
    expect(chooseProvider({ ...base, setting: 'openfreemap' })).toBe(
      'openfreemap',
    );
  });
});

describe('judgeCarto', () => {
  it('treats 401, 402, 403 and 429 from CARTO as a refusal', () => {
    for (const status of [401, 402, 403, 429])
      expect(judgeCarto(tile(status), [], NOW, true)).toBe('refused');
  });
  it('ignores other hosts and one-off tile failures', () => {
    expect(
      judgeCarto({ ...tile(403), url: 'https://example.com/a' }, [], NOW, true),
    ).toBeNull();
    expect(judgeCarto(tile(500), [], NOW, true)).toBeNull();
  });
  it('fails on the third tile within 10 s, not when they are spread out', () => {
    expect(judgeCarto(tile(), [NOW - 2000, NOW - 1000], NOW, true)).toBe(
      'fault',
    );
    expect(
      judgeCarto(tile(), [NOW - 30_000, NOW - 1000], NOW, true),
    ).toBeNull();
  });
  it('fails on a style timeout or style error, but offline is never a failure', () => {
    expect(judgeCarto({ kind: 'style-timeout' }, [], NOW, true)).toBe('fault');
    expect(
      judgeCarto({ kind: 'style-failed', status: 403 }, [], NOW, true),
    ).toBe('refused');
    expect(judgeCarto({ kind: 'style-timeout' }, [], NOW, false)).toBeNull();
    expect(judgeCarto(tile(403), [], NOW, false)).toBeNull();
  });
});

describe('withCartoKey', () => {
  it('adds the key to CARTO hosts only', () => {
    expect(withCartoKey(STYLES.carto.light, 'abc')).toBe(
      `${STYLES.carto.light}?key=abc`,
    );
    expect(
      withCartoKey('https://tiles.basemaps.cartocdn.com/a?x=1', 'abc'),
    ).toContain('key=abc');
  });
  it('leaves every other host, lookalikes and plain http alone', () => {
    for (const url of [
      STYLES.openfreemap.light,
      'https://evilcartocdn.com/a',
      'https://cartocdn.com.evil.test/a',
      'http://basemaps.cartocdn.com/a',
      '/api/routes',
    ])
      expect(withCartoKey(url, 'abc')).toBe(url);
  });
  it('does nothing without a key', () => {
    expect(withCartoKey(STYLES.carto.light, '')).toBe(STYLES.carto.light);
  });
  it('knows its style files with or without a key', () => {
    expect(isCartoStyleUrl(`${STYLES.carto.dark}?key=abc`)).toBe(true);
    expect(
      isCartoStyleUrl('https://tiles.basemaps.cartocdn.com/x/1/2/3.mvt'),
    ).toBe(false);
  });
});

describe('remembered window', () => {
  it('parses only well-formed values', () => {
    expect(parseRemembered({ until: 5, reason: 'fault' })).toEqual({
      until: 5,
      reason: 'fault',
    });
    expect(parseRemembered({ until: 'x', reason: 'fault' })).toBeNull();
    expect(parseRemembered(null)).toBeNull();
  });
});

describe('NOISE_LAYER', () => {
  it('quiets noise on both providers but keeps water labels', () => {
    for (const id of [
      'poi_park',
      'watername_lake_pois',
      'housenumber',
      'aeroway-runway',
      'railway_transit',
      'building',
    ])
      expect(NOISE_LAYER.test(id)).toBe(true);
    expect(NOISE_LAYER.test('water_name_point_label')).toBe(false);
  });
});
