import { store } from './store.mjs';
import { audit } from './operations.mjs';
import { simulationRates } from './checkout.mjs';

function check(ok,message,status=400) {
  if (!ok) throw Object.assign(Error(message),{status});
}
function amounts(values,min) {
  const keys=['Standard','Premium','monthly','lifetime'];
  check(values && Object.keys(values).length===4 &&
    keys.every(key=>Number.isSafeInteger(values[key]) && values[key]>=min),
    'Provide four positive prices and four nonnegative costs in whole paise.');
  return values;
}

export async function pricing(actor,data) {
  check(process.env.NODE_ENV!=='production','Test pricing is disabled.',403);
  return store.transaction(async tx=>{
    const last=await tx.get('SELECT * FROM pricing_history ORDER BY revision DESC LIMIT 1');
    const revision=last?.revision??0;
    // SQL NULL inherits the startup configuration. JSON null explicitly disables prices.
    let active=last?.active??null;
    const pending=last?.proposal ? JSON.parse(last.proposal) : null;
    if (!data) {
      const current=active ? JSON.parse(active) : {rates:await simulationRates(tx),costs:null};
      return {revision,current,pending,canReview:!!pending && last.actor!==actor,
        reason:last?.reason??'',action:last?.action??''};
    }
    const {action,reason}=data;
    const conflict='Pricing changed. Refresh before continuing.';
    check(data.revision===revision,conflict,409);
    check(typeof reason==='string' && reason.trim() && reason.length<=500,'Enter a reason up to 500 characters.');
    let proposal=null;
    if (pending) {
      check(actor!==last.actor,'A different administrator must review this change.',403);
      check(action==='approve'||action==='reject','Review the open proposal first.',409);
      if (action==='approve') active=JSON.stringify(pending.plan);
    } else {
      check(action==='propose'||action==='reset','No matching proposal.',409);
      const plan=action==='reset' ? null : {rates:amounts(data.rates,1),costs:amounts(data.costs,0)};
      proposal=JSON.stringify({plan});
    }
    const next=revision+1;
    const result=await tx.run(`INSERT INTO pricing_history(revision,actor,action,active,proposal,reason,created)
      VALUES(?,?,?,?,?,?,?) ON CONFLICT(revision) DO NOTHING`,
      next,actor,action,active,proposal,reason.trim(),Date.now());
    check(result.changes,conflict,409);
    await audit(tx,actor,'pricing-'+next,'test pricing',action,reason.trim());
    return {revision:next};
  });
}
