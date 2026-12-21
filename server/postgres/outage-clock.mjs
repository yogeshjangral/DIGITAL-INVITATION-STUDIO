// Run only against the isolated second restore owned by rehearse.mjs.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import pg from 'pg';
import {setTimeout as wait} from 'node:timers/promises';
import publication from '../../src/app/core/publication.json' with {type:'json'};

assert.equal(process.env.STUDIO_TEST_CLUSTER,'temporary');
assert.equal(process.env.STUDIO_DATABASE,'postgres');
assert.ok(process.connected);
// Observe the real failed probe before asking the parent to start the cluster.
const query=pg.Pool.prototype.query;
let startupRefused=false;
pg.Pool.prototype.query=async function(...args) {
  try {return await query.apply(this,args);}
  catch (error) {
    if (!startupRefused && error.code==='ECONNREFUSED' && args[0].includes('studio.schema_version')) {
      startupRefused=true;
      process.send('startup-refused');
    }
    throw error;
  }
};
const {startPublicationClock}=await import('../api.mjs');
pg.Pool.prototype.query=query;
assert.ok(startupRefused);
const {store}=await import('../store.mjs');
const {get,all,run}=store;
async function checkLostCommit(card,draft,digest,due) {
  await store.transaction(async tx=>{
    await tx.run("INSERT INTO events VALUES ('disconnect','a',?,0,?)",draft,due-1);
    await tx.run(`INSERT INTO publication_queue (event,card,digest,due,zone,terms,accepted)
      VALUES ('disconnect',?,?,?,'UTC',?,?)`,card,digest,due,publication.version,due-1);
  });
  // Pause just this test client's reads before sending COMMIT. A separate
  // pooled connection must see the release before we close the first socket.
  const original=pg.Client.prototype.query;
  const transaction=store.transaction;
  let attempts=0,observed=false,driverError,storeError,scans=0;
  const checked=Promise.withResolvers();
  pg.Client.prototype.query=async function(...args) {
    if (args[0]!=='COMMIT') return original.apply(this,args);
    attempts++;
    const socket=this.connection.stream;
    socket.pause();
    const pending=original.apply(this,args).catch(error=>{driverError=error;throw error;});
    try {
      const deadline=performance.now()+5000;
      while (performance.now()<deadline) {
        if (await get("SELECT id FROM guest_cards WHERE id='disconnect'")) {
          observed=true;
          break;
        }
        await wait(20);
      }
    } finally {socket.destroy();}
    return pending;
  };
  store.transaction=async fn=>{
    try {return await transaction(fn);}
    catch (error) {storeError=error;throw error;}
  };
  store.all=async(sql,...args)=>{
    const rows=await all(sql,...args);
    if (sql.includes('FROM publication_queue') && ++scans===2) checked.resolve(rows);
    return rows;
  };
  const halt=startPublicationClock(250);
  try {
    assert.deepEqual(await checked.promise,[]);
    assert.equal(attempts,1);
    assert.ok(observed);
    assert.ok(driverError);
    assert.equal(storeError,driverError);
  } finally {
    halt();
    pg.Client.prototype.query=original;
    store.transaction=transaction;
    store.all=all;
  }
  await store.transaction(async tx=>{
    assert.deepEqual(await tx.all("SELECT card FROM releases WHERE event='disconnect'"),[{card}]);
    assert.deepEqual(await tx.get("SELECT card FROM events WHERE id='disconnect'"),{card:draft});
    assert.deepEqual(await tx.all("SELECT card_sha256,accepted FROM publication_acceptances WHERE event='disconnect'"),
      [{card_sha256:digest,accepted:due-1}]);
    assert.deepEqual(await tx.all("SELECT owner,kind FROM notifications WHERE target='disconnect'"),[{owner:'a',kind:'published'}]);
    assert.deepEqual(await tx.all("SELECT event FROM publication_queue WHERE event='disconnect'"),[]);
    assert.deepEqual(await tx.all('SELECT event FROM publication_retries'),[]);
  });
  console.log('Disconnected COMMIT passed with a single durable release and a healthy next transaction');
}

let stop;
try {
  const {card}=await get("SELECT card FROM guest_cards WHERE id='future'");
  assert.equal(JSON.parse(card).names,'Later gathering');
  const draft=JSON.stringify({...JSON.parse(card),names:'Private outage draft'});
  const digest=createHash('sha256').update(card).digest('hex');
  const accepted=Date.now(),due=accepted+60000;
  await store.transaction(async tx=>{
    await tx.run("INSERT INTO events VALUES ('outage','a',?,0,?)",draft,accepted);
    await tx.run(`INSERT INTO publication_queue (event,card,digest,due,zone,terms,accepted)
      VALUES ('outage',?,?,?,'UTC',?,?)`,card,digest,due,publication.version,accepted);
  });

  // Keep the copy ineligible until the parent confirms PostgreSQL is stopped.
  let now=accepted,refused=false,selected=false;
  Date.now=()=>now;
  process.once('message',message=>{
    assert.equal(message,'offline');
    now=due;
  });
  const recovered=Promise.withResolvers();
  store.run=async(sql,...args)=>{
    const result=await run(sql,...args);
    if (sql.startsWith('DELETE FROM sessions WHERE expires') && now===accepted) process.send('ready');
    return result;
  };
  store.all=async(sql,...args)=>{
    if (!sql.includes('FROM publication_queue')) return all(sql,...args);
    let rows;
    try {
      rows=await all(sql,...args);
    } catch (error) {
      if (now===due && !refused && error.code==='ECONNREFUSED') {
        refused=true;
        process.send('refused');
      }
      throw error;
    }
    if (refused) {
      if (rows.some(row=>row.event==='outage')) selected=true;
      else if (selected && rows.length===0) recovered.resolve();
    }
    return rows;
  };
  stop=startPublicationClock(500);
  await recovered.promise;
  stop();
  assert.deepEqual(await get("SELECT card FROM guest_cards WHERE id='outage'"),{card});
  assert.deepEqual(await get("SELECT card FROM events WHERE id='outage'"),{card:draft});
  assert.deepEqual(await all("SELECT card,confirmed FROM releases WHERE event='outage'"),[{card,confirmed:due}]);
  assert.deepEqual(await all("SELECT owner,terms,card_sha256,accepted FROM publication_acceptances WHERE event='outage'"),
    [{owner:'a',terms:publication.version,card_sha256:digest,accepted}]);
  assert.deepEqual(await all("SELECT owner,kind FROM notifications WHERE target='outage'"),[{owner:'a',kind:'published'}]);
  assert.deepEqual(await all('SELECT event,failed FROM publication_queue'),[{event:'damaged',failed:1}]);
  assert.deepEqual(await all('SELECT event FROM publication_retries'),[]);
  store.run=run;
  store.all=all;
  await checkLostCommit(card,draft,digest,due);
} finally {
  stop?.();
  process.removeAllListeners('message');
  await store.close();
}
