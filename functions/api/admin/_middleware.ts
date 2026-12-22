/** The one guard for the admin API. Everything except sign-in and the session check needs a valid session; anything doubtful is refused. */
import { authState } from '../../../src/server/control/adminAuth';
import type { Env } from '../../../src/server/control/db';
import { jsonResponse } from '../../../src/server/http';

const OPEN = new Set(['/api/admin/login', '/api/admin/session']);

export const onRequest = async ({
  request,
  env,
  next,
}: {
  request: Request;
  env: Env;
  next: () => Promise<Response>;
}): Promise<Response> => {
  const { pathname } = new URL(request.url);
  if (!OPEN.has(pathname)) {
    const auth = await authState(request, env);
    if (auth !== 'ok')
      return jsonResponse(
        {
          error:
            auth === 'signed-out'
              ? 'Sign in first.'
              : 'Admin is not available.',
        },
        auth === 'signed-out' ? 401 : 503,
      );
  }
  const res = await next();
  const out = new Response(res.body, res);
  out.headers.set('cache-control', 'no-store');
  return out;
};
