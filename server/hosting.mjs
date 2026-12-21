import {simulated} from './site-store.mjs';
import {validateTerms} from './hosting-orders.mjs';

// Only new fictional orders can opt in. Keep the duration in the order
// snapshot so restarting the server cannot move an existing deadline.
export function testBaseMonths(tier) {
  const raw=process.env.STUDIO_TEST_BASE_MONTHS;
  if (!raw || process.env.NODE_ENV==='production') return undefined;
  if (!/^[1-9]\d{0,4}(,[1-9]\d{0,4})?$/.test(raw) || !['Standard','Premium'].includes(tier))
    throw Object.assign(Error('Invalid local test hosting duration.'),{status:503});
  const [standard,premium=standard]=raw.split(',');
  return Number(tier==='Standard'?standard:premium);
}

const day=86400000;
export function testDays(name) {
  const value=process.env[name];
  if (!value) return undefined;
  if (!/^[1-9]\d{0,3}$/.test(value)) throw Object.assign(Error('Invalid test duration in days.'),{status:503});
  return Number(value);
}

function editing(editDays,first,now,editMonths) {
  if ((!editDays && !editMonths) || first==null) return {};
  const editUntil=editMonths?anniversary(first,editMonths):first+editDays*day;
  return {editUntil,editingClosed:now>=editUntil};
}

export function checkDuration(months) {
  if (!Number.isSafeInteger(months) || months<1 || months>99999)
    throw Object.assign(Error('Choose fewer test hosting months.'),{status:422});
}

function anniversary(start,months) {
  checkDuration(months);
  const date=new Date(start);
  const day=date.getUTCDate();
  date.setUTCMonth(date.getUTCMonth()+months,1);
  const last=new Date(date);
  last.setUTCMonth(last.getUTCMonth()+1,0);
  date.setUTCDate(Math.min(day,last.getUTCDate()));
  return date.getTime();
}

// Replay in revision order. Early extensions retain the original day even
// across short months. Only a renewal after expiry changes the anchor.
export function hostingWindow(selection,first,activity,now=Date.now()) {
  if (selection.testBaseMonths===undefined) return {};
  return period(selection.testBaseMonths+selection.months,selection.lifetime,selection.testEditDays,
    selection.testReminderDays,first,activity,now,selection.testEditMonths);
}

function period(initialMonths,lifetime,editDays,reminderDays,first,activity,now,editMonths) {
  if (first==null) return {state:'waiting',expiresAt:null};
  if (lifetime || activity.some(a=>a.kind==='lifetime'))
    return {state:'lifetime',startedAt:first,expiresAt:null,...editing(editDays,first,now,editMonths)};
  let anchor=first, months=initialMonths;
  let expiresAt=anniversary(anchor,months);
  for (const entry of activity) {
    if (entry.kind!=='extend') continue;
    if (entry.created>=expiresAt) {
      anchor=entry.created;
      months=0;
    }
    months+=entry.months;
    expiresAt=anniversary(anchor,months);
  }
  return {state:now>=expiresAt?'expired':'active',startedAt:first,expiresAt,
    ...editing(editDays,first,now,editMonths),
    ...(reminderDays?{expiring:now<expiresAt && expiresAt-now<=reminderDays*day}:{})};
}

export const firstRelease='(SELECT confirmed FROM releases WHERE event=c.event_id ORDER BY revision LIMIT 1)';

export function orderWindow(order,changes,at) {
  const terms=JSON.parse(order.snapshot);
  validateTerms(terms,order.created);
  const effective=changes.filter(c=>c.created<=at);
  if (order.created>at || changes.some(c=>c.kind==='revoke')) return {state:'revoked'};
  const prepareUntil=effective.findLast(c=>c.kind==='prepare')?.prepare_until??terms.prepareUntil;
  const window=period(terms.months,terms.lifetime,terms.editDays,terms.reminderDays,order.started,effective,at,terms.editMonths);
  if (window.state==='waiting' && at>=prepareUntil) window.state='preparationExpired';
  return {...window,prepareUntil};
}

const activity=(db,id)=>db.all(`SELECT revision,kind,months,prepare_until,created
  FROM hosting_changes WHERE order_id=? ORDER BY revision`,id);

export async function hostingOrders(db,owner) {
  const rows=await db.all(`SELECT c.*, ${firstRelease} AS started FROM hosting_orders c
    WHERE c.owner=? ORDER BY c.created DESC`,owner);
  return Promise.all(rows.map(async row=>{
    const selection=JSON.parse(row.snapshot);
    const changes=await activity(db,row.order_id);
    const hosting=orderWindow(row,changes,Date.now());
    return {integrated:true,orderId:row.order_id,eventId:row.event_id,created:row.created,
      selection:{...selection,version:selection.templateVersion},activity:changes,
      hosting:{...hosting,months:changes.reduce((sum,c)=>sum+c.months,selection.months),
        lifetime:selection.lifetime || changes.some(c=>c.kind==='lifetime')}};
  }));
}

async function access(tx,id,card,due) {
  const order=await tx.get(`SELECT c.*, ${firstRelease} AS started FROM hosting_orders c
    JOIN events e ON e.id=c.event_id AND e.owner=c.owner WHERE c.event_id=?`,id);
  if (!order) return {state:'missing'};
  if (card) {
    const terms=JSON.parse(order.snapshot);
    const draft=JSON.parse(card);
    if (draft.template!==terms.template || draft.templateVersion!==terms.templateVersion) return {state:'mismatch'};
  }
  const changes=await activity(tx,order.order_id);
  const current=orderWindow(order,changes,Date.now());
  if (due===undefined || current.state==='revoked') return current;
  const scheduled=orderWindow(order,changes,due);
  // A delayed first activation keeps its valid preparation reservation.
  if (current.state==='preparationExpired' && scheduled.state==='waiting') return scheduled;
  if (scheduled.state==='expired' || scheduled.state==='revoked' || scheduled.state==='preparationExpired')
    return scheduled;
  return current;
}

export async function checkPublication(tx,id,card,due) {
  if (simulated()) {
    await checkEditing(tx,id,card);
    if (await hostingExpired(tx,id,due)) throw Object.assign(Error('Renew test hosting before publishing.'),{status:409});
    return;
  }
  const state=await access(tx,id,card,due);
  if (!['waiting','active','lifetime'].includes(state.state))
    throw Object.assign(Error('An eligible order is required for publication.'),{status:409});
  if (state.editingClosed || (state.editUntil && due>=state.editUntil)) await unchanged(tx,id,card);
}

// Called under the event lock. Restoring access to the unchanged last release
// remains possible after editing closes, even if a private draft differs.
export async function checkEditing(tx,id,releaseCard) {
  if (!simulated()) {
    const state=await access(tx,id);
    if (state.state==='revoked' || state.state==='preparationExpired')
      throw Object.assign(Error('This order is unavailable for editing.'),{status:409});
    if (state.editingClosed) await unchanged(tx,id,releaseCard);
    return;
  }
  const row=await tx.get(`SELECT c.snapshot,${firstRelease} AS started FROM simulated_checkouts c WHERE c.event_id=?`,id);
  if (!row) return;
  const selection=JSON.parse(row.snapshot);
  if (!editing(selection.testEditDays,row.started,Date.now(),selection.testEditMonths).editingClosed) return;
  await unchanged(tx,id,releaseCard);
}

async function unchanged(tx,id,releaseCard) {
  if (releaseCard && (await tx.get('SELECT card FROM releases WHERE event=? ORDER BY revision DESC LIMIT 1',id))?.card===releaseCard) return;
  throw Object.assign(Error('Editing has closed. Hosting changes do not reopen editing.'),{status:409});
}

export async function hostingExpired(tx,id,due,card) {
  if (!simulated()) return !['active','lifetime'].includes((await access(tx,id,card,due)).state);
  const order=await tx.get(`SELECT c.snapshot,c.order_id,${firstRelease} AS started
    FROM simulated_checkouts c WHERE c.event_id=?`,id);
  if (!order) return false;
  const selection=JSON.parse(order.snapshot);
  if (selection.testBaseMonths===undefined) return false;
  const activity=await tx.all(`SELECT kind,months,created FROM order_activity
    WHERE order_id=? AND kind IN ('extend','lifetime') ORDER BY revision`,order.order_id);
  // A late worker must not treat a later renewal as permission to release
  // a snapshot that was ineligible at its scheduled time.
  if (due!==undefined) {
    const then=activity.filter(entry=>entry.created<=due);
    if (hostingWindow(selection,order.started,then,due).state==='expired') return true;
  }
  return hostingWindow(selection,order.started,activity).state==='expired';
}
