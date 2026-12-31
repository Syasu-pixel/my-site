-- Apply only to the isolated pilot, after schema.sql and leaderboard.sql.
CREATE TABLE IF NOT EXISTS dc_volt_run(
 subject TEXT PRIMARY KEY REFERENCES dc_account(subject) ON DELETE CASCADE,
 scope TEXT NOT NULL REFERENCES dc_session(scope) ON DELETE CASCADE,
 id TEXT NOT NULL UNIQUE,seed INTEGER NOT NULL,started INTEGER NOT NULL,
 board TEXT NOT NULL,mode INTEGER NOT NULL,speed INTEGER NOT NULL,kit INTEGER NOT NULL,arena INTEGER NOT NULL
) STRICT;