-- Live controls, usage counters and the shared station copy. Apply with:
--   npx wrangler d1 migrations apply vayu-control --remote

-- One row (id = 1): the owner's settings as JSON, plus the session epoch.
CREATE TABLE IF NOT EXISTS settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  json TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

-- Calls and refusals per UTC day. Kept 60 days.
CREATE TABLE IF NOT EXISTS usage (
  day TEXT NOT NULL,
  metric TEXT NOT NULL,
  n INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, metric)
);

-- Rate-limit counters. `key` is a hashed person or a provider name, `bucket` is the window start in minutes since the epoch. Kept 2 days. `bucket` leads the key so the cleanup reads only the rows it deletes.
CREATE TABLE IF NOT EXISTS hits (
  key TEXT NOT NULL,
  bucket INTEGER NOT NULL,
  n INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (bucket, key)
) WITHOUT ROWID;

-- One shared copy of the CPCB station readings (id = 1), refreshed by whichever request takes the lease.
CREATE TABLE IF NOT EXISTS station_copy (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  json TEXT NOT NULL,
  fetched_at TEXT,
  measured_at TEXT,
  count INTEGER NOT NULL DEFAULT 0,
  last_error TEXT,
  lease_until INTEGER NOT NULL DEFAULT 0
);

-- What the owner changed from the panel, in plain words.
CREATE TABLE IF NOT EXISTS admin_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  at TEXT NOT NULL,
  what TEXT NOT NULL
);
