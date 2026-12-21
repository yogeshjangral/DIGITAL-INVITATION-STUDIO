import { checkoutAmount, testAmount } from '../src/app/core/checkout.ts';
import { audit } from './operations.mjs';

function check(ok,message,status) {
  if (!ok) throw Object.assign(Error(message),{status});
}

// Only validated identifiers, fixed labels, dates and amounts enter the file.
// Never embed the raw snapshot, customer profile or internal review text.
export function renderDocument(row,credit) {
  let selection;
  try { selection=JSON.parse(row.snapshot); } catch { /* handled below */ }
  const total=selection?checkoutAmount(selection):'review';
  const id=row.order_id;
  check(typeof total==='number' && /^[a-f0-9-]{36}$/.test(id) &&
    typeof selection.template==='string' && /^[a-z0-9-]{1,100}$/.test(selection.template) &&
    Number.isSafeInteger(selection.version) && selection.version>0,
    'A verified test price and design are required for this document.',409);
  check(!credit || row.refunded!=null,'A credit note requires a completed simulated refund.',409);
  const {tier,template,version,months,lifetime,quote}=selection;
  const invoice='SIM-INV-'+id;
  const reference=credit?'SIM-CR-'+id:invoice;
  const title=credit?'Simulated credit note':'Simulated invoice';
  const date=new Date(credit?row.refunded:row.created).toISOString().replace('T',' ').slice(0,19);
  const hosting=lifetime?'Lifetime hosting':months?months+' extra hosting '+(months===1?'month':'months'):'Base hosting';
  const amount=n=>(credit && n?'−':'')+testAmount(n);
  const html=`<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} · ${reference}</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f9f2e6;color:#331b24;font:1rem/1.55 system-ui,sans-serif}
main{max-width:44rem;margin:4vh auto;background:white;padding:clamp(1rem,5vw,3rem);border-top:5px solid #68182b;overflow-wrap:anywhere}
header{color:#68182b;font-weight:650;letter-spacing:.04em}h1{font:2rem/1.2 serif;color:#50172a;margin:.6rem 0}
p{margin:.55rem 0}dt{font-weight:650}dd{margin:0 0 .6rem;font-variant-numeric:tabular-nums}
table{border-collapse:collapse;width:100%;margin:1.6rem 0;text-align:left}
td,th{padding:.65rem 0;border-bottom:1px solid #dec8a5}tr>:last-child{text-align:right;font-variant-numeric:tabular-nums;padding-left:.5rem}
tfoot{font-weight:700;color:#50172a}footer{font-size:.9rem} @media print{body{background:white}main{margin:0;max-width:none;padding:0}}
</style></head><body><main>
<header>Digital Invitation Studio · Local test</header>
<h1>${title}</h1>
<p><strong>Simulation only. No money was collected or returned.</strong></p>
<dl><dt>Document reference</dt><dd>${reference}</dd>
<dt>${credit?'Refund completed':'Checkout completed'}</dt><dd>${date} UTC</dd>
<dt>Order</dt><dd>${id}</dd>
${credit?'<dt>Original invoice</dt><dd>'+invoice+'</dd>':''}</dl>
<table><thead><tr><th scope="col">Item</th><th scope="col">Amount (INR)</th></tr></thead>
<tbody><tr><td>${tier} website<br>${template} · version ${version}</td><td>${amount(quote.base)}</td></tr>
<tr><td>${hosting}</td><td>${amount(quote.hosting)}</td></tr></tbody>
<tfoot><tr><th scope="row">${credit?'Full simulated credit':'Simulated total'}</th><td>${amount(total)}</td></tr></tfoot></table>
<footer>${credit?'This credit reverses the original simulated checkout in full.':'This document reflects the original checkout. Later changes and refunds are separate.'}
No payment is due. For testing only. This is not a tax invoice.</footer>
</main></body></html>`;
  return {filename:reference+'.html',html};
}

export async function orderDocument(store,user,data) {
  const {orderId,kind}=data;
  check(typeof orderId==='string' && ['invoice','credit'].includes(kind) && Object.keys(data).length===2,
    'Choose an order and document type.',400);
  return store.transaction(async tx=>{
    const row=await tx.get(`SELECT c.order_id,c.snapshot,c.created,
      (SELECT MAX(r.created) FROM refund_steps r WHERE r.order_id=c.order_id AND r.action='refund') AS refunded
      FROM simulated_checkouts c WHERE c.order_id=? AND c.outcome='success'
        AND (c.owner=? OR ?=1)`,orderId,user.id,user.admin?1:0);
    check(row,'Order unavailable.',404);
    const document=renderDocument(row,kind==='credit');
    if (user.admin) await audit(tx,user.id,orderId,'simulation document',kind,'Administrator requested a local copy');
    return document;
  });
}
