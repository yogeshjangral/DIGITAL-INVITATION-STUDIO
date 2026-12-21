import assert from 'node:assert/strict';
import { test } from 'node:test';
import { statementHeader } from '../src/app/core/reconciliation.ts';
import { settlements } from './test-settlement.mjs';

const statement=[statementHeader,'p,a,payment,INR,100000','q,b,payment,INR,100000',
  'r,b,refund,INR,100000'].join('\n');
const batch={id:'first',due:2,ids:['p']};
const credit={id:'deposit',batch:'first',posted:2,amount:97640n};
const run=(credits=[],today=3)=>settlements(statement,[batch],credits,today).batches[0];

test('due day stays pending, missing credit can arrive late',()=>{
  assert.equal(run([],2).status,'pending');
  assert.equal(run().status,'missing');
  assert.equal(run([credit]).status,'matched');
  assert.equal(run([{...credit,posted:3}]).status,'received late');
});

test('separate batches expose offsetting mistakes even when the total agrees',()=>{
  const other={id:'second',due:2,ids:['q']};
  const report=settlements(statement,[batch,other],[{...credit,amount:97641n},
    {...credit,id:'other',batch:'second',amount:97639n}],3);
  assert.deepEqual(report.batches.map(b=>[b.delta,b.status]),[[1n,'amount mismatch'],[-1n,'amount mismatch']]);
  assert.deepEqual(report.unassigned,['r']);
});

test('full refund retains both fictional processing fees and tax',()=>{
  const [row]=settlements(statement,[{...batch,ids:['p','q','r']}],[{...credit,amount:95280n}],3).batches;
  assert.deepEqual([row.gross,row.refunds,row.fees,row.tax,row.status],[200000n,100000n,4000n,720n,'matched']);
  assert.equal(settlements(statement,[{...batch,ids:['q','r']}],[],3).batches[0].status,'negative balance');
});

test('round half up per payment and preserve exact paise',()=>{
  const rows=[statementHeader,'p,a,payment,INR,25','q,b,payment,INR,1250'].join('\n');
  const [row]=settlements(rows,[{...batch,ids:['p','q']}],[],1).batches;
  assert.deepEqual([row.fees,row.tax,row.expected],[26n,5n,1244n]);
});

test('unknown credits and split deposits stay visible',()=>{
  const unknown={...credit,batch:'other'};
  assert.deepEqual(settlements(statement,[batch],[unknown],3).unmatched,[unknown]);
  assert.equal(run([{...credit,amount:1n},{...credit,id:'extra',amount:97639n}]).status,'multiple credits');
});

test('reject duplicate references, reused movements and invalid credits',()=>{
  assert.throws(()=>settlements(statement,[batch,batch],[],1),/batch/);
  assert.throws(()=>settlements(statement,[batch,{...batch,id:'x'}],[],1),/movement/);
  assert.throws(()=>settlements(statement+'\np,a,payment,INR,5',[batch],[],1),/Duplicate movement/);
  assert.throws(()=>run([credit,credit]),/Duplicate credit/);
  for (const patch of [{posted:4},{amount:-1n},{amount:1.5}])
    assert.throws(()=>run([{...credit,...patch}]),/Invalid fictional credit/);
});
