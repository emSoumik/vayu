/** A D1 stand-in for tests, backed by node:sqlite and the real migration. */
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import type { D1Database, D1Statement } from './db';

type Value = string | number | null;

export function fakeDb(
  options: { failing?: () => boolean } = {},
): D1Database & {
  raw: DatabaseSync;
} {
  const raw = new DatabaseSync(':memory:');
  raw.exec(readFileSync('migrations/0001_control.sql', 'utf8'));
  const guard = () => {
    if (options.failing?.()) throw new Error('database down');
  };
  const statement = (sql: string, values: Value[] = []): D1Statement => ({
    bind: (...next) => statement(sql, next as Value[]),
    async first<T>() {
      guard();
      return (raw.prepare(sql).get(...values) as T | undefined) ?? null;
    },
    async all<T>() {
      guard();
      return { results: raw.prepare(sql).all(...values) as T[] };
    },
    async run() {
      guard();
      return raw.prepare(sql).run(...values);
    },
  });
  return {
    raw,
    prepare: (sql) => statement(sql),
    async batch(list) {
      guard();
      return Promise.all(list.map((s) => s.run()));
    },
  };
}
