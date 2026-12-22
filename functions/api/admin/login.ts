/** POST /api/admin/login { password }. One generic error for every failure. */
import { login } from '../../../src/server/control/adminAuth';
import type { PagesContext } from '../../../src/server/control/db';
import { jsonResponse, readJsonBody } from '../../../src/server/http';

export const onRequestPost = async ({
  request,
  env,
}: PagesContext): Promise<Response> => {
  let attempt: unknown;
  try {
    attempt = ((await readJsonBody(request, 1024)) as { password?: unknown })
      ?.password;
  } catch {
    attempt = undefined;
  }
  const outcome = await login(request, env, attempt);
  if (outcome.ok) {
    const res = jsonResponse({ ok: true });
    res.headers.set('set-cookie', outcome.cookie);
    return res;
  }
  if (outcome.status === 429) {
    const res = jsonResponse({ error: 'Too many tries. Wait a while.' }, 429);
    res.headers.set('retry-after', String(outcome.retryAfter ?? 900));
    return res;
  }
  return jsonResponse(
    { error: 'Could not sign in.' },
    outcome.status === 503 ? 503 : 401,
  );
};
