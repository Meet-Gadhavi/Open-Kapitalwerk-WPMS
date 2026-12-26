CREATE TABLE IF NOT EXISTS kw_users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS kw_sessions (
  token TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_kw_sessions_user_id ON kw_sessions(user_id);

CREATE TABLE IF NOT EXISTS kw_user_data (
  user_id TEXT PRIMARY KEY,
  portfolios_json TEXT NOT NULL,
  active_portfolio_id TEXT NOT NULL,
  accounts_json TEXT NOT NULL,
  wallet_json TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
