-- Empty, isolated invitation test database ONLY. Never apply to the two owner databases.
CREATE TABLE dc_gate(id INTEGER PRIMARY KEY CHECK(id=1),opened INTEGER NOT NULL DEFAULT 0 CHECK(opened IN(0,1)),version INTEGER NOT NULL DEFAULT 0) STRICT;
INSERT INTO dc_gate(id) VALUES(1);
CREATE TABLE dc_number(ordinal INTEGER PRIMARY KEY CHECK(ordinal BETWEEN 16 AND 1099511627774),code TEXT NOT NULL UNIQUE CHECK(code=printf('%010X',ordinal)),kind TEXT NOT NULL CHECK(kind='regular'),subject TEXT NOT NULL UNIQUE,mail_key TEXT UNIQUE,terms TEXT NOT NULL) STRICT;
CREATE TABLE dc_account(subject TEXT PRIMARY KEY REFERENCES dc_number(subject),state TEXT NOT NULL DEFAULT 'active',until_at INTEGER NOT NULL DEFAULT 0,closed_at INTEGER,last_active INTEGER NOT NULL) STRICT;
CREATE TRIGGER create_account AFTER INSERT ON dc_number BEGIN
 INSERT INTO dc_account(subject,last_active) VALUES(new.subject,unixepoch());
END;
CREATE TABLE dc_challenge (
  request_key TEXT PRIMARY KEY NOT NULL,
  mail_key TEXT NOT NULL,
  proof TEXT NOT NULL,
  expires INTEGER NOT NULL,
  tries INTEGER NOT NULL DEFAULT 0 CHECK(tries BETWEEN 0 AND 5),
  consumed TEXT UNIQUE
) STRICT;
CREATE INDEX dc_challenge_mail ON dc_challenge(mail_key);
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

-- Keep the reservation guard. Access requires BOTH a verified identity AND a valid session.
CREATE TABLE dc_session (
  session_key TEXT PRIMARY KEY NOT NULL,
  scope TEXT UNIQUE NOT NULL,
  subject TEXT NOT NULL REFERENCES dc_identity(subject),
  signed_at INTEGER NOT NULL,
  persistent INTEGER NOT NULL CHECK(persistent IN(0,1)),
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

CREATE UNIQUE INDEX identity_mail ON dc_identity(mail_key);
CREATE UNIQUE INDEX profile_name ON dc_profile(json_extract(details,'$.normalized')) WHERE json_extract(details,'$.normalized')!='';
CREATE TABLE dc_hold(name TEXT PRIMARY KEY,subject TEXT NOT NULL,until_at INTEGER NOT NULL) STRICT;
CREATE TABLE dc_meter(day TEXT PRIMARY KEY,sent INTEGER NOT NULL DEFAULT 0,failed INTEGER NOT NULL DEFAULT 0,sync INTEGER NOT NULL DEFAULT 0,attempts INTEGER NOT NULL DEFAULT 0) STRICT;
CREATE TABLE dc_review(id INTEGER PRIMARY KEY AUTOINCREMENT,subject TEXT NOT NULL,kind TEXT NOT NULL CHECK(kind IN('画像','通報')),note TEXT NOT NULL,photo TEXT,opened INTEGER NOT NULL,reporter TEXT) STRICT;
CREATE UNIQUE INDEX one_picture ON dc_review(subject) WHERE kind='画像';
CREATE UNIQUE INDEX one_report ON dc_review(subject,reporter) WHERE kind='通報';
CREATE TABLE dc_audit(id INTEGER PRIMARY KEY,stamp INTEGER NOT NULL,actor TEXT NOT NULL,number TEXT NOT NULL,action TEXT NOT NULL,reason TEXT NOT NULL,nonce TEXT NOT NULL UNIQUE) STRICT;
CREATE TABLE dc_backup(id TEXT PRIMARY KEY,stamp INTEGER NOT NULL,bytes INTEGER NOT NULL) STRICT;
CREATE TABLE dc_picture(subject TEXT PRIMARY KEY,photo TEXT NOT NULL) STRICT;
CREATE TRIGGER queue_photo AFTER INSERT ON dc_profile WHEN json_extract(new.details,'$.photo')!='' BEGIN
 INSERT INTO dc_review(subject,kind,note,photo,opened) VALUES(new.subject,'画像','新しい画像',json_extract(new.details,'$.photo'),unixepoch());
END;
CREATE TRIGGER change_photo AFTER UPDATE ON dc_profile WHEN json_extract(new.details,'$.photo')<>json_extract(old.details,'$.photo') BEGIN
 DELETE FROM dc_review WHERE subject=new.subject AND kind='画像';
 DELETE FROM dc_picture WHERE subject=new.subject AND json_extract(new.details,'$.photo')='';
 INSERT INTO dc_review(subject,kind,note,photo,opened) SELECT new.subject,'画像','変更画像',json_extract(new.details,'$.photo'),unixepoch() WHERE json_extract(new.details,'$.photo')!='';
END;
CREATE TRIGGER hold_name AFTER UPDATE ON dc_profile WHEN json_extract(new.details,'$.normalized')<>json_extract(old.details,'$.normalized') AND json_extract(old.details,'$.normalized')!='' BEGIN
 INSERT INTO dc_hold(name,subject,until_at) VALUES(json_extract(old.details,'$.normalized'),new.subject,new.renamed_at+2592000)
 ON CONFLICT(name) DO UPDATE SET subject=excluded.subject,until_at=excluded.until_at;
END;
CREATE TRIGGER admin_decision AFTER INSERT ON dc_audit BEGIN
 UPDATE dc_gate SET version=version+1, opened=CASE new.action WHEN '受付を停止' THEN 0 WHEN '受付を再開' THEN 1 ELSE opened END;
 UPDATE dc_account SET until_at=CASE new.action WHEN '停止解除' THEN 0 WHEN '30日間停止' THEN new.stamp+2592000 ELSE new.stamp+604800 END WHERE subject=(SELECT subject FROM dc_number WHERE code=new.number) AND new.action IN ('停止解除','7日間停止','30日間停止');
 DELETE FROM dc_session WHERE subject=(SELECT subject FROM dc_number WHERE code=new.number) AND new.action IN ('7日間停止','30日間停止');
END;

-- Delete dependent rows within the same statement. Board and proof use ON DELETE CASCADE.
CREATE INDEX dc_closure_due ON dc_account(closed_at,subject) WHERE closed_at IS NOT NULL;
CREATE TRIGGER dc_retire_regular AFTER DELETE ON dc_account BEGIN
 SELECT CASE WHEN OLD.closed_at IS NULL OR NOT EXISTS(
   SELECT 1 FROM dc_number WHERE subject=OLD.subject AND kind='regular'
 ) THEN RAISE(ABORT,'not closing') END;
 DELETE FROM dc_challenge WHERE mail_key IN (
  SELECT mail_key FROM dc_number WHERE subject=OLD.subject
  UNION SELECT mail_key FROM dc_identity WHERE subject=OLD.subject);
 DELETE FROM dc_session WHERE subject=OLD.subject;
 DELETE FROM dc_profile WHERE subject=OLD.subject;
 DELETE FROM dc_save WHERE subject=OLD.subject;
 DELETE FROM dc_hold WHERE subject=OLD.subject;
 DELETE FROM dc_review WHERE subject=OLD.subject OR reporter=OLD.subject;
 DELETE FROM dc_picture WHERE subject=OLD.subject;
 DELETE FROM dc_identity WHERE subject=OLD.subject;
 UPDATE dc_audit SET number='',reason='[removed]' WHERE number=(SELECT code FROM dc_number WHERE subject=OLD.subject);
 UPDATE dc_number SET subject='retired:'||code,mail_key=NULL,terms='' WHERE subject=OLD.subject;
 UPDATE dc_gate SET version=version+1 WHERE id=1;
END;
