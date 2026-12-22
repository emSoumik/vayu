import { describe, expect, it } from 'vitest';
import {
  DEFAULT_SETTINGS,
  parseSettings,
  type AdminState,
} from '../shared/control';
import { headline, nextReset, openHouseLine } from './words';

const state = (over: Partial<AdminState> = {}): AdminState => ({
  settings: DEFAULT_SETTINGS,
  usage: [
    {
      day: '2026-12-22',
      counts: {
        ors: 10,
        backup: 0,
        cached: 3,
        limited: 0,
        busy: 0,
        stations: 0,
      },
    },
  ],
  stations: {
    hasKey: true,
    count: 500,
    fetchedAt: null,
    measuredAt: null,
    lastError: null,
  },
  routes: { hasKey: true },
  log: [],
  build: { commit: null, branch: null },
  now: '2026-12-22T14:00:00.000Z',
  ...over,
});

describe('admin headline', () => {
  it('is calm when nothing is wrong', () => {
    expect(headline(state()).tone).toBe('good');
  });
  it('says routes are on the backup once the day is used up', () => {
    const settings = parseSettings({ routes: { dailyCap: 10 } });
    expect(headline(state({ settings })).title).toBe(
      'Routes are on the backup',
    );
  });
  it('puts a switched-off feature above everything else', () => {
    const settings = parseSettings({ routes: { enabled: false, dailyCap: 0 } });
    expect(headline(state({ settings })).tone).toBe('off');
  });
});

it('resets at the next UTC midnight', () => {
  expect(nextReset(Date.parse('2026-12-31T23:59:00Z'))).toBe(
    Date.parse('2027-01-01T00:00:00Z'),
  );
});

describe('settings', () => {
  it('keeps bad values out and clamps the rest', () => {
    const parsed = parseSettings({
      routes: { dailyCap: 999_999, minuteCap: 'lots', enabled: 'yes' },
      map: { provider: 'evil', cartoKey: 'a b"<' },
      openHouse: 'never',
    });
    expect(parsed.routes.dailyCap).toBe(10_000);
    expect(parsed.routes.minuteCap).toBe(35);
    expect(parsed.routes.enabled).toBe(true);
    expect(parsed.map).toEqual({ provider: 'auto', cartoKey: '' });
    expect(parsed.openHouse).toBeNull();
  });
  it('ends an open house by itself', () => {
    const settings = parseSettings({ openHouse: '2026-12-22T15:00:00Z' });
    expect(openHouseLine(settings, Date.parse('2026-12-22T14:00:00Z'))).toMatch(
      /^On until/,
    );
    expect(openHouseLine(settings, Date.parse('2026-12-22T15:00:01Z'))).toMatch(
      /^Lifts/,
    );
  });
});
