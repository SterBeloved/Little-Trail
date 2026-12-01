-- Additive migration; preserves existing planner statistics.
PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS trail_teams (id TEXT PRIMARY KEY, name TEXT NOT NULL, join_code TEXT NOT NULL UNIQUE, created_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS trail_members (id TEXT PRIMARY KEY, team_id TEXT NOT NULL REFERENCES trail_teams(id), token_hash TEXT NOT NULL UNIQUE, nickname TEXT NOT NULL, role TEXT NOT NULL CHECK(role IN ('captain','member')), last_read INTEGER NOT NULL DEFAULT 0, joined_at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS trail_members_team ON trail_members(team_id);
CREATE TABLE IF NOT EXISTS trail_notices (id INTEGER PRIMARY KEY AUTOINCREMENT, team_id TEXT NOT NULL REFERENCES trail_teams(id), author_id TEXT NOT NULL REFERENCES trail_members(id), title TEXT NOT NULL, body TEXT NOT NULL, request_id TEXT NOT NULL, created_at INTEGER NOT NULL, UNIQUE(team_id, request_id));
CREATE INDEX IF NOT EXISTS trail_notices_team ON trail_notices(team_id, id DESC);
CREATE TABLE IF NOT EXISTS trail_team_limits (bucket TEXT PRIMARY KEY, attempts INTEGER NOT NULL, expires_at INTEGER NOT NULL);
