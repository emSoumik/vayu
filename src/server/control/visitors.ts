/** Per-person limits on new trips. Cache hits never come here. */
import type { ControlSettings } from '../../shared/control';
import type { Env } from './db';
import { takeSlot } from './limits';
import { personKey } from './person';

/** 0 when the person may go ahead, else the seconds to wait. */
export async function personWait(
  request: Request,
  env: Env,
  settings: ControlSettings,
  now = Date.now(),
): Promise<number> {
  const key = await personKey(request, env, now);
  const { personPerMinute, personPerDay } = settings.routes;
  if (!(await takeSlot(env, `m:${key}`, 1, personPerMinute)))
    return 60 - Math.floor((now / 1000) % 60);
  if (!(await takeSlot(env, `d:${key}`, 1440, personPerDay)))
    return Math.min(3600, 86_400 - Math.floor((now / 1000) % 86_400));
  return 0;
}
