import { confirmReferral } from './referrals.mjs';
import { notifyOwner } from './notifications.mjs';
import { randomUUID } from 'node:crypto';
import { currentMaster, websiteDraft } from '../src/app/core/template-engine.ts';
import { checkoutTerms, includedFor, orderActions } from '../src/app/core/checkout.ts';

function check(ok,message,status=400) {
  if (!ok) throw Object.assign(new Error(message),{status});
}

function details(row,activity) {
  const selection=JSON.parse(row.snapshot);
  const months=activity.reduce((sum,entry)=>sum+entry.months,selection.months);
  const lifetime=selection.lifetime || activity.some(entry=>entry.kind==='lifetime');
  return {orderId:row.order_id,eventId:row.event_id,created:row.created,selection,
    hosting:{months,lifetime},activity};
}

export async function orders(store,owner) {
  const rows=await store.all(`SELECT c.order_id,c.event_id,c.snapshot,c.created,
      a.revision,a.kind,a.months,a.created AS recorded,a.ticket,i.status
    FROM simulated_checkouts c LEFT JOIN order_activity a ON a.order_id=c.order_id
    LEFT JOIN inbox i ON i.id=a.ticket AND i.owner=c.owner
    WHERE c.owner=? AND c.outcome='success'
    ORDER BY c.created DESC,c.order_id,a.revision`,owner);
  const groups=new Map();
  for (const row of rows) {
    if (!groups.has(row.order_id)) groups.set(row.order_id,{row,activity:[]});
    if (row.revision!==null) {
      const {revision,kind,months,recorded:created,ticket,status}=row;
      groups.get(row.order_id).activity.push({revision,kind,months,created,ticket,status});
    }
  }
  return Array.from(groups.values(),group=>details(group.row,group.activity));
}

export async function updateOrder(store,user,data,rowLock) {
  const {orderId,revision,kind,months,message,confirmed}=data;
  check(Object.keys(data).every(key=>['orderId','revision','kind','months','message','confirmed'].includes(key)),
    'Unexpected order field.');
  check(typeof orderId==='string' && Object.hasOwn(orderActions,kind) && typeof kind==='string' && confirmed===true,
    'Review and confirm this order change.');
  const hosting=kind==='extend'||kind==='lifetime';
  check(kind==='extend' ? Number.isSafeInteger(months)&&months>0 : months===0,'Choose whole months for an extension.');
  check(hosting ? message===undefined : typeof message==='string' && message.trim() && message.length<=3000,
    'Enter a message up to 3,000 characters.');
  return store.transaction(async tx=>{
    const row=await tx.get("SELECT * FROM simulated_checkouts WHERE order_id=? AND owner=? AND outcome='success'",orderId,user.id);
    check(row,'Order not found.',404);
    // Serialize changes with deletion and moderation, without changing the editor revision.
    const event=await tx.get('SELECT id FROM events WHERE id=? AND owner=?'+rowLock,row.event_id,user.id);
    check(event,'The invitation was removed. Its order history is read-only.',409);
    const history=await tx.all(`SELECT a.kind,a.months,i.status FROM order_activity a
      LEFT JOIN inbox i ON i.id=a.ticket WHERE a.order_id=?`,orderId);
    check(revision===history.length,'Order updated. Refresh before trying again.',409);
    const current=details(row,history);
    if (kind!=='support') {
      check(!await tx.get('SELECT event FROM blocked_events WHERE event=?',row.event_id),
        'Only support is available while this invitation is under review.',403);
    }
    if (hosting) {
      check(!current.hosting.lifetime,'This order already includes lifetime hosting.',409);
      check(kind!=='lifetime'||current.selection.tier==='Premium','Lifetime hosting requires Premium.',422);
      check(Number.isSafeInteger(current.hosting.months+months),'Choose fewer months.');
    } else if (kind!=='support') {
      check(kind!=='premium'||current.selection.tier==='Standard','This order already includes Premium.',422);
      check(!history.some(entry=>entry.kind===kind && entry.status!=='Complete'),
        'You already have an open request. Reply in messages.',409);
    }
    const created=Date.now();
    const ticket=hosting?null:randomUUID();
    if (ticket) await tx.run('INSERT INTO inbox VALUES(?,?,?,?,?,?,?)',ticket,user.id,user.email,
      orderActions[kind]+' / '+orderId,message.trim(),'Received',created);
    await tx.run('INSERT INTO order_activity(order_id,revision,kind,months,ticket,created) VALUES(?,?,?,?,?,?)',
      orderId,revision+1,kind,months,ticket,created);
    return {orderId,revision:revision+1,ticket};
  });
}

export async function simulate(store,owner,data,validate) {
  const {account,attempt,template,version,months,lifetime,outcome,terms,accepted,refund}=data;
  const allowed=['account','attempt','template','version','months','lifetime','outcome','terms','accepted','refund'];
  check(Object.keys(data).every(key=>allowed.includes(key)),'Unexpected checkout field.');
  check(account===owner,'Account changed. Reload checkout.',409);
  check(typeof attempt==='string' && /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(attempt),'Invalid checkout reference.');
  const design=currentMaster(template);
  check(design?.tier && design.id===template && design.version===version,'Choose a current website design.',422);
  check(Number.isSafeInteger(months) && months>=0 && typeof lifetime==='boolean' &&
    (!lifetime || (design.tier==='Premium' && months===0)),'Choose an eligible hosting option.',422);
  check(terms===checkoutTerms.version && accepted===true && refund===true,'Review both checkout acknowledgments.');
  check(['success','declined','cancelled'].includes(outcome),'Choose a simulated result.');
  const snapshot=JSON.stringify({template,version,tier:design.tier,months,lifetime,
    included:includedFor(template,design.tier),terms:checkoutTerms,accepted,refund,total:null,discount:null});
  return store.transaction(async tx=>{
    const {get,run}=tx;
    const success=outcome==='success';
    const orderId=success ? randomUUID() : null;
    const eventId=success ? randomUUID() : null;
    const now=Date.now();
    // Reserve the attempt before creating a workspace. Both writes commit together.
    const inserted=await run(`INSERT INTO simulated_checkouts(owner,attempt,snapshot,outcome,order_id,event_id,created)
      VALUES(?,?,?,?,?,?,?) ON CONFLICT(owner,attempt) DO NOTHING`,owner,attempt,snapshot,outcome,orderId,eventId,now);
    if (!inserted.changes) {
      const prior=await get('SELECT * FROM simulated_checkouts WHERE owner=? AND attempt=?',owner,attempt);
      check(prior.snapshot===snapshot && prior.outcome===outcome,'This confirmation has already been used. Check your orders.',409);
      return {outcome,orderId:prior.order_id,eventId:prior.event_id};
    }
    if (success) {
      await confirmReferral(tx,owner,orderId,now);
      await notifyOwner(tx,owner,'order',orderId);
      const card=JSON.stringify(validate(websiteDraft(design)));
      await run('INSERT INTO events(id,owner,card,published,updated) VALUES(?,?,?,0,?)',eventId,owner,card,now);
    }
    return {outcome,orderId,eventId};
  });
}
