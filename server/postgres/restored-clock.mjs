// Child of the fictional fresh-cluster rehearsal only.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import publication from '../../src/app/core/publication.json' with {type:'json'};

assert.equal(process.env.STUDIO_TEST_CLUSTER,'temporary');
assert.equal(process.env.STUDIO_DATABASE,'postgres');
const {startPublicationClock}=await import('../api.mjs');
const {store}=await import('../store.mjs');
const {get,all,run}=store;
const mode=process.argv[2];
assert.ok(['interrupt','first','second','restart','lost-ack','after-loss'].includes(mode));
const advanced=mode==='lost-ack'||mode==='after-loss';
try {
  const future=await get("SELECT due FROM publication_queue WHERE event='future'");
  if (mode==='after-loss') assert.equal(future,undefined);
  else assert.ok(future);
  if (advanced) {
    const due=Number(process.env.STUDIO_TEST_CLOCK);
    assert.ok(Number.isSafeInteger(due));
    if (future) assert.equal(future.due,due);
    Date.now=()=>mode==='lost-ack'?due:due+60000;
  }
  assert.equal(await get("SELECT id FROM events WHERE id='draft'"),undefined);
  assert.deepEqual(await all('SELECT token FROM sessions'),[]);
  if (mode==='interrupt') {
    // Exit inside the real transaction, after the callback but before COMMIT.
    // Only signal the expected interruption if the complete write set exists.
    const transaction=store.transaction;
    store.transaction=fn=>transaction(async tx=>{
      await fn(tx);
      const staged=await tx.get(`SELECT g.id FROM guest_cards g
        JOIN publication_acceptances a ON a.event=g.id
        JOIN notifications n ON n.target=g.id AND n.kind='published'
        WHERE g.id='ready' AND NOT EXISTS (SELECT 1 FROM publication_queue WHERE event=g.id)`);
      if (staged) process.exit(73);
      throw Error('Expected the ready invitation to publish first');
    });
  }
  let lost=0;
  if (mode==='lost-ack') {
    // The real store resolves only after COMMIT. Suppress that success at
    // the scheduler boundary without changing the database or its driver.
    const transaction=store.transaction;
    store.transaction=async fn=>{
      await transaction(fn);
      lost++;
      throw Error('Simulated loss of publication confirmation');
    };
  }
  // Each worker must observe its own post-activation cleanup. A shared session
  // marker could be cleared by the other worker before this one finishes.
  const cleanup=Promise.withResolvers();
  store.run=async(sql,...values)=>{
    const result=await run(sql,...values);
    if (sql.startsWith('DELETE FROM sessions WHERE expires')) cleanup.resolve();
    return result;
  };
  const stop=startPublicationClock();
  stop(); // suppress future ticks, allow the immediate one to finish
  await cleanup.promise;
  assert.notEqual(mode,'interrupt','Expected a pre-commit interruption');
  assert.equal(lost,mode==='lost-ack'?1:0);
  const queued=[{event:'damaged',failed:1}];
  if (!advanced) queued.push({event:'future',failed:0});
  assert.deepEqual(await all('SELECT event,failed FROM publication_queue ORDER BY event'),queued);
  assert.deepEqual(await all('SELECT event FROM publication_retries'),[]);
  const live=advanced?['future','ready']:['ready'];
  assert.deepEqual(await all('SELECT id FROM guest_cards ORDER BY id'),[...live,'visible'].map(id=>({id})));
  const acceptances=[];
  for (const event of live) {
    const {card}=await get('SELECT card FROM guest_cards WHERE id=?',event);
    assert.equal(JSON.parse(card).names,event==='future'?'Later gathering':'Confirmed gathering');
    assert.equal(JSON.parse((await get('SELECT card FROM events WHERE id=?',event)).card).names,'Private changes');
    acceptances.push({event,owner:'a',terms:publication.version,card_sha256:createHash('sha256').update(card).digest('hex')});
  }
  assert.deepEqual(await get("SELECT owner,published FROM events WHERE id='cancelled'"),{owner:'a',published:0});
  const jobs="('ready','damaged','future','draft','cancelled')";
  assert.deepEqual(await all(`SELECT event FROM releases WHERE event IN ${jobs} ORDER BY event`),live.map(event=>({event})));
  assert.deepEqual(await all(`SELECT event,owner,terms,card_sha256 FROM publication_acceptances WHERE event IN ${jobs} ORDER BY event`),
    acceptances);
  assert.deepEqual(await all(`SELECT owner,target,kind FROM notifications WHERE target IN ${jobs} ORDER BY target`),
    [{owner:'a',target:'cancelled',kind:'cancelled'},{owner:'a',target:'damaged',kind:'failed'},
      {owner:'a',target:'draft',kind:'delayed'},
      ...live.map(target=>({owner:'a',target,kind:'published'}))]);
} finally {
  await store.close();
}
