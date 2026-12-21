import {randomUUID} from 'node:crypto';
import {resolveMaster} from '../src/app/core/template-engine.ts';
import {insertHostingOrder,insertHostingChange,validateTerms} from './hosting-orders.mjs';
import {rowLock} from './site-store.mjs';
import {policyIssues} from './hosting-policy.mjs';

const id=value=>typeof value==='string' && value.length<=160 && value.trim()===value && value.length>0;
const positive=value=>Number.isSafeInteger(value) && value>0;
function check(ok) {
  if (!ok) throw Object.assign(Error('Purchase details do not match the reservation.'),{status:409});
}

// No defaults. The server supplies a versioned policy and independently recorded acceptance.
export function pricePurchase(policy,selection) {
  const {kind,tier,created,months,lifetime}=selection;
  check(['Standard','Premium'].includes(tier));
  check(!policyIssues(policy,[tier]).length && positive(created) && created>=policy.effectiveFrom &&
    positive(selection.expires) && created<selection.expires && selection.expires<=policy.validUntil &&
    selection.acceptedTerms===policy.termsVersion && positive(selection.acceptedAt) &&
    selection.acceptedAt>=policy.effectiveFrom && selection.acceptedAt<=created);
  const plan=policy[tier];
  check(Number.isSafeInteger(months) && months<=99999);
  let amount;
  if (kind==='purchase') {
    check(typeof lifetime==='boolean' && months>=plan.includedMonths &&
      positive(plan.prepareDays) && selection.prepareUntil===created+plan.prepareDays*86400000 &&
      selection.editDays===plan.editDays && selection.editMonths===plan.editMonths && selection.reminderDays===plan.reminderDays);
    if (lifetime) check(tier==='Premium' && positive(plan.lifetimePaise) && months===plan.includedMonths);
    amount=plan.basePaise+(lifetime?plan.lifetimePaise:(months-plan.includedMonths)*plan.monthlyPaise);
  } else if (kind==='extend') {
    check(positive(months));
    amount=months*plan.monthlyPaise;
  } else {
    check(kind==='lifetime' && tier==='Premium' && months===0);
    amount=plan.lifetimePaise;
  }
  check(positive(amount));
  return amount;
}

// Private worker only. The caller supplies authenticated ownership, server timing and
// an independently recorded selection. Never merge a request body into the result.
export async function preparePurchase(db,policy,{owner,eventId,created,expires},accepted) {
  check(id(owner) && id(eventId) && positive(created) && created<=Date.now() &&
    positive(expires) && expires>Date.now() && id(policy?.version) && accepted?.policyVersion===policy.version &&
    accepted?.currency==='INR' && Number.isSafeInteger(accepted.extraMonths) &&
    accepted.extraMonths>=0 && typeof accepted.lifetime==='boolean' &&
    !(accepted.lifetime && accepted.extraMonths));
  const event=await db.get('SELECT owner,card FROM events WHERE id=?',eventId);
  check(event?.owner===owner);
  const {template,templateVersion}=JSON.parse(event.card);
  const master=resolveMaster(template,templateVersion);
  check(master?.tier && master.id===template && master.version===templateVersion &&
    accepted.template===template && accepted.templateVersion===templateVersion);
  const tier=master.tier;
  check(!policyIssues(policy,[tier]).length);
  const plan=policy[tier];
  const quote={kind:'purchase',attempt:randomUUID(),orderId:randomUUID(),revision:0,
    owner,eventId,template,templateVersion,tier,created,expires,currency:'INR',
    policyVersion:policy.version,acceptedTerms:accepted.termsVersion,acceptedAt:accepted.at,
    months:plan.includedMonths+accepted.extraMonths,lifetime:accepted.lifetime,
    prepareUntil:created+plan.prepareDays*86400000,editDays:plan.editDays,editMonths:plan.editMonths,reminderDays:plan.reminderDays};
  const amount=pricePurchase(policy,quote);
  check(amount===accepted.totalPaise && quote.prepareUntil>expires);
  return Object.freeze({...quote,amount});
}

// Called before payment. No browser or provider request enters here.
export async function reservePurchase(db,quote,policy) {
  const {attempt,payment,owner,amount,currency,created,expires,kind,orderId,eventId,revision,months}=quote;
  check([attempt,payment,owner,orderId,eventId].every(id) && currency==='INR' && positive(amount));
  check(positive(created) && created<=Date.now() && positive(expires) && expires>created);
  check(['purchase','extend','lifetime'].includes(kind));
  check(quote.policyVersion===policy?.version && pricePurchase(policy,quote)===amount);
  const terms={kind,orderId,eventId,revision,months,tier:quote.tier,
    policyVersion:policy.version,termsVersion:policy.termsVersion,acceptedAt:quote.acceptedAt};
  if (kind==='purchase') {
    const {template,templateVersion,tier,lifetime,prepareUntil,editDays,editMonths,reminderDays}=quote;
    Object.assign(terms,{template,templateVersion,tier,lifetime,prepareUntil,editDays,editMonths,reminderDays});
    terms.prepareDays=policy[tier].prepareDays;
    validateTerms(terms,created);
    const master=resolveMaster(template,templateVersion);
    check(master?.tier===tier && master.id===template);
    check(revision===0 && prepareUntil>expires);
  } else {
    check(positive(revision) && (kind==='extend'?positive(months) && months<=99999:months===0));
  }
  const encoded=JSON.stringify(terms);
  return db.transaction(async tx=>{
    const result=await tx.run(`INSERT INTO purchase_reservations(attempt,payment,event_id,revision,owner,amount,created,expires,terms)
      VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT DO NOTHING`,attempt,payment,eventId,revision,owner,amount,created,expires,encoded);
    if (!result.changes) {
      const prior=await tx.get('SELECT * FROM purchase_reservations WHERE attempt=?',attempt);
      check(prior && prior.payment===payment && prior.owner===owner && prior.amount===amount &&
        prior.created===created && prior.expires===expires && prior.terms===encoded);
      return false;
    }
    check(expires>Date.now());
    const event=await tx.get('SELECT owner,card FROM events WHERE id=?'+rowLock,eventId);
    check(event?.owner===owner);
    check(!await tx.get(`SELECT 1 FROM purchase_reservations
      WHERE event_id=? AND revision=? AND expires>? AND attempt<>? LIMIT 1`,eventId,revision,Date.now(),attempt));
    const current=await tx.get('SELECT * FROM hosting_orders WHERE event_id=? OR order_id=?',eventId,orderId);
    if (kind==='purchase') {
      const card=JSON.parse(event.card);
      check(!current && card.template===terms.template && card.templateVersion===terms.templateVersion);
      check(!await tx.get('SELECT 1 FROM releases WHERE event=? LIMIT 1',eventId));
    } else {
      check(current && current.owner===owner && current.order_id===orderId && current.event_id===eventId);
      const plan=JSON.parse(current.snapshot);
      const changes=await tx.all('SELECT kind,months,created FROM hosting_changes WHERE order_id=? ORDER BY revision',orderId);
      check(terms.tier===plan.tier && !plan.lifetime && (kind!=='lifetime' || plan.tier==='Premium') &&
        revision===changes.length+1 && created>=(changes.at(-1)?.created??current.created) &&
        !changes.some(c=>['revoke','lifetime'].includes(c.kind)) &&
        changes.reduce((sum,c)=>sum+c.months,months+plan.months)<=99999);
    }
    return true;
  });
}

// The caller must authenticate the source independently. A matching payload alone is not proof.
export async function fulfillCapture(db,capture) {
  const {attempt,payment,owner,amount,currency,captured,state}=capture;
  check(state==='captured' && currency==='INR' && positive(captured) && captured<=Date.now() &&
    [attempt,payment,owner].every(id) && positive(amount));
  return db.transaction(async tx=>{
    const quote=await tx.get('SELECT * FROM purchase_reservations WHERE attempt=?',attempt);
    check(quote && quote.owner===owner && quote.payment===payment && quote.amount===amount &&
      captured>=quote.created && captured<quote.expires);
    const terms=JSON.parse(quote.terms);
    const {orderId,eventId,revision,kind,months}=terms;
    // A conflict waits for the winning transaction, including its hosting write.
    const result=await tx.run(`INSERT INTO purchase_receipts(attempt,captured,order_id,revision)
      VALUES(?,?,?,?) ON CONFLICT DO NOTHING`,attempt,captured,orderId,revision);
    if (result.changes) {
      if (kind==='purchase') {
        // New purchases get the full preparation period from capture. Preserve old reservations.
        const prepareUntil=terms.prepareDays==null?terms.prepareUntil:captured+terms.prepareDays*86400000;
        check(await insertHostingOrder(tx,{...terms,owner,created:captured,prepareUntil}));
      }
      else check(await insertHostingChange(tx,{reference:attempt,orderId,revision,kind,months,created:captured}));
    } else {
      const receipt=await tx.get('SELECT * FROM purchase_receipts WHERE attempt=?',attempt);
      check(receipt && receipt.captured===captured && receipt.order_id===orderId && receipt.revision===revision);
    }
    return {orderId,eventId,revision};
  });
}

// Compare a complete, independently supplied capture list for a half-open UTC interval.
// Do not change access or move money in response to a discrepancy.
export async function reconcileCaptures(db,from,until,captures) {
  check(positive(from) && positive(until) && until>from && Array.isArray(captures));
  const rows=await db.all(`SELECT q.attempt,q.owner,q.payment,q.amount,r.captured,r.order_id,r.revision,
      h.order_id AS granted,c.reference AS changed
    FROM purchase_receipts r JOIN purchase_reservations q ON r.attempt=q.attempt
    LEFT JOIN hosting_orders h ON h.order_id=r.order_id AND h.owner=q.owner AND h.event_id=q.event_id
    LEFT JOIN hosting_changes c ON c.order_id=h.order_id AND c.revision=r.revision
    WHERE r.captured>=? AND r.captured<? ORDER BY q.attempt`,from,until);
  const pending=new Map(rows.map(row=>[row.payment,row]));
  const seen=new Set();
  const issues=[];
  let total=0n;
  for (const entry of captures) {
    check(entry && entry.state==='captured' && entry.currency==='INR' &&
      [entry.attempt,entry.owner,entry.payment].every(id) && positive(entry.amount) &&
      positive(entry.captured) && entry.captured>=from && entry.captured<until);
    const {payment}=entry;
    if (seen.has(payment)) {
      issues.push({payment,reason:'duplicate'});
      continue;
    }
    seen.add(payment);
    total+=BigInt(entry.amount);
    const row=pending.get(payment);
    pending.delete(payment);
    if (!row) issues.push({payment,reason:'missing receipt'});
    else if (row.attempt!==entry.attempt || row.owner!==entry.owner ||
      row.amount!==entry.amount || row.captured!==entry.captured)
      issues.push({payment,reason:'mismatch'});
    else if (!row.granted || (row.revision>0 && row.changed!==row.attempt))
      issues.push({payment,reason:'missing fulfillment'});
  }
  for (const payment of pending.keys()) issues.push({payment,reason:'missing capture'});
  return {issues,capturedPaise:String(total),
    recordedPaise:String(rows.reduce((sum,row)=>sum+BigInt(row.amount),0n))};
}
