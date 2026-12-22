/** POST /api/admin/logout: ends this browser's session. */
import { clearedCookie } from '../../../src/server/control/adminAuth';
import { jsonResponse } from '../../../src/server/http';

export const onRequestPost = (): Response => {
  const res = jsonResponse({ ok: true });
  res.headers.set('set-cookie', clearedCookie());
  return res;
};
