-- Isolated feasibility schema, separate from V2 nonce path; not a live migration.
CREATE TABLE dc_member_comment_record_v3(
 entry_id TEXT PRIMARY KEY, subject TEXT NOT NULL REFERENCES dc_account(subject) ON DELETE CASCADE,
 actor TEXT NOT NULL, member_number TEXT NOT NULL, article TEXT NOT NULL, parent TEXT, member_rev INTEGER NOT NULL CHECK(member_rev>=1),
 name TEXT NOT NULL, body TEXT NOT NULL, consent INTEGER NOT NULL CHECK(consent IN(0,1)), created_at INTEGER NOT NULL
);
CREATE INDEX dc_member_comment_owner_v3 ON dc_member_comment_record_v3(subject,article,created_at,entry_id);
CREATE TABLE dc_member_comment_admission_v3(
 op_id TEXT PRIMARY KEY, request_id TEXT NOT NULL, subject TEXT NOT NULL REFERENCES dc_account(subject) ON DELETE CASCADE,
 actor TEXT NOT NULL, member_number TEXT NOT NULL, article TEXT NOT NULL, release TEXT NOT NULL, entry_id TEXT NOT NULL,
 member_rev INTEGER NOT NULL, profile_revision INTEGER NOT NULL, name TEXT NOT NULL, body TEXT NOT NULL, consent INTEGER NOT NULL,
 parent TEXT, action TEXT NOT NULL CHECK(action IN('post','edit')), fingerprint TEXT NOT NULL,
 accepted_at INTEGER NOT NULL, projected INTEGER NOT NULL DEFAULT 0 CHECK(projected IN(0,1,2,3)),
 attempts INTEGER NOT NULL DEFAULT 0 CHECK(attempts BETWEEN 0 AND 8),
 next_attempt INTEGER NOT NULL DEFAULT 0,last_attempt INTEGER,last_success INTEGER,
 lease TEXT,payload_pruned_at INTEGER,last_failure TEXT CHECK(last_failure IS NULL OR last_failure IN('transport','unconfirmed')),
 UNIQUE(subject,request_id)
);

CREATE INDEX dc_comment_admission_subject_day_v6 ON dc_member_comment_admission_v3(subject,accepted_at);
CREATE INDEX dc_comment_admission_day_v6 ON dc_member_comment_admission_v3(accepted_at);
CREATE INDEX dc_comment_admission_retry_v6 ON dc_member_comment_admission_v3(projected,next_attempt,accepted_at,entry_id,member_rev);
CREATE INDEX dc_comment_admission_revision_v6 ON dc_member_comment_admission_v3(entry_id,member_rev,projected);
CREATE INDEX dc_comment_admission_subject_pending_v6 ON dc_member_comment_admission_v3(subject,projected);

-- Per-namespace comment retry liveness, no identity or comment payload. Initial state closed.
CREATE TABLE dc_member_comment_delivery_sweep_v1(
 id INTEGER PRIMARY KEY CHECK(id=1),
 checked_at INTEGER CHECK(checked_at IS NULL OR checked_at>=0),
 failures INTEGER NOT NULL CHECK(failures>=0)
);
INSERT INTO dc_member_comment_delivery_sweep_v1(id,checked_at,failures) VALUES(1,NULL,0);
