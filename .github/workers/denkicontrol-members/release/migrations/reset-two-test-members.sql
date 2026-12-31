-- ONLY the production live regular-member database, after owner approval,
-- explicitly approved test IDs 10/11, gated signup and fresh backup.
-- Run as ONE transactional D1 batch/migration. Never statement-by-statement.
-- No personal/official DB. Stop on any unexpected issued user.
CREATE TABLE dc_number_reset_guard(ok INTEGER NOT NULL CHECK(ok=1)) STRICT;
INSERT INTO dc_number_reset_guard VALUES (
 (SELECT opened FROM dc_gate WHERE id=1)=0
 AND (SELECT COUNT(*) FROM dc_number)=2
 AND (SELECT COUNT(*) FROM dc_number WHERE kind='regular' AND code IN('0000000010','0000000011') AND mail_key IS NOT NULL)=2
 AND (SELECT COUNT(*) FROM dc_account)=2
 AND (SELECT COUNT(*) FROM dc_identity)=2
 AND (SELECT COUNT(*) FROM dc_backup)=0
);
CREATE TABLE dc_number_reset_targets(subject TEXT PRIMARY KEY,code TEXT UNIQUE) STRICT;
INSERT INTO dc_number_reset_targets SELECT subject,code FROM dc_number WHERE kind='regular' AND code IN('0000000010','0000000011');
-- These disposable QA accounts must not create lifecycle/retirement emails.
DROP TRIGGER dc_request_notice;
DROP TRIGGER dc_complete_notice;
UPDATE dc_account SET closed_at=unixepoch() WHERE subject IN (SELECT subject FROM dc_number_reset_targets);
-- Existing retirement trigger cleans session, identity, profile, saves, reports,
-- and the appearance deletion trigger queues private assets for safe removal.
DELETE FROM dc_account WHERE subject IN (SELECT subject FROM dc_number_reset_targets);
DELETE FROM dc_delivery WHERE recipient IN (SELECT subject FROM dc_number_reset_targets);
INSERT INTO dc_number_reset_guard VALUES (
 (SELECT COUNT(*) FROM dc_account)=0
 AND (SELECT COUNT(*) FROM dc_identity)=0
 AND (SELECT COUNT(*) FROM dc_number WHERE code IN('0000000010','0000000011') AND subject='retired:'||code AND mail_key IS NULL)=2
);
DELETE FROM dc_number WHERE code IN ('0000000010','0000000011') AND subject='retired:'||code AND mail_key IS NULL;
DROP TABLE dc_number;
CREATE TABLE dc_number(ordinal INTEGER PRIMARY KEY CHECK(ordinal BETWEEN 1 AND 1099511627774),code TEXT NOT NULL UNIQUE CHECK(code=printf('%010X',ordinal)),kind TEXT NOT NULL CHECK(kind='regular'),subject TEXT NOT NULL UNIQUE,mail_key TEXT UNIQUE,terms TEXT NOT NULL) STRICT;
CREATE TRIGGER create_account AFTER INSERT ON dc_number BEGIN
 INSERT INTO dc_account(subject,last_active) VALUES(new.subject,unixepoch());
END;
CREATE TRIGGER dc_request_notice AFTER UPDATE OF closed_at ON dc_account WHEN OLD.closed_at IS NOT NEW.closed_at BEGIN
 SELECT CASE WHEN NOT EXISTS(SELECT 1 FROM dc_address WHERE subject=NEW.subject) THEN RAISE(ABORT,'contact missing') END;
 INSERT INTO dc_delivery(recipient,box,lang,kind,deadline)
 SELECT subject,box,lang,CASE WHEN NEW.closed_at IS NULL THEN 'cancelled' ELSE 'requested' END,NEW.closed_at+2592000 FROM dc_address WHERE subject=NEW.subject;
END;
CREATE TRIGGER dc_complete_notice BEFORE DELETE ON dc_account WHEN OLD.closed_at IS NOT NULL BEGIN
 INSERT INTO dc_delivery(recipient,box,lang,kind) SELECT subject,box,lang,'purged' FROM dc_address WHERE subject=OLD.subject;
END;
INSERT INTO dc_number_reset_guard VALUES (
 (SELECT COUNT(*) FROM dc_number)=0 AND (SELECT opened FROM dc_gate WHERE id=1)=0
 AND (SELECT COUNT(*) FROM pragma_foreign_key_check)=0
);
DROP TABLE dc_number_reset_targets;
DROP TABLE dc_number_reset_guard;
