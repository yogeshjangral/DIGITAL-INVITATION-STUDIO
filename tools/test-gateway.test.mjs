import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { openTestGateway, testEvent } from './test-gateway.mjs';
import { reconcile } from '../src/app/core/reconciliation.ts';

function fixture(t) {
  const key=randomBytes(32);
  const gateway=openTestGateway(':memory:',key);
  t.after(()=>gateway.close());
  const selection={account:randomUUID(),attempt:randomUUID(),months:1,
    reviewedQuote:JSON.stringify({base:10001,hosting:333,total:10334,currency:'INR'})};
  const intent=gateway.start(selection);
  const send=(state,changes)=>gateway.accept(testEvent(key,intent,state,changes));
  const receipt={outcome:'success',orderId:randomUUID(),eventId:randomUUID()};
  const deliver=submit=>gateway.deliver(intent.attempt,intent.account,submit);
  return {gateway,key,intent,selection,send,deliver,receipt};
}

test('a reservation cannot be rebound to a different selection or account',async t=>{
  const {gateway,selection,intent,deliver}=fixture(t);
  assert.deepEqual(gateway.start(selection),intent);
  assert.throws(()=>gateway.start({...selection,months:2}),/reserved/);
  assert.throws(()=>gateway.start({...selection,account:randomUUID()}),/reserved/);
  assert.throws(()=>gateway.start({...selection,outcome:'success'}),/without a result/);
  await assert.rejects(gateway.deliver(intent.attempt,randomUUID(),assert.fail),/Wrong test account/);
  assert.equal(await deliver(assert.fail),null);
});

test('invalid signatures and mismatched capture details leave the intent pending',async t=>{
  const {gateway,key,intent,send,deliver}=fixture(t);
  const event=testEvent(key,intent,'authorized');
  assert.throws(()=>gateway.accept({...event,body:event.body+' '}),/signature/);
  assert.throws(()=>gateway.accept(testEvent(randomBytes(32),intent,'captured')),/signature/);
  for (const changes of [{payment:randomUUID()},{account:randomUUID()},{attempt:randomUUID()},
    {amount:10335},{amount:'10334'},{currency:'USD'}]) {
    assert.throws(()=>send('captured',changes),/do not match/);
  }
  assert.throws(()=>send('unknown'),/Invalid test event/);
  assert.equal(await deliver(assert.fail),null);
  assert.equal(send('authorized'),'authorized');
  assert.equal(await deliver(assert.fail),null);
});

test('capture first, repeated delivery and late authorization yield one movement',async t=>{
  const {send,deliver,gateway,receipt,selection}=fixture(t);
  const eventId=randomUUID();
  assert.equal(send('captured',{eventId}),'captured');
  assert.equal(send('captured',{eventId}),'duplicate');
  assert.equal(send('captured'),'duplicate');
  assert.equal(send('authorized'),'late');
  assert.throws(()=>send('cancelled',{eventId}),/Conflicting event ID/);
  assert.throws(()=>send('declined'),/Conflicting final result/);
  assert.throws(()=>gateway.statement(),/needs an order/);
  assert.deepEqual(await deliver(async data=>{
    assert.deepEqual(data,{...selection,outcome:'success'});
    return receipt;
  }),receipt);
  assert.deepEqual(await deliver(assert.fail),receipt);
  const report=reconcile([{reference:receipt.orderId,kind:'success',amount:10334}],gateway.statement());
  assert.equal(report.matched,1);
  assert.deepEqual(report.findings,[]);
});

test('failed delivery keeps the capture unresolved until a consistent receipt arrives',async t=>{
  const {send,deliver,gateway,receipt}=fixture(t);
  send('captured');
  await assert.rejects(deliver(async()=>{throw Error('Offline');}),/Offline/);
  await assert.rejects(deliver(async()=>({...receipt,orderId:null})),/Unexpected checkout result/);
  assert.throws(()=>gateway.statement(),/needs an order/);
  assert.deepEqual(await deliver(async()=>receipt),receipt);
});

for (const outcome of ['cancelled','declined']) {
  test(outcome+' cannot be reopened by a later capture',async t=>{
    const {send,deliver,gateway}=fixture(t);
    send('authorized');
    assert.equal(send(outcome),outcome);
    assert.throws(()=>send('captured'),/Conflicting final result/);
    const result=await deliver(async data=>({outcome:data.outcome,orderId:null,eventId:null}));
    assert.equal(result.outcome,outcome);
    assert.equal(gateway.statement().split('\n').length,1);
  });
}

test('refund requires a delivered capture and the exact order and amount',async t=>{
  const {send,deliver,receipt}=fixture(t);
  const {orderId}=receipt;
  assert.throws(()=>send('refunded',{orderId}),/matching captured order/);
  send('captured');
  assert.throws(()=>send('refunded',{orderId}),/matching captured order/);
  await deliver(()=>receipt);
  assert.throws(()=>send('refunded',{orderId:randomUUID()}),/matching captured order/);
  assert.throws(()=>send('refunded',{orderId,amount:10333}),/do not match/);
  assert.equal(send('refunded',{orderId}),'refunded');
});

test('refund retries preserve the capture, receipt and a single return',async t=>{
  const {gateway,send,deliver,receipt,intent}=fixture(t);
  send('captured');
  await deliver(()=>receipt);
  const {orderId}=receipt;
  const eventId=randomUUID();
  assert.equal(send('refunded',{orderId,eventId}),'refunded');
  assert.throws(()=>send('captured',{eventId}),/Conflicting event ID/);
  assert.equal(send('refunded',{orderId}),'duplicate');
  assert.equal(send('captured'),'duplicate');
  assert.deepEqual(await deliver(assert.fail),receipt);
  assert.deepEqual(gateway.statement().split('\n').slice(1),[
    [intent.payment,orderId,'payment','INR',intent.amount].join(','),
    ['refund-'+intent.payment,orderId,'refund','INR',intent.amount].join(',')
  ]);
});
