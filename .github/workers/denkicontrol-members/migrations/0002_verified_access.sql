-- Apply after checking 0001. No personal details, general registration or administrator grants.
CREATE TABLE dc_challenge (
  request_key TEXT PRIMARY KEY NOT NULL,
  mail_key TEXT NOT NULL,
  proof TEXT NOT NULL,
  expires INTEGER NOT NULL,
  tries INTEGER NOT NULL DEFAULT 0 CHECK(tries BETWEEN 0 AND 5),
  consumed TEXT UNIQUE
) STRICT;
CREATE INDEX dc_challenge_ttl ON dc_challenge(expires);
CREATE TABLE dc_limit (
  bucket TEXT PRIMARY KEY NOT NULL,
  hits INTEGER NOT NULL,
  expires INTEGER NOT NULL
) STRICT;
CREATE INDEX dc_limit_ttl ON dc_limit(expires);
CREATE TABLE dc_identity (
  subject TEXT PRIMARY KEY NOT NULL REFERENCES dc_account(subject),
  mail_key TEXT NOT NULL,
  verified_at INTEGER NOT NULL
) STRICT;
CREATE TRIGGER dc_identity_lock BEFORE UPDATE ON dc_identity
BEGIN SELECT RAISE(ABORT,'identity is pinned'); END;
CREATE TRIGGER dc_identity_guard BEFORE INSERT ON dc_identity
WHEN EXISTS(SELECT 1 FROM dc_identity WHERE subject=NEW.subject)
BEGIN SELECT RAISE(ABORT,'identity is pinned'); END;
CREATE TRIGGER dc_identity_keep BEFORE DELETE ON dc_identity
BEGIN SELECT RAISE(ABORT,'identity is pinned'); END;
-- Keep the reservation guard. Access requires BOTH a verified identity AND a valid session.
CREATE TABLE dc_session (
  session_key TEXT PRIMARY KEY NOT NULL,
  scope TEXT UNIQUE NOT NULL,
  subject TEXT NOT NULL REFERENCES dc_identity(subject),
  expires INTEGER NOT NULL
) STRICT;
CREATE INDEX dc_session_ttl ON dc_session(expires);
CREATE INDEX dc_session_subject ON dc_session(subject);
CREATE TABLE dc_profile (
  subject TEXT PRIMARY KEY NOT NULL REFERENCES dc_identity(subject),
  revision INTEGER NOT NULL DEFAULT 0,
  renamed_at INTEGER,
  details TEXT NOT NULL CHECK(json_valid(details))
) STRICT;
CREATE TABLE dc_save (
  subject TEXT NOT NULL REFERENCES dc_identity(subject),
  game TEXT NOT NULL,
  slot INTEGER NOT NULL CHECK(slot BETWEEN 1 AND 10),
  revision INTEGER NOT NULL CHECK(revision>0),
  written_at INTEGER NOT NULL,
  payload TEXT CHECK(payload IS NULL OR (json_valid(payload) AND length(CAST(payload AS BLOB))<=131072)),
  PRIMARY KEY(subject,game,slot)
) STRICT;
