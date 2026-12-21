import { checkoutAmount } from '../src/app/core/checkout.ts';
import { store } from './store.mjs';
import { audit } from './operations.mjs';
import { notifyOwner } from './notifications.mjs';

function check(ok,message,status=400) {
  if (!ok) throw Object.assign(Error(message),{status});
}

export async function refundQueue(actor) {
  const rows=await store.all(`SELECT r.*,c.owner,c.snapshot,q.reason AS issue
    FROM refund_steps r JOIN simulated_checkouts c ON c.order_id=r.order_id
    JOIN refund_steps q ON q.order_id=r.order_id AND q.revision=
      CASE WHEN r.action='request' THEN r.revision ELSE r.revision-1 END
    WHERE r.action IN ('request','endorse') AND NOT EXISTS
      (SELECT 1 FROM refund_steps n WHERE n.order_id=r.order_id AND n.revision>r.revision)
    ORDER BY r.created,r.order_id`);
  return rows.map(row=>{
    const selection=JSON.parse(row.snapshot);
    return {orderId:row.order_id,revision:row.revision,issue:row.issue,created:row.created,
      tier:selection.tier,amount:checkoutAmount(selection),
      endorsement:row.action==='endorse'?row.reason:null,
      canReview:row.owner!==actor && row.actor!==actor};
  });
}

export async function refundStep(user,data,review) {
  const {orderId,revision,action,reason}=data;
  check(typeof orderId==='string' && Number.isSafeInteger(revision) && data.confirmed===true &&
    Object.keys(data).every(key=>['orderId','revision','action','reason','confirmed'].includes(key)),
    'Confirm the current refund step.');
  check(typeof reason==='string' && reason.trim() && reason.length<=500,'Provide a reason up to 500 characters.');
  check(review ? ['endorse','reject','refund'].includes(action) :
    action==='request' && ['Duplicate order','Service issue'].includes(reason),'Choose an available refund action.');
  return store.transaction(async tx=>{
    const order=await tx.get("SELECT owner,snapshot FROM simulated_checkouts WHERE order_id=? AND outcome='success'",orderId);
    check(order && (review || order.owner===user.id),'Order unavailable.',404);
    if (review) check(user.admin && order.owner!==user.id,'Another administrator must review this order.',403);
    const last=await tx.get('SELECT revision,action,actor FROM refund_steps WHERE order_id=? ORDER BY revision DESC LIMIT 1',orderId);
    const conflict='Refund status changed. Refresh before continuing.';
    check(revision===(last?.revision??0),conflict,409);
    if (review) {
      check(last?.action==='request'||last?.action==='endorse',conflict,409);
      check(last.actor!==user.id,'The other administrator must decide.',403);
      check(action==='reject'||action===(last.action==='request'?'endorse':'refund'),conflict,409);
    } else check(!last || last.action==='reject',conflict,409);
    check(checkoutAmount(JSON.parse(order.snapshot))!=='review','The checkout needs review first.',409);
    const result=await tx.run(`INSERT INTO refund_steps(order_id,revision,actor,action,reason,created)
      VALUES(?,?,?,?,?,?) ON CONFLICT(order_id,revision) DO NOTHING`,
      orderId,revision+1,user.id,action,reason.trim(),Date.now());
    check(result.changes,conflict,409);
    await audit(tx,user.id,orderId,'catalogue refund',action,reason.trim());
    if (review) await notifyOwner(tx,order.owner,'refund',orderId);
    return {action,revision:revision+1};
  });
}
