CREATE TABLE IF NOT EXISTS plans (id TEXT PRIMARY KEY, couple_id TEXT NOT NULL, title TEXT NOT NULL, cat TEXT NOT NULL DEFAULT 'otro', place_id TEXT, when_ts INTEGER, note TEXT NOT NULL DEFAULT '', done INTEGER NOT NULL DEFAULT 0, done_at INTEGER, created_by TEXT NOT NULL, created_at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS plans_couple ON plans(couple_id, done, when_ts);
