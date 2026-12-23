PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  pass_salt TEXT NOT NULL,
  pass_hash TEXT NOT NULL,
  couple_id TEXT,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS couples (
  id TEXT PRIMARY KEY,
  created_at INTEGER NOT NULL
);

-- Código de invitación de un solo uso, vence a las 48 h.
CREATE TABLE IF NOT EXISTS invites (
  code TEXT PRIMARY KEY,
  couple_id TEXT NOT NULL REFERENCES couples(id),
  created_by TEXT NOT NULL REFERENCES users(id),
  expires_at INTEGER NOT NULL,
  used_at INTEGER
);

-- Cada persona controla su propio estado de compartición.
CREATE TABLE IF NOT EXISTS sharing (
  user_id TEXT PRIMARY KEY REFERENCES users(id),
  enabled INTEGER NOT NULL DEFAULT 0,
  paused_until INTEGER,
  updated_at INTEGER NOT NULL
);

-- Última posición (fase 2 la escribe).
CREATE TABLE IF NOT EXISTS last_location (
  user_id TEXT PRIMARY KEY REFERENCES users(id),
  lat REAL NOT NULL,
  lng REAL NOT NULL,
  accuracy REAL,
  battery INTEGER,
  ts INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_users_couple ON users(couple_id);

-- Tokens de dispositivo para push (FCM). Una persona puede tener varios.
CREATE TABLE IF NOT EXISTS device_tokens (
  token TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_device_tokens_user ON device_tokens(user_id);
CREATE TABLE IF NOT EXISTS trail_points (
  user_id TEXT NOT NULL,
  ts INTEGER NOT NULL,
  lat REAL NOT NULL,
  lng REAL NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_trail_user_ts ON trail_points(user_id, ts);
CREATE TABLE IF NOT EXISTS geo_cache (
  k TEXT PRIMARY KEY,
  short TEXT,
  name TEXT,
  full TEXT,
  ts INTEGER NOT NULL
);
-- Lugar de cada tramo "juntos" (donde empezó)
ALTER TABLE together_state ADD COLUMN lat REAL;
ALTER TABLE together_state ADD COLUMN lng REAL;
ALTER TABLE together_sessions ADD COLUMN lat REAL;
ALTER TABLE together_sessions ADD COLUMN lng REAL;
ALTER TABLE sharing ADD COLUMN mood TEXT;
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
CREATE TABLE IF NOT EXISTS notif_prefs (
  user_id TEXT PRIMARY KEY REFERENCES users(id),
  master INTEGER NOT NULL DEFAULT 1,
  hug INTEGER NOT NULL DEFAULT 1,
  msg INTEGER NOT NULL DEFAULT 1,
  places INTEGER NOT NULL DEFAULT 1,
  stop INTEGER NOT NULL DEFAULT 1,
  dates INTEGER NOT NULL DEFAULT 1,
  near INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS near_alert (
  couple_id TEXT PRIMARY KEY,
  armed INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS app_versions (
  user_id TEXT PRIMARY KEY REFERENCES users(id),
  version TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS inbox (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL,
  kind TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  ts INTEGER NOT NULL,
  read INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS inbox_user ON inbox(user_id, ts DESC);

-- v13: llegada confirmada tras 40 s dentro del lugar
-- v14: planes (migrate-v14.sql)
