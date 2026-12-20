CREATE TABLE IF NOT EXISTS app_versions (
  user_id TEXT PRIMARY KEY REFERENCES users(id),
  version TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);
