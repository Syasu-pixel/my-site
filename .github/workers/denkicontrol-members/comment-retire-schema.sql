-- Additive, regular Member D1 only, not the owner D1. Initial policy off.
CREATE TABLE dc_comment_retire_policy_v3(id INTEGER PRIMARY KEY CHECK(id=1), enabled INTEGER NOT NULL CHECK(enabled IN(0,1)));
INSERT INTO dc_comment_retire_policy_v3 VALUES(1,0);
CREATE TABLE dc_comment_retire_outbox_v3(
 subject TEXT PRIMARY KEY REFERENCES dc_account(subject) ON DELETE CASCADE,
 closed_at INTEGER NOT NULL, job_id TEXT NOT NULL UNIQUE CHECK(length(job_id)=36),
 state TEXT NOT NULL CHECK(state IN('queued','confirmed')),
 marker TEXT, CHECK((state='queued' AND marker IS NULL) OR (state='confirmed' AND length(marker)=64))
);
-- Independent copy of opaque retirement markers; no member number, subject or actor.
CREATE TABLE dc_comment_retire_marker_v3(marker TEXT PRIMARY KEY CHECK(length(marker)=64),job_id TEXT NOT NULL UNIQUE,completed_ms INTEGER NOT NULL);
CREATE TRIGGER dc_comment_retire_guard_v3 BEFORE DELETE ON dc_account
 WHEN (SELECT enabled FROM dc_comment_retire_policy_v3 WHERE id=1)=1 AND EXISTS(SELECT 1 FROM dc_number n WHERE n.subject=OLD.subject AND n.kind='regular')
 BEGIN
 SELECT CASE WHEN NOT EXISTS(SELECT 1 FROM dc_comment_retire_outbox_v3 o JOIN dc_comment_retire_marker_v3 m USING(marker,job_id)
 WHERE o.subject=OLD.subject AND o.closed_at=OLD.closed_at AND o.state='confirmed') THEN RAISE(ABORT,'comment retirement not confirmed') END;
 END;
CREATE TRIGGER dc_comment_restore_guard_v3 BEFORE UPDATE OF closed_at ON dc_account
 WHEN OLD.closed_at IS NOT NULL AND NEW.closed_at IS NULL AND (SELECT enabled FROM dc_comment_retire_policy_v3 WHERE id=1)=1
 BEGIN
 SELECT CASE WHEN OLD.closed_at<=unixepoch()-2592000 OR EXISTS(SELECT 1 FROM dc_comment_retire_outbox_v3 WHERE subject=OLD.subject)
 THEN RAISE(ABORT,'closure finalizing') END;
 END;
-- Cannot silently disable retirement guard after feature activation.
CREATE TRIGGER dc_comment_retire_policy_hold_v3 BEFORE UPDATE OF enabled ON dc_comment_retire_policy_v3
 WHEN OLD.enabled=1 AND NEW.enabled<>1 BEGIN SELECT RAISE(ABORT,'retire protection active'); END;
CREATE TRIGGER dc_comment_retire_policy_delete_v3 BEFORE DELETE ON dc_comment_retire_policy_v3
 BEGIN SELECT RAISE(ABORT,'retire protection required'); END;
