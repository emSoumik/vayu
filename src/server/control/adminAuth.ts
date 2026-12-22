/** Admin sign-in and sessions. Closed unless a long password and the database are both present. */
import type { AdminAuthState } from '../../shared/control';
import type { Env } from './db';
import { bucketOf, releaseInDb, takeInDb } from './limits';
import { personKey, toHex } from './person';
import { readSettingsRow } from './settings';

export const COOKIE = '__Host-vayu_admin';
export const SESSION_SECONDS = 12 * 60 * 60;
const MIN_PASSWORD = 16;
const LOGIN_WINDOW_MIN = 15;
const LOGIN_FAILURES = 5;

const encoder = new TextEncoder();

export const passwordSet = (env: Env): boolean =>
  typeof env.ADMIN_PASSWORD === 'string' &&
  env.ADMIN_PASSWORD.length >= MIN_PASSWORD;

export const b64url = (bytes: ArrayBuffer | Uint8Array): string =>
  btoa(String.fromCharCode(...new Uint8Array(bytes)))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '');

/** Compares two equal-length byte strings without stopping at the first difference. */
function sameBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a[i] ^ b[i];
  return diff === 0;
}

const sha256 = async (text: string): Promise<Uint8Array> =>
  new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(text)));

/** Compares two texts without giving away how much of them matched. */
export const sameText = async (a: string, b: string): Promise<boolean> =>
  sameBytes(await sha256(a), await sha256(b));

export async function passwordMatches(
  env: Env,
  attempt: unknown,
): Promise<boolean> {
  if (!passwordSet(env) || typeof attempt !== 'string') return false;
  return sameText(attempt, env.ADMIN_PASSWORD!);
}

async function sign(env: Env, epoch: string, payload: string): Promise<string> {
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
      encoder.encode(`vayu-admin|${epoch}|${payload}`),
    ),
  );
}

/** `expiry.nonce.signature`. The signature covers the password and the epoch, so changing either ends every session. */
export async function makeSession(
  env: Env,
  epoch: string,
  now = Date.now(),
): Promise<string> {
  const expiry = Math.floor(now / 1000) + SESSION_SECONDS;
  const nonce = toHex(crypto.getRandomValues(new Uint8Array(12)));
  const payload = `${expiry}.${nonce}`;
  return `${payload}.${await sign(env, epoch, payload)}`;
}

export async function sessionValid(
  env: Env,
  epoch: string,
  token: string | null,
  now = Date.now(),
): Promise<boolean> {
  if (!token || !passwordSet(env) || !epoch) return false;
  const parts = token.split('.');
  if (parts.length !== 3) return false;
  const [expiry, nonce, signature] = parts;
  const seconds = Number(expiry);
  const nowSeconds = Math.floor(now / 1000);
  if (
    !/^\d{1,12}$/.test(expiry) ||
    seconds <= nowSeconds ||
    seconds > nowSeconds + SESSION_SECONDS + 60 ||
    !/^[0-9a-f]{24}$/.test(nonce)
  )
    return false;
  const expected = await sign(env, epoch, `${expiry}.${nonce}`);
  return sameBytes(encoder.encode(expected), encoder.encode(signature));
}

export function readCookie(request: Request, name: string): string | null {
  for (const part of (request.headers.get('cookie') ?? '').split(';')) {
    const at = part.indexOf('=');
    if (at > 0 && part.slice(0, at).trim() === name)
      return part.slice(at + 1).trim();
  }
  return null;
}

export const sessionCookie = (token: string): string =>
  `${COOKIE}=${token}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${SESSION_SECONDS}`;
export const clearedCookie = (): string =>
  `${COOKIE}=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0`;

/** Whether the database and its tables are there. */
export async function databaseReady(env: Env): Promise<boolean> {
  if (!env.DB) return false;
  try {
    await env.DB.prepare('SELECT 1 FROM settings LIMIT 1').first();
    await env.DB.prepare('SELECT 1 FROM hits LIMIT 1').first();
    await env.DB.prepare('SELECT 1 FROM admin_log LIMIT 1').first();
    return true;
  } catch {
    return false;
  }
}

/** The session epoch, read fresh from the database; created on first use. Throws if the database does. */
export async function readEpoch(env: Env, create = false): Promise<string> {
  const db = env.DB!;
  const row = await readSettingsRow(db);
  if (row.epoch || !create) return row.epoch;
  const epoch = toHex(crypto.getRandomValues(new Uint8Array(16)));
  await db
    .prepare(
      `INSERT INTO settings (id, json, updated_at) VALUES (1, ?, ?)
       ON CONFLICT(id) DO UPDATE SET json = json_set(json, '$.epoch', ?)
       WHERE json_extract(json, '$.epoch') IS NULL`,
    )
    .bind(JSON.stringify({ epoch }), new Date().toISOString(), epoch)
    .run();
  return (await readSettingsRow(db)).epoch;
}

/** Signs everyone out by changing the epoch. */
export async function rotateEpoch(env: Env): Promise<void> {
  await readEpoch(env, true);
  await env
    .DB!.prepare(
      `UPDATE settings SET json = json_set(json, '$.epoch', ?), updated_at = ? WHERE id = 1`,
    )
    .bind(
      toHex(crypto.getRandomValues(new Uint8Array(16))),
      new Date().toISOString(),
    )
    .run();
}

/** What a request may do. Anything unexpected is 'signed-out' or worse, never 'ok'. */
export async function authState(
  request: Request,
  env: Env,
): Promise<AdminAuthState> {
  if (!passwordSet(env)) return 'no-password';
  if (!(await databaseReady(env))) return 'no-database';
  try {
    const epoch = await readEpoch(env);
    return (await sessionValid(env, epoch, readCookie(request, COOKIE)))
      ? 'ok'
      : 'signed-out';
  } catch {
    return 'no-database';
  }
}

export type LoginOutcome =
  | { ok: true; cookie: string }
  | { ok: false; status: 401 | 429 | 503; retryAfter?: number };

/** Five wrong passwords per network per 15 minutes lock that network out. Counted before the check, so parallel guesses cannot slip through; a right password gives its slot back. */
export async function login(
  request: Request,
  env: Env,
  attempt: unknown,
): Promise<LoginOutcome> {
  if (!passwordSet(env) || !(await databaseReady(env)))
    return { ok: false, status: 503 };
  try {
    const db = env.DB!;
    const key = `login:${await personKey(request, env)}`;
    const bucket = bucketOf(LOGIN_WINDOW_MIN);
    if (!(await takeInDb(db, key, bucket, LOGIN_FAILURES)))
      return {
        ok: false,
        status: 429,
        retryAfter:
          LOGIN_WINDOW_MIN * 60 -
          (Math.floor(Date.now() / 1000) % (LOGIN_WINDOW_MIN * 60)),
      };
    if (!(await passwordMatches(env, attempt)))
      return { ok: false, status: 401 };
    await releaseInDb(db, key, bucket);
    return {
      ok: true,
      cookie: sessionCookie(await makeSession(env, await readEpoch(env, true))),
    };
  } catch {
    return { ok: false, status: 503 };
  }
}
