-- Memoria de direcciones (geocodificación inversa). Clave = coordenada redondeada (~10 m).
CREATE TABLE IF NOT EXISTS geo_cache (
  k TEXT PRIMARY KEY,
  short TEXT,
  name TEXT,
  full TEXT,
  ts INTEGER NOT NULL
);
