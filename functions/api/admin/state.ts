/** GET /api/admin/state: settings, usage, station copy, log and build. */
import { buildState } from '../../../src/server/control/adminState';
import type { PagesContext } from '../../../src/server/control/db';
import { jsonResponse } from '../../../src/server/http';

export const onRequestGet = async ({
  env,
}: PagesContext): Promise<Response> => {
  try {
    return jsonResponse(await buildState(env));
  } catch {
    return jsonResponse({ error: 'The database did not answer.' }, 503);
  }
};
