-- Bloques 2, 3 y 4: lugares, horas juntos, salidas con fotos.
PRAGMA foreign_keys = ON;

-- Lugares de la pareja (casa, iglesia, trabajo...). Compartidos por los dos.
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
CREATE INDEX IF NOT EXISTS idx_places_couple ON places(couple_id);

-- En qué lugar está cada persona ahora (para detectar llegadas/salidas).
CREATE TABLE IF NOT EXISTS presence (
  user_id TEXT PRIMARY KEY,
  place_id TEXT,
  since INTEGER
);

-- Estado actual de cercanía de la pareja (si están juntos y desde cuándo).
CREATE TABLE IF NOT EXISTS together_state (
  couple_id TEXT PRIMARY KEY,
  together INTEGER NOT NULL DEFAULT 0,
  since INTEGER
);

-- Tramos ya cerrados en que estuvieron juntos (>= 10 min cuentan).
CREATE TABLE IF NOT EXISTS together_sessions (
  id TEXT PRIMARY KEY,
  couple_id TEXT NOT NULL,
  start INTEGER NOT NULL,
  end INTEGER NOT NULL,
  seconds INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_together_couple ON together_sessions(couple_id, start);

-- Salidas (momentos juntos) con sus fotos.
CREATE TABLE IF NOT EXISTS outings (
  id TEXT PRIMARY KEY,
  couple_id TEXT NOT NULL,
  title TEXT NOT NULL,
  note TEXT,
  taken_at INTEGER NOT NULL,
  created_by TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_outings_couple ON outings(couple_id, taken_at);

CREATE TABLE IF NOT EXISTS photos (
  id TEXT PRIMARY KEY,
  outing_id TEXT NOT NULL,
  couple_id TEXT NOT NULL,
  r2_key TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_photos_outing ON photos(outing_id);
