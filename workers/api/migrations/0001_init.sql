CREATE TABLE IF NOT EXISTS follows (
  user_id TEXT NOT NULL,
  org_id TEXT NOT NULL,
  actions TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (user_id, org_id)
);

CREATE INDEX IF NOT EXISTS idx_follows_user_id ON follows (user_id);
