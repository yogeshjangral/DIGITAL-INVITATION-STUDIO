import { notifyOwner } from './notifications.mjs';
import { randomUUID } from 'node:crypto';
import { store, rowLock, simulated } from './site-store.mjs';
import { audit } from './operations.mjs';

// The last immutable step determines who can advance this exact revision.
const customer = {
  quote:['deposit','clarify'], preview:['revise','accept','refund'],
  deposit:['refund'], revise:['refund'], accept:['balance','refund'],
  balance:['authorize','refund'], authorize:['refund']
};
const studio = {
  brief:['quote'], clarify:['quote'], deposit:['preview'], revise:['preview'],
  refund:['endorse'], endorse:['reimburse'], authorize:['release']
};
const notes = new Set(['quote','clarify','preview','revise','refund','endorse','reimburse']);
const check=(ok,message,status=400)=>{
  if (!ok) throw Object.assign(Error(message),{status});
};

export async function isExclusive(tx,ticket) {
  if (!simulated()) return ticket.owner && await tx.get('SELECT ticket FROM exclusive_steps WHERE ticket=?',ticket.id);
  return ticket.owner && await tx.get(`SELECT ticket FROM exclusive_steps WHERE ticket=?
    UNION SELECT ticket FROM order_activity WHERE ticket=? AND kind='exclusive'`,ticket.id,ticket.id);
}

export async function commission(tx,ticket,user) {
  const rows=await tx.all('SELECT * FROM exclusive_steps WHERE ticket=? ORDER BY revision',ticket.id);
  const last=rows.at(-1);
  const stage=last?.action??'brief';
  const owner=ticket.owner===user.id;
  const reviewer=user.admin && (stage!=='endorse' || last.actor!==user.id);
  const actions=owner ? customer[stage] : reviewer ? studio[stage] : [];
  const paid=rows.some(r=>r.action==='balance')?100:last?.order_id?50:0;
  return {stage,revision:rows.length,order:last?.order_id,actions:actions??[],
    paid:stage==='reimburse'?0:paid,refunded:stage==='reimburse'?paid:0,
    history:rows.map(({action,note,created,revision})=>({action,note,created,revision}))};
}

export async function advance(user,data) {
  const {id,action,revision}=data;
  check(typeof id==='string' && typeof action==='string','Choose a commission and step.');
  return store.transaction(async tx=>{
    const ticket=await tx.get('SELECT * FROM inbox WHERE id=?'+rowLock,id);
    check(ticket && (user.admin || ticket.owner===user.id) && await isExclusive(tx,ticket),'Commission unavailable.',404);
    const state=await commission(tx,ticket,user);
    check(state.revision===revision,'Refresh the conversation before continuing.',409);
    check(state.actions.includes(action),'This step is unavailable for this account.',403);
    check(data.confirmed===true,'Confirm the selected simulation step.');
    const note=notes.has(action) && typeof data.note==='string'?data.note.trim():'';
    check(!notes.has(action) || (note && note.length<=3000),'Add details up to 3000 characters.');
    if (action==='reimburse') {
      const proposer=await tx.get('SELECT actor FROM exclusive_steps WHERE ticket=? AND revision=?',id,revision);
      check(await tx.get('SELECT id FROM users WHERE id=? AND admin=1',proposer.actor),
        'The first reviewer is no longer active.',409);
    }
    const order=action==='deposit'?randomUUID():state.order??null;
    const now=Date.now();
    await tx.run('INSERT INTO exclusive_steps(ticket,revision,actor,action,note,order_id,created) VALUES(?,?,?,?,?,?,?)',
      id,revision+1,user.id,action,note,order,now);
    const status=['release','reimburse'].includes(action)?'Complete':
      ['deposit','revise'].includes(action)?'In design':'For review';
    await tx.run('UPDATE inbox SET status=?,updated=? WHERE id=?',status,now,id);
    if (user.id!==ticket.owner) await notifyOwner(tx,ticket.owner,'commission',id);
    await audit(tx,user.id,order??id,'exclusive',action,'Local simulation step '+(revision+1),id);
    return {order,revision:revision+1};
  });
}
