import { beforeEach, describe, expect, it, vi } from 'vitest';
import { makeRoute } from '../../mobile/lib/fixtures';
import {
  WATCH_HANDOFF_EVENT,
  WATCH_HANDOFF_KEY,
  buildWatchHandoff,
  readWatchHandoff,
  sendWatchHandoff,
  type WatchHandoff,
} from './handoff';

const origin = { name: 'Home', latitude: 12.9784, longitude: 77.6408 };
const destination = {
  name: 'Cubbon Park',
  latitude: 12.9763,
  longitude: 77.5929,
};
const now = new Date('2026-11-13T06:30:00.000Z');

beforeEach(() => window.localStorage.clear());

describe('watch handoff', () => {
  it('summarises a route without inventing values', () => {
    const route = makeRoute('r1', {
      name: 'Via Cubbon Road',
      pm25: 31.4,
      durationMinutes: 28.4,
      distanceKm: 6.94,
      mix: 'mixed',
      confidence: 'high',
    });
    expect(buildWatchHandoff(route, origin, destination, now)).toEqual({
      routeId: 'r1',
      name: 'Via Cubbon Road',
      durationMinutes: 28,
      distanceKm: 6.9,
      pm25: 31.4,
      sourceMix: 'mixed',
      confidence: 'high',
      origin,
      destination,
      sentAt: '2026-11-13T06:30:00.000Z',
    });
  });

  it('keeps unrated routes unrated (pm25 null)', () => {
    const handoff = buildWatchHandoff(
      makeRoute('u', { pm25: null }),
      origin,
      destination,
      now,
    );
    expect(handoff.pm25).toBeNull();
    expect(handoff.sourceMix).toBe('unrated');
  });

  it('stores under vayu.watchHandoff, dispatches vayu:watch-handoff, and reads back', () => {
    const listener = vi.fn();
    window.addEventListener(WATCH_HANDOFF_EVENT, listener);
    const handoff = buildWatchHandoff(
      makeRoute('r1'),
      origin,
      destination,
      now,
    );
    expect(sendWatchHandoff(handoff)).toBe(true);
    window.removeEventListener(WATCH_HANDOFF_EVENT, listener);

    expect(
      JSON.parse(window.localStorage.getItem(WATCH_HANDOFF_KEY) ?? 'null'),
    ).toEqual(handoff);
    expect(listener).toHaveBeenCalledOnce();
    expect(
      (listener.mock.calls[0][0] as CustomEvent<WatchHandoff>).detail,
    ).toEqual(handoff);
    expect(readWatchHandoff()).toEqual(handoff);
  });

  it('returns null when nothing was sent or the stored value is unusable', () => {
    expect(readWatchHandoff()).toBeNull();
    window.localStorage.setItem(WATCH_HANDOFF_KEY, '{not json');
    expect(readWatchHandoff()).toBeNull();
    window.localStorage.setItem(
      WATCH_HANDOFF_KEY,
      JSON.stringify({ routeId: 'x' }),
    );
    expect(readWatchHandoff()).toBeNull();
  });

  it('reports a storage failure but still notifies listeners', () => {
    const spy = vi
      .spyOn(window.localStorage, 'setItem')
      .mockImplementation(() => {
        throw new Error('quota');
      });
    const listener = vi.fn();
    window.addEventListener(WATCH_HANDOFF_EVENT, listener);
    expect(
      sendWatchHandoff(
        buildWatchHandoff(makeRoute('r1'), origin, destination, now),
      ),
    ).toBe(false);
    window.removeEventListener(WATCH_HANDOFF_EVENT, listener);
    expect(listener).toHaveBeenCalledOnce();
    spy.mockRestore();
  });
});
