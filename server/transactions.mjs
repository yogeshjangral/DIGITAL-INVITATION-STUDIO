import { checkoutAmount } from '../src/app/core/checkout.ts';

// One statement keeps both sources on the same read snapshot. Only select
// transaction fields, never private commission messages or guest details.
export async function transactions(store) {
  const rows=await store.all(`
    SELECT c.created,c.order_id,c.outcome AS kind,c.snapshot,
      CASE WHEN c.order_id IS NULL THEN c.attempt ELSE c.order_id END AS reference,
      CAST(NULL AS INTEGER) AS percent
    FROM simulated_checkouts c
    UNION ALL
    SELECT r.created,r.order_id,'refund',c.snapshot,r.order_id,NULL
    FROM refund_steps r JOIN simulated_checkouts c ON c.order_id=r.order_id
    WHERE r.action='refund'
    UNION ALL
    SELECT s.created,s.order_id,s.action,NULL,s.order_id,
      CASE WHEN s.action='reimburse' THEN
        CASE WHEN EXISTS (SELECT 1 FROM exclusive_steps b
           WHERE b.ticket=s.ticket AND b.action='balance' AND b.revision<s.revision)
          THEN -100 ELSE -50 END
        ELSE 50 END
    FROM exclusive_steps s
    WHERE s.action IN ('deposit','balance','reimburse')
    ORDER BY created DESC,reference,kind`);
  return rows.map(({created,reference,kind,snapshot,percent})=>{
    if (percent!==null) return {created,reference,kind,percent,tier:'Exclusive',amount:null};
    let selection;
    try { selection=JSON.parse(snapshot); } catch { /* Flag this row without exposing raw data. */ }
    const tier=['Standard','Premium'].includes(selection?.tier)?selection.tier:'Unknown';
    const amount=selection?checkoutAmount(selection):'review';
    return {created,reference,kind,tier,percent:null,
      amount:kind==='success'||kind==='refund'||amount==='review'?amount:null};
  });
}
