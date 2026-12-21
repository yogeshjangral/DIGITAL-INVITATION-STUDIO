// Trusted fulfillment input only. Never mount these functions on a browser route.
import {rowLock} from './site-store.mjs';
import {resolveMaster} from '../src/app/core/template-engine.ts';

const positive=n=>Number.isSafeInteger(n) && n>0;
const text=value=>typeof value==='string' && value.length<=160 && value.trim().length>0;
function requireOrder(ok) {
  if (!ok) throw Object.assign(Error('Invalid or conflicting hosting record.'),{status:409});
}

export function validateTerms(terms,created) {
  const master=resolveMaster(terms.template,terms.templateVersion);
  requireOrder(master && master.version===terms.templateVersion &&
    ['Standard','Premium'].includes(terms.tier) && (!master.tier || master.tier===terms.tier) &&
    positive(terms.months) && terms.months<=99999 && typeof terms.lifetime==='boolean' &&
    (!terms.lifetime || terms.tier==='Premium') &&
    positive(terms.prepareUntil) && terms.prepareUntil>created &&
    (terms.editMonths==null ? positive(terms.editDays) && terms.editDays<=99999 :
      terms.editDays==null && positive(terms.editMonths) && terms.editMonths<=terms.months) &&
    (terms.reminderDays===null || (positive(terms.reminderDays) && terms.reminderDays<=99999)));
}

// The verified order includes the purchased design. Never derive it from a browser draft alone.
export const recordHostingOrder=(db,record)=>db.transaction(tx=>insertHostingOrder(tx,record));
export async function insertHostingOrder(tx,record) {
  const {orderId,eventId,owner,created,template,templateVersion,tier,months,lifetime,prepareUntil,editDays,editMonths,reminderDays}=record;
  requireOrder([orderId,eventId,owner].every(text) && positive(created) && created<=Date.now());
  const terms={template,templateVersion,tier,months,lifetime,prepareUntil,editDays,editMonths,reminderDays};
  validateTerms(terms,created);
  const snapshot=JSON.stringify(terms);
  const event=await tx.get('SELECT owner,card FROM events WHERE id=?'+rowLock,eventId);
  requireOrder(event?.owner===owner);
  const card=JSON.parse(event.card);
  requireOrder(card.template===template && card.templateVersion===templateVersion);
  const prior=await tx.get('SELECT * FROM hosting_orders WHERE event_id=?',eventId);
  if (prior) {
    requireOrder(prior.order_id===orderId && prior.owner===owner && prior.created===created && prior.snapshot===snapshot);
    return false;
  }
  requireOrder(!await tx.get('SELECT 1 FROM releases WHERE event=? LIMIT 1',eventId));
  const result=await tx.run('INSERT INTO hosting_orders(order_id,event_id,owner,created,snapshot) VALUES(?,?,?,?,?) ON CONFLICT DO NOTHING',
    orderId,eventId,owner,created,snapshot);
  requireOrder(result.changes===1);
  return true;
}

export const recordHostingChange=(db,change)=>db.transaction(tx=>insertHostingChange(tx,change));
export async function insertHostingChange(tx,change) {
  const {reference,orderId,revision,created,kind,months=0,prepareUntil=null}=change;
  requireOrder(text(reference) && text(orderId) && positive(created) && created<=Date.now() && positive(revision));
  requireOrder(['prepare','extend','lifetime','revoke'].includes(kind) &&
    (kind==='extend'?positive(months) && months<=99999:months===0) &&
    (kind==='prepare'?positive(prepareUntil) && prepareUntil>created:prepareUntil===null));
  const order=await tx.get('SELECT * FROM hosting_orders WHERE order_id=?',orderId);
  requireOrder(order && created>=order.created);
  const event=await tx.get('SELECT owner FROM events WHERE id=?'+rowLock,order.event_id);
  const changes=await tx.all('SELECT * FROM hosting_changes WHERE order_id=? ORDER BY revision',orderId);
  const prior=changes[revision-1];
  if (prior) {
    requireOrder(prior.reference===reference && prior.kind===kind && prior.created===created &&
      prior.months===months && prior.prepare_until===prepareUntil);
    return false;
  }
  requireOrder(revision===changes.length+1 && created>=(changes.at(-1)?.created??order.created) &&
    !changes.some(c=>c.kind==='revoke'));
  const terms=JSON.parse(order.snapshot);
  if (kind!=='revoke') requireOrder(event?.owner===order.owner);
  if (kind==='prepare') {
    requireOrder(!await tx.get('SELECT 1 FROM releases WHERE event=? LIMIT 1',order.event_id));
    requireOrder(prepareUntil>(changes.findLast(c=>c.kind==='prepare')?.prepare_until??terms.prepareUntil));
  } else if (kind!=='revoke') {
    requireOrder(!terms.lifetime && !changes.some(c=>c.kind==='lifetime'));
    if (kind==='lifetime') requireOrder(terms.tier==='Premium');
    requireOrder(changes.reduce((total,c)=>total+c.months,terms.months+months)<=99999);
  }
  const result=await tx.run(`INSERT INTO hosting_changes(reference,order_id,revision,kind,months,prepare_until,created)
    VALUES(?,?,?,?,?,?,?) ON CONFLICT DO NOTHING`,reference,orderId,revision,kind,months,prepareUntil,created);
  requireOrder(result.changes===1);
  return true;
}
