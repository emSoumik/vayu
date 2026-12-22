/** An anonymous per-day key for one person. The raw IP is never stored, logged or returned. */
import type { Env } from './db';
import { utcDay } from './db';

const encoder = new TextEncoder();

export const toHex = (bytes: ArrayBuffer | Uint8Array): string =>
  Array.from(new Uint8Array(bytes), (b) =>
    b.toString(16).padStart(2, '0'),
  ).join('');

/** IPv4 as is; IPv6 cut to its /64, because one home or phone gets a whole /64. */
export function networkOf(ip: string): string {
  const mapped = /^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/i.exec(ip);
  if (mapped) return mapped[1];
  if (!ip.includes(':')) return ip;
  const [head, tail = ''] = ip.toLowerCase().split('::');
  const first = head ? head.split(':') : [];
  const last = tail ? tail.split(':') : [];
  const groups = ip.includes('::')
    ? [
        ...first,
        ...Array(Math.max(0, 8 - first.length - last.length)).fill('0'),
        ...last,
      ]
    : first;
  return `${groups
    .slice(0, 4)
    .map((g) => g.padStart(4, '0'))
    .join(':')}::/64`;
}

/** HMAC-SHA-256 of (UTC date + network), keyed with a secret. Truncated: enough to tell people apart, no use as an address. */
export async function personKey(
  request: Request,
  env: Env,
  now = Date.now(),
): Promise<string> {
  const ip = request.headers.get('cf-connecting-ip') ?? 'local';
  const secret = env.ADMIN_PASSWORD || env.OPENROUTESERVICE_API_KEY || 'vayu';
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const mac = await crypto.subtle.sign(
    'HMAC',
    key,
    encoder.encode(`${utcDay(now)}|${networkOf(ip)}`),
  );
  return toHex(mac).slice(0, 32);
}
