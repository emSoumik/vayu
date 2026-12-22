/** A named edge cache shared by every request in one data centre. It is not reachable from outside, and keys are hashes, so coordinates never appear in them. A no-op where `caches` does not exist. */
import { toHex } from './control/person';

interface NamedCache {
  match(key: string): Promise<Response | undefined>;
  put(key: string, response: Response): Promise<void>;
}
interface CacheStorageLike {
  open(name: string): Promise<NamedCache>;
}

const encoder = new TextEncoder();

async function keyUrl(namespace: string, parts: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', encoder.encode(parts));
  return `https://cache.vayu.invalid/${namespace}/${toHex(digest)}`;
}

async function open(): Promise<NamedCache | null> {
  const storage = (globalThis as { caches?: CacheStorageLike }).caches;
  if (!storage) return null;
  try {
    return await storage.open('vayu');
  } catch {
    return null;
  }
}

/** The cached text, or null. Never throws. */
export async function sharedGet(
  namespace: string,
  parts: string,
): Promise<string | null> {
  try {
    const cache = await open();
    if (!cache) return null;
    const hit = await cache.match(await keyUrl(namespace, parts));
    return hit ? await hit.text() : null;
  } catch {
    return null;
  }
}

/** Stores text for `ttlSeconds`. Never throws. */
export async function sharedPut(
  namespace: string,
  parts: string,
  body: string,
  ttlSeconds: number,
): Promise<void> {
  try {
    const cache = await open();
    if (!cache) return;
    await cache.put(
      await keyUrl(namespace, parts),
      new Response(body, {
        headers: {
          'cache-control': `public, max-age=${ttlSeconds}`,
          'content-type': 'text/plain; charset=utf-8',
        },
      }),
    );
  } catch {
    /* a cache that cannot be written is just a miss */
  }
}
