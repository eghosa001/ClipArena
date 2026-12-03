CREATE TABLE IF NOT EXISTS campaigns (
  id TEXT PRIMARY KEY,
  source TEXT NOT NULL,
  marketplace TEXT NOT NULL,
  title TEXT NOT NULL,
  campaign_url TEXT,
  budget_remaining REAL,
  payment_rate REAL,
  competition_score REAL,
  viral_score REAL,
  difficulty_score REAL,
  duration_score REAL,
  application_score REAL,
  minimum_views_score REAL,
  nigeria_eligible INTEGER NOT NULL DEFAULT 0,
  withdrawal_accessible INTEGER NOT NULL DEFAULT 0,
  content_permission_confirmed INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'active',
  score REAL NOT NULL DEFAULT 0,
  raw_json TEXT,
  first_seen_at TEXT NOT NULL,
  last_seen_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_campaign_score ON campaigns(status, score DESC);
CREATE INDEX IF NOT EXISTS idx_campaign_marketplace ON campaigns(marketplace, status);

CREATE TABLE IF NOT EXISTS submissions (
  id TEXT PRIMARY KEY,
  campaign_id TEXT NOT NULL,
  platform TEXT NOT NULL,
  post_url TEXT,
  status TEXT NOT NULL DEFAULT 'draft',
  views INTEGER NOT NULL DEFAULT 0,
  approved_earnings REAL NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (campaign_id) REFERENCES campaigns(id)
);

CREATE TABLE IF NOT EXISTS withdrawals (
  id TEXT PRIMARY KEY,
  marketplace TEXT NOT NULL,
  amount REAL NOT NULL,
  currency TEXT NOT NULL DEFAULT 'USD',
  status TEXT NOT NULL DEFAULT 'pending',
  requested_at TEXT,
  completed_at TEXT
);
