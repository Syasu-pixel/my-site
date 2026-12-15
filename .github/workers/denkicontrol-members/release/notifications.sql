-- Only for the isolated member database. Verified destinations are encrypted.
CREATE TABLE dc_pending_address(request_key TEXT PRIMARY KEY REFERENCES dc_challenge(request_key) ON DELETE CASCADE,box TEXT NOT NULL,lang TEXT NOT NULL) STRICT;
CREATE TABLE dc_address(subject TEXT PRIMARY KEY REFERENCES dc_account(subject) ON DELETE CASCADE,box TEXT NOT NULL,lang TEXT NOT NULL) STRICT;
CREATE TABLE dc_delivery(id TEXT PRIMARY KEY DEFAULT(lower(hex(randomblob(16)))),recipient TEXT NOT NULL,box TEXT NOT NULL,lang TEXT NOT NULL,kind TEXT NOT NULL,deadline INTEGER,created INTEGER DEFAULT(unixepoch()),retry INTEGER DEFAULT 0,attempts INTEGER DEFAULT 0) STRICT;
CREATE INDEX dc_delivery_time ON dc_delivery(retry,created);
CREATE TRIGGER dc_confirm_address AFTER INSERT ON dc_session BEGIN
 INSERT OR REPLACE INTO dc_address(subject,box,lang)
 SELECT NEW.subject,p.box,p.lang FROM dc_pending_address p JOIN dc_challenge c USING(request_key)
 JOIN dc_identity i ON i.mail_key=c.mail_key WHERE i.subject=NEW.subject AND c.consumed IS NOT NULL;
END;
CREATE TRIGGER dc_request_notice AFTER UPDATE OF closed_at ON dc_account WHEN OLD.closed_at IS NOT NEW.closed_at BEGIN
 SELECT CASE WHEN NOT EXISTS(SELECT 1 FROM dc_address WHERE subject=NEW.subject) THEN RAISE(ABORT,'contact missing') END;
 INSERT INTO dc_delivery(recipient,box,lang,kind,deadline)
 SELECT subject,box,lang,CASE WHEN NEW.closed_at IS NULL THEN 'cancelled' ELSE 'requested' END,NEW.closed_at+2592000 FROM dc_address WHERE subject=NEW.subject;
END;
CREATE TRIGGER dc_complete_notice BEFORE DELETE ON dc_account WHEN OLD.closed_at IS NOT NULL BEGIN
 INSERT INTO dc_delivery(recipient,box,lang,kind) SELECT subject,box,lang,'purged' FROM dc_address WHERE subject=OLD.subject;
END;
