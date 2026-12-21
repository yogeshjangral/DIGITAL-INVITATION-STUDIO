import {createHmac,randomInt,randomUUID,timingSafeEqual} from 'node:crypto';
import {check} from './verification-codes.mjs';

const ttl=600000;
const table='account_private.buckets';
export function stateKeyBytes(value) {
  if (typeof value!=='string' || !/^[a-f0-9]{64}$/i.test(value)) throw Error('Invalid ACCOUNT_STATE_KEY');
  return Buffer.from(value,'hex');
}

// Every worker uses the same secret and database. Never hold a transaction during delivery.
export function sharedCodes({store,rowLock,stateKey,deliver,timeoutMs=10000}) {
  const key=stateKeyBytes(stateKey);
  const digest=(...parts)=>createHmac('sha256',key).update(JSON.stringify(parts)).digest('hex');
  async function update(tx,kind,value,now,create,edit) {
    const id=digest(kind,value);
    const read=()=>tx.get('SELECT state,expires FROM '+table+' WHERE id=?'+rowLock,id);
    let row=await read();
    if (!row && create) {
      // Serialize only new bucket admission per kind. SQLite already serializes writers.
      if (rowLock) await tx.get('SELECT pg_advisory_xact_lock(78123,?)',kind==='ip'?1:2);
      await tx.run('DELETE FROM '+table+' WHERE kind=? AND expires<=?',kind,now);
      row=await read();
      if (!row) {
        const {total}=await tx.get('SELECT count(*) AS total FROM '+table+' WHERE kind=?',kind);
        check(total<(kind==='ip'?4096:200),'Try again later.',429);
      }
    }
    if (!create && (!row || row.expires<=now)) return false;
    const state=row && row.expires>now ? JSON.parse(row.state) : {count:0,end:0,jobs:{}};
    const result=edit(state);
    const expires=Math.max(state.end,...Object.values(state.jobs).map(job=>Math.max(job.active?.expires??0,job.pending?.until??0)));
    await tx.run('INSERT INTO '+table+' (id,kind,state,expires) VALUES(?,?,?,?) '+
      'ON CONFLICT(id) DO UPDATE SET state=excluded.state,expires=excluded.expires',
      id,kind,JSON.stringify(state),expires);
    return result;
  }
  function quota(state,now,duration,max) {
    if (state.end<=now) {state.end=now+duration;state.count=0;}
    check(state.count<max,'Try again later.',429);
    state.count++;
  }
  const limit=(ip,scope='account')=>{
    const now=Date.now();
    return store.transaction(tx=>update(tx,'ip',scope+':'+ip,now,true,state=>quota(state,now,60000,scope==='site'?240:30)));
  };
  const change=(address,now,create,edit)=>store.transaction(tx=>update(tx,'mail',address,now,create,edit));
  const cancelCodes=(address,tx)=>update(tx,'mail',address,Date.now(),false,state=>{state.jobs={};});

  async function issue(address,purpose,now) {
    check(['login','register','recover'].includes(purpose),'Select an account action.');
    const id=randomUUID();
    const code=String(randomInt(100000000)).padStart(8,'0');
    const expires=now+ttl;
    await change(address,now,true,state=>{
      const job=state.jobs[purpose]??={};
      check(!(job.pending?.until>now || job.cooldown>now),'Wait before requesting another code.',429);
      quota(state,now,ttl,6);
      job.pending={id,until:now+timeoutMs};
    });
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),timeoutMs);
    let accepted=false;
    try {
      const timeout=new Promise((_,reject)=>controller.signal.addEventListener('abort',()=>reject(Error('Timeout')),{once:true}));
      await Promise.race([deliver({id,to:address,purpose,code,expires},controller.signal),timeout]);
      accepted=true;
    } catch {
      // Keep the previous challenge on a failed resend.
    } finally {clearTimeout(timer);}
    const activated=await change(address,Date.now(),false,state=>{
      const job=state.jobs[purpose];
      if (job?.pending?.id!==id) return false;
      const {until}=job.pending;
      delete job.pending;
      if (!accepted || Date.now()>=until) return false;
      job.active={id,expires,attempts:0,proof:digest('code',address,purpose,id,code)};
      job.cooldown=now+30000;
      return true;
    });
    check(activated,'Unable to deliver a verification code. Please retry.',503);
    return {challenge:id};
  }
  async function consume(address,purpose,data,now) {
    const valid=await change(address,now,false,state=>{
      const job=state.jobs[purpose];
      const item=job?.active;
      if (!item || item.id!==data.challenge || item.expires<=now) return false;
      const ok=typeof data.code==='string' && /^[0-9]{8}$/.test(data.code) &&
        timingSafeEqual(Buffer.from(item.proof),Buffer.from(digest('code',address,purpose,item.id,data.code)));
      if (++item.attempts>=5 || ok) delete job.active;
      return ok;
    });
    // Commit the attempt before reporting an invalid code.
    check(valid);
  }
  return {limit,issue,consume,cancelCodes};
}
