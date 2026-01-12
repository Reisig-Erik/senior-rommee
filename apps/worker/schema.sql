-- Senior Rommee Database Schema
-- D1 SQLite Database

-- Gast-Spieler
CREATE TABLE IF NOT EXISTS guests (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  avatar_index INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  last_seen_at INTEGER
);

-- Index für schnelle Suche nach Namen
CREATE INDEX IF NOT EXISTS idx_guests_name ON guests(name);

-- Registrierte Benutzer (optional, für spätere Erweiterung)
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  avatar_url TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

-- Sitzungen
CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT,
  guest_id TEXT,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (guest_id) REFERENCES guests(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_guest_id ON sessions(guest_id);
CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires_at);

-- Spiel-Historie (optional für spätere Statistiken)
CREATE TABLE IF NOT EXISTS game_history (
  id TEXT PRIMARY KEY,
  created_at INTEGER NOT NULL,
  ended_at INTEGER,
  winner_id TEXT,
  player_count INTEGER NOT NULL,
  duration_seconds INTEGER
);

-- Spieler in Spiel-Historie
CREATE TABLE IF NOT EXISTS game_players (
  id TEXT PRIMARY KEY,
  game_id TEXT NOT NULL,
  player_id TEXT NOT NULL, -- guest_id oder user_id
  player_name TEXT NOT NULL,
  player_type TEXT NOT NULL CHECK (player_type IN ('human', 'ai')),
  final_score INTEGER,
  is_winner INTEGER NOT NULL DEFAULT 0,
  FOREIGN KEY (game_id) REFERENCES game_history(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_game_players_game ON game_players(game_id);
CREATE INDEX IF NOT EXISTS idx_game_players_player ON game_players(player_id);

-- Cleanup: Alte Gäste löschen (nach 30 Tagen Inaktivität)
-- Wird per Cron Job ausgeführt
-- DELETE FROM guests WHERE last_seen_at < strftime('%s', 'now') - 2592000;
