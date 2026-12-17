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
    INSERT INTO sessions VALUES ('expired','a',100);
    INSERT INTO publication_terms VALUES ('v1','{}');
    INSERT INTO inbox VALUES ('t','a','a@example.test','Test','Help','Received',10);
    INSERT INTO messages VALUES ('t','A','First',11),('t','A','Second',12);
    INSERT INTO subscriptions VALUES ('a@example.test',1);
  `);
  for(const [id,owner,live] of [['visible','a',1],['blocked','b',1],['draft','b',0]]) {
    db.prepare('INSERT INTO events VALUES(?,?,?,?,?)').run(id,owner,card,live,1800000000123);
    if(live) db.prepare("INSERT INTO publication_acceptances(event,owner,terms,card_sha256,accepted) VALUES(?,?,'v1',?,10)").run(id,owner,digest(card));
  }
  db.exec(`
    INSERT INTO moderation VALUES (14,'blocked','b',1,'Review',12);
    INSERT INTO replies VALUES ('r','visible','Guest',1,1,'',14);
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
    assert.equal(counts.invalidatedSessions,1);
    await assert.rejects(importCopy(client,file),/Target must be empty/);
    const query="SELECT id FROM studio.guest_cards";
    assert.equal(c.sql(query,'fixture'),'visible');
    assert.equal(c.sql('SELECT count(*) FROM studio.sessions','fixture'),'0');
    assert.equal(c.sql("SELECT nextval('studio.moderation_id_seq')",'fixture'),'15');
    const dump=join(c.root,'fixture.dump');
    c.command('pg_dump',['-Fc','-f',dump,'fixture']);
    c.sql('CREATE DATABASE restored');
    c.command('pg_restore',['--exit-on-error','-d','restored',dump]);
    for(const table of ['users','events','publication_terms','publication_acceptances','moderation','replies','inbox','messages','subscriptions','sessions','releases','guest_cards']) {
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
        studio.messages,studio.subscriptions,studio.releases TO studio_app;
      GRANT UPDATE ON studio.events,studio.inbox TO studio_app;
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
