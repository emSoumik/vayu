/** POST /api/admin/check { target }: one probe of a provider, 20 a minute at most. */
import type { CheckTarget } from '../../../src/shared/control';
import { CHECK_TARGETS, runCheck } from '../../../src/server/control/checks';
import type { PagesContext } from '../../../src/server/control/db';
import { takeSlot } from '../../../src/server/control/limits';
import { jsonResponse, readJsonBody } from '../../../src/server/http';

export const onRequestPost = async ({
  request,
  env,
}: PagesContext): Promise<Response> => {
  let target: unknown;
  try {
    target = ((await readJsonBody(request, 1024)) as { target?: unknown })
      ?.target;
  } catch {
    target = undefined;
  }
  if (!CHECK_TARGETS.includes(target as CheckTarget))
    return jsonResponse({ error: 'Unknown service.' }, 400);
  if (!(await takeSlot(env, 'admin-check', 1, 20)))
    return jsonResponse({ error: 'Too many checks. Wait a minute.' }, 429);
  return jsonResponse(await runCheck(target as CheckTarget, env));
};
