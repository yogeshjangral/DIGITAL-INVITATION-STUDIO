import { createHash, randomUUID } from 'node:crypto';
import { store, rowLock, simulated } from './site-store.mjs';

function check(ok,message,status=400) {
  if (!ok) throw Object.assign(Error(message),{status});
}
function reasonOf(value) {
  check(typeof value==='string' && value.trim() && value.length<=500,'Give a reason up to 500 characters.');
  return value.trim();
}

export async function audit(tx,actor,target,action,result,reason,caseId=null) {
  await tx.run('INSERT INTO studio_audit VALUES(?,?,?,?,?,?,?,?)',
    randomUUID(),actor,target,caseId,action,result,reason,Date.now());
}

async function moderationId(tx,id) {
  const last=await tx.get('SELECT id FROM moderation WHERE event=? ORDER BY id DESC LIMIT 1',id);
  return String(last?.id??0);
}

// Bind consent to the exact draft, previous release and moderation state.
export async function correction(tx,id,card) {
  const prior=await tx.get('SELECT revision,card FROM releases WHERE event=? ORDER BY revision DESC LIMIT 1',id);
  if (!prior) return null;
  const a=JSON.parse(prior.card), b=JSON.parse(card);
  check(a.template===b.template && (a.templateVersion??1)===(b.templateVersion??1),
    'A published invitation keeps its original design.',422);
  const changes=['names','date','occasion'].filter(k=>a[k]!==b[k]).map(field=>({field,before:a[field],after:b[field]}));
  if (!changes.length) return null;
  const stamp=createHash('sha256').update(JSON.stringify([prior.revision,await moderationId(tx,id),card])).digest('hex');
  const current=await tx.get(`SELECT id,status FROM review_cases WHERE event=? AND kind='correction'
    AND stamp=? AND status IN ('requested','pending','approved')`,id,stamp);
  return {changes,stamp,current};
}

async function createCase(tx,actor,event,kind,stamp,reason) {
  const id=randomUUID(), status=kind==='lift'?'pending':'requested';
  await tx.run('INSERT INTO review_cases VALUES(?,?,?,?,?,?,?,?,?)',
    id,event,kind,stamp,status,kind==='lift'?actor:null,null,reason,Date.now());
  await audit(tx,actor,event,kind,status,reason,id);
  return {id,status};
}

export async function requestCorrection(tx,event,owner,data) {
  check(!await tx.get('SELECT event FROM blocked_events WHERE event=?',event.id),'Invitation restricted.',403);
  const review=await correction(tx,event.id,event.card);
  check(review,'No sensitive changes to review.',409);
  if (data.action==='withdraw') {
    check(review.current && ['requested','pending'].includes(review.current.status),'Request no longer pending.',409);
    await tx.run("UPDATE review_cases SET status='withdrawn' WHERE id=?",review.current.id);
    await audit(tx,owner,event.id,'correction','withdrawn','Withdrawn by owner',review.current.id);
    return {status:'withdrawn'};
  }
  check(data.permission===true && !review.current,'Confirm review of a new correction.',409);
  return createCase(tx,owner,event.id,'correction',review.stamp,reasonOf(data.reason));
}

async function restrict(tx,id,actor,blocked,reason,updated) {
  const now=Date.now();
  await tx.run('INSERT INTO moderation(event,admin,blocked,reason,created) VALUES(?,?,?,?,?)',id,actor,+blocked,reason,now);
  await tx.run('DELETE FROM publication_queue WHERE event=?',id);
  await tx.run('UPDATE events SET published=0,updated=? WHERE id=?',Math.max(now,Number(updated)+1),id);
}

export async function moderate(actor,data) {
  const {id,blocked}=data;
  const reason=reasonOf(data.reason);
  check(typeof id==='string' && typeof blocked==='boolean','Choose an invitation and action.');
  return store.transaction(async tx=>{
    const event=await tx.get('SELECT updated,owner FROM events WHERE id=?'+rowLock,id);
    check(event,'Invitation not found.',404);
    const restricted=!!await tx.get('SELECT event FROM blocked_events WHERE event=?',id);
    check(restricted!==blocked,'This invitation is already in that state.',409);
    if (blocked) {
      await restrict(tx,id,actor,true,reason,event.updated);
      await audit(tx,actor,id,'restrict','applied',reason);
      return {blocked:true};
    }
    check(actor!==event.owner,'Another partner must handle your own invitation.',403);
    const stamp=await moderationId(tx,id);
    check(!await tx.get("SELECT id FROM review_cases WHERE event=? AND kind='lift' AND stamp=? AND status='pending'",id,stamp),
      'A partner review is already pending.',409);
    return createCase(tx,actor,id,'lift',stamp,reason);
  });
}

async function scope(tx,event,item) {
  const blocked=!!await tx.get('SELECT event FROM blocked_events WHERE event=?',item.event);
  if (item.kind==='lift') return blocked && item.stamp===await moderationId(tx,item.event) ? [] : null;
  if (blocked) return null;
  const draft=await correction(tx,item.event,event.card);
  return draft?.stamp===item.stamp ? draft.changes : null;
}

export async function decide(actor,data) {
  const {id,decision}=data;
  const reason=reasonOf(data.reason);
  check(typeof id==='string' && ['endorse','approve','reject'].includes(decision),'Choose a decision.');
  return store.transaction(async tx=>{
    const ref=await tx.get('SELECT event FROM review_cases WHERE id=?',id);
    check(ref,'Request not found.',404);
    const event=await tx.get('SELECT owner,updated,card FROM events WHERE id=?'+rowLock,ref.event);
    const item=await tx.get('SELECT * FROM review_cases WHERE id=?',id);
    check(event && item && ['requested','pending'].includes(item.status),'Request already resolved.',409);
    check(actor!==event.owner && actor!==item.proposer,'A different administrator must review this request.',403);
    check(await scope(tx,event,item),'The invitation changed. Refresh the queue.',409);
    const first=item.status==='requested';
    check(decision==='reject'||decision===(first?'endorse':'approve'),'Review stage changed. Refresh the queue.',409);
    const status=decision==='reject'?'rejected':first?'pending':'approved';
    if (status==='approved') {
      check(await tx.get('SELECT id FROM users WHERE id=? AND admin=1',item.proposer),'The proposing partner is no longer active.',409);
      if (item.kind==='lift') await restrict(tx,item.event,actor,false,reason,event.updated);
    }
    await tx.run('UPDATE review_cases SET status=?,proposer=?,reviewer=? WHERE id=?',
      status,status==='pending'?actor:item.proposer,status==='pending'?null:actor,id);
    await audit(tx,actor,item.event,item.kind,status,reason,id);
    return {status};
  });
}

// Fixed SQL fragments selected by the server context only.
const orderSource=()=>simulated()?"simulated_checkouts WHERE outcome='success'":"hosting_orders WHERE 1=1";

export async function operations(actor) {
  const stats=await store.get(`SELECT
    (SELECT count(*) FROM referrals WHERE confirmed IS NULL) AS pending_referrals,
    (SELECT count(*) FROM referrals WHERE confirmed IS NOT NULL) AS confirmed_referrals,
    (SELECT count(*) FROM ${orderSource()}) AS orders,
    (SELECT count(*) FROM guest_cards) AS live,
    (SELECT count(*) FROM blocked_events b JOIN events e ON e.id=b.event) AS restricted,
    (SELECT count(*) FROM publication_queue WHERE failed=1) AS failed,
    (SELECT count(*) FROM publication_queue WHERE failed=0) AS scheduled,
    (SELECT count(*) FROM inbox WHERE status<>'Complete') AS tickets,
    (SELECT count(*) FROM users WHERE admin=1) AS partners`);
  const queue=[];
  const open=await store.all(`SELECT c.id,c.event,c.kind,c.stamp,c.status,c.reason,c.created,c.proposer,
    e.owner,e.card,u.name AS partner FROM review_cases c JOIN events e ON e.id=c.event
    LEFT JOIN users u ON u.id=c.proposer WHERE c.status IN ('requested','pending') ORDER BY c.created`);
  for (const row of open) {
    const changes=await scope(store,row,row);
    if (!changes) continue;
    const {id,event,kind,status,reason,created,partner}=row;
    const endorsement=await store.get("SELECT reason FROM studio_audit WHERE request_id=? AND result='pending'",id);
    queue.push({id,event,kind,status,reason,created,partner,changes,
      endorsement:kind==='correction'?endorsement?.reason:null,canReview:actor!==row.proposer&&actor!==row.owner});
  }
  const history=await store.all(`SELECT a.*,CASE WHEN u.admin=1 THEN u.name ELSE 'Customer' END AS name
    FROM studio_audit a LEFT JOIN users u ON u.id=a.actor ORDER BY a.created DESC,a.id DESC LIMIT 100`);
  const attention=await store.all(`SELECT e.id, q.due, q.failed, r.retry_at, b.event AS restricted FROM events e
    LEFT JOIN publication_queue q ON e.id=q.event LEFT JOIN publication_retries r ON r.event=e.id LEFT JOIN blocked_events b ON e.id=b.event
    WHERE b.event IS NOT NULL OR q.failed=1 OR r.event IS NOT NULL ORDER BY e.updated DESC LIMIT 50`);
  const recent=await store.all("SELECT order_id,created FROM "+orderSource()+" ORDER BY created DESC LIMIT 20");
  return {stats,queue,history,attention,recent};
}

export async function lookup(actor,reference) {
  check(typeof reference==='string' && reference.length<=100,'Use an order or invitation reference.');
  return store.transaction(async tx=>{
    const order=await tx.get("SELECT order_id,event_id,owner,snapshot,created FROM "+orderSource()+" AND (order_id=? OR event_id=?)",reference,reference);
    const id=order?.event_id??reference;
    const event=await tx.get('SELECT owner,published,updated FROM events WHERE id=?',id);
    check(order||event,'No matching order or invitation.',404);
    const selected=order?JSON.parse(order.snapshot):null;
    const activity=!order?[]:!simulated()
      ? await tx.all('SELECT kind,months,created FROM hosting_changes WHERE order_id=? ORDER BY revision',order.order_id)
      : await tx.all(`SELECT a.kind,a.months,a.created,a.ticket,i.status FROM order_activity a
      LEFT JOIN inbox i ON i.id=a.ticket WHERE a.order_id=? ORDER BY a.revision`,order.order_id);
    const releases=await tx.get('SELECT COUNT(*) AS total,MAX(confirmed) AS latest FROM releases WHERE event=?',id);
    const schedule=await tx.get('SELECT due,zone,failed FROM publication_queue WHERE event=?',id);
    const blocked=!!event && !!await tx.get('SELECT event FROM blocked_events WHERE event=?',id);
    const customer=event?.owner??order.owner;
    const related=await tx.all("SELECT order_id,created FROM "+orderSource()+" AND owner=? ORDER BY created DESC",customer);
    const pending=!!event?.published && !!await tx.get('SELECT e.id FROM events e JOIN guest_cards g ON e.id=g.id WHERE e.id=? AND e.card<>g.card',id);
    await audit(tx,actor,id,'lookup','viewed','Order and invitation status');
    return {id,orderId:order?.order_id,created:order?.created,template:selected?.template,tier:selected?.tier,
      lifetime:!!selected?.lifetime||activity.some(a=>a.kind==='lifetime'),
      months:activity.reduce((sum,a)=>sum+a.months,selected?.months??0),activity,related,
      removed:!event,published:!!event?.published,pending,blocked,releases,schedule};
  });
}
