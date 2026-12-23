import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {preview} from './preview.mjs';

test('each preview serves one public folder on its own port',async t=>{
  const root=await mkdtemp(join(tmpdir(),'draft-preview-'));
  const servers=[];
  t.after(async()=>{
    for(const server of servers) server.close();
    await rm(root,{recursive:true,force:true});
  });
  await assert.rejects(preview(root,'../studio'));
  for(const id of ['one','two']){
    await mkdir(join(root,id,'public'),{recursive:true});
    await writeFile(join(root,id,'public','index.html'),id);
    await writeFile(join(root,id,'notes.json'),'private');
    servers.push(await preview(root,id));
  }
  assert.notEqual(servers[0].address().port,servers[1].address().port);
  const url='http://127.0.0.1:'+servers[0].address().port;
  assert.equal(await (await fetch(url)).text(),'one');
  for(const path of ['/..%2fnotes.json','/..%2f..%2ftwo/public/index.html','/api/events'])
    assert.equal((await fetch(url+path)).status,404);
  assert.equal((await fetch(url,{method:'POST'})).status,403);
});
