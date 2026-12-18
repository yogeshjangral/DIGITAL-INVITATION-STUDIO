import assert from 'node:assert/strict';
import { randomBytes, createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:net';
import { setTimeout as wait } from 'node:timers/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import pg from 'pg';
import { temporaryCluster } from './cluster.mjs';
import { initialize, importCopy } from './import.mjs';

const args=process.argv.slice(2);
const smoke=args[0]==='--smoke';
const serve=args[0]==='--serve'||smoke;
if(args.length && !(serve && args.length===1) && !(args.length===2 && args[0]==='--backup')) {
  throw Error('Use --serve or --backup path/to/copy.sqlite');
}
const backup=serve?null:args[1];
const base=fileURLToPath(new URL('../../',import.meta.url));
const digest=text=>createHash('sha256').update(text).digest('hex');

async function fixture(root) {
  process.env.STUDIO_DATA=join(root,'fixture');
  const {db}=await import('../database.mjs');
  const card=JSON.stringify({names:'Test & Sample',venue:'उत्सव',template:'royal-wedding'});
  db.exec(`
    INSERT INTO users VALUES ('a','a@example.test','A','salt','hash',0),('b','b@example.test','B','salt','hash',1);
    INSERT INTO favorites VALUES ('a','moonlit-regatta');
    INSERT INTO simulated_checkouts VALUES ('b','test','{}','success','test-order','draft',10);
    INSERT INTO sessions VALUES ('expired','a',100);
    INSERT INTO publication_terms VALUES ('v1','{}');
    INSERT INTO inbox VALUES ('t','a','a@example.test','Test','Help','Received',10);
    INSERT INTO order_activity VALUES ('test-order',1,'extend',2,NULL,11);
    INSERT INTO messages VALUES ('t','A','First',11),('t','A','Second',12);
    INSERT INTO subscriptions VALUES ('a@example.test',1);
  `);
  for(const [id,owner,live] of [['visible','a',1],['blocked','b',1],['draft','b',0]]) {
    db.prepare('INSERT INTO events VALUES(?,?,?,?,?)').run(id,owner,card,live,1800000000123);
    if(live) db.prepare("INSERT INTO publication_acceptances(event,owner,terms,card_sha256,accepted) VALUES(?,?,'v1',?,10)").run(id,owner,digest(card));
  }
  db.prepare('INSERT INTO releases(event,card,confirmed) VALUES(?,?,?)').run('visible',card,10);
  db.prepare("INSERT INTO publication_queue VALUES(?,?,?,?,?,?,?,0)").run('draft',card,digest(card),2000000000000,'UTC','v1',10);
  db.prepare('INSERT INTO live_cards VALUES(?,?)').run('visible',card);
  db.prepare('UPDATE events SET card=? WHERE id=?').run(JSON.stringify({names:'Private draft'}),'visible');
  db.exec(`
    INSERT INTO referral_codes VALUES ('a','1234567890ABCDEF');
    INSERT INTO referrals VALUES ('b','a',8,10,'test-order');
    INSERT INTO invitation_views VALUES ('visible',1,3);
    INSERT INTO publication_retries VALUES ('draft',1,2000000005000);
    INSERT INTO notifications VALUES ('notice','a','delayed','draft',12,0);
    INSERT INTO moderation VALUES (14,'blocked','b',1,'Review',12);
    INSERT INTO review_cases VALUES ('case','blocked','lift','14','pending','b',NULL,'Check',15);
    INSERT INTO inbox VALUES ('brief','a','a@example.test','Exclusive quote / Demo','Test','For review',15);
    INSERT INTO exclusive_steps VALUES ('brief',1,'b','quote','Private scope',NULL,15);
    INSERT INTO studio_audit VALUES ('audit','b','blocked','case','lift','pending','Check',15);
    INSERT INTO replies VALUES ('r','visible','Guest',1,1,'',14);
    INSERT INTO guest_rules VALUES ('visible',2000000000000,0,1,11);
    INSERT INTO guest_list VALUES ('r','visible','Guest','fixture-token');
    INSERT INTO guest_photos VALUES ('r','fixture-image',14,NULL);
  `);
  db.close();
  return join(process.env.STUDIO_DATA,'studio.sqlite');
}

async function isolated(c,database,work) {
  c.sql('CREATE DATABASE '+database);
  const client=new pg.Client({host:c.host,port:c.port,user:c.user,password:c.password,database});
  await client.connect();
  try {
    await initialize(client);
    await work(client);
  } finally {await client.end()}
}

async function migration(c) {
  if(backup) {
    const file=resolve(backup);
    const before=digest(readFileSync(file));
    await isolated(c,'rehearsal',async client=>{
      console.log('Backup counts',await importCopy(client,file));
    });
    assert.equal(digest(readFileSync(file)),before);
    console.log('SQLite backup hash unchanged');
  }
  const file=await fixture(c.root);
  await isolated(c,'fixture',async client=>{
    await client.query("ALTER TABLE studio.replies ADD CONSTRAINT simulate_failure CHECK (false)");
    await assert.rejects(importCopy(client,file),{code:'23514'});
    assert.equal(c.sql('SELECT count(*) FROM studio.users','fixture'),'0');
    await client.query('ALTER TABLE studio.replies DROP CONSTRAINT simulate_failure');
    const counts=await importCopy(client,file);
    assert.equal(counts.visible,1);
    assert.equal(c.sql("SELECT design FROM studio.favorites WHERE owner='a'",'fixture'),'moonlit-regatta');
    assert.equal(counts.invalidatedSessions,1);
    await assert.rejects(importCopy(client,file),/Target must be empty/);
    const query="SELECT id FROM studio.guest_cards";
    assert.equal(c.sql(query,'fixture'),'visible');
    assert.equal(c.sql("SELECT card::json->>'names' FROM studio.guest_cards",'fixture'),'Test & Sample');
    assert.equal(c.sql("SELECT card::json->>'names' FROM studio.events WHERE id='visible'",'fixture'),'Private draft');
    assert.equal(c.sql('SELECT count(*) FROM studio.sessions','fixture'),'0');
    assert.equal(c.sql("SELECT nextval('studio.moderation_id_seq')",'fixture'),'15');
    const dump=join(c.root,'fixture.dump');
    c.command('pg_dump',['-Fc','-f',dump,'fixture']);
    c.sql('CREATE DATABASE restored');
    c.command('pg_restore',['--exit-on-error','-d','restored',dump]);
    for(const table of ['users','favorites','simulated_checkouts','events','publication_terms','publication_acceptances','moderation','replies','guest_rules','guest_list','guest_photos','inbox','order_activity','review_cases','exclusive_steps','studio_audit','messages','subscriptions','sessions','releases','referral_codes','referrals','invitation_views','publication_queue','publication_retries','notifications','guest_cards']) {
      const rows='SELECT row_to_json(t)::text FROM studio.'+table+' t ORDER BY 1';
      assert.equal(digest(c.sql(rows,'restored')),digest(c.sql(rows,'fixture')),table);
    }
    console.log('Rollback, re-import guard, visibility, audit sequence and dump restore passed',counts);
  });
  const {DatabaseSync}=await import('node:sqlite');
  const legacy=new DatabaseSync(file);
  legacy.exec('DROP TABLE publication_acceptances');
  legacy.close();
  await isolated(c,'missing_evidence',async client=>{
    await assert.rejects(importCopy(client,file),/evidence review/);
    assert.equal(c.sql('SELECT count(*) FROM studio.events','missing_evidence'),'0');
    console.log('Legacy publication without consent rejected');
  });
}

if(serve) {
  for(const port of [4201,4318]) {
    const probe=createServer().listen(port,'127.0.0.1');
    await once(probe,'listening');
    await new Promise(resolve=>probe.close(resolve));
  }
}
await temporaryCluster(async c=>{
  if(!serve) await migration(c);
  const password=randomBytes(32).toString('hex');
  c.sql("CREATE ROLE studio_app LOGIN PASSWORD '"+password+"'");
  await isolated(c,'studio_dev',async client=>{
    await client.query(`
      GRANT USAGE ON SCHEMA studio TO studio_app;
      GRANT SELECT ON ALL TABLES IN SCHEMA studio TO studio_app;
      GRANT INSERT ON studio.users,studio.sessions,studio.events,studio.publication_terms,
        studio.publication_acceptances,studio.moderation,studio.replies,studio.inbox,
        studio.review_cases,studio.exclusive_steps,studio.studio_audit,studio.order_activity,studio.messages,studio.subscriptions,studio.simulated_checkouts,studio.releases TO studio_app;
      GRANT UPDATE(status,proposer,reviewer) ON studio.review_cases TO studio_app;
      GRANT UPDATE(salt,hash) ON studio.users TO studio_app;
      GRANT UPDATE ON studio.events,studio.inbox TO studio_app;
      GRANT INSERT,UPDATE,DELETE ON studio.guest_rules,studio.guest_list,studio.guest_photos TO studio_app;
      GRANT UPDATE,DELETE ON studio.replies TO studio_app;
      GRANT INSERT ON studio.referral_codes,studio.referrals,studio.invitation_views TO studio_app;
      GRANT UPDATE(confirmed,order_id) ON studio.referrals TO studio_app;
      GRANT UPDATE(enabled,total) ON studio.invitation_views TO studio_app;
      GRANT INSERT ON studio.notifications TO studio_app;
      GRANT UPDATE(seen) ON studio.notifications TO studio_app;
      GRANT INSERT,UPDATE,DELETE ON studio.publication_retries,studio.publication_queue TO studio_app;
      GRANT INSERT,DELETE ON studio.favorites TO studio_app;
      GRANT DELETE ON studio.sessions,studio.events TO studio_app;
      GRANT USAGE ON ALL SEQUENCES IN SCHEMA studio TO studio_app;
    `);
    if(!serve) await client.query('GRANT UPDATE(admin) ON studio.users TO studio_app');
  });
  const env={...process.env,STUDIO_DATABASE:'postgres',STUDIO_PG_PORT:String(c.port),
    STUDIO_PG_PASSWORD:password,STUDIO_TEST_CLUSTER:serve?'':'temporary'};
  const entry=serve?['server/dev.mjs']:['--test','server/api.test.mjs'];
  if(serve) console.log('Temporary PostgreSQL development session. All records disappear on stop.');
  const child=spawn(process.execPath,['--experimental-strip-types',...entry],{env,cwd:base,stdio:'inherit',windowsHide:true});
  const closed=once(child,'close');
  let stopping=false;
  function stop() {
    stopping=true;
    if(child.exitCode===null && !child.killed) child.kill();
  }
  process.on('SIGINT',stop);
  process.on('SIGTERM',stop);
  try {
    if(smoke) {
      let ready=false;
      for(let i=0;i<60 && child.exitCode===null;i++) {
        await wait(1000);
        try {
          const response=await fetch('http://127.0.0.1:4201/api/me',{signal:AbortSignal.timeout(3000)});
          if(response.ok && (await response.json())===null) { ready=true; break }
        } catch { /* Angular may still be compiling. */ }
      }
      assert.ok(ready,'Local Angular proxy did not reach PostgreSQL API');
      console.log('Angular to PostgreSQL API smoke check passed');
      stop();
    }
    const [code,signal]=await closed;
    if(code!==0 && !stopping) throw Error('Local child stopped with '+(signal||code));
  } finally {
    process.off('SIGINT',stop);
    process.off('SIGTERM',stop);
    stop();
    await closed;
  }
});
