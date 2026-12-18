// Test adapter only. The Worker imports no Node APIs.
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
export function database(path=':memory:',init=true) {
  const db=new DatabaseSync(path);
  db.exec('PRAGMA foreign_keys=ON');
  if(init) for(const file of ['0001_two_owners','0002_verified_access'])
    db.exec(readFileSync(new URL('./migrations/'+file+'.sql',import.meta.url),'utf8'));
  return {
    db,
    prepare(sql) {
      const prepared=db.prepare(sql);
      let args=[];
      return {
        bind(...values) {args=values; return this;},
        all() {return {results:prepared.all(...args)};},
        first() {return prepared.get(...args)??null;},
        run() {return prepared.run(...args);}
      };
    },
    batch(statements) {
      db.exec('BEGIN');
      try {
        const result=statements.map(st=>st.all());
        db.exec('COMMIT');
        return result;
      } catch(e) {db.exec('ROLLBACK');throw e;}
    }
  };
}
export function fixture(db) {
  return {
    MEMBERS:db,MODE:'owners',MEMBER_ORIGIN:'https://member.example.invalid',
    MEMBER_KEY:'f'.repeat(64),OWNER_EMAIL:'owner@example.invalid',
    MAIL_FROM:'notice@example.invalid',RESEND_API_KEY:'fake-only'
  };
}
