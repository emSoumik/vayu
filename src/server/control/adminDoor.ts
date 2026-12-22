/** The admin page's private address, `/admin/<ADMIN_PATH>`. Opening it leaves a cookie, and without that cookie every admin route answers like a page that does not exist. This hides the panel; the password is what protects it. */
import type { Env } from './db';
import { b64url, passwordSet, readCookie, sameText } from './adminAuth';

export const DOOR_COOKIE = '__Host-vayu_door';
const DOOR_SECONDS = 30 * 86_400;
const encoder = new TextEncoder();

/** At least 16 letters, digits, dashes or underscores. Anything else keeps the panel shut. */
const doorSet = (env: Env): boolean =>
  passwordSet(env) && /^[\w-]{16,128}$/.test(env.ADMIN_PATH ?? '');

/** Signed with the password over the address, so changing either one closes the door again. */
async function doorToken(env: Env): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(env.ADMIN_PASSWORD!),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  return b64url(
    await crypto.subtle.sign(
      'HMAC',
      key,
      encoder.encode(`vayu-door|${env.ADMIN_PATH}`),
    ),
  );
}

/** The cookie to set when `pathname` is the private address, else null. */
export async function openDoor(
  env: Env,
  pathname: string,
): Promise<string | null> {
  const attempt = /^\/admin\/([\w-]+)\/?$/.exec(pathname)?.[1];
  if (!attempt || !doorSet(env)) return null;
  if (!(await sameText(attempt, env.ADMIN_PATH!))) return null;
  return `${DOOR_COOKIE}=${await doorToken(env)}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${DOOR_SECONDS}`;
}

/** Whether this browser has opened the private address. */
export async function throughDoor(
  request: Request,
  env: Env,
): Promise<boolean> {
  const cookie = readCookie(request, DOOR_COOKIE);
  if (!cookie || !doorSet(env)) return false;
  return sameText(cookie, await doorToken(env));
}
