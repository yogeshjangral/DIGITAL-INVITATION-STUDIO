import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';

test('beta terminal accepts only the copied command and cleans up on exit', { timeout:20000 }, async t => {
  const child = spawn(process.execPath, ['tools/beta.mjs','--serve'], { windowsHide:true });
  const done = once(child,'exit');
  t.after(() => {
    if (child.exitCode === null) child.stdin.end('exit\n');
  });
  let output = '';
  child.stdout.on('data', chunk => output += chunk);
  child.stderr.resume();
  async function wait(pattern) {
    for (let i=0; i<150 && child.exitCode===null; i++) {
      const match = output.match(pattern);
      if (match) return match[1];
      await delay(50);
    }
    // Never include terminal output containing private codes in test failures.
    throw Error('Missing beta response for ' + pattern);
  }
  const root = await wait(/STUDIO_AUTH_DIR='(.+)'/);
  const origin = await wait(/(http:\/\/127\.0\.0\.1:\d+)/);
  const post = async (path, data) => {
    const response = await fetch(origin+'/api/'+path, {
      method:'POST', headers:{origin,'Content-Type':'application/json'}, body:JSON.stringify(data)
    });
    assert.equal(response.status,200);
    return response.json();
  };
  const email = 'beta-terminal@example.test';
  const { challenge } = await post('code',{email,purpose:'register'});
  const command = 'node server/local-code.mjs '+challenge;
  child.stdin.write(command+' && echo ignored\r\n');
  await wait(/Paste the full command/);
  assert.ok(!output.includes('register code:'));
  child.stdin.write('node server/local-code.mjs '+randomUUID()+'\n');
  await wait(/No current code/);
  child.stdin.write(command+'\r\n');
  const code = await wait(/register code: (\d{8})/);
  const password=randomUUID();
  await post('register',{email,name:'Beta',password,challenge,code});
  const login=await post('code',{email,purpose:'login'});
  // A second shell without this beta's directory cannot see its verification files.
  const separate=spawnSync(process.execPath,['server/local-code.mjs',login.challenge],{
    env:{...process.env,STUDIO_AUTH_DIR:join(root,'empty')},encoding:'utf8',windowsHide:true
  });
  assert.equal(separate.status,1);
  assert.ok(!separate.stdout && separate.stderr.includes('same terminal running the beta'));
  child.stdin.write('node server/local-code.mjs '+login.challenge+'\r\n');
  const loginCode=await wait(/login code: (\d{8})/);
  await post('login',{email,password,challenge:login.challenge,code:loginCode});
  child.stdin.write('exit\n');
  assert.equal((await done)[0],0);
  assert.ok(!existsSync(root.replaceAll("''","'")));
});
