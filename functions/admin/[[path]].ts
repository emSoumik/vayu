/** The admin page. Only its private address gets it; every other path here is answered as if this file did not exist. */
import type { Env } from '../../src/server/control/db';
import { openDoor } from '../../src/server/control/adminDoor';

interface Ctx {
  request: Request;
  env: Env & { ASSETS: { fetch(input: URL | Request): Promise<Response> } };
  next: () => Promise<Response>;
}

export const onRequest = async ({
  request,
  env,
  next,
}: Ctx): Promise<Response> => {
  const url = new URL(request.url);
  const cookie =
    request.method === 'GET' ? await openDoor(env, url.pathname) : null;
  if (!cookie) return next();
  const page = await env.ASSETS.fetch(new URL('/', url));
  const html = (await page.text()).replace(
    '<head>',
    '<head><meta name="vayu-page" content="controls" />',
  );
  const headers = new Headers(page.headers);
  for (const name of ['etag', 'content-length', 'content-encoding'])
    headers.delete(name);
  headers.set('content-type', 'text/html; charset=utf-8');
  headers.set('cache-control', 'no-store');
  headers.set('referrer-policy', 'no-referrer');
  headers.set('x-robots-tag', 'noindex, nofollow');
  headers.append('set-cookie', cookie);
  return new Response(html, { status: 200, headers });
};
