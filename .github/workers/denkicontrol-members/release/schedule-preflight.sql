-- Read-only aggregate queries; no member identifiers, addresses, tokens, JSON,
-- R2 object names, credentials, or unmasked SQL definitions.
-- Run against the public MEMBERS database only after identifying its binding.
SELECT COUNT(*) AS required_table_count FROM sqlite_schema WHERE type='table'
 AND name IN ('dc_account','dc_number','dc_identity','dc_session','dc_address','dc_delivery','dc_meter','dc_backup','dc_appearance','dc_appearance_gc','dc_software_snapshot','dc_software_scan','dc_software_delivery','dc_software_owner_test');
SELECT COUNT(*) AS required_trigger_count FROM sqlite_schema WHERE type='trigger'
 AND name IN ('dc_retire_regular','dc_request_notice','dc_complete_notice','dc_confirm_address','dc_appearance_delete_gc','dc_appearance_identity_delete','dc_appearance_update_gc');
SELECT COUNT(*) AS total_regular,
 SUM(CASE WHEN a.closed_at IS NOT NULL THEN 1 ELSE 0 END) AS closing,
 SUM(CASE WHEN a.closed_at <= unixepoch()-2592000 THEN 1 ELSE 0 END) AS due,
 SUM(CASE WHEN a.closed_at <= unixepoch()-2592000 AND d.subject IS NULL THEN 1 ELSE 0 END) AS due_no_contact
 FROM dc_account a JOIN dc_number n USING(subject) LEFT JOIN dc_address d USING(subject) WHERE n.kind='regular';
SELECT COUNT(*) AS queued, SUM(CASE WHEN created<=unixepoch()-86400 THEN 1 ELSE 0 END) AS past_retry_window,
 SUM(CASE WHEN attempts>=10 THEN 1 ELSE 0 END) AS exhausted FROM dc_delivery;
SELECT COUNT(*) AS receipts, COALESCE(SUM(bytes),0) AS bytes, MAX(stamp) AS latest_stamp,
 SUM(CASE WHEN stamp<=unixepoch()-91*86400 THEN 1 ELSE 0 END) AS expired FROM dc_backup;
SELECT COUNT(*) AS gc_items, SUM(CASE WHEN queued_at<=unixepoch()-86400 THEN 1 ELSE 0 END) AS gc_due FROM dc_appearance_gc;
SELECT COALESCE(SUM(attempts),0) AS month_attempts,
 COALESCE(SUM(CASE WHEN day=date('now') THEN attempts ELSE 0 END),0) AS today_attempts
 FROM dc_meter WHERE day>=strftime('%Y-%m-01','now');
SELECT COUNT(*) AS snapshots, MAX(stamp) AS last_stamp FROM dc_software_snapshot;
SELECT COUNT(*) AS software_pending FROM dc_software_delivery WHERE status='pending';
