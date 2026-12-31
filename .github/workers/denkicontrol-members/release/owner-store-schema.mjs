// OFFLINE schema generator for a dedicated, empty owner D1. Never run on regular or legacy D1.
import {readFileSync} from 'node:fs';
const file=p=>readFileSync(new URL(p,import.meta.url),'utf8');
export function ownerStoreSchema(){
 const regular=file('../pilot/schema.sql');
 const schema=regular.replace("ordinal BETWEEN 1 AND 1099511627774","ordinal IN(0,1099511627775)")
 .replace("kind TEXT NOT NULL CHECK(kind='regular')","kind TEXT NOT NULL CHECK((ordinal=0 AND kind='personal') OR (ordinal=1099511627775 AND kind='official'))");
 if(schema===regular||!schema.includes("ordinal IN(0,1099511627775)")||!schema.includes("kind='official'"))throw Error('base schema mismatch');
 return [schema,...['../pilot/leaderboard.sql','notifications.sql','../appearance-schema.sql','../software-notices/schema.sql','../support/schema.sql'].map(file),
 `CREATE TABLE dc_owner_store_marker(id INTEGER PRIMARY KEY CHECK(id=1),scope TEXT NOT NULL CHECK(scope='owner-v1')) STRICT;
 INSERT INTO dc_owner_store_marker VALUES(1,'owner-v1');
 CREATE TABLE dc_owner_check_receipt(id TEXT PRIMARY KEY,consumed_at INTEGER NOT NULL) STRICT;
 CREATE TRIGGER owner_immutable_number BEFORE UPDATE ON dc_number BEGIN SELECT RAISE(ABORT,'owner number immutable'); END;
 CREATE TRIGGER owner_no_number_delete BEFORE DELETE ON dc_number BEGIN SELECT RAISE(ABORT,'owner number immutable'); END;
 CREATE TRIGGER owner_no_identity_delete BEFORE DELETE ON dc_identity BEGIN SELECT RAISE(ABORT,'owner identity immutable'); END;
 CREATE TRIGGER owner_no_account_delete BEFORE DELETE ON dc_account BEGIN SELECT RAISE(ABORT,'owner account immutable'); END;
 CREATE TRIGGER owner_no_closure BEFORE UPDATE OF closed_at ON dc_account WHEN NEW.closed_at IS NOT NULL BEGIN SELECT RAISE(ABORT,'owner closure prohibited'); END;
 CREATE TRIGGER owner_no_enrollment BEFORE UPDATE OF opened ON dc_gate WHEN NEW.opened<>0 BEGIN SELECT RAISE(ABORT,'owner enrollment prohibited'); END;`].join('\n');
}
