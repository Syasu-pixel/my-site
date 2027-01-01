-- additive migration; each proven domain separately; never upload file bytes to D1.
CREATE TABLE dc_support_attachment(
 id TEXT PRIMARY KEY, subject TEXT NOT NULL, sender TEXT NOT NULL CHECK(sender IN('member','operator')),
 object_key TEXT NOT NULL UNIQUE, filename TEXT NOT NULL, mime TEXT NOT NULL, bytes INTEGER NOT NULL CHECK(bytes BETWEEN 1 AND 5242880),
 digest TEXT NOT NULL, created INTEGER NOT NULL, expires INTEGER NOT NULL, state TEXT NOT NULL CHECK(state IN('reserved','ready','attached','deleting','expired')),
 message_id INTEGER REFERENCES dc_support_message(id) ON DELETE SET NULL, deleted_at INTEGER,
 gc_attempts INTEGER NOT NULL DEFAULT 0 CHECK(gc_attempts BETWEEN 0 AND 8), gc_next INTEGER NOT NULL DEFAULT 0, gc_lease TEXT, gc_last INTEGER
) STRICT;
CREATE INDEX dc_support_attachment_subject ON dc_support_attachment(subject,created);
CREATE INDEX dc_support_attachment_gc ON dc_support_attachment(state,expires);
CREATE INDEX dc_support_attachment_gc_retry ON dc_support_attachment(state,gc_attempts,gc_next,expires);
CREATE INDEX dc_support_attachment_message ON dc_support_attachment(message_id);
CREATE TABLE dc_support_delivery(
 id TEXT PRIMARY KEY, subject TEXT NOT NULL, sender TEXT NOT NULL CHECK(sender IN('member','operator')),
 fingerprint TEXT NOT NULL, body TEXT NOT NULL CHECK(length(body) BETWEEN 1 AND 800),
 created INTEGER NOT NULL, files TEXT NOT NULL CHECK(json_valid(files) AND json_array_length(files) BETWEEN 1 AND 3), message_id INTEGER
) STRICT;
CREATE INDEX dc_support_delivery_subject ON dc_support_delivery(subject,created);
CREATE TRIGGER dc_support_delivery_commit AFTER INSERT ON dc_support_delivery BEGIN
 INSERT INTO dc_support_thread(subject,changed) VALUES(NEW.subject,NEW.created) ON CONFLICT(subject) DO NOTHING;
 INSERT INTO dc_support_message(subject,sender,body,created) VALUES(NEW.subject,NEW.sender,NEW.body,NEW.created);
 UPDATE dc_support_delivery SET message_id=last_insert_rowid(),body='[committed]' WHERE id=NEW.id;
 UPDATE dc_support_attachment SET message_id=(SELECT message_id FROM dc_support_delivery WHERE id=NEW.id),state='attached',expires=NEW.created+2592000
 WHERE id IN(SELECT value FROM json_each(NEW.files)) AND subject=NEW.subject AND sender=NEW.sender AND state='ready' AND message_id IS NULL AND expires>NEW.created;
 SELECT CASE WHEN changes()<>json_array_length(NEW.files) THEN RAISE(ABORT,'attachment count') END;
 UPDATE dc_support_thread SET status='open',revision=revision+1,changed=NEW.created,
 operator_read=CASE WHEN NEW.sender='operator' THEN (SELECT message_id FROM dc_support_delivery WHERE id=NEW.id) ELSE operator_read END
 WHERE subject=NEW.subject;
END;
-- Preserve orphan keys until successful private-bucket cleanup, even after retirement.
CREATE TRIGGER dc_support_attachment_retire BEFORE DELETE ON dc_account BEGIN
 UPDATE dc_support_attachment SET expires=0,state='deleting',filename='',digest='' WHERE subject=OLD.subject AND state<>'expired';
 DELETE FROM dc_support_attachment WHERE subject=OLD.subject AND state='expired';
 DELETE FROM dc_support_delivery WHERE subject=OLD.subject;
END;

CREATE TABLE dc_support_temp_sweep(id INTEGER PRIMARY KEY CHECK(id=1),cursor TEXT NOT NULL,last_checked INTEGER,last_failures INTEGER,last_due INTEGER,last_retrying INTEGER,last_persistent INTEGER,last_orphan_due INTEGER) STRICT;
INSERT INTO dc_support_temp_sweep(id,cursor) VALUES(1,'');
-- Durable bounded retry for discovered late/unreferenced objects. No member data or body.
CREATE TABLE dc_support_orphan_gc(object_key TEXT PRIMARY KEY,created INTEGER NOT NULL,
 gc_attempts INTEGER NOT NULL DEFAULT 0 CHECK(gc_attempts BETWEEN 0 AND 8),gc_next INTEGER NOT NULL DEFAULT 0,gc_lease TEXT,gc_last INTEGER) STRICT;
CREATE INDEX dc_support_orphan_gc_retry ON dc_support_orphan_gc(gc_attempts,gc_next,created);


-- Only existing authorized operator can change blocked. Audit contains no prose or raw file data.
CREATE TABLE dc_support_block_audit(id INTEGER PRIMARY KEY,subject TEXT NOT NULL,action TEXT NOT NULL CHECK(action IN('block','unblock')),stamp INTEGER NOT NULL) STRICT;
CREATE INDEX dc_support_block_audit_stamp ON dc_support_block_audit(stamp);
CREATE TRIGGER dc_support_block_record AFTER UPDATE OF blocked ON dc_support_thread WHEN NEW.blocked<>OLD.blocked BEGIN
 INSERT INTO dc_support_block_audit(subject,action,stamp) VALUES(NEW.subject,CASE WHEN NEW.blocked=1 THEN 'block' ELSE 'unblock' END,CAST(strftime('%s','now') AS INTEGER));
END;
CREATE TRIGGER dc_support_block_retire BEFORE DELETE ON dc_account BEGIN
 DELETE FROM dc_support_block_audit WHERE subject=OLD.subject;
END;

CREATE INDEX dc_support_message_sender_created ON dc_support_message(sender,created);
