-- Ubicación de cada salida (recuerdo), para el mapa de recuerdos. Nullable.
ALTER TABLE outings ADD COLUMN lat REAL;
ALTER TABLE outings ADD COLUMN lng REAL;
