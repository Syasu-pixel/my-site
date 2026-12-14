-- Offline candidate. No public endpoint or live D1 binding.
-- Deploy before enabling enrollment. Subjects must be opaque internal keys,
-- never an email, display number or unverified input.
CREATE TABLE dc_number (
  code TEXT NOT NULL PRIMARY KEY CHECK (
    length(code)=10 AND length(CAST(code AS BLOB))=10
    AND code NOT GLOB '*[^0-9A-F]*'
  ),
  kind TEXT NOT NULL CHECK(kind=CASE
    WHEN code='0000000000' THEN 'personal'
    WHEN code='FFFFFFFFFF' THEN 'official'
    WHEN code BETWEEN '0000000001' AND '000000000F' THEN 'founder'
    ELSE 'regular' END),
  subject TEXT UNIQUE CHECK(subject IS NULL OR
    (length(subject) BETWEEN 16 AND 128 AND subject NOT GLOB '*[^a-zA-Z0-9_-]*')),
  -- Indexed integer ordering is independent of the public zero-padded string.
  ordinal INTEGER UNIQUE,
  CHECK ((kind='regular' AND subject IS NOT NULL AND ordinal IS NOT NULL
           AND ordinal BETWEEN 16 AND 0xFFFFFFFFFE AND code=printf('%010X',ordinal))
         OR (kind<>'regular' AND ordinal IS NULL))
) STRICT;
INSERT INTO dc_number (code,kind) VALUES
  ('0000000000','personal'), ('FFFFFFFFFF','official');
WITH RECURSIVE s(n) AS (VALUES(1) UNION ALL SELECT n+1 FROM s WHERE n<15)
INSERT INTO dc_number(code,kind) SELECT printf('%010X',n),'founder' FROM s;

-- The first 15 slots are preallocated. MAX uses the unique ordinal index.
-- Numbers are never deleted or transferred. Rollback cannot leave a gap.
CREATE VIEW dc_next_regular AS
 SELECT coalesce(max(ordinal),15)+1 AS n FROM dc_number;
CREATE INDEX dc_unassigned ON dc_number(kind,code) WHERE subject IS NULL;

-- No number recycling, including on delete or INSERT OR REPLACE.
CREATE TRIGGER dc_no_replacement BEFORE INSERT ON dc_number
WHEN NEW.kind<>'regular'
  OR NEW.ordinal IS NOT (SELECT n FROM dc_next_regular)
  OR EXISTS (SELECT 1 FROM dc_number WHERE subject IS NULL)
  OR EXISTS (
  SELECT 1 FROM dc_number WHERE code=NEW.code OR subject=NEW.subject
)
BEGIN SELECT RAISE(ABORT,'number unavailable'); END;
CREATE TRIGGER dc_no_deletion BEFORE DELETE ON dc_number
BEGIN SELECT RAISE(ABORT,'number permanently allocated'); END;
CREATE TRIGGER dc_no_reassignment BEFORE UPDATE ON dc_number
WHEN OLD.subject IS NOT NULL OR NEW.ordinal IS NOT OLD.ordinal
  OR (OLD.kind='founder' AND (
    EXISTS (SELECT 1 FROM dc_number WHERE kind IN ('official','personal') AND subject IS NULL)
    OR OLD.code<>(SELECT min(code) FROM dc_number WHERE kind='founder' AND subject IS NULL)))
  OR NEW.code<>OLD.code OR OLD.kind<>NEW.kind OR
  NEW.subject IS NULL OR EXISTS(SELECT 1 FROM dc_number WHERE subject=NEW.subject)
BEGIN SELECT RAISE(ABORT,'identity is immutable'); END;

-- Owner assignment is a separate private provisioning step. No role is
-- implied by the number, including the official account.
CREATE TABLE dc_badge_award (
  subject TEXT NOT NULL REFERENCES dc_number(subject),
  badge TEXT NOT NULL CHECK(badge IN ('shelf','watcher','debut','factory','rush','archive','suite','master','founder')),
  PRIMARY KEY(subject,badge)
) STRICT;
CREATE TRIGGER dc_founder_only BEFORE INSERT ON dc_badge_award
WHEN NEW.badge='founder' AND NOT EXISTS (
 SELECT 1 FROM dc_number WHERE subject=NEW.subject AND kind='founder'
)
BEGIN SELECT RAISE(ABORT,'not a founding allocation'); END;
CREATE TRIGGER dc_no_award_swap BEFORE UPDATE ON dc_badge_award
BEGIN SELECT RAISE(ABORT,'cannot transfer a badge'); END;
CREATE TRIGGER dc_award_on_enroll AFTER UPDATE OF subject ON dc_number
WHEN NEW.kind='founder' AND NEW.subject IS NOT NULL
BEGIN INSERT INTO dc_badge_award VALUES(NEW.subject,'founder'); END;
CREATE TABLE dc_badge_view (
  subject TEXT NOT NULL, slot INTEGER NOT NULL CHECK(slot BETWEEN 1 AND 3), badge TEXT NOT NULL,
  PRIMARY KEY(subject,slot), UNIQUE(subject,badge),
  FOREIGN KEY(subject,badge) REFERENCES dc_badge_award(subject,badge) ON DELETE CASCADE
) STRICT;
CREATE TRIGGER dc_earned_only BEFORE INSERT ON dc_badge_view
WHEN NOT EXISTS (SELECT 1 FROM dc_badge_award WHERE subject=NEW.subject AND badge=NEW.badge)
BEGIN SELECT RAISE(ABORT,'not awarded'); END;
CREATE TRIGGER dc_no_slot_swap BEFORE UPDATE ON dc_badge_view
BEGIN SELECT RAISE(ABORT,'use an atomic replacement'); END;

-- Display names are independent of member codes, roles, badges and pictures.
-- The first name is set during signup. Only a subsequent rename starts a wait.
CREATE TABLE dc_profile_name (
  subject TEXT PRIMARY KEY NOT NULL REFERENCES dc_number(subject),
  label TEXT NOT NULL CHECK(length(label) BETWEEN 1 AND 12 AND instr(label,char(0))=0),
  changed_at INTEGER CHECK(changed_at IS NULL OR changed_at>0)
) STRICT;
CREATE TRIGGER dc_name_register BEFORE INSERT ON dc_profile_name
WHEN NEW.changed_at IS NOT NULL OR EXISTS(SELECT 1 FROM dc_profile_name WHERE subject=NEW.subject)
  OR NOT EXISTS(SELECT 1 FROM dc_number WHERE subject=NEW.subject)
BEGIN SELECT RAISE(ABORT,'invalid name registration'); END;
CREATE TRIGGER dc_name_keep BEFORE DELETE ON dc_profile_name
BEGIN SELECT RAISE(ABORT,'name record cannot be reset'); END;
CREATE TRIGGER dc_name_clock BEFORE UPDATE ON dc_profile_name
WHEN OLD.subject<>NEW.subject OR NEW.changed_at IS NOT unixepoch()
  OR NEW.label=OLD.label OR (OLD.changed_at IS NOT NULL AND unixepoch()<OLD.changed_at+259200)
BEGIN SELECT RAISE(ABORT,'invalid rename or waiting period'); END;
