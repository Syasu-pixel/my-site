-- Pilot only, one ticket per account. No game progress or input history here.
CREATE TABLE dc_line_run(
 subject TEXT PRIMARY KEY REFERENCES dc_account(subject) ON DELETE CASCADE,
 scope TEXT NOT NULL REFERENCES dc_session(scope) ON DELETE CASCADE,
 id TEXT NOT NULL UNIQUE,seed INTEGER NOT NULL,started INTEGER NOT NULL
) STRICT;
