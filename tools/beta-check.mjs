import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import { backup, DatabaseSync } from 'node:sqlite';
import { join } from 'node:path';
import { db } from '../server/database.mjs';
import { localMessage, provision, factor, totp } from '../server/local-auth.mjs';
import { store } from '../server/store.mjs';
import { transactions } from '../server/transactions.mjs';
import { reconcile } from '../src/app/core/reconciliation.ts';
import { openTestGateway, testEvent } from './test-gateway.mjs';
import { settlements } from './test-settlement.mjs';
import { localHealth } from './check-health.mjs';
import publication from '../src/app/core/publication.json' with { type: 'json' };

function client(origin, cookie = '') {
  async function request(path, data, expected = 200) {
    const response = await fetch(origin + '/api/' + path, {
      method: data ? 'POST' : 'GET', body: JSON.stringify(data),
      headers: { origin, cookie, 'Content-Type':'application/json', 'Sec-Fetch-Site':'same-origin' }
    });
    const result = await response.json();
    assert.equal(response.status, expected, path + ' returned ' + response.status);
    const session = response.headers.get('set-cookie');
    if (session) {
      assert.ok(session.startsWith('studio_beta='));
      cookie = session.split(';')[0];
    }
    return result;
  }
  request.cookie = () => cookie;
  return request;
}

async function signIn(request, purpose, fields) {
  const { challenge } = await request('code', { email:fields.email, purpose });
  return request(purpose, { ...fields, challenge, code:localMessage(challenge).code });
}

async function purchase(request, name, gatewayFile, key) {
  const fields = { name, email:name + '@example.test', password:randomUUID() };
  const { id } = await signIn(request, 'register', fields);
  const { rates } = await request('checkout/rates');
  const base=rates.Standard, hosting=2*rates.monthly;
  const selection = { account:id, template:'marigold-veranda', version:1, attempt:randomUUID(),
    reviewedQuote:JSON.stringify({currency:'INR',base,hosting,total:base+hosting}),
    terms:'review-1', accepted:true, refund:true, months:2, lifetime:false };
  const submit=data=>request('checkout/simulate',data);
  let gateway=openTestGateway(gatewayFile,key);
  try {
    for (const outcome of ['declined', 'cancelled']) {
      const data={...selection,attempt:randomUUID()};
      const intent=gateway.start(data);
      gateway.accept(testEvent(key,intent,outcome));
      const result=await gateway.deliver(intent.attempt,id,submit);
      assert.deepEqual(result,{outcome,orderId:null,eventId:null});
      assert.deepEqual(await submit({...data,outcome}),result);
      await request('checkout/simulate',{...data,outcome:'success'},409);
    }
    const intent=gateway.start(selection);
    const auth=testEvent(key,intent,'authorized');
    assert.equal(gateway.accept(auth),'authorized');
    assert.equal(await gateway.deliver(intent.attempt,id,submit),null);
    assert.deepEqual(await request('orders'), []);
    assert.deepEqual(await request('events'), []);
    const capture=testEvent(key,intent,'captured');
    assert.equal(gateway.accept(capture),'captured');
    let original;
    await assert.rejects(gateway.deliver(intent.attempt,id,async data=>{
      original=await submit(data);
      throw Error('Simulated response loss');
    }),/Simulated response loss/);
    gateway.close();
    gateway=openTestGateway(gatewayFile,key);
    assert.equal(gateway.accept(capture),'duplicate');
    assert.equal(gateway.accept(testEvent(key,intent,'authorized')),'late');
    const receipt=await gateway.deliver(intent.attempt,id,submit);
    assert.deepEqual(receipt,original);
    return { fields, intent, ...receipt };
  } finally {
    gateway.close();
  }
}

async function checkStatement(file, batch) {
  const gateway=openTestGateway(file,randomBytes(32));
  try {
    const statement=gateway.statement();
    const report=reconcile(await transactions(store),statement);
    assert.equal(report.matched,batch ? 3 : 2);
    assert.equal(report.findings.length,0);
    assert.equal(report.delta,0n);
    assert.equal(report.receivedNet,batch ? 10667n : 21334n);
    if (batch) {
      const credit={id:'deposit',batch:'beta',posted:3,amount:10165n};
      const missing=settlements(statement,[batch],[],3);
      assert.equal(missing.batches[0].status,'missing');
      const result=settlements(statement,[batch],[credit],3);
      assert.deepEqual(result.unassigned,[]);
      assert.deepEqual(result.unmatched,[]);
      assert.deepEqual(result.batches,[{id:'beta',due:2,gross:21334n,refunds:10667n,fees:426n,
        tax:76n,expected:10165n,received:10165n,credits:1,lastDay:3,delta:0n,status:'received late'}]);
    }
  } finally { gateway.close(); }
}

async function reviewer(origin,name) {
  const request=client(origin);
  const fields={name,email:name+'@example.test',password:randomUUID()};
  const user=await signIn(request,'register',fields);
  db.prepare('UPDATE users SET admin=1 WHERE id=?').run(user.id);
  provision(user.id);
  const authenticator=totp(Buffer.from(factor(user).key,'hex'),Math.floor(Date.now()/30000));
  await signIn(request,'login',{...fields,authenticator});
  return request;
}

async function refund(origin,buyer,{orderId,intent},file,key) {
  const first=await reviewer(origin,'ReviewerOne');
  const second=await reviewer(origin,'ReviewerTwo');
  const step={orderId,confirmed:true,reason:'Service issue'};
  await buyer('refunds',{...step,revision:0,action:'request'});
  await first('admin/refunds',{...step,revision:1,action:'endorse'});
  const decision={...step,revision:2,action:'refund'};
  await first('admin/refunds',decision,403);
  await second('admin/refunds',decision);
  const gateway=openTestGateway(file,key);
  try {
    const pending=reconcile(await transactions(store),gateway.statement());
    assert.equal(pending.delta,10667n);
    assert.deepEqual(pending.findings.map(f=>[f.reference,f.kind,f.reason]),
      [[orderId,'refund','Missing from statement']]);
    const event=testEvent(key,intent,'refunded',{orderId});
    assert.equal(gateway.accept(event),'refunded');
    assert.equal(gateway.accept(event),'duplicate');
  } finally { gateway.close(); }
  return buyer('order-document',{kind:'credit',orderId});
}

async function checkAccounts(host, other, guest, first, second) {
  for (const [request, receipt] of [[host, first], [other, second]]) {
    const orders=await request('orders');
    assert.deepEqual(orders.map(row => row.orderId), [receipt.orderId]);
    assert.deepEqual(orders[0].selection.quote,{currency:'INR',base:10001,hosting:666,total:10667});
    assert.deepEqual((await request('events')).map(row => row.id), [receipt.eventId]);
  }
  const [event] = await host('events');
  assert.equal(event.card.venue, 'Private edit');
  assert.equal(event.hasDraft, true);
  assert.deepEqual(event.replies.map(row => row.name), ['Guest']);
  await other('events/draft', { id:event.id, updated:event.updated, card:event.card }, 404);
  await guest('guest/' + second.eventId, undefined, 404);
  assert.equal((await guest('guest/' + first.eventId)).venue, 'Garden');
  return event;
}

async function checkMediaSeeking(origin) {
  for (const name of ['birthday-intro.mp4','birthday.mp4']) {
    const url=origin+'/assets/videos/'+name;
    const head=await fetch(url,{method:'HEAD'});
    assert.equal(head.status,200);
    assert.equal(head.headers.get('accept-ranges'),'bytes');
    const size=Number(head.headers.get('content-length'));
    assert.ok(size>100);
    const get=range=>fetch(url,{headers:{Range:'bytes='+range}});
    const first=await get('4-7');
    assert.equal(first.status,206);
    assert.equal(first.headers.get('content-range'),'bytes 4-7/'+size);
    assert.equal(await first.text(),'ftyp');
    const tail=await get('-12');
    assert.equal(tail.status,206);
    const bytes=await tail.arrayBuffer();
    assert.equal(bytes.byteLength,12);
    for (const range of [(size-12)+'-',(size-12)+'-'+size]) {
      const response=await get(range);
      assert.equal(response.status,206);
      assert.deepEqual(await response.arrayBuffer(),bytes);
    }
    const invalid=await get(size+'-');
    assert.equal(invalid.status,416);
    assert.equal(invalid.headers.get('content-range'),'bytes */'+size);
  }
}

export async function rehearse(origin, { mode, restore, fixture }) {
  assert.deepEqual(await localHealth(Number(new URL(origin).port)),{live:true,ready:true});
  const gatewayFile=join(restore,'test-gateway.sqlite');
  const host = client(origin), other = client(origin), guest = client(origin);
  if (mode === 'verify') {
    assert.equal((await guest('checkout/rates')).rates.Standard,11111);
    const { first, second, cookie } = fixture;
    await client(origin, cookie)('orders', undefined, 401);
    await signIn(host, 'login', first.fields);
    await signIn(other, 'login', second.fields);
    await checkAccounts(host, other, guest, first, second);
    await checkStatement(gatewayFile,fixture.batch);
    assert.deepEqual(await other('order-document',{kind:'credit',orderId:second.orderId}),fixture.credit);
    assert.deepEqual(await host('order-document',{kind:'invoice',orderId:first.orderId}),fixture.invoice);
    return true;
  }
  await checkMediaSeeking(origin);
  const page = await fetch(origin + '/templates');
  assert.equal(page.headers.get('cache-control'), 'no-store');
  const html = await page.text();
  assert.match(html, /<app-root/);
  const scripts = [...html.matchAll(/<script[^>]+src="([^"]+)"/g)];
  assert.ok(scripts.length);
  for (const [, src] of scripts) {
    const url = new URL(src, origin);
    assert.equal(url.origin, origin);
    const response = await fetch(url, { redirect:'error' });
    assert.equal(response.status, 200);
    assert.match(response.headers.get('content-type'), /javascript/);
    assert.ok((await response.text()).length);
  }
  for (const file of ['studio.sqlite','server/api.mjs','missing.js']) {
    assert.equal((await fetch(origin + '/' + file)).status, 404);
  }
  const key=randomBytes(32);
  const first = await purchase(host, 'one',gatewayFile,key);
  const second = await purchase(other, 'two',gatewayFile,key);
  await checkStatement(gatewayFile);
  const credit=await refund(origin,other,second,gatewayFile,key);
  await host('order-document',{kind:'credit',orderId:second.orderId},404);
  const batch={id:'beta',due:2,ids:[first.intent.payment,second.intent.payment,'refund-'+second.intent.payment]};
  await checkStatement(gatewayFile,batch);
  assert.notEqual(first.eventId, second.eventId);
  const [draft] = await host('events');
  const id = first.eventId;
  await guest('guest/' + id, undefined, 404);
  const card = { ...draft.card, venue:'Garden', names:'Test gathering', rsvp:true };
  const live = await host('events', { id, updated:draft.updated, card, published:true,
    rightsConfirmed:true, terms:publication.version });
  await host('events/draft', { ...live, card:{ ...card, venue:'Private edit' } });
  await guest('guest/' + id, { name:'Guest', attending:true, note:'' });
  const event = await checkAccounts(host, other, guest, first, second);
  const documentRequest={kind:'invoice',orderId:first.orderId};
  const invoice=await host('order-document',documentRequest);
  assert.match(invoice.html,/₹106\.67/);
  await other('order-document',documentRequest,404);

  const dest = join(restore, 'studio.sqlite');
  await backup(db, dest);
  const copy = new DatabaseSync(dest);
  try {
    assert.equal(copy.prepare('PRAGMA integrity_check').get().integrity_check, 'ok');
    assert.deepEqual(copy.prepare('PRAGMA foreign_key_check').all(), []);
    assert.ok(copy.prepare('DELETE FROM sessions').run().changes >= 2);
  } finally {
    copy.close();
  }
  await host('events/draft', { id, updated:event.updated, card:{ ...card, venue:'After backup' } });
  assert.equal((await host('events'))[0].card.venue, 'After backup');
  return { first, second, invoice, credit, batch, cookie:host.cookie() };
}
