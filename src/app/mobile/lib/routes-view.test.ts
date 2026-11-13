import { describe, expect, it } from 'vitest';
import { makeRoute } from './fixtures';
import {
  OUT_OF_BOUNDS_MESSAGE,
  detourLabel,
  detourMinutes,
  describeRouteError,
  evidenceChip,
  fastestMinutes,
  pinnedLocation,
  pm25Tone,
  rankRoutes,
  routeBadges,
  routeTileHue,
  statusFromError,
} from './routes-view';

const clean = makeRoute('clean', {
  pm25: 22,
  durationMinutes: 38,
  flags: { cleanest: true, fastest: false, direct: false },
  visualRole: 'cleanest',
  mix: 'mixed',
  confidence: 'high',
});
const quick = makeRoute('quick', {
  pm25: 55,
  durationMinutes: 24,
  flags: { cleanest: false, fastest: true, direct: true },
  visualRole: 'fastest',
});
const unrated = makeRoute('unrated', {
  pm25: null,
  durationMinutes: 20,
  visualRole: 'unrated',
});

describe('rankRoutes', () => {
  it('lists lowest PM2.5 first and puts unrated routes last even when they are fastest', () => {
    expect(rankRoutes([unrated, quick, clean]).map((r) => r.id)).toEqual([
      'clean',
      'quick',
      'unrated',
    ]);
  });
  it('breaks PM2.5 ties by duration and does not mutate its input', () => {
    const a = makeRoute('a', { pm25: 30, durationMinutes: 40 });
    const b = makeRoute('b', { pm25: 30, durationMinutes: 25 });
    const input = [a, b];
    expect(rankRoutes(input).map((r) => r.id)).toEqual(['b', 'a']);
    expect(input.map((r) => r.id)).toEqual(['a', 'b']);
  });
});

describe('detour', () => {
  it('measures minutes over the fastest returned option, including unrated ones', () => {
    const all = [clean, quick, unrated];
    expect(fastestMinutes(all)).toBe(20);
    expect(detourMinutes(clean, all)).toBe(18);
    expect(detourLabel(clean, all)).toBe('+18 min vs fastest');
    expect(detourLabel(unrated, all)).toBe('Fastest');
  });
  it('says so when there is nothing to compare against', () => {
    expect(detourLabel(clean, [clean])).toBe('Only route returned');
    expect(fastestMinutes([])).toBeNull();
  });
});

describe('routeBadges', () => {
  it('maps server flags to labels when alternatives exist', () => {
    expect(routeBadges(clean, [clean, quick]).map((b) => b.label)).toEqual([
      'Lowest PM2.5',
    ]);
    expect(routeBadges(quick, [clean, quick]).map((b) => b.label)).toEqual([
      'Fastest',
      'Direct',
    ]);
  });
  it('never labels an unrated route lowest, and skips comparative badges for a single route', () => {
    const flagged = makeRoute('u', {
      pm25: null,
      flags: { cleanest: true, fastest: false, direct: false },
    });
    expect(routeBadges(flagged, [flagged, quick])).toEqual([]);
    expect(routeBadges(clean, [clean]).map((b) => b.label)).toEqual([]);
  });
});

describe('evidenceChip and tones', () => {
  it('combines the source mix with confidence', () => {
    expect(evidenceChip(clean)).toEqual({
      label: 'Observed + modelled · High confidence',
      tone: 'green',
    });
    expect(evidenceChip(quick)).toEqual({
      label: 'Modelled along route · Medium confidence',
      tone: 'yellow',
    });
  });
  it('is honest about unrated routes', () => {
    expect(evidenceChip(unrated)).toEqual({
      label: 'Unrated · no air data along route',
      tone: 'slate',
    });
    expect(routeTileHue(unrated)).toBe('slate');
  });
  it('uses CPCB PM2.5 bands and slate for no value', () => {
    expect([30, 31, 60, 61, 90, 91].map(pm25Tone)).toEqual([
      'green',
      'yellow',
      'yellow',
      'orange',
      'orange',
      'red',
    ]);
    expect(pm25Tone(null)).toBe('slate');
  });
  it('matches the map line colours by role', () => {
    expect([clean, quick].map(routeTileHue)).toEqual(['green', 'blue']);
  });
});

describe('describeRouteError', () => {
  it('explains a 503 as missing server configuration and points at the README', () => {
    const view = describeRouteError('Route request failed (503).');
    expect(view.kind).toBe('not-configured');
    expect(view.body).toContain('OPENROUTESERVICE_API_KEY');
    expect(view.body).toContain('README');
    expect(view.body).toMatch(/never go in a VITE_/);
  });
  it('treats identical endpoints as a user fix, not a retry', () => {
    expect(
      describeRouteError('Start and destination are the same place.'),
    ).toMatchObject({ kind: 'same-place', retryable: false });
  });
  it('falls back to a generic retryable message that includes the cause', () => {
    const view = describeRouteError('Routes could not be loaded.');
    expect(view).toMatchObject({ kind: 'unavailable', retryable: true });
    expect(view.body).toContain('Routes could not be loaded.');
  });
  it('shows offline instead of a generic failure when the device is offline', () => {
    const view = describeRouteError('Routes could not be loaded.');
    expect(statusFromError(view, false).kind).toBe('offline');
    expect(statusFromError(view, true).kind).toBe('error');
    expect(
      statusFromError(describeRouteError('Route request failed (503).'), false)
        .kind,
    ).toBe('error');
  });
});

describe('pinnedLocation', () => {
  it('accepts points inside the Bengaluru bounds and names them with coordinates', () => {
    const result = pinnedLocation(12.9716, 77.5946);
    expect(result).toEqual({
      ok: true,
      point: {
        name: 'Pinned · 12.972°N, 77.595°E',
        lat: 12.9716,
        lng: 77.5946,
      },
    });
  });
  it('rejects points outside with a friendly message', () => {
    expect(pinnedLocation(19.076, 72.8777)).toEqual({
      ok: false,
      message: OUT_OF_BOUNDS_MESSAGE,
    });
    expect(OUT_OF_BOUNDS_MESSAGE).toMatch(/Bengaluru/);
  });
});
