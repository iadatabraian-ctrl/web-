-- Historial de recorrido: puntos de las últimas 24 h (se borra lo más viejo).
CREATE TABLE IF NOT EXISTS trail_points (
  user_id TEXT NOT NULL,
  ts INTEGER NOT NULL,
  lat REAL NOT NULL,
  lng REAL NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_trail_user_ts ON trail_points(user_id, ts);
