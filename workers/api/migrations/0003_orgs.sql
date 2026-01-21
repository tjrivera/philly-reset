CREATE TABLE IF NOT EXISTS orgs (
  id TEXT NOT NULL PRIMARY KEY,
  name TEXT NOT NULL,
  mission TEXT,
  website TEXT,
  issue_tags TEXT,
  source TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_orgs_name ON orgs (name);
