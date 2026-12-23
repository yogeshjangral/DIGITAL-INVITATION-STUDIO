import { confirmReferral } from './referrals.mjs';
import { checkDuration, firstRelease, hostingWindow, testBaseMonths, testDays } from './hosting.mjs';
import { notifyOwner } from './notifications.mjs';
import { randomUUID } from 'node:crypto';
import { currentMaster, listedWebsite, websiteDraft } from '../src/app/core/template-engine.ts';
import { checkoutTerms, includedFor, orderActions, testQuote } from '../src/app/core/checkout.ts';

async function pricingAtCheckout(db) {
  if (process.env.NODE_ENV==='production') return {rates:null};
  const row=await db.get('SELECT revision,active FROM pricing_history ORDER BY revision DESC LIMIT 1');
  if (row?.active) {
    const plan=JSON.parse(row.active);
    return plan ? {rates:plan.rates,revision:row.revision} : {rates:null};
  }
  const raw=process.env.STUDIO_TEST_RATES;
  if (!raw) return {rates:null};
  const values=raw.split(',').map(Number);
  check(/^[1-9]\d*(,[1-9]\d*){3}$/.test(raw) && values.every(Number.isSafeInteger),
    'Invalid local test rates. Check STUDIO_TEST_RATES.',503);
  const [Standard,Premium,monthly,lifetime]=values;
  return {rates:{Standard,Premium,monthly,lifetime}};
}

export async function simulationRates(db) {
  return (await pricingAtCheckout(db)).rates;
}

function check(ok,message,status=400) {
  if (!ok) throw Object.assign(new Error(message),{status});
}

function details(row,activity) {
  const selection=JSON.parse(row.snapshot);
  const months=activity.reduce((sum,entry)=>sum+entry.months,selection.months);
  const lifetime=selection.lifetime || activity.some(entry=>entry.kind==='lifetime');
  return {orderId:row.order_id,eventId:row.event_id,created:row.created,selection,
    refund:row.refund_action?{action:row.refund_action,revision:row.refund_revision}:undefined,
    hosting:{months,lifetime,...hostingWindow(selection,row.started,activity)},activity};
}

export async function orders(store,owner) {
  const rows=await store.all(`SELECT c.order_id,c.event_id,c.snapshot,c.created,
      ${firstRelease} AS started,a.revision,a.kind,a.months,a.created AS recorded,a.ticket,i.status,
      r.action AS refund_action,r.revision AS refund_revision
    FROM simulated_checkouts c LEFT JOIN order_activity a ON a.order_id=c.order_id
    LEFT JOIN refund_steps r ON r.order_id=c.order_id AND r.revision=
      (SELECT MAX(revision) FROM refund_steps WHERE order_id=c.order_id)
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

export async function updateOrder(store,user,data,rowLock,preview=false) {
  const {orderId,revision,kind,months,message,confirmed}=data;
  check(Object.keys(data).every(key=>['orderId','revision','kind','months','message','confirmed'].includes(key)),
    'Unexpected order field.');
  check(typeof orderId==='string' && Object.hasOwn(orderActions,kind) && typeof kind==='string' && confirmed===!preview,
    'Review and confirm this order change.');
  const hosting=kind==='extend'||kind==='lifetime';
  check(!preview || hosting,'Only hosting changes can be previewed.');
  check(kind==='extend' ? Number.isSafeInteger(months)&&months>0 : months===0,'Choose whole months for an extension.');
  check(hosting ? message===undefined : typeof message==='string' && message.trim() && message.length<=3000,
    'Enter a message up to 3,000 characters.');
  return store.transaction(async tx=>{
    const row=await tx.get("SELECT * FROM simulated_checkouts WHERE order_id=? AND owner=? AND outcome='success'",orderId,user.id);
    check(row,'Order not found.',404);
    // Serialize changes with deletion and moderation, without changing the editor revision.
    const event=await tx.get('SELECT id FROM events WHERE id=? AND owner=?'+rowLock,row.event_id,user.id);
    check(event,'The invitation was removed. Its order history is read-only.',409);
    const history=await tx.all(`SELECT a.kind,a.months,a.created,i.status FROM order_activity a
      LEFT JOIN inbox i ON i.id=a.ticket WHERE a.order_id=? ORDER BY a.revision`,orderId);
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
      if (kind==='extend' && current.selection.testBaseMonths!==undefined)
        checkDuration(current.selection.testBaseMonths+current.hosting.months+months);
    } else if (kind!=='support') {
      check(kind!=='premium'||current.selection.tier==='Standard','This order already includes Premium.',422);
      check(!history.some(entry=>entry.kind===kind && entry.status!=='Complete'),
        'You already have an open request. Reply in messages.',409);
    }
    const created=Date.now();
    if (preview) {
      const first=await tx.get('SELECT confirmed FROM releases WHERE event=? ORDER BY revision LIMIT 1',row.event_id);
      return hostingWindow(current.selection,first?.confirmed,[...history,{kind,months,created}],created);
    }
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
  const allowed=['account','attempt','template','version','months','lifetime','outcome','terms','accepted','refund','reviewedQuote'];
  check(Object.keys(data).every(key=>allowed.includes(key)),'Unexpected checkout field.');
  check(account===owner,'Account changed. Reload checkout.',409);
  check(typeof attempt==='string' && /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(attempt),'Invalid checkout reference.');
  const design=currentMaster(template);
  check(design?.tier && design.id===template && design.version===version,'Choose a current website design.',422);
  check(Number.isSafeInteger(months) && months>=0 && typeof lifetime==='boolean' &&
    (!lifetime || (design.tier==='Premium' && months===0)),'Choose an eligible hosting option.',422);
  check(terms===checkoutTerms.version && accepted===true && refund===true,'Review both checkout acknowledgments.');
  check(['success','declined','cancelled'].includes(outcome),'Choose a simulated result.');
  const selection={template,version,tier:design.tier,months,lifetime,
    included:includedFor(template,design.tier),terms:checkoutTerms,accepted,refund};
  const snapshotFor=(quote,{testBaseMonths,testEditDays,testEditMonths,testReminderDays})=>JSON.stringify(
    {...selection,total:quote?.total??null,discount:null,quote,testBaseMonths,testEditDays,testEditMonths,testReminderDays});
  const reviewed=quote=>data.reviewedQuote===JSON.stringify(quote);
  return store.transaction(async tx=>{
    const {get,run}=tx;
    // A lost response may be retried after a rate change. Compare against the
    // reserved order first, then price only genuinely new attempts.
    const replay=prior=>{
      const original=JSON.parse(prior.snapshot);
      check(prior.snapshot===snapshotFor(original.quote,original) && prior.outcome===outcome && reviewed(original.quote),
        'This confirmation has already been used. Check your orders.',409);
      return {outcome,orderId:prior.order_id,eventId:prior.event_id};
    };
    const lookup=()=>get('SELECT * FROM simulated_checkouts WHERE owner=? AND attempt=?',owner,attempt);
    const existing=await lookup();
    if (existing) return replay(existing);
    check(listedWebsite(template),'Choose a current website design.',422);
    const {rates,revision}=await pricingAtCheckout(tx);
    const quote=rates ? testQuote(rates,design.tier,months,lifetime) : undefined;
    check(quote!==null,'Choose fewer hosting months or check the test rates.',422);
    check(reviewed(quote),'Test prices changed. Reload checkout and review the total.',409);
    const base=testBaseMonths(design.tier);
    if (base!==undefined) checkDuration(base+months);
    const includedEditing=process.env.STUDIO_TEST_EDIT_DAYS==='included';
    const snapshot=snapshotFor(quote,base?{testBaseMonths:base,
      testEditDays:includedEditing?undefined:testDays('STUDIO_TEST_EDIT_DAYS'),
      testEditMonths:includedEditing?base:undefined,
      testReminderDays:testDays('STUDIO_TEST_REMINDER_DAYS')}:{});
    const success=outcome==='success';
    const orderId=success ? randomUUID() : null;
    const eventId=success ? randomUUID() : null;
    const now=Date.now();
    // Reserve the attempt before creating a workspace. Both writes commit together.
    const inserted=await run(`INSERT INTO simulated_checkouts(owner,attempt,snapshot,outcome,order_id,event_id,created)
      VALUES(?,?,?,?,?,?,?) ON CONFLICT(owner,attempt) DO NOTHING`,owner,attempt,snapshot,outcome,orderId,eventId,now);
    if (!inserted.changes) return replay(await lookup());
    if (success) {
      if (revision) await run('INSERT INTO order_pricing(order_id,revision) VALUES(?,?)',orderId,revision);
      await confirmReferral(tx,owner,orderId,now);
      await notifyOwner(tx,owner,'order',orderId);
      const card=JSON.stringify(validate(websiteDraft(design)));
      await run('INSERT INTO events(id,owner,card,published,updated) VALUES(?,?,?,0,?)',eventId,owner,card,now);
    }
    return {outcome,orderId,eventId};
  });
}
