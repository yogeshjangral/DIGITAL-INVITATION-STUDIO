// Fictional restore rehearsal only. The source and target are isolated from writers.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {recordBatch} from './recovery-journal.mjs';

// Keep PostgreSQL bigint values exact. Retain only a fingerprint in the change record.
async function fingerprint(db,id) {
  const {rows}=await db.query(`SELECT jsonb_build_object(
    'event',(SELECT to_jsonb(e) FROM studio.events e WHERE id=$1),
    'queue',(SELECT to_jsonb(q) FROM studio.publication_queue q WHERE event=$1),
    'retry',(SELECT to_jsonb(r) FROM studio.publication_retries r WHERE event=$1),
    'releases',(SELECT jsonb_agg(l ORDER BY revision) FROM studio.releases l WHERE event=$1),
    'acceptances',(SELECT jsonb_agg(a ORDER BY id) FROM studio.publication_acceptances a WHERE event=$1),
    'notices',(SELECT jsonb_agg(n ORDER BY id) FROM studio.notifications n WHERE target=$1)
  )::text AS state`,[id]);
  return createHash('sha256').update(rows[0].state).digest('hex');
}

async function apply(db,change) {
  if (change.id==='draft') {
    const deleted=await db.query("DELETE FROM studio.events WHERE id='draft' AND owner='b'");
    assert.equal(deleted.rowCount,1);
    return;
  }
  assert.equal(change.id,'cancelled');
  const removed=await db.query("DELETE FROM studio.publication_queue WHERE event='cancelled'");
  assert.equal(removed.rowCount,1);
  const updated=await db.query("UPDATE studio.events SET updated=$1 WHERE id='cancelled' AND owner='a'",[change.time]);
  assert.equal(updated.rowCount,1);
  await db.query(`INSERT INTO studio.notifications(id,owner,kind,target,created)
    VALUES ('cancel-notice','a','cancelled','cancelled',$1)`,[change.time]);
}

export async function captureFixtureChanges(source,backup) {
  const changes=[{id:'draft'},{id:'cancelled',time:Date.now()+1}];
  await source.query('BEGIN');
  try {
    for (const change of changes) {
      change.before=await fingerprint(source,change.id);
      await apply(source,change);
      change.after=await fingerprint(source,change.id);
      assert.notEqual(change.before,change.after);
    }
    await recordBatch(source,backup,changes);
    await source.query('COMMIT');
  } catch (error) {
    await source.query('ROLLBACK');
    throw error;
  }
}

// The caller owns the outer transaction. A later conflict must undo earlier changes.
async function replay(db,changes) {
  await db.query('SAVEPOINT replay_batch');
  let applied=0;
  try {
    for (const change of changes) {
      const current=await fingerprint(db,change.id);
      if (current===change.after) continue;
      if (current!==change.before) throw Error('Recovery conflict for '+change.id);
      await apply(db,change);
      assert.equal(await fingerprint(db,change.id),change.after);
      applied++;
    }
    await db.query('RELEASE SAVEPOINT replay_batch');
    return applied;
  } catch (error) {
    await db.query('ROLLBACK TO SAVEPOINT replay_batch');
    throw error;
  }
}

export async function verifyFixtureReplay(db,changes) {
  const conflicts=[
    ['draft',"UPDATE studio.events SET owner='a' WHERE id='draft'"],
    ['draft',"UPDATE studio.publication_retries SET attempts=attempts+1 WHERE event='draft'"],
    ['cancelled',"UPDATE studio.events SET updated=updated+1 WHERE id='cancelled'"],
    ['cancelled',"UPDATE studio.events SET card='{}' WHERE id='cancelled'"],
    ['cancelled',"UPDATE studio.publication_queue SET due=due+1 WHERE event='cancelled'"],
    ['cancelled',"INSERT INTO studio.releases(event,card,confirmed) SELECT id,card,updated FROM studio.events WHERE id='cancelled'"],
    ['cancelled',"DELETE FROM studio.publication_queue WHERE event='cancelled'"]
  ];
  for (const [id,mutate] of conflicts) {
    await db.query('BEGIN');
    try {
      assert.equal((await db.query(mutate)).rowCount,1);
      const divergent=await fingerprint(db,id);
      await assert.rejects(replay(db,changes),{message:'Recovery conflict for '+id});
      for (const change of changes) {
        assert.equal(await fingerprint(db,change.id),change.id===id?divergent:change.before);
      }
      assert.equal((await db.query("SELECT 1 FROM pg_roles WHERE rolname='studio_app'")).rowCount,0);
    } finally {
      // Remove only this deliberate test divergence before exercising the next case.
      await db.query('ROLLBACK');
    }
  }
  // A prior recovery may have committed the deletion before being interrupted.
  await db.query('BEGIN');
  try {
    assert.equal(await replay(db,changes.slice(0,1)),1);
    assert.equal(await replay(db,changes),1);
    for (const change of changes) assert.equal(await fingerprint(db,change.id),change.after);
  } finally {await db.query('ROLLBACK');}
  for (const expected of [2,0]) {
    await db.query('BEGIN');
    try {
      assert.equal(await replay(db,changes),expected);
      await db.query('COMMIT');
    } catch (error) {
      await db.query('ROLLBACK');
      throw error;
    }
  }
  console.log('Seven restore conflicts blocked, partial replay resumed and clean batch applied once');
}
