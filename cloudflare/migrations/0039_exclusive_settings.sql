-- Private server-only storage for admin-rotatable Exclusive Collection invitation code
-- Falls back to env.EXCLUSIVE_ACCESS_CODE when empty; never exposed on public endpoints.

CREATE TABLE IF NOT EXISTS exclusive_settings (
  key TEXT PRIMARY KEY,
  access_code TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

INSERT OR IGNORE INTO exclusive_settings (key, access_code) VALUES ('default', '');
