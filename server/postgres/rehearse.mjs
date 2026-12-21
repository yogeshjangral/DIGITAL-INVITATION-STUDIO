import '../local-runtime.mjs';
import assert from 'node:assert/strict';
import { randomBytes, createHash } from 'node:crypto';
import { execFileSync, spawn } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:net';
import { setTimeout as wait } from 'node:timers/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFileSync,writeFileSync } from 'node:fs';
import { createBackup,openBackup } from './protected-backup.mjs';
import pg from 'pg';
import { temporaryCluster } from './cluster.mjs';
import { captureFixtureChanges, verifyFixtureReplay } from './recovery-conflicts.mjs';
import { exportBatch } from './recovery-journal.mjs';
import { initialize, importCopy } from './import.mjs';
import { currentMaster, websiteDraft } from '../../src/app/core/template-engine.ts';
import publication from '../../src/app/core/publication.json' with {type:'json'};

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
    INSERT INTO refund_steps VALUES ('test-order',1,'b','request','Duplicate order',14);
    INSERT INTO pricing_history VALUES (1,'b','approve','{"rates":{"Standard":100,"Premium":200,"monthly":10,"lifetime":50},"costs":{"Standard":50,"Premium":100,"monthly":5,"lifetime":25}}',NULL,'Fixture pricing',15);
    INSERT INTO order_pricing VALUES ('test-order',1);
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

async function grantApplicationAccess(client) {
  await client.query(`
    GRANT USAGE ON SCHEMA studio TO studio_app;
    GRANT SELECT ON ALL TABLES IN SCHEMA studio TO studio_app;
    GRANT INSERT ON studio.order_pricing,studio.refund_steps,studio.pricing_history,studio.sessions,studio.events,studio.publication_terms,
      studio.publication_acceptances,studio.moderation,studio.replies,studio.inbox,
      studio.review_cases,studio.exclusive_steps,studio.studio_audit,studio.order_activity,studio.messages,studio.subscriptions,studio.simulated_checkouts,studio.releases TO studio_app;
    GRANT UPDATE(status,proposer,reviewer) ON studio.review_cases TO studio_app;
    GRANT INSERT(id,email,name,salt,hash),UPDATE(salt,hash) ON studio.users TO studio_app;
    GRANT UPDATE(card,published,updated) ON studio.events TO studio_app;
    GRANT UPDATE(status,updated) ON studio.inbox TO studio_app;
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
}

async function verifyRestoredAccess(c,password) {
  const app=new pg.Client({host:c.host,port:c.port,user:'studio_app',password,database:'restored'});
  await app.connect();
  try {
    const permissions=await app.query(`
      SELECT has_column_privilege('studio.users','admin','INSERT,UPDATE') AS promote,
        has_column_privilege('studio.events','owner','UPDATE') AS transfer,
        has_column_privilege('studio.inbox','message','UPDATE') AS rewrite,
        has_table_privilege('studio.studio_audit','UPDATE,DELETE,TRUNCATE') AS alter_history
    `);
    assert.deepEqual(permissions.rows[0],{promote:false,transfer:false,rewrite:false,alter_history:false});
    const visible="SELECT id,card::json->>'names' AS names FROM studio.guest_cards";
    assert.deepEqual((await app.query(visible)).rows,[{id:'visible',names:'Test & Sample'}]);
    assert.equal((await app.query('SELECT 1 FROM studio.sessions')).rowCount,0);
    await app.query('BEGIN');
    try {
      const signup=await app.query(`INSERT INTO studio.users(id,email,name,salt,hash)
        VALUES ('restore','restore@example.test','Restore','salt','hash') RETURNING admin`);
      assert.equal(signup.rows[0].admin,0);
      const block=await app.query(`INSERT INTO studio.moderation(event,admin,blocked,reason,created)
        VALUES ('visible','b',1,'Restore check',16) RETURNING id`);
      assert.equal(Number(block.rows[0].id),16);
      assert.equal((await app.query(visible)).rowCount,0);
    } finally {await app.query('ROLLBACK')}
    assert.equal((await app.query(visible)).rowCount,1);
  } finally {await app.end()}
}

function compareRestoredRows(source,target) {
  const relations="SELECT table_name FROM information_schema.tables WHERE table_schema='studio' ORDER BY table_name";
  const tables=source.sql(relations,'fixture');
  assert.equal(target.sql(relations,'restored'),tables);
  for(const table of tables.split(/\r?\n/)) {
    if(table==='sessions') continue;
    assert.match(table,/^[a-z_][a-z_0-9]*$/);
    const rows='SELECT row_to_json(t)::text FROM studio.'+table+' t ORDER BY 1';
    assert.equal(digest(target.sql(rows,'restored')),digest(source.sql(rows,'fixture')),table);
  }
}

async function seedScheduledCopies(client) {
  const draft=websiteDraft(currentMaster('marigold-veranda'));
  const now=Date.now();
  await client.query('INSERT INTO studio.publication_terms VALUES ($1,$2)',
    [publication.version,JSON.stringify(publication)]);
  for (const id of ['ready','future','damaged','cancelled']) {
    const card=JSON.stringify({...draft,names:id==='future'?'Later gathering':'Confirmed gathering'});
    await client.query("INSERT INTO studio.events VALUES ($1,'a',$2,0,$3)",
      [id,JSON.stringify({...draft,names:'Private changes'}),now]);
    await client.query(`INSERT INTO studio.publication_queue
      (event,card,digest,due,zone,terms,accepted) VALUES ($1,$2,$3,$4,'UTC',$5,$6)`,
      [id,card,id==='damaged'?digest('different'):digest(card),
        id==='future'?now+86400000:id==='ready'?now-2000:now-1000,publication.version,now-3000]);
  }
  await client.query("INSERT INTO studio.publication_retries VALUES ('ready',1,$1)",[now-1000]);
}

async function restartScheduler(target,password) {
  // Only the isolated second cluster is switched to the application's database name.
  target.sql('ALTER DATABASE restored RENAME TO studio_dev');
  const env={...process.env,STUDIO_DATABASE:'postgres',STUDIO_TEST_CLUSTER:'temporary',
    STUDIO_PG_PORT:String(target.port),STUDIO_PG_PASSWORD:password,STUDIO_AUTH_DIR:target.root};
  async function start(mode) {
    const child=spawn(process.execPath,['--experimental-strip-types','server/postgres/restored-clock.mjs',mode],
      {env,cwd:base,stdio:'inherit',windowsHide:true,timeout:30000});
    const [code,signal]=await once(child,'close');
    assert.equal(code,mode==='interrupt'?73:0,`Restored clock ${mode} failed (${signal??code})`);
  }
  const db=new pg.Client({host:target.host,port:target.port,user:'studio_app',password,database:'studio_dev',
    options:'-c search_path=studio,pg_catalog -c lock_timeout=5000'});
  await db.connect();
  try {
    const pending=`SELECT e.updated,e.published,e.card AS draft,q.*,r.attempts,r.retry_at
      FROM events e JOIN publication_queue q ON e.id=q.event JOIN publication_retries r USING(event)
      WHERE e.id='ready'`;
    const before=await db.query(pending);
    assert.equal(before.rowCount,1);
    await start('interrupt');
    let workers;
    await db.query('BEGIN');
    try {
      // Wait for rollback, then hold the row until both processes have selected the job.
      assert.equal((await db.query("SELECT id FROM events WHERE id='ready' FOR UPDATE")).rowCount,1);
      assert.deepEqual((await db.query(pending)).rows,before.rows);
      assert.equal((await db.query(`SELECT event FROM releases WHERE event='ready'
        UNION ALL SELECT event FROM publication_acceptances WHERE event='ready'
        UNION ALL SELECT target FROM notifications WHERE target='ready'
        UNION ALL SELECT id FROM guest_cards WHERE id='ready'`)).rowCount,0);
      console.log('Interrupted activation rolled back with the original queue and retry intact');
      workers=Promise.allSettled([start('first'),start('second')]);
      const deadline=performance.now()+15000;
      for (;;) {
        // PostgreSQL caches activity views for a transaction unless explicitly refreshed.
        await db.query('SELECT pg_stat_clear_snapshot()');
        const blocked=await db.query(`SELECT pid FROM pg_stat_activity WHERE datname=current_database()
          AND usename=current_user AND wait_event_type='Lock' AND query LIKE '%FROM events WHERE id=%FOR UPDATE%'`);
        if (blocked.rowCount===2) break;
        assert.ok(performance.now()<deadline,'Both restored workers must contend for the invitation');
        await wait(25);
      }
    } finally {
      await db.query('ROLLBACK');
      if (workers) for (const result of await workers) if (result.status==='rejected') throw result.reason;
    }
    await start('restart');
    console.log('Concurrent restored workers and a later restart passed with one release and one failure notice');
    // Use the remaining valid schedule. Only the child clock moves forward.
    const scheduled=await db.query(`SELECT q.card,q.digest,q.accepted,q.due,e.card AS draft
      FROM publication_queue q JOIN events e ON e.id=q.event WHERE q.event='future'`);
    assert.equal(scheduled.rowCount,1);
    const job=scheduled.rows[0];
    env.STUDIO_TEST_CLOCK=job.due;
    const evidence=async()=> (await db.query(`SELECT e.updated,e.card AS draft,g.card,r.revision,r.confirmed,
        a.id AS acceptance,a.accepted,a.card_sha256,n.id AS notice,n.created
      FROM events e JOIN guest_cards g USING(id)
      JOIN releases r ON r.event=e.id
      JOIN publication_acceptances a ON a.event=e.id
      JOIN notifications n ON n.target=e.id
      WHERE e.id='future'`)).rows;
    await start('lost-ack');
    const committed=await evidence();
    assert.equal(committed.length,1);
    assert.equal(committed[0].card,job.card);
    assert.equal(committed[0].draft,job.draft);
    assert.equal(committed[0].card_sha256,job.digest);
    assert.equal(committed[0].accepted,job.accepted);
    assert.equal(committed[0].confirmed,job.due);
    await start('after-loss');
    assert.deepEqual(await evidence(),committed);
    console.log('Lost scheduler acknowledgement passed with unchanged release, consent and notice after restart');
  } finally {await db.end()}
}

async function rehearseOutage(target,password) {
  const env={...process.env,STUDIO_DATABASE:'postgres',STUDIO_TEST_CLUSTER:'temporary',
    STUDIO_PG_PORT:String(target.port),STUDIO_PG_PASSWORD:password,STUDIO_AUTH_DIR:target.root};
  target.stop();
  const child=spawn(process.execPath,['--experimental-strip-types','server/postgres/outage-clock.mjs'],
    {env,cwd:base,stdio:['ignore','inherit','inherit','ipc'],windowsHide:true,timeout:45000});
  let phase='startup-refused',failure;
  child.on('message',message=>{
    try {
      assert.equal(message,phase);
      if (phase==='startup-refused') {
        target.start();
        phase='ready';
      } else if (phase==='ready') {
        target.stop();
        phase='refused';
        child.send('offline');
      } else {
        assert.equal(phase,'refused');
        target.start();
        phase='restarted';
      }
    } catch (error) {
      failure=error;
      child.kill();
    }
  });
  const [code,signal]=await once(child,'close');
  if (failure) throw failure;
  assert.equal(code,0,`Outage worker failed during ${phase} (${signal??code})`);
  assert.equal(phase,'restarted');
  console.log('PostgreSQL offline startup and outage passed with automatic scheduler reconnection and one publication');
}

async function rehearseFreshCluster(source,client,dump) {
  const backupHash=digest(readFileSync(dump));
  await captureFixtureChanges(client,backupHash);
  await temporaryCluster(async target=>{
    assert.notEqual(target.port,source.port);
    assert.equal(target.sql("SELECT count(*) FROM pg_roles WHERE rolname='studio_app'"),'0');
    // The exporter must reject even a missing final record before writing any files.
    await client.query('BEGIN');
    try {
      await client.query('DELETE FROM public.fixture_journal WHERE position=2');
      await assert.rejects(exportBatch(client,target.root,backupHash),/journal mismatch/);
    } finally {await client.query('ROLLBACK');}
    await exportBatch(client,target.root,backupHash);
    const changes=JSON.parse(execFileSync(process.execPath,
      ['server/postgres/recovery-journal.mjs',target.root,dump],{cwd:base,windowsHide:true,encoding:'utf8'}));
    console.log('Recovery journal rejected missing tail and reopened against the exact backup in a fresh process');
    target.sql('CREATE DATABASE restored');
    target.command('pg_restore',['--single-transaction','--exit-on-error','--no-owner',
      '--no-privileges','-d','restored',dump]);
    const pending=`SELECT count(*) FROM studio.publication_queue q
      JOIN studio.publication_retries r USING(event) WHERE q.event='draft'`;
    assert.equal(target.sql(pending,'restored'),'1');
    const db=new pg.Client({host:target.host,port:target.port,user:target.user,
      password:target.password,database:'restored'});
    await db.connect();
    try {
      await verifyFixtureReplay(db,changes);
      assert.equal(target.sql(pending,'restored'),'0');
      compareRestoredRows(source,target);
      assert.equal(target.sql('SELECT count(*) FROM studio.sessions','restored'),'0');
      target.sql('CREATE ROLE studio_app NOLOGIN');
      await grantApplicationAccess(db);
    } finally {await db.end()}
    const password=randomBytes(32).toString('hex');
    target.sql("ALTER ROLE studio_app LOGIN PASSWORD '"+password+"'");
    await verifyRestoredAccess(target,password);
    await restartScheduler(target,password);
    await rehearseOutage(target,password);
    console.log('Fresh cluster, deleted draft, queue cleanup and new application login passed');
  });
}

async function migration(c,password) {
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
    await seedScheduledCopies(client);
    await client.query(readFileSync(new URL('hosting-orders.sql',import.meta.url),'utf8'));
    // Retained order and revocation for a removed fictional event.
    await client.query("INSERT INTO studio.hosting_orders VALUES ('archived','removed','a',100,$1)",
      [JSON.stringify({template:'royal-wedding',templateVersion:1,tier:'Standard',months:1,lifetime:false,
        prepareUntil:100000,editDays:1,reminderDays:null})]);
    await client.query("INSERT INTO studio.purchase_reservations VALUES ('attempt','payment','removed',0,'a',12345,90,150,$1)",
      [JSON.stringify({kind:'purchase',orderId:'archived',revision:0,eventId:'removed'})]);
    await client.query("INSERT INTO studio.purchase_receipts VALUES ('attempt',100,'archived',0)");
    await client.query("INSERT INTO studio.hosting_changes VALUES ('withdrawn','archived',1,'revoke',0,NULL,200)");
    await grantApplicationAccess(client);
    await client.query("INSERT INTO studio.sessions(token,owner,expires) VALUES ('fixture-session','a',4102444800000)");
    const key=randomBytes(32);
    const env=Object.fromEntries(Object.entries(process.env).filter(([name])=>!/^PG/i.test(name)));
    const fileName=createBackup(c.root,key,{...env,PGHOST:c.host,PGPORT:String(c.port),
      PGDATABASE:'fixture',PGUSER:c.user,PGPASSWORD:c.password});
    assert.throws(()=>openBackup(fileName,randomBytes(32)));
    const damaged=readFileSync(fileName);
    damaged[damaged.length-1]^=1;
    const broken=join(c.root,'damaged.pgenc');
    writeFileSync(broken,damaged,{flag:'wx',mode:0o600});
    assert.throws(()=>openBackup(broken,key));
    writeFileSync(dump,openBackup(fileName,key),{flag:'wx',mode:0o600});
    console.log('Encrypted snapshot verified, wrong key and damaged archive rejected');
    c.sql('CREATE DATABASE restored');
    c.command('pg_restore',['--single-transaction','--exit-on-error','-d','restored',dump]);
    assert.equal(c.sql('SELECT count(*) FROM studio.sessions','fixture'),'1');
    compareRestoredRows(c,c);
    await verifyRestoredAccess(c,password);
    await rehearseFreshCluster(c,client,dump);
    console.log('Rollback, re-import guard, visibility, session exclusion and restricted restore passed',counts);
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
  const password=randomBytes(32).toString('hex');
  const fulfillmentPassword=randomBytes(32).toString('hex');
  const sitePassword=randomBytes(32).toString('hex');
  const accountPassword=randomBytes(32).toString('hex');
  c.sql("CREATE ROLE studio_app LOGIN PASSWORD '"+password+"'");
  if(!serve) await migration(c,password);
  await isolated(c,'studio_dev',async client=>{
    await grantApplicationAccess(client);
    if(!serve) {
      await client.query('GRANT UPDATE(admin) ON studio.users TO studio_app');
      c.sql("CREATE ROLE studio_accounts LOGIN PASSWORD '"+accountPassword+"'");
      c.sql("CREATE ROLE studio_site LOGIN PASSWORD '"+sitePassword+"'");
      await client.query(readFileSync(new URL('hosting-orders.sql',import.meta.url),'utf8'));
      // The fixture writer is separate from both listeners.
      c.sql("CREATE ROLE studio_fulfillment LOGIN PASSWORD '"+fulfillmentPassword+"'");
      await client.query(readFileSync(new URL('fulfillment-grants.sql',import.meta.url),'utf8'));
      await client.query(readFileSync(new URL('site-grants.sql',import.meta.url),'utf8'));
      await client.query(readFileSync(new URL('account-grants.sql',import.meta.url),'utf8'));
      await client.query(readFileSync(new URL('change-history.sql',import.meta.url),'utf8'));
      await client.query('BEGIN');
      await client.query("INSERT INTO studio.users VALUES ('rollback','rollback@example.test','Test','s','h',0)");
      await client.query("INSERT INTO studio.events VALUES ('rollback','rollback','{}',0,1)");
      assert.equal((await client.query('SELECT 1 FROM studio.change_history')).rowCount,1);
      await client.query('ROLLBACK');
      assert.equal((await client.query('SELECT 1 FROM studio.change_history')).rowCount,0);
    }
  });
  const env={...process.env,STUDIO_DATABASE:'postgres',STUDIO_PG_PORT:String(c.port),
    STUDIO_TEST_FULFILLMENT_PASSWORD:serve?'':fulfillmentPassword,
    STUDIO_PG_PASSWORD:password,STUDIO_TEST_SITE_PASSWORD:serve?'':sitePassword,STUDIO_TEST_ACCOUNT_PASSWORD:serve?'':accountPassword,STUDIO_TEST_CLUSTER:serve?'':'temporary'};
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
    if (!serve && !stopping) {
      const actions=c.sql("SELECT DISTINCT source_table||'.'||operation FROM studio.change_history",'studio_dev').split(/\r?\n/);
      for (const action of ['events.INSERT','events.UPDATE','events.DELETE','publication_queue.INSERT',
        'publication_queue.DELETE','releases.INSERT']) assert.ok(actions.includes(action),action);
      console.log('Transactional invitation history survived reconnect and excluded rolled-back work');
    }
  } finally {
    process.off('SIGINT',stop);
    process.off('SIGTERM',stop);
    stop();
    await closed;
  }
});
