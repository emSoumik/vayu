/** Who may spend OpenRouteService and Valhalla calls. Every real call takes its own slot, so the caps hold however many requests arrive together. */
import type { Env } from './db';
import { takeSlot } from './limits';
import { takeDaily } from './usage';
import type { ControlSettings } from '../../shared/control';

/** Without a database each isolate allows this many a minute. */
const ORS_MEMORY_PER_MINUTE = 10;
const VALHALLA_PER_MINUTE = 60;
const VALHALLA_MEMORY_PER_MINUTE = 20;
const RATE_LIMITED_MS = 60_000;
const REFUSED_MS = 10 * 60_000;

let orsDownUntil = 0;

export function resetOrsGate(): void {
  orsDownUntil = 0;
}

/** Remember a refusal so the next requests skip straight to the backup. */
export function noteOrsStatus(status: number, now = Date.now()): void {
  if (status === 429)
    orsDownUntil = Math.max(orsDownUntil, now + RATE_LIMITED_MS);
  else if (status === 401 || status === 403)
    orsDownUntil = Math.max(orsDownUntil, now + REFUSED_MS);
}

export const orsPaused = (now = Date.now()): boolean => now < orsDownUntil;

/** Takes one ORS call (minute cap, then day cap). Counts it as used. */
export async function takeOrsSlot(
  env: Env,
  settings: ControlSettings,
): Promise<boolean> {
  if (!env.OPENROUTESERVICE_API_KEY || orsPaused()) return false;
  const { minuteCap, dailyCap } = settings.routes;
  const free = await takeSlot(
    env,
    'ors',
    1,
    minuteCap,
    ORS_MEMORY_PER_MINUTE,
    'refuse',
  );
  if (!free) return false;
  return takeDaily(env, 'ors', dailyCap);
}

/** One call to the volunteer-run Valhalla server, 60 a minute across all of Vayu. */
export function takeValhallaSlot(env: Env): Promise<boolean> {
  return takeSlot(
    env,
    'valhalla',
    1,
    VALHALLA_PER_MINUTE,
    VALHALLA_MEMORY_PER_MINUTE,
  );
}
