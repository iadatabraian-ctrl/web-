-- v15: cápsulas (mensajes que se abren al llegar a un lugar o en una fecha)
CREATE TABLE IF NOT EXISTS capsules (id TEXT PRIMARY KEY, couple_id TEXT NOT NULL, from_id TEXT NOT NULL, to_id TEXT NOT NULL, kind TEXT NOT NULL, text TEXT NOT NULL DEFAULT '', photo TEXT, audio TEXT, postcard TEXT, lat REAL, lng REAL, radius INTEGER NOT NULL DEFAULT 100, place_name TEXT NOT NULL DEFAULT '', icon TEXT NOT NULL DEFAULT 'corazon', open_at INTEGER, armed INTEGER NOT NULL DEFAULT 1, near_since INTEGER, unlocked_at INTEGER, opened_at INTEGER, created_at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS capsules_to ON capsules(to_id, unlocked_at);
CREATE INDEX IF NOT EXISTS capsules_couple ON capsules(couple_id, created_at);
CREATE TABLE IF NOT EXISTS capsule_ai (couple_id TEXT NOT NULL, day TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (couple_id, day));
