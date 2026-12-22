/** GET /api/admin/session: whether this browser is signed in, and nothing else. */
import { authState } from '../../../src/server/control/adminAuth';
import type { PagesContext } from '../../../src/server/control/db';
import { jsonResponse } from '../../../src/server/http';

export const onRequestGet = async ({
  request,
  env,
}: PagesContext): Promise<Response> =>
  jsonResponse({ auth: await authState(request, env) });
