-- Esquema completo (base vacía). Las bases existentes se actualizan con migrate-vN.sql.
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
CREATE TABLE IF NOT EXISTS invites (
  code TEXT PRIMARY KEY,
  couple_id TEXT NOT NULL REFERENCES couples(id),
  created_by TEXT NOT NULL REFERENCES users(id),
  expires_at INTEGER NOT NULL,
  used_at INTEGER
);
CREATE TABLE IF NOT EXISTS sharing (
  user_id TEXT PRIMARY KEY REFERENCES users(id),
  enabled INTEGER NOT NULL DEFAULT 0,
  paused_until INTEGER,
  updated_at INTEGER NOT NULL
, mood TEXT);
CREATE TABLE IF NOT EXISTS last_location (
  user_id TEXT PRIMARY KEY REFERENCES users(id),
  lat REAL NOT NULL,
  lng REAL NOT NULL,
  accuracy REAL,
  battery INTEGER,
  ts INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS device_tokens (
  token TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  updated_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS trail_points (
  user_id TEXT NOT NULL,
  ts INTEGER NOT NULL,
  lat REAL NOT NULL,
  lng REAL NOT NULL
);
CREATE TABLE IF NOT EXISTS geo_cache (
  k TEXT PRIMARY KEY,
  short TEXT,
  name TEXT,
  full TEXT,
  ts INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS dates (
  id TEXT PRIMARY KEY,
  couple_id TEXT NOT NULL,
  title TEXT NOT NULL,
  icon TEXT NOT NULL,
  date TEXT NOT NULL,          
  time TEXT,                   
  repeat INTEGER NOT NULL DEFAULT 0,
  remind_min INTEGER,          
  tz INTEGER NOT NULL DEFAULT 180, 
  last_fired INTEGER NOT NULL DEFAULT 0,
  created_by TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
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
CREATE TABLE IF NOT EXISTS places (
  id TEXT PRIMARY KEY,
  couple_id TEXT NOT NULL,
  name TEXT NOT NULL,
  icon TEXT NOT NULL,
  lat REAL NOT NULL,
  lng REAL NOT NULL,
  radius INTEGER NOT NULL DEFAULT 150,
  created_by TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS presence (
  user_id TEXT PRIMARY KEY,
  place_id TEXT,
  since INTEGER
, pending_place TEXT, pending_since INTEGER);
CREATE TABLE IF NOT EXISTS together_state (
  couple_id TEXT PRIMARY KEY,
  together INTEGER NOT NULL DEFAULT 0,
  since INTEGER
, lat REAL, lng REAL);
CREATE TABLE IF NOT EXISTS together_sessions (
  id TEXT PRIMARY KEY,
  couple_id TEXT NOT NULL,
  start INTEGER NOT NULL,
  end INTEGER NOT NULL,
  seconds INTEGER NOT NULL
, lat REAL, lng REAL);
CREATE TABLE IF NOT EXISTS outings (
  id TEXT PRIMARY KEY,
  couple_id TEXT NOT NULL,
  title TEXT NOT NULL,
  note TEXT,
  taken_at INTEGER NOT NULL,
  created_by TEXT NOT NULL,
  created_at INTEGER NOT NULL
, lat REAL, lng REAL);
CREATE TABLE IF NOT EXISTS photos (
  id TEXT PRIMARY KEY,
  outing_id TEXT NOT NULL,
  couple_id TEXT NOT NULL,
  r2_key TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS plans (id TEXT PRIMARY KEY, couple_id TEXT NOT NULL, title TEXT NOT NULL, cat TEXT NOT NULL DEFAULT 'otro', place_id TEXT, when_ts INTEGER, note TEXT NOT NULL DEFAULT '', done INTEGER NOT NULL DEFAULT 0, done_at INTEGER, created_by TEXT NOT NULL, created_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS capsules (id TEXT PRIMARY KEY, couple_id TEXT NOT NULL, from_id TEXT NOT NULL, to_id TEXT NOT NULL, kind TEXT NOT NULL, text TEXT NOT NULL DEFAULT '', photo TEXT, audio TEXT, postcard TEXT, lat REAL, lng REAL, radius INTEGER NOT NULL DEFAULT 100, place_name TEXT NOT NULL DEFAULT '', icon TEXT NOT NULL DEFAULT 'corazon', open_at INTEGER, armed INTEGER NOT NULL DEFAULT 1, near_since INTEGER, unlocked_at INTEGER, opened_at INTEGER, created_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS capsule_ai (couple_id TEXT NOT NULL, day TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (couple_id, day));
CREATE INDEX IF NOT EXISTS idx_users_couple ON users(couple_id);
CREATE INDEX IF NOT EXISTS idx_device_tokens_user ON device_tokens(user_id);
CREATE INDEX IF NOT EXISTS idx_trail_user_ts ON trail_points(user_id, ts);
CREATE INDEX IF NOT EXISTS idx_dates_couple ON dates(couple_id);
CREATE INDEX IF NOT EXISTS inbox_user ON inbox(user_id, ts DESC);
CREATE INDEX IF NOT EXISTS idx_places_couple ON places(couple_id);
CREATE INDEX IF NOT EXISTS idx_together_couple ON together_sessions(couple_id, start);
CREATE INDEX IF NOT EXISTS idx_outings_couple ON outings(couple_id, taken_at);
CREATE INDEX IF NOT EXISTS idx_photos_outing ON photos(outing_id);
CREATE INDEX IF NOT EXISTS plans_couple ON plans(couple_id, done, when_ts);
CREATE INDEX IF NOT EXISTS capsules_to ON capsules(to_id, unlocked_at);
CREATE INDEX IF NOT EXISTS capsules_couple ON capsules(couple_id, created_at);
