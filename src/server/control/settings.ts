/** The owner's settings, read from D1 through a short per-isolate cache. With no database, or when it fails, visitors get the last good copy, else the defaults. */
import {
  DEFAULT_SETTINGS,
  parseSettings,
  type ControlSettings,
} from '../../shared/control';
import type { D1Database, Env } from './db';

const TTL_MS = 15_000;
const RETRY_MS = 3_000;
const READ_TIMEOUT_MS = 2_000;

interface Row {
  settings: ControlSettings;
  /** Random value mixed into session signatures; changing it signs everyone out. */
  epoch: string;
}

const DEFAULT_ROW: Row = { settings: DEFAULT_SETTINGS, epoch: '' };

let cached: { db: D1Database | undefined; row: Row; until: number } | null =
  null;
let inFlight: { db: D1Database | undefined; promise: Promise<Row> } | null =
  null;

function parseRow(json: string | undefined): Row {
  if (!json) return DEFAULT_ROW;
  try {
    const raw = JSON.parse(json) as { epoch?: unknown };
    return {
      settings: parseSettings(raw),
      epoch: typeof raw.epoch === 'string' ? raw.epoch : '',
    };
  } catch {
    return DEFAULT_ROW;
  }
}

/** Reads the row straight from D1 (no cache). Throws if the database does. */
export async function readSettingsRow(db: D1Database): Promise<Row> {
  const found = await db
    .prepare('SELECT json FROM settings WHERE id = 1')
    .first<{ json: string }>();
  return parseRow(found?.json);
}

async function load(env: Env): Promise<Row> {
  const db = env.DB;
  if (!db) return DEFAULT_ROW;
  if (inFlight?.db === db) return inFlight.promise;
  // Every request in this isolate waits on this one read, so it must always end.
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('Timed out.')), READ_TIMEOUT_MS);
  });
  const promise = Promise.race([readSettingsRow(db), timeout])
    .then((row) => {
      cached = { db, row, until: Date.now() + TTL_MS };
      return row;
    })
    .catch(() => {
      // Keep serving the last good copy: a database blip must not lift the owner's limits.
      const last = cached?.db === db ? cached.row : DEFAULT_ROW;
      cached = { db, row: last, until: Date.now() + RETRY_MS };
      return last;
    })
    .finally(() => {
      clearTimeout(timer);
      if (inFlight?.promise === promise) inFlight = null;
    });
  inFlight = { db, promise };
  return promise;
}

async function getRow(env: Env): Promise<Row> {
  if (cached && cached.db === env.DB && Date.now() < cached.until)
    return cached.row;
  return load(env);
}

/** Never throws, never waits more than one database read per 15 seconds per isolate. */
export async function getSettings(env: Env): Promise<ControlSettings> {
  return (await getRow(env)).settings;
}

/** Stores new settings. The session epoch stays whatever the row holds now, so a save can't undo a "sign out everywhere". Throws if the database does. */
export async function saveSettings(
  env: Env,
  settings: ControlSettings,
): Promise<void> {
  if (!env.DB) throw new Error('No database.');
  await env.DB.prepare(
    `INSERT INTO settings (id, json, updated_at) VALUES (1, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       json = json_set(excluded.json, '$.epoch', json_extract(settings.json, '$.epoch')),
       updated_at = excluded.updated_at`,
  )
    .bind(JSON.stringify(settings), new Date().toISOString())
    .run();
  clearSettingsCache();
}

export function clearSettingsCache(): void {
  cached = null;
  inFlight = null;
}
