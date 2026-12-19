-- Fechas importantes compartidas (calendario) con hora opcional, repetición anual y aviso.
CREATE TABLE IF NOT EXISTS dates (
  id TEXT PRIMARY KEY,
  couple_id TEXT NOT NULL,
  title TEXT NOT NULL,
  icon TEXT NOT NULL,
  date TEXT NOT NULL,          -- YYYY-MM-DD
  time TEXT,                   -- HH:MM o NULL (todo el día)
  repeat INTEGER NOT NULL DEFAULT 0,
  remind_min INTEGER,          -- minutos antes (0,15,60,180,1440) o NULL sin aviso
  tz INTEGER NOT NULL DEFAULT 180, -- getTimezoneOffset() del que la creó
  last_fired INTEGER NOT NULL DEFAULT 0,
  created_by TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_dates_couple ON dates(couple_id);
