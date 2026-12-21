import { checkoutAmount, testQuote } from '../src/app/core/checkout.ts';

function directCost(selection,active) {
  if (!active) return null;
  try {
    const {rates,costs}=JSON.parse(active);
    const {tier,months,lifetime,quote}=selection;
    const expected=testQuote(rates,tier,months,lifetime);
    if (expected?.base!==quote.base || expected.hosting!==quote.hosting) return null;
    const unit=lifetime?costs.lifetime:costs.monthly;
    if (![unit,costs[tier]].every(n=>Number.isSafeInteger(n) && n>=0)) return null;
    return BigInt(costs[tier])+BigInt(unit)*BigInt(lifetime?1:months);
  } catch { return null; }
}

function empty() {
  return {orders:0,priced:0,pending:0,review:0,covered:0,returned:0,
    gross:0n,refunds:0n,net:0n,cost:0n,coveredNet:0n,profit:0n};
}

// Refunds follow the original order month. Retain the estimated cost even
// after reimbursement because the simulation records no cost reversals.
export function summarize(rows) {
  const periods=new Map();
  function period(key) {
    if (!periods.has(key)) periods.set(key,{All:empty(),Standard:empty(),Premium:empty()});
    return periods.get(key);
  }
  const all=period('All');
  for (const row of rows) {
    let selection;
    try { selection=JSON.parse(row.snapshot); } catch { /* Count for review below. */ }
    const month=period(new Date(row.created).toISOString().slice(0,7));
    const groups=[all.All,month.All];
    if (['Standard','Premium'].includes(selection?.tier)) groups.push(all[selection.tier],month[selection.tier]);
    const amount=selection?checkoutAmount(selection):'review';
    const cost=typeof amount==='number'?directCost(selection,row.active):null;
    for (const group of groups) {
      group.orders++;
      if (row.returned) group.returned++;
      if (amount==='review') { group.review++; continue; }
      if (amount===null) { group.pending++; continue; }
      group.priced++;
      const gross=BigInt(amount), net=row.returned?0n:gross;
      group.gross+=gross;
      group.refunds+=gross-net;
      group.net+=net;
      if (cost!==null) {
        group.covered++;
        group.cost+=cost;
        group.coveredNet+=net;
        group.profit+=net-cost;
      }
    }
  }
  // JSON numbers cannot safely represent arbitrary accumulated paise.
  return Array.from(periods,([month,groups])=>({month,rows:Object.entries(groups).map(([tier,values])=>({
    tier,...Object.fromEntries(Object.entries(values).map(([key,value])=>[key,typeof value==='bigint'?String(value):value]))
  }))}));
}

export async function financials(store) {
  return summarize(await store.all(`SELECT c.created,c.snapshot,p.active,
    CASE WHEN EXISTS (SELECT 1 FROM refund_steps r WHERE r.order_id=c.order_id AND r.action='refund')
      THEN 1 ELSE 0 END AS returned
    FROM simulated_checkouts c
    LEFT JOIN order_pricing o ON c.order_id=o.order_id
    LEFT JOIN pricing_history p ON p.revision=o.revision
    WHERE c.outcome='success' ORDER BY c.created DESC`));
}
