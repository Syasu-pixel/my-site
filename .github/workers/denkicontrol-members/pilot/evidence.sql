-- Isolated pilot database after schema.sql and leaderboard.sql.
CREATE TABLE dc_proof (
 id TEXT PRIMARY KEY, subject TEXT NOT NULL REFERENCES dc_account(subject) ON DELETE CASCADE,
 board TEXT NOT NULL, score INTEGER NOT NULL CHECK(score>0), received_ms INTEGER NOT NULL,
 seed INTEGER NOT NULL, events TEXT NOT NULL CHECK(json_valid(events) AND length(events)<=32768),
 state TEXT NOT NULL CHECK(state IN ('best','pending','approved','rejected')),
 reason TEXT NOT NULL, expires_ms INTEGER NOT NULL, decided_ms INTEGER
) STRICT;
CREATE INDEX dc_proof_exp ON dc_proof(expires_ms);
CREATE INDEX dc_proof_person ON dc_proof(subject,board,score);
CREATE INDEX dc_proof_queue ON dc_proof(state,received_ms);
CREATE TRIGGER proof_publish AFTER INSERT ON dc_proof WHEN new.state='best' BEGIN
 INSERT INTO dc_best VALUES(new.board,new.subject,new.score,new.received_ms)
 ON CONFLICT(board,subject) DO UPDATE SET score=excluded.score,received_ms=excluded.received_ms
 WHERE excluded.score>dc_best.score;
END;
CREATE TRIGGER proof_decision AFTER UPDATE OF state ON dc_proof
WHEN old.state='pending' AND new.state='approved' BEGIN
 INSERT INTO dc_best VALUES(new.board,new.subject,new.score,new.received_ms)
 ON CONFLICT(board,subject) DO UPDATE SET score=excluded.score,received_ms=excluded.received_ms
 WHERE excluded.score>dc_best.score OR (excluded.score=dc_best.score AND excluded.received_ms<dc_best.received_ms);
END;
-- Quarantine an already published reported score only if it is still current.
CREATE TRIGGER proof_report AFTER UPDATE OF state ON dc_proof
WHEN old.state='best' AND new.state='pending' BEGIN
 DELETE FROM dc_best WHERE subject=new.subject AND board=new.board
  AND score=new.score AND received_ms=new.received_ms;
 INSERT INTO dc_best SELECT board,subject,score,received_ms FROM dc_proof
 WHERE subject=new.subject AND board=new.board AND state IN ('best','approved')
  AND expires_ms>new.expires_ms-15552000000 ORDER BY score DESC,received_ms ASC LIMIT 1
 ON CONFLICT(board,subject) DO NOTHING;
END;
