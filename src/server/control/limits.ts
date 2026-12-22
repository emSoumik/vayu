/** Counters that cannot be overspent. Each check-and-take is ONE SQL statement, so two requests never both get the last slot. With no database, visitors get a smaller in-memory counter. When a database fails, per-person limits do the same, but a provider's budget stays shut: many isolates counting alone would overspend it. */
import type { D1Database, Env } from './db';
import { epochMinutes } from './db';

const MEMORY_MAX = 5_000;
const memory = new Map<string, { bucket: number; n: number }>();

export function clearLimitMemory(): void {
  memory.clear();
}

/** Counts in this isolate only. True while `cap` is not yet reached in this bucket. */
export function memoryTake(key: string, bucket: number, cap: number): boolean {
  const slot = memory.get(key);
  if (!slot || slot.bucket !== bucket) {
    if (memory.size >= MEMORY_MAX && !slot) {
      for (const [k, v] of memory) if (v.bucket !== bucket) memory.delete(k);
      if (memory.size >= MEMORY_MAX) {
        const oldest = memory.keys().next().value;
        if (oldest !== undefined) memory.delete(oldest);
      }
    }
    memory.set(key, { bucket, n: 1 });
    return cap >= 1;
  }
  if (slot.n >= cap) return false;
  slot.n += 1;
  return true;
}

/** Window start, in minutes since the epoch, for a window of `windowMin` minutes. */
export const bucketOf = (windowMin: number, now = Date.now()): number =>
  Math.floor(epochMinutes(now) / windowMin) * windowMin;

/** Takes one slot in D1 if fewer than `cap` are taken. Throws if the database does. */
export async function takeInDb(
  db: D1Database,
  key: string,
  bucket: number,
  cap: number,
): Promise<boolean> {
  if (cap < 1) return false;
  const row = await db
    .prepare(
      `INSERT INTO hits (key, bucket, n) VALUES (?, ?, 1)
       ON CONFLICT(key, bucket) DO UPDATE SET n = n + 1 WHERE n < ?
       RETURNING n`,
    )
    .bind(key, bucket, cap)
    .first<{ n: number }>();
  return row !== null;
}

/** Gives a slot back (a sign-in that worked). Best effort. */
export async function releaseInDb(
  db: D1Database,
  key: string,
  bucket: number,
): Promise<void> {
  await db
    .prepare('UPDATE hits SET n = MAX(n - 1, 0) WHERE key = ? AND bucket = ?')
    .bind(key, bucket)
    .run();
}

/**
 * Visitor-side take. Never throws: no database means the in-memory counter, capped at
 * `memoryCap` (default `cap`) per isolate. `onDbError` says what a failing database means.
 */
export async function takeSlot(
  env: Env,
  key: string,
  windowMin: number,
  cap: number,
  memoryCap = cap,
  onDbError: 'memory' | 'refuse' = 'memory',
): Promise<boolean> {
  const bucket = bucketOf(windowMin);
  if (env.DB) {
    try {
      return await takeInDb(env.DB, key, bucket, cap);
    } catch {
      if (onDbError === 'refuse') return false;
    }
  }
  return memoryTake(`${key}|${windowMin}`, bucket, memoryCap);
}

/** Housekeeping, about 1 request in 100: drop counters nobody will read again. Never throws. */
export async function maybePrune(
  env: Env,
  waitUntil?: (promise: Promise<unknown>) => void,
  random: () => number = Math.random,
): Promise<void> {
  const db = env.DB;
  if (!db || random() >= 0.01) return;
  const job = (async () => {
    try {
      const nowMin = epochMinutes();
      const oldDay = new Date(Date.now() - 60 * 86_400_000)
        .toISOString()
        .slice(0, 10);
      await db.batch([
        db.prepare('DELETE FROM hits WHERE bucket < ?').bind(nowMin - 2 * 1440),
        db.prepare('DELETE FROM usage WHERE day < ?').bind(oldDay),
      ]);
    } catch {
      /* housekeeping only */
    }
  })();
  if (waitUntil) waitUntil(job);
  else await job;
}
