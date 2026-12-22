/** The bindings the Functions use, and the small slice of D1 they need. Everything visitors do must work when `DB` is missing or failing. */

export interface D1Statement {
  bind(...values: unknown[]): D1Statement;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
  run(): Promise<unknown>;
}

export interface D1Database {
  prepare(sql: string): D1Statement;
  batch(statements: D1Statement[]): Promise<unknown[]>;
}

export interface Env {
  DB?: D1Database;
  /** Pages secrets. Never prefix these with VITE_. */
  ADMIN_PASSWORD?: string;
  /** The private end of the admin address. */
  ADMIN_PATH?: string;
  OPENROUTESERVICE_API_KEY?: string;
  DATA_GOV_IN_API_KEY?: string;
  CF_PAGES_COMMIT_SHA?: string;
  CF_PAGES_BRANCH?: string;
}

/** What a Pages Function receives. */
export interface PagesContext {
  request: Request;
  env: Env;
  waitUntil?: (promise: Promise<unknown>) => void;
}

/** UTC date, YYYY-MM-DD. */
export const utcDay = (now = Date.now()): string =>
  new Date(now).toISOString().slice(0, 10);

/** Minutes since the epoch. */
export const epochMinutes = (now = Date.now()): number =>
  Math.floor(now / 60_000);
