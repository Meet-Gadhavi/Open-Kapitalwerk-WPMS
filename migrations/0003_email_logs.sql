CREATE TABLE IF NOT EXISTS kw_email_logs (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  entry_id TEXT NOT NULL,
  kind TEXT NOT NULL,
  occurrence_iso TEXT NOT NULL,
  sent_at TEXT NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_kw_email_dedupe
  ON kw_email_logs(user_id, entry_id, kind, occurrence_iso);
