import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {readBatch} from './recovery-journal.mjs';

const hash=value=>createHash('sha256').update(value).digest('hex');
const rows=[
  {position:1,entry:{id:'draft',before:hash('a'),after:hash('b')}},
  {position:2,entry:{id:'cancelled',time:100,before:hash('c'),after:hash('d')}}
];

function fixture(t) {
  const root=mkdtempSync(join(tmpdir(),'studio-journal-'));
  t.after(()=>rmSync(root,{recursive:true,force:true}));
  const dump=join(root,'backup');
  const journal=join(root,'changes.json');
  const checkpoint=join(root,'checkpoint.json');
  writeFileSync(dump,'backup');
  function publish(entries) {
    const data=JSON.stringify(entries);
    writeFileSync(journal,data);
    writeFileSync(checkpoint,JSON.stringify({backup:hash('backup'),total:entries.length,checksum:hash(data)}));
  }
  return {dump,journal,checkpoint,publish,read:()=>readBatch(root,dump)};
}

test('journal requires both files and the exact backup',t=>{
  const {dump,journal,checkpoint,publish,read}=fixture(t);
  writeFileSync(journal,JSON.stringify(rows));
  assert.throws(read,{code:'ENOENT'});
  writeFileSync(checkpoint,'{');
  assert.throws(read,SyntaxError);
  publish(rows);
  assert.deepEqual(read(),rows.map(row=>row.entry));
  writeFileSync(dump,'other backup');
  assert.throws(read,/Wrong recovery backup/);
});

test('journal rejects missing, truncated, changed and extra records',t=>{
  const {journal,publish,read}=fixture(t);
  publish(rows);
  for (const data of ['',JSON.stringify(rows).slice(0,-1),JSON.stringify(rows.slice(1)),
    JSON.stringify(rows.slice(0,1)),JSON.stringify(rows).replace('100','101'),JSON.stringify([...rows,rows[0]])]) {
    writeFileSync(journal,data);
    assert.throws(read,/journal mismatch/);
  }
});

test('even a matching checkpoint must describe the supported ordered changes',t=>{
  const {publish,read}=fixture(t);
  for (const bad of [[rows[1],rows[0]],[rows[0],rows[0]],[rows[0],{...rows[1],position:3}],
    ...[{time:-1},{id:'other'},{after:'invalid'},{card:'unexpected'}].map(fields=>
      [rows[0],{position:2,entry:{...rows[1].entry,...fields}}])]) {
    publish(bad);
    assert.throws(read,/recovery sequence|recovery entry/);
  }
});
