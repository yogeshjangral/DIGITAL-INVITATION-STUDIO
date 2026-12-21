import test from 'node:test';
import assert from 'node:assert/strict';
import { verificationCodes } from './verification-codes.mjs';

const email = 'customer@example.test';
const now = Date.now();
test('a stalled relay aborts, keeps the prior code usable and releases the pending slot',async()=>{
  let previous,signal;
  const codes=verificationCodes({timeoutMs:25,revoke(){},deliver(message,abort){
    if (!previous) {previous=message;return;}
    signal=abort;
    return new Promise(()=>{});
  }});
  const challenge=await codes.issue(email,'login',now);
  await assert.rejects(codes.issue(email,'login',now+30000),{status:503});
  assert.ok(signal.aborted);
  codes.consume(email,'login',{...challenge,code:previous.code},now+31000);
  previous=null;
  await codes.issue(email,'login',now+32000);
  codes.cancelCodes(email);
});
function mailbox(onDelivery) {
  const mail = new Map();
  const codes = verificationCodes({
    async deliver(message) {
      mail.set(message.id,message);
      await onDelivery?.(message);
    },
    revoke(id) { mail.delete(id); }
  });
  return {...codes,mail};
}

test('delivery binds the private code to one address, action and use',async ()=>{
  const {issue,consume,mail} = mailbox();
  for (const purpose of ['register','login','recover']) {
    const response = await issue(email,purpose,now);
    assert.deepEqual(Object.keys(response),['challenge']);
    const message = mail.get(response.challenge);
    assert.equal(message.to,email);
    assert.equal(message.purpose,purpose);
    assert.equal(message.expires,now+600_000);
    assert.match(message.code,/^\d{8}$/);
    const data = {...response,code:message.code};
    assert.throws(()=>consume('other@example.test',purpose,data,now));
    assert.throws(()=>consume(email,purpose==='login'?'recover':'login',data,now));
    consume(email,purpose,data,now);
    assert.equal(mail.size,0);
    assert.throws(()=>consume(email,purpose,data,now));
  }
});

test('five wrong entries retire a code and expiry is exclusive',async ()=>{
  const {issue,consume,mail,cancelCodes} = mailbox();
  const first = await issue(email,'login',now);
  const code = mail.get(first.challenge).code;
  for (let i=0;i<5;i++) {
    assert.throws(()=>consume(email,'login',{...first,code:'invalid'},now));
  }
  assert.equal(mail.size,0);
  assert.throws(()=>consume(email,'login',{...first,code},now));
  const next = await issue(email,'login',now);
  const data = {...next,code:mail.get(next.challenge).code};
  assert.throws(()=>consume(email,'login',data,now+600_000));
  cancelCodes(email);
});

test('early resends preserve the six delivery allowance and only the latest code works',async ()=>{
  const {issue,consume,mail,cancelCodes} = mailbox();
  const first = await issue(email,'login',now);
  const code = mail.get(first.challenge).code;
  for (let i=0;i<8;i++) await assert.rejects(issue(email,'login',now+1),{status:429});
  for (let i=1;i<6;i++) await issue(email,'login',now+i*30_000);
  assert.equal(mail.size,1);
  assert.throws(()=>consume(email,'login',{...first,code},now+150_000));
  await assert.rejects(issue(email,'recover',now+180_000),{status:429});
  await issue(email,'login',now+600_000);
  cancelCodes(email);
  assert.equal(mail.size,0);
});

test('failed resend removes partial delivery, hides internal errors and preserves the original',async ()=>{
  let fail = false;
  const {issue,consume,mail} = mailbox(()=>{if (fail) throw Error('private adapter details')});
  const first = await issue(email,'login',now);
  fail = true;
  await assert.rejects(issue(email,'login',now+30_000),{
    status:503,message:'Unable to deliver a verification code. Please retry.'
  });
  assert.equal(mail.size,1);
  consume(email,'login',{...first,code:mail.get(first.challenge).code},now+31_000);
});

test('cancelling pending delivery prevents late activation and preserves a newer request',async ()=>{
  let finish;
  const pending = new Promise(resolve=>{finish=resolve});
  const {issue,consume,mail,cancelCodes} = mailbox(()=>pending);
  const old = issue(email,'recover',now);
  const [message] = mail.values();
  const data = {challenge:message.id,code:message.code};
  assert.throws(()=>consume(email,'recover',data,now));
  await assert.rejects(issue(email,'recover',now+31_000),{status:429});
  cancelCodes(email);
  const fresh = issue(email,'recover',now+32_000);
  finish();
  await assert.rejects(old,{status:503});
  const result = await fresh;
  assert.equal(mail.size,1);
  assert.throws(()=>consume(email,'recover',data,now+33_000));
  consume(email,'recover',{...result,code:mail.get(result.challenge).code},now+33_000);
});
