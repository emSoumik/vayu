import { afterEach, describe, expect, it, vi } from 'vitest';
import { currentPosition, isApproximate, nameForFix } from './position';

type Ask = (
  ok: PositionCallback,
  err: PositionErrorCallback,
  options?: PositionOptions,
) => void;
const stub = (ask: Ask) => {
  const getCurrentPosition = vi.fn(ask);
  vi.stubGlobal('navigator', {
    ...navigator,
    geolocation: { getCurrentPosition },
  });
  return getCurrentPosition;
};
const fix = (accuracy: number) =>
  ({
    coords: { latitude: 12.97, longitude: 77.59, accuracy },
  }) as GeolocationPosition;
const fail = (code: number) =>
  ({ code, message: '' }) as GeolocationPositionError;

describe('currentPosition', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('returns an approximate fix with its accuracy and never asks for high accuracy', async () => {
    const ask = stub((ok) => ok(fix(6000)));
    expect(await currentPosition()).toEqual({
      ok: true,
      fix: { latitude: 12.97, longitude: 77.59, accuracy: 6000 },
    });
    expect(ask.mock.calls[0][2]?.enableHighAccuracy).toBe(false);
  });

  it.each([2, 3])(
    'tries again after error %i, accepting an older fix',
    async (code) => {
      let n = 0;
      const ask = stub((ok, err) => (n++ ? ok(fix(3000)) : err(fail(code))));
      expect((await currentPosition()).ok).toBe(true);
      expect(ask).toHaveBeenCalledTimes(2);
      expect(ask.mock.calls[1][2]!.maximumAge!).toBeGreaterThan(
        ask.mock.calls[0][2]!.maximumAge!,
      );
    },
  );

  it('takes a refusal as final', async () => {
    const ask = stub((_ok, err) => err(fail(1)));
    expect(await currentPosition()).toMatchObject({
      ok: false,
      error: { code: 1 },
    });
    expect(ask).toHaveBeenCalledTimes(1);
  });
});

describe('naming a fix', () => {
  const here = { name: 'Indiranagar', area: 'Bengaluru, Karnataka' };

  it('uses the neighbourhood for a precise fix and the town for an approximate one', () => {
    expect(isApproximate({ accuracy: 30 })).toBe(false);
    expect(isApproximate({})).toBe(false);
    expect(isApproximate({ accuracy: 5000 })).toBe(true);
    expect(nameForFix(here, false)).toEqual(here);
    expect(nameForFix(here, true)).toEqual({
      name: 'Bengaluru',
      area: 'Karnataka',
    });
    expect(nameForFix({ name: 'Ooty', area: '' }, true)).toEqual({
      name: 'Ooty',
    });
  });
});
