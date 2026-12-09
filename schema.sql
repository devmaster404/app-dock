-- What's on your App Dock? D1 schema. Apply: wrangler d1 execute app-dock --file schema.sql [--local]
CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, google_sub TEXT UNIQUE NOT NULL, handle TEXT UNIQUE NOT NULL, created INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, uid TEXT NOT NULL, created INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS docks (
  id TEXT PRIMARY KEY, uid TEXT NOT NULL, title TEXT NOT NULL, phone TEXT NOT NULL,
  apps TEXT NOT NULL,   -- JSON array of app names, in dock order
  icons TEXT NOT NULL,  -- JSON array of PNG data URLs cut from the user's own screenshot
  created INTEGER NOT NULL, hidden INTEGER NOT NULL DEFAULT 0,
  elo REAL NOT NULL DEFAULT 1200, wins INTEGER NOT NULL DEFAULT 0, games INTEGER NOT NULL DEFAULT 0,
  score_sum INTEGER NOT NULL DEFAULT 0, score_n INTEGER NOT NULL DEFAULT 0);
CREATE INDEX IF NOT EXISTS docks_created ON docks(created);
CREATE INDEX IF NOT EXISTS docks_uid ON docks(uid);
CREATE TABLE IF NOT EXISTS ratings (dock_id TEXT NOT NULL, voter TEXT NOT NULL, score INTEGER, reaction TEXT, created INTEGER NOT NULL, PRIMARY KEY (dock_id, voter));
CREATE TABLE IF NOT EXISTS comments (id TEXT PRIMARY KEY, dock_id TEXT NOT NULL, uid TEXT NOT NULL, text TEXT NOT NULL, created INTEGER NOT NULL, votes INTEGER NOT NULL DEFAULT 0, hidden INTEGER NOT NULL DEFAULT 0);
CREATE INDEX IF NOT EXISTS comments_dock ON comments(dock_id, votes);
CREATE TABLE IF NOT EXISTS comment_votes (comment_id TEXT NOT NULL, voter TEXT NOT NULL, PRIMARY KEY (comment_id, voter));
CREATE TABLE IF NOT EXISTS battle_votes (voter TEXT NOT NULL, a TEXT NOT NULL, b TEXT NOT NULL, winner TEXT NOT NULL, created INTEGER NOT NULL, PRIMARY KEY (voter, a, b));
CREATE TABLE IF NOT EXISTS reports (id TEXT PRIMARY KEY, dock_id TEXT, comment_id TEXT, voter TEXT NOT NULL, reason TEXT NOT NULL, created INTEGER NOT NULL);
