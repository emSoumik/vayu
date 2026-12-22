/** What the admin panel reads (state) and how its changes are written down in plain words. */
import type { AdminState, ControlSettings } from '../../shared/control';
import type { D1Database, Env } from './db';
import { readSettingsRow } from './settings';
import { readUsage } from './usage';

export async function buildState(env: Env): Promise<AdminState> {
  const db = env.DB!;
  const [{ settings }, usage, copy, log] = await Promise.all([
    readSettingsRow(db),
    readUsage(db, 7),
    db
      .prepare(
        'SELECT count, fetched_at, measured_at, last_error FROM station_copy WHERE id = 1',
      )
      .first<{
        count: number;
        fetched_at: string | null;
        measured_at: string | null;
        last_error: string | null;
      }>(),
    db
      .prepare('SELECT at, what FROM admin_log ORDER BY id DESC LIMIT 10')
      .all<{ at: string; what: string }>(),
  ]);
  return {
    settings,
    usage,
    stations: {
      hasKey: !!env.DATA_GOV_IN_API_KEY,
      count: copy?.count ?? 0,
      fetchedAt: copy?.fetched_at ?? null,
      measuredAt: copy?.measured_at ?? null,
      lastError: copy?.last_error ?? null,
    },
    routes: { hasKey: !!env.OPENROUTESERVICE_API_KEY },
    log: log.results,
    build: {
      commit: env.CF_PAGES_COMMIT_SHA ?? null,
      branch: env.CF_PAGES_BRANCH ?? null,
    },
    now: new Date().toISOString(),
  };
}

const onOff = (value: boolean) => (value ? 'on' : 'off');

function openHouseWords(value: string | null): string {
  if (value === null) return 'off';
  if (value === 'on') return 'on until switched off';
  const hours = Math.max(
    1,
    Math.round((Date.parse(value) - Date.now()) / 3_600_000),
  );
  return `on for ${hours === 1 ? '1 hour' : `${hours} hours`}`;
}

/** One plain-English line per changed field. Never includes the CARTO key itself. */
export function describeChanges(
  before: ControlSettings,
  after: ControlSettings,
): string[] {
  const lines: string[] = [];
  const number = (label: string, from: number, to: number) => {
    if (from !== to) lines.push(`${label} ${from} to ${to}`);
  };
  const flag = (label: string, from: boolean, to: boolean) => {
    if (from !== to) lines.push(`${label} turned ${onOff(to)}`);
  };
  flag('Routes', before.routes.enabled, after.routes.enabled);
  number('Daily route limit', before.routes.dailyCap, after.routes.dailyCap);
  number(
    'Route limit per minute',
    before.routes.minuteCap,
    after.routes.minuteCap,
  );
  number(
    'Trips per person per minute',
    before.routes.personPerMinute,
    after.routes.personPerMinute,
  );
  number(
    'Trips per person per day',
    before.routes.personPerDay,
    after.routes.personPerDay,
  );
  flag('Station readings', before.stations.enabled, after.stations.enabled);
  flag(
    'Station readings leading Today',
    before.stations.lead,
    after.stations.lead,
  );
  number(
    'Station radius (km)',
    before.stations.radiusKm,
    after.stations.radiusKm,
  );
  if (before.map.provider !== after.map.provider)
    lines.push(`Map provider ${before.map.provider} to ${after.map.provider}`);
  if (before.map.cartoKey !== after.map.cartoKey)
    lines.push(after.map.cartoKey ? 'CARTO key changed' : 'CARTO key removed');
  if (before.openHouse !== after.openHouse)
    lines.push(`Open house ${openHouseWords(after.openHouse)}`);
  return lines;
}

/** Writes lines to the log and keeps the newest 200. */
export async function writeLog(db: D1Database, lines: string[]): Promise<void> {
  if (lines.length === 0) return;
  const at = new Date().toISOString();
  await db.batch([
    ...lines.map((line) =>
      db
        .prepare('INSERT INTO admin_log (at, what) VALUES (?, ?)')
        .bind(at, line),
    ),
    db.prepare(
      'DELETE FROM admin_log WHERE id <= (SELECT MAX(id) FROM admin_log) - 200',
    ),
  ]);
}
