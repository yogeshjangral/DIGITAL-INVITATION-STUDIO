import { correction, requestCorrection } from './operations.mjs';
import { notifyOwner } from './notifications.mjs';
import { checkEditing, checkPublication } from './hosting.mjs';
import { createHash } from 'node:crypto';
import publication from '../src/app/core/publication.json' with { type: 'json' };
import { store, rowLock, snapshots, simulated } from './site-store.mjs';

const policy=JSON.stringify(publication);
const hash=card=>createHash('sha256').update(card).digest('hex');
function check(value,message,status=400) {
  if (!value) throw Object.assign(Error(message),{status});
}

export async function mayPublish(tx,id,card,due) {
  await checkPublication(tx,id,card,due);
  check(!await tx.get('SELECT event FROM blocked_events WHERE event=?',id),
    'Publication has been disabled pending review. Contact the studio.',403);
  const review=await correction(tx,id,card);
  check(!review || review.current?.status==='approved',
    'Changes to names, date or occasion need studio review. Save privately and open Publishing.',422);
  await tx.run('INSERT INTO publication_terms(version,policy) VALUES(?,?) ON CONFLICT DO NOTHING',publication.version,policy);
  check((await tx.get('SELECT policy FROM publication_terms WHERE version=?',publication.version)).policy===policy,
    'Terms changed. Contact the studio for a new version.',409);
}

// Called under the event lock. Never replace the working copy when activating a snapshot.
export async function release(tx,id,owner,card,now,accepted=now) {
  if (!snapshots) await tx.run('INSERT INTO live_cards(event,card) VALUES(?,?) ON CONFLICT(event) DO UPDATE SET card=excluded.card',id,card);
  await tx.run('INSERT INTO releases(event,card,confirmed) VALUES(?,?,?)',id,card,now);
  await tx.run('INSERT INTO publication_acceptances(event,owner,terms,card_sha256,accepted) VALUES(?,?,?,?,?)',
    id,owner,publication.version,hash(card),accepted);
  await tx.run('DELETE FROM publication_queue WHERE event=?',id);
}

function validTime(due,zone,now) {
  const days=Number(process.env.STUDIO_SCHEDULE_DAYS);
  check(Number.isSafeInteger(due) && due>now && Number.isFinite(new Date(due).valueOf()),
    'Choose a future publication time.');
  if (days>0) check(due-now<=days*86400000,'Choose a date within the configured scheduling window.');
  check(typeof zone==='string' && zone.length<100 && !/^[+-]/.test(zone),'Choose a time zone.');
  try { new Intl.DateTimeFormat('en',{timeZone:zone}); }
  catch { check(false,'Choose a valid time zone.'); }
}

export async function publicationAction(id,owner,data,validate) {
  return store.transaction(async tx=>{
    const event=await tx.get('SELECT * FROM events WHERE id=? AND owner=?'+rowLock,id,owner);
    check(event,'Invitation not found.',404);
    const queued=await tx.get('SELECT q.*,r.attempts,r.retry_at FROM publication_queue q LEFT JOIN publication_retries r ON q.event=r.event WHERE q.event=?',id);
    const {action,revision}=data;
    const version=revision===undefined ? null :
      await tx.get('SELECT card FROM releases WHERE event=? AND revision=?',id,revision);
    if (revision!==undefined) check(version,'Release not found.',404);
    if (action==='review') {
      const history=await tx.all('SELECT revision,confirmed FROM releases WHERE event=? ORDER BY revision DESC',id);
      const restricted=!!(await tx.get('SELECT restricted FROM guest_rules WHERE event=?',id))?.restricted;
      const sensitive=await correction(tx,id,event.card);
      const review=sensitive?{fields:sensitive.changes.map(row=>row.field),status:sensitive.current?.status??'required'}:null;
      return {updated:event.updated,review,restricted,published:!!event.published,draft:JSON.parse(event.card),history,
        selected:version ? JSON.parse(version.card) : null,
        schedule:queued ? {attempts:queued.attempts,retryAt:queued.retry_at,due:queued.due,zone:queued.zone,failed:!!queued.failed,card:JSON.parse(queued.card)} : null};
    }
    check(data.updated===event.updated,'This invitation changed. Reload before continuing.',409);
    if (action==='requestCorrection') await checkEditing(tx,id);
    if (action==='requestCorrection'||action==='withdraw') return requestCorrection(tx,event,owner,data);
    const now=Date.now(), updated=Math.max(now,event.updated+1);
    if (action==='cancel') {
      check(queued,'No scheduled release.',409);
      await tx.run('DELETE FROM publication_queue WHERE event=?',id);
      await notifyOwner(tx,owner,'cancelled',id);
    } else if (action==='discard') {
      const latest=await tx.get('SELECT card FROM releases WHERE event=? ORDER BY revision DESC LIMIT 1',id);
      check(latest,'No published version to restore.',409);
      await tx.run('UPDATE events SET card=? WHERE id=?',latest.card,id);
    } else {
      check(['publish','schedule','rollback','early','reschedule'].includes(action),'Choose a publication action.');
      check(data.rightsConfirmed===true && data.terms===publication.version,'Confirm content rights and the current terms.');
      const pinned=action==='early'||action==='reschedule';
      if (pinned) check(queued && queued.digest===hash(queued.card),'Scheduled version unavailable.',409);
      if (action==='rollback') check(version,'Choose a previous release.');
      const source=pinned ? queued.card : action==='rollback' ? version.card : event.card;
      const card=JSON.stringify(validate(JSON.parse(source)));
      const scheduling=action==='schedule'||action==='reschedule';
      if (scheduling) validTime(data.due,data.zone,now);
      await mayPublish(tx,id,card,scheduling && !simulated()?data.due:undefined);
      if (scheduling) {
        const {due,zone}=data;
        await tx.run(`INSERT INTO publication_queue(event,card,digest,due,zone,terms,accepted,failed)
          VALUES(?,?,?,?,?,?,?,0) ON CONFLICT(event) DO UPDATE SET card=excluded.card,digest=excluded.digest,
          due=excluded.due,zone=excluded.zone,terms=excluded.terms,accepted=excluded.accepted,failed=0`,
          id,card,hash(card),due,zone,publication.version,now);
        await tx.run('DELETE FROM publication_retries WHERE event=?',id);
        await notifyOwner(tx,owner,'scheduled',id);
      } else {
        await release(tx,id,owner,card,now);
        await tx.run('UPDATE events SET published=1 WHERE id=?',id);
      }
    }
    await tx.run('UPDATE events SET updated=? WHERE id=?',updated,id);
    return {updated};
  });
}

export async function activateDue(validate,id) {
  const now=Date.now();
  const ready=` FROM publication_queue q LEFT JOIN publication_retries r ON r.event=q.event
    WHERE q.failed=0 AND q.due<=? AND (r.retry_at IS NULL OR r.retry_at<=?)`;
  const rows=await store.all('SELECT q.event'+ready+
    (id?' AND q.event=?':' ORDER BY q.due LIMIT 50'),now,now,...(id?[id]:[]));
  for (const {event} of rows) {
    try {
      await store.transaction(async tx=>{
        const row=await tx.get('SELECT owner,updated FROM events WHERE id=?'+rowLock,event);
        const job=await tx.get('SELECT q.*,r.attempts'+ready+' AND q.event=?',now,now,event);
        if (!row || !job) return;
        const updated=Math.max(now,row.updated+1);
        // Keep the event lock while rolling back partial release writes on either database.
        await tx.run('SAVEPOINT activation');
        try {
          check(job.terms===publication.version && hash(job.card)===job.digest,'Reconfirm this release.');
          validate(JSON.parse(job.card));
          await mayPublish(tx,event,job.card,job.due);
          await release(tx,event,row.owner,job.card,now,job.accepted);
          await tx.run('UPDATE events SET published=1,updated=? WHERE id=?',updated,event);
          await notifyOwner(tx,row.owner,'published',event);
        } catch (error) {
          await tx.run('ROLLBACK TO SAVEPOINT activation');
          if ((error.status>=400 && error.status<500) || error instanceof SyntaxError) {
            await tx.run('UPDATE publication_queue SET failed=1 WHERE event=?',event);
            await tx.run('DELETE FROM publication_retries WHERE event=?',event);
            await tx.run('UPDATE events SET updated=? WHERE id=?',updated,event);
            await notifyOwner(tx,row.owner,'failed',event);
          } else {
            const attempts=(job.attempts??0)+1;
            const delay=Math.min(300000,5000*2**Math.min(attempts-1,6));
            await tx.run(`INSERT INTO publication_retries(event,attempts,retry_at) VALUES(?,?,?)
              ON CONFLICT(event) DO UPDATE SET attempts=excluded.attempts,retry_at=excluded.retry_at`,
              event,attempts,Date.now()+delay);
            if (attempts===1) await notifyOwner(tx,row.owner,'delayed',event);
          }
        }
        await tx.run('RELEASE SAVEPOINT activation');
      });
    } catch {
      console.warn('A scheduled release could not be processed. The queue will be checked again.');
    }
  }
}
