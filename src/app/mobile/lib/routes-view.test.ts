import { describe, expect, it } from 'vitest';
import { makeRoute } from './fixtures';
import {
  OUT_OF_BOUNDS_MESSAGE,
  describeRouteError,
  pinnedLocation,
  pm25Tone,
  rankRoutes,
  statusFromError,
} from './routes-view';

const clean = makeRoute('clean', {
  pm25: 22,
  durationMinutes: 38,
  flags: { cleanest: true, fastest: false, direct: false },
  visualRole: 'cleanest',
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

describe('tones', () => {
  it('uses India’s 24-hour PM2.5 bands and slate for no value', () => {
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
  it('accepts points inside India and names them without showing coordinates', () => {
    const result = pinnedLocation(12.9716, 77.5946);
    expect(result).toEqual({
      ok: true,
      point: {
        name: 'Pinned location',
        lat: 12.9716,
        lng: 77.5946,
      },
    });
  });
  it('rejects points outside with a friendly message', () => {
    expect(pinnedLocation(51.5, -0.12)).toEqual({
      ok: false,
      message: OUT_OF_BOUNDS_MESSAGE,
    });
    expect(OUT_OF_BOUNDS_MESSAGE).toMatch(/India/);
  });
});
