/** Per-day counters the owner reads in the panel, and the daily cap for the paid provider. */
import type { UsageDay, UsageMetric } from '../../shared/control';
import type { D1Database, Env } from './db';
import { utcDay } from './db';
import { memoryTake } from './limits';

export const METRICS: readonly UsageMetric[] = [
  'ors',
  'backup',
  'cached',
  'limited',
  'busy',
  'stations',
];

/** Adds `n` to today's count. Never throws and never blocks a visitor on failure. */
export async function count(
  env: Env,
  metric: UsageMetric,
  n = 1,
): Promise<void> {
  if (!env.DB) return;
  try {
    await env.DB.prepare(
      `INSERT INTO usage (day, metric, n) VALUES (?, ?, ?)
       ON CONFLICT(day, metric) DO UPDATE SET n = n + excluded.n`,
    )
      .bind(utcDay(), metric, n)
      .run();
  } catch {
    /* counters are best effort */
  }
}

const FLUSH_MS = 20_000;
const pending = new Map<UsageMetric, { n: number; flushedAt: number }>();

/** Counts something anyone can cause cheaply. Writes at most once per 20 seconds per isolate, so a flood can't use up the database's daily writes. */
export async function countBatched(
  env: Env,
  metric: UsageMetric,
  now = Date.now(),
): Promise<void> {
  const slot = pending.get(metric) ?? { n: 0, flushedAt: 0 };
  pending.set(metric, slot);
  slot.n += 1;
  if (now - slot.flushedAt < FLUSH_MS) return;
  const { n } = slot;
  slot.n = 0;
  slot.flushedAt = now;
  await count(env, metric, n);
}

export function clearPendingCounts(): void {
  pending.clear();
}

/** Takes one of today's `cap` slots for `metric`, atomically. Without a database: an in-memory day count. With a failing one: no slot. */
export async function takeDaily(
  env: Env,
  metric: UsageMetric,
  cap: number,
): Promise<boolean> {
  if (cap < 1) return false;
  const day = utcDay();
  if (env.DB) {
    try {
      const row = await env.DB.prepare(
        `INSERT INTO usage (day, metric, n) VALUES (?, ?, 1)
         ON CONFLICT(day, metric) DO UPDATE SET n = n + 1 WHERE n < ?
         RETURNING n`,
      )
        .bind(day, metric, cap)
        .first<{ n: number }>();
      return row !== null;
    } catch {
      return false;
    }
  }
  return memoryTake(`day|${metric}`, Number(day.replaceAll('-', '')), cap);
}

/** The last `days` UTC days, newest first, today always present. Throws if the database does. */
export async function readUsage(
  db: D1Database,
  days = 7,
  now = Date.now(),
): Promise<UsageDay[]> {
  const list = Array.from({ length: days }, (_, i) =>
    utcDay(now - i * 86_400_000),
  );
  const { results } = await db
    .prepare('SELECT day, metric, n FROM usage WHERE day >= ?')
    .bind(list[list.length - 1])
    .all<{ day: string; metric: string; n: number }>();
  return list.map((day) => {
    const counts = Object.fromEntries(
      METRICS.map((metric) => [metric, 0]),
    ) as Record<UsageMetric, number>;
    for (const row of results)
      if (row.day === day && METRICS.includes(row.metric as UsageMetric))
        counts[row.metric as UsageMetric] = row.n;
    return { day, counts };
  });
}
