-- Isolated test database after pilot/schema.sql only. No client write access.
CREATE TABLE dc_best (
  board TEXT NOT NULL,
  subject TEXT NOT NULL REFERENCES dc_account(subject) ON DELETE CASCADE,
  score INTEGER NOT NULL CHECK(score>0 AND score<=9007199254740991),
  received_ms INTEGER NOT NULL CHECK(received_ms>0),
  PRIMARY KEY(board,subject)
) STRICT;
CREATE INDEX dc_best_order ON dc_best(board,score DESC,received_ms,subject);
