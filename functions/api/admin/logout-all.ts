/** POST /api/admin/logout-all: changes the session epoch, so every signed-in browser is signed out. */
import {
  clearedCookie,
  rotateEpoch,
} from '../../../src/server/control/adminAuth';
import { writeLog } from '../../../src/server/control/adminState';
import type { PagesContext } from '../../../src/server/control/db';
import { jsonResponse } from '../../../src/server/http';

export const onRequestPost = async ({
  env,
}: PagesContext): Promise<Response> => {
  try {
    await rotateEpoch(env);
    await writeLog(env.DB!, ['Signed out everywhere']).catch(() => {});
  } catch {
    return jsonResponse({ error: 'Could not sign everyone out.' }, 503);
  }
  const res = jsonResponse({ ok: true });
  res.headers.set('set-cookie', clearedCookie());
  return res;
};
