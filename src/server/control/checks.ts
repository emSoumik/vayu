/** The panel's "is it working?" probes. Answers are fixed phrases: no key, no URL with a key and no upstream body ever leaves here. */
import type { CheckResult, CheckTarget } from '../../shared/control';
import type { Env } from './db';
import { takeOrsSlot, takeValhallaSlot } from './orsGate';
import { getSettings } from './settings';
import { count } from './usage';
import { orsDirectionsUrl } from '../routeProviders';

const TIMEOUT_MS = 6_000;
const DATA_GOV_RESOURCE = '3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69';

export const CHECK_TARGETS: readonly CheckTarget[] = [
  'openrouteservice',
  'valhalla',
  'openmeteo',
  'datagov',
  'carto',
  'openfreemap',
];

const words = (status: number): string =>
  status >= 200 && status < 300
    ? 'Working'
    : status === 401 || status === 403
      ? 'Refused the key'
      : status === 429
        ? 'Out of quota right now'
        : `Answered with an error (${status})`;

async function probe(
  url: string,
  init: RequestInit = {},
): Promise<{ ok: boolean; detail: string }> {
  try {
    const response = await fetch(url, {
      ...init,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    await response.body?.cancel();
    return { ok: response.ok, detail: words(response.status) };
  } catch (error) {
    const slow = error instanceof Error && error.name === 'TimeoutError';
    return {
      ok: false,
      detail: slow ? 'Took too long' : 'Could not be reached',
    };
  }
}

async function run(
  target: CheckTarget,
  env: Env,
): Promise<{ ok: boolean; detail: string }> {
  switch (target) {
    case 'openrouteservice': {
      if (!env.OPENROUTESERVICE_API_KEY)
        return { ok: false, detail: 'No key is set' };
      // A real call, so it takes a real slot and shows in the day's count.
      if (!(await takeOrsSlot(env, await getSettings(env))))
        return { ok: false, detail: 'No call free right now (limit or pause)' };
      return probe(orsDirectionsUrl('walk'), {
        method: 'POST',
        headers: {
          authorization: env.OPENROUTESERVICE_API_KEY,
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          coordinates: [
            [77.5946, 12.9716],
            [77.5929, 12.9763],
          ],
          instructions: false,
        }),
      });
    }
    case 'valhalla':
      if (!(await takeValhallaSlot(env)))
        return { ok: false, detail: 'No call free right now' };
      return probe('https://valhalla1.openstreetmap.de/status');
    case 'openmeteo':
      return probe(
        'https://air-quality-api.open-meteo.com/v1/air-quality?latitude=12.97&longitude=77.59&current=pm2_5',
      );
    case 'datagov': {
      if (!env.DATA_GOV_IN_API_KEY)
        return { ok: false, detail: 'No key is set' };
      await count(env, 'stations');
      return probe(
        `https://api.data.gov.in/resource/${DATA_GOV_RESOURCE}?api-key=${encodeURIComponent(env.DATA_GOV_IN_API_KEY)}&format=json&limit=1`,
      );
    }
    case 'carto': {
      const { map } = await getSettings(env);
      const key = map.cartoKey
        ? `?key=${encodeURIComponent(map.cartoKey)}`
        : '';
      const result = await probe(
        `https://basemaps.cartocdn.com/gl/positron-gl-style/style.json${key}`,
      );
      return map.cartoKey
        ? result
        : { ...result, detail: `${result.detail} (no key set)` };
    }
    case 'openfreemap':
      return probe('https://tiles.openfreemap.org/styles/positron');
  }
}

export async function runCheck(
  target: CheckTarget,
  env: Env,
): Promise<CheckResult> {
  const started = Date.now();
  const { ok, detail } = await run(target, env);
  return { target, ok, ms: Date.now() - started, detail };
}
