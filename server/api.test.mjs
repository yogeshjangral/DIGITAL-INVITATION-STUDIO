import { randomUUID } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { hostingWindow } from './hosting.mjs';
import { summarize } from './financials.mjs';
import { localHealth } from '../tools/check-health.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import publication from '../src/app/core/publication.json' with { type: 'json' };
import { createServer } from 'node:http';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
test('financial summaries keep exact paise, separate months and flag incomplete records',()=>{
  const rates={Standard:100,Premium:200,monthly:25,lifetime:150};
  const costs={Standard:40,Premium:120,monthly:5,lifetime:0};
  const active=JSON.stringify({rates,costs});
  const snapshot=JSON.stringify({tier:'Standard',months:2,lifetime:false,total:150,
    quote:{currency:'INR',base:100,hosting:50,total:150}});
  const premium=JSON.stringify({tier:'Premium',months:0,lifetime:true,total:350,
    quote:{currency:'INR',base:200,hosting:150,total:350}});
  const [all,feb,jan]=summarize([
    {created:Date.UTC(2026,1,1),snapshot:premium,active,returned:1},
    {created:1,snapshot,active},{created:1,snapshot,active:null},
    {created:1,snapshot:'bad json'},{created:1,snapshot:JSON.stringify({tier:'Standard',months:0,lifetime:false})}
  ]);
  assert.equal(feb.month,'2026-02');
  assert.equal(jan.month,'1970-01');
  assert.deepEqual(all.rows[0],{tier:'All',orders:5,priced:3,pending:1,review:1,covered:2,returned:1,
    gross:'650',refunds:'350',net:'300',cost:'170',coveredNet:'150',profit:'-20'});
  assert.equal(feb.rows[2].profit,'-120');
  const huge={created:1,snapshot,active:JSON.stringify({rates,costs:{...costs,monthly:Number.MAX_SAFE_INTEGER}})};
  assert.equal(summarize([huge])[0].rows[0].cost,'18014398509482022');
});

test('early extensions, late renewal and lifetime leave the original editing anniversary fixed',()=>{
  const start=Date.UTC(2027,11,31,20),cutoff=Date.UTC(2028,1,29,20);
  const plan={testBaseMonths:2,testEditMonths:2,months:1,lifetime:false};
  const early={created:start,kind:'extend',months:2};
  const late={created:Date.UTC(2028,6,1),kind:'extend',months:1};
  assert.equal(hostingWindow(plan,start,[early],cutoff-1).editingClosed,false);
  for(const changes of [[early],[late],[{kind:'lifetime',created:start}]]) {
    const now=changes[0]===late?late.created:cutoff;
    const result=hostingWindow(plan,start,changes,now);
    assert.equal(result.editUntil,cutoff);
    assert.equal(result.editingClosed,true);
    assert.ok(result.expiresAt===null || result.expiresAt>now);
  }
});

test('hosting clamps UTC anniversaries and expires at the exact boundary',()=>{
  const start=Date.UTC(2028,0,31,23), end=Date.UTC(2028,1,29,23);
  const plan={testBaseMonths:1,months:0,lifetime:false};
  assert.equal(hostingWindow(plan,start,[],end-1).state,'active');
  assert.equal(hostingWindow(plan,start,[],end).state,'expired');
  const extend=created=>({created,kind:'extend',months:1});
  assert.equal(hostingWindow(plan,start,[extend(start-1)],end).expiresAt,Date.UTC(2028,2,31,23));
  assert.equal(hostingWindow(plan,start,[extend(end-1),extend(end)],end).expiresAt,Date.UTC(2028,3,30,23));
  assert.equal(hostingWindow(plan,start,[extend(end)],end).expiresAt,Date.UTC(2028,2,29,23));
  assert.equal(hostingWindow(plan,start,[{kind:'lifetime'}],end).expiresAt,null);
});

// Each test run owns a temporary database. No studio records are used.
test('host drafts, guest replies, messages and newsletter', async t => {
  const privateDir = mkdtempSync(join(tmpdir(),'studio-accounts-'));
  process.env.STUDIO_AUTH_DIR = privateDir;
  process.env.STUDIO_LOCAL_CODES = '1';
  delete process.env.STUDIO_TEST_RATES;
  delete process.env.STUDIO_TEST_BASE_MONTHS;
  delete process.env.STUDIO_TEST_EDIT_DAYS;
  delete process.env.STUDIO_TEST_REMINDER_DAYS;
  t.after(()=>rmSync(privateDir,{recursive:true,force:true}));
  const {localMessage,provision,factor,totp,issue,consume} = await import('./local-auth.mjs');
  assert.equal(totp(Buffer.from('12345678901234567890'),1),'287082');
  const expired = await issue('expired@example.test','login', Date.now()-610000);
  const expiredCode = localMessage.bind(null,expired.challenge);
  assert.throws(expiredCode);
  const timed = await issue('timed@example.test','login',Date.now());
  const valid = {...timed,code:localMessage(timed.challenge).code};
  assert.throws(()=>consume('timed@example.test','login',valid,Date.now()+610000));
  await t.test('local code command requires the issuing directory and a current challenge', async () => {
    const cli = (args, root = privateDir) => spawnSync(process.execPath, ['server/local-code.mjs', ...args], {
      env: { ...process.env, STUDIO_AUTH_DIR: root }, encoding: 'utf8', windowsHide: true
    });
    const email = 'cli@example.test';
    const {challenge} = await issue(email, 'login', Date.now());
    const missing = cli([]);
    assert.equal(missing.status, 1);
    assert.ok(missing.stderr.includes('Copy command'));
    const wrong = cli([challenge], join(privateDir, 'other'));
    assert.equal(wrong.status, 1);
    assert.ok(!wrong.stdout && wrong.stderr.includes('4200') && wrong.stderr.includes('beta:local'));
    const current = cli([challenge]);
    assert.equal(current.status, 0);
    const {code} = localMessage(challenge);
    assert.ok(current.stdout.trim().endsWith('login code: ' + code));
    consume(email, 'login', {challenge,code}, Date.now());
    const used = cli([challenge]);
    assert.equal(used.status, 1);
    assert.ok(!used.stdout && used.stderr.includes('fresh code'));
  });
  process.env.STUDIO_DATA = ':memory:';
  if (process.env.STUDIO_TEST_CLUSTER !== 'temporary') process.env.STUDIO_DATABASE='sqlite';
  const { api, startPublicationClock, siteRoutes } = await import('./api.mjs');
  const { store:db } = await import('./store.mjs');
  const server = createServer(api);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(async () => {
    await new Promise(resolve => server.close(resolve));
    await db.close();
  });

  await t.test('health endpoints are minimal, read-only and independent of login',async()=>{
    const base='http://127.0.0.1:'+server.address().port+'/api/health/';
    for (const status of ['live','ready']) {
      const response=await fetch(base+status);
      assert.equal(response.status,200);
      assert.equal(response.headers.get('cache-control'),'no-store');
      assert.equal(response.headers.get('set-cookie'),null);
      assert.deepEqual(await response.json(),{status});
      const post=await fetch(base+status,{method:'POST',body:'{}'});
      assert.equal(post.status,405);
      assert.equal(post.headers.get('allow'),'GET');
    }
    const read=db.get;
    try {
      db.get=async()=>{ throw Error('Private database error'); };
      assert.deepEqual(await localHealth(server.address().port),{live:true,ready:false});
      const response=await fetch(base+'ready');
      assert.equal(response.status,503);
      assert.deepEqual(await response.json(),{status:'unavailable'});
      assert.equal((await fetch(base+'live')).status,200);
    } finally { db.get=read; }
    assert.equal((await fetch(base+'ready')).status,200);
    assert.deepEqual(await localHealth(server.address().port),{live:true,ready:true});
  });

  await t.test('local browser writes and private response headers',async()=>{
    const origin='http://127.0.0.1:'+server.address().port;
    const send=(headers={},body='{}')=>fetch(origin+'/api/me',{
      method:'POST',headers:{'Content-Type':'application/json; charset=utf-8',...headers},body
    });
    const response=await send({origin,'sec-fetch-site':'same-origin'});
    assert.equal(response.status,200);
    assert.equal(response.headers.get('cache-control'),'no-store');
    assert.equal(response.headers.get('referrer-policy'),'no-referrer');
    assert.equal(response.headers.get('x-content-type-options'),'nosniff');
    assert.equal(response.headers.get('cross-origin-resource-policy'),'same-origin');
    assert.equal((await send({origin:'null','sec-fetch-site':'same-origin'})).status,200);
    assert.equal((await send({origin:'https://other.example'})).status,403);
    assert.equal((await send({'sec-fetch-site':'cross-site'})).status,403);
    assert.equal((await send({'Content-Type':'text/plain'})).status,415);
    assert.equal((await send({},'[]')).status,400);
    assert.equal((await send({},JSON.stringify({text:'अ'.repeat(370000)}))).status,413);
  });

  function client() {
    let cookie = '';
    const call = async (path, data, expected=200) => {
      const res=await fetch('http://127.0.0.1:'+server.address().port+'/api/'+path, {
        method:data?'POST':'GET', headers:{cookie, 'Content-Type':'application/json'},
        body:data ? JSON.stringify(data) : undefined,
      });
      const result=await res.json();
      assert.equal(res.status,expected,path+' '+(result?.error || ''));
      if (res.headers.has('set-cookie')) {
        cookie=res.headers.get('set-cookie').split(';')[0];
        assert.equal(cookie.split('=')[0],process.env.STUDIO_DATABASE==='postgres'?'studio_pg':'studio');
      }
      return result;
    };
    call.token = () => cookie.split('=')[1];
    return call;
  }
  const host=client(), guest=client(), artist=client();
  const login={name:'Host',email:'test@example.test',password:'example only'};
  async function verified(client, purpose, fields) {
    const response = await client('code',{email:fields.email,purpose});
    assert.deepEqual(Object.keys(response),['challenge']);
    const {challenge} = response;
    return {...fields, challenge, code:localMessage(challenge).code};
  }
  await host('register',login,400);
  assert.equal(await host('me'),null);
  const registration=await verified(host,'register',login);
  await host('login',registration,400);
  await host('register',{...registration,admin:1});
  assert.equal((await host('me')).admin,0);
  await guest('register',registration,400);
  const artistFields={...login,email:'studio@example.test'};
  const admin=await artist('register',await verified(artist,'register',artistFields));
  await guest('favorites',undefined,401);
  await host('favorites',{id:'unlisted',saved:true},400);
  await host('favorites',{id:'moonlit-regatta',saved:'yes'},400);
  const favorite={id:'moonlit-regatta',saved:true};
  for(let i=0;i<2;i++) assert.deepEqual(await host('favorites',favorite),[favorite.id]);
  assert.deepEqual(await artist('favorites',{...favorite,saved:false}),[]);
  assert.deepEqual(await host('favorites'),[favorite.id]);
  assert.deepEqual(await host('favorites',{...favorite,saved:false}),[]);
  const card={
    names:'J & K',template:'royal-wedding',scene:'dance',theme:'palace',occasion:'Wedding',
    date:'2028-04-05',time:'12:00',venue:'Garden',rsvp:true,plusOne:true,
  };
  const consent = {published:true, rightsConfirmed:true, terms:publication.version};
  for (const invalid of [{template:'unknown'},{templateVersion:999},{templateVersion:null},
    {templateVersion:'1'},{scene:'unknown'},{theme:'unknown'}]) {
    await host('events',{card:{...card,...invalid},...consent},422);
  }
  await host('events',{card:{...card,date:'2028-02-31'}},400);
  await host('events',{card,published:true},400);
  await host('events',{card,...consent,terms:'old'},400);
  await host('events',{card,...consent,rightsConfirmed:'true'},400);
  assert.equal((await db.get('SELECT COUNT(*) AS count FROM publication_acceptances')).count,0);
  const created=await host('events',{card});
  const {id}=created;
  await host('events/draft',{id,card},409);
  const first=await host('events/draft',{...created,card});
  assert.ok(first.updated>created.updated);
  await host('events',{...created,card,...consent},409);
  await host('events',{...created,remove:true},409);
  await artist('events',{id,card,...consent},404);
  await guest('guest/'+id,undefined,404);
  const live=await host('events',{...first,card,...consent});
  const draft={...card,templateVersion:1,venue:'Private edit',rsvp:false,photo:'data:image/jpeg;base64,YQ=='};
  await host('events/draft',{...live,card:draft});
  await host('events/draft',{...live,card},409);
  await host('events',{...live,card,published:false},409);
  const [working] = await host('events');
  assert.equal(working.card.venue,'Private edit');
  assert.equal(working.hasDraft,true);
  assert.equal((await guest('guest/'+id)).templateVersion,1);
  assert.equal((await guest('guest/'+id)).photo,'');
  await host('events',{id,updated:working.updated,card:{...draft,template:'birthday'},...consent},409);
  await host('events',{id,card:{...draft,templateVersion:2},...consent},422);
  await artist('events/draft',{id,card:draft},404);
  assert.equal((await guest('guest/'+id)).venue,'Garden');
  await guest('guest/'+id,{name:'Guest',attending:true,plusOne:true,note:'Vegetarian'});
  await host('events',{id,updated:working.updated,card:{...card,venue:'Terrace'},...consent});
  await host('events',{id,card,published:true},400);
  const audit = await db.all('SELECT * FROM publication_acceptances WHERE event=? ORDER BY id',id);
  assert.equal(audit.length,2);
  assert.equal(audit[0].terms,consent.terms);
  const archive = await db.get('SELECT policy FROM publication_terms WHERE version=?',consent.terms);
  assert.deepEqual(JSON.parse(archive.policy),publication);
  assert.equal(audit[0].owner,(await host('me')).id);
  assert.ok(audit[0].accepted>0);
  assert.notEqual(audit[0].card_sha256,audit[1].card_sha256);
  const [saved]=await host('events');
  assert.equal(saved.replies.length,1);
  assert.equal(saved.replies[0].plusOne,1);
  assert.equal(saved.card.venue,'Terrace');
  assert.equal(saved.hasDraft,false);
  assert.equal((await guest('guest/'+id)).venue,'Terrace');
  const second=await artist('events',{card:{...card,names:'Another celebration'},...consent});
  assert.notEqual(second.id,id);
  assert.equal((await guest('guest/'+second.id)).names,'Another celebration');
  assert.equal((await artist('events'))[0].replies.length,0);
  await host('events/draft',{id:second.id,card:draft},404);
  assert.equal((await guest('guest/'+id)).names,card.names);
  await artist('events',{...second,remove:true});
  await guest('subscribe',{email:'bad'},400);
  await guest('subscribe',{email:'news@example.test'});
  const ticket=await host('contact',{subject:'New design',message:'Use roses.'});
  await db.run('UPDATE users SET admin=1 WHERE id=?',admin.id);
  assert.equal(await artist('me'),null);
  await artist('login',await verified(artist,'login',artistFields),401);
  provision(admin.id);
  const adminLogin=await verified(artist,'login',artistFields);
  const authenticator=totp(Buffer.from(factor(admin).key,'hex'),Math.floor(Date.now()/30000));
  await artist('login',{...adminLogin,authenticator});
  await guest('login',{...await verified(guest,'login',artistFields),authenticator},401);
  await guest('recover',await verified(guest,'recover',artistFields),401);
  assert.equal((await artist('me')).admin,1);
  await artist('inbox',{id:ticket.id,message:'Ready',status:'For review'});
  assert.equal((await host('inbox'))[0].messages[0].message,'Ready');
  assert.equal((await artist('subscriptions')).length,1);
  await guest('admin/rights',undefined,401);
  await host('admin/rights',undefined,403);
  const status=await artist('admin/rights');
  assert.ok(status.assets.length>0);
  assert.ok(status.reviews.some(entry=>entry.key==='assets/music'));
  assert.doesNotMatch(JSON.stringify(status),/"(reviewer|licensee|document|sha256|mailbox|fingerprint)"\s*:/);
  const disable={id,blocked:true,reason:'Disputed photo'};
  await host('moderation',disable,403);
  await guest('moderation',disable,401);
  await artist('moderation',{...disable,reason:' '},400);
  await artist('moderation',disable);
  await artist('moderation',disable,409);
  assert.equal((await db.get('SELECT admin FROM moderation WHERE event=?',id)).admin,admin.id);
  assert.equal((await host('events'))[0].blocked,1);
  await guest('guest/'+id,undefined,404);
  await guest('guest/'+id,{name:'Guest',attending:true},404);
  const latest=async()=>({id,updated:(await host('events'))[0].updated});
  await host('events',{...await latest(),card,...consent},403);
  await host('events',{...await latest(),card,published:false});
  await host('events',{...await latest(),card,...consent},403);
  const partner=client();
  const partnerFields={...login,email:'partner@example.test',name:'Partner'};
  const peer=await partner('register',await verified(partner,'register',partnerFields));
  await db.run('UPDATE users SET admin=1 WHERE id=?',peer.id);
  provision(peer.id);
  await partner('login',{...await verified(partner,'login',partnerFields),
    authenticator:totp(Buffer.from(factor(peer).key,'hex'),Math.floor(Date.now()/30000))});
  const lift=await artist('moderation',{...disable,blocked:false,reason:'Resolved'});
  const vote={id:lift.id,decision:'approve',reason:'Checked resolution'};
  await artist('admin/decision',vote,403);
  await host('admin/decision',vote,403);
  await guest('admin/operations',undefined,401);
  await host('admin/operations',undefined,403);
  await host('admin/lookup',{reference:id},403);
  assert.equal((await artist('admin/operations')).queue[0].canReview,false);
  assert.equal((await partner('admin/operations')).queue[0].canReview,true);
  assert.equal((await artist('admin/lookup',{reference:id})).blocked,true);
  await artist('moderation',{...disable,blocked:false},409);
  await partner('admin/decision',{...vote,reason:''},400);
  await partner('admin/decision',vote);
  await partner('admin/decision',vote,409);
  const recovered=await partner('admin/lookup',{reference:id});
  assert.equal(recovered.published,false);
  assert.equal(recovered.blocked,false);
  const ledger=await partner('admin/operations');
  assert.equal(ledger.queue.length,0);
  assert.ok(ledger.history.some(entry=>entry.actor===peer.id && entry.result==='approved'));
  assert.ok(ledger.history.some(entry=>entry.actor===admin.id && entry.action==='support'));
  assert.doesNotMatch(JSON.stringify(ledger),/Vegetarian|test@example.test|data:image/);
  await guest('guest/'+id,undefined,404);
  await host('events',{...await latest(),card,...consent});
  await host('events',{...await latest(),card,published:false});
  await guest('guest/'+id,undefined,404);
  await host('events',{...await latest(),remove:true});
  assert.equal((await db.get('SELECT COUNT(*) AS count FROM publication_acceptances WHERE event=?',id)).count,3);
  const complaint=await guest('contact',{subject:'Copyright complaint',email:'case@example.test',message:'Disputed illustration'});
  assert.ok((await artist('inbox')).some(row=>row.id===complaint.id));
  assert.ok(!(await host('inbox')).some(row=>row.id===complaint.id));
  assert.equal((await host('events')).length,0);
  await t.test('Exclusive commissions bind approvals, installments and refunds to one private conversation',async()=>{
    const outsider=client(), fields={...login,email:'other@example.test'};
    await outsider('register',await verified(outsider,'register',fields));
    for (const end of ['release','advance refund','full refund']) {
      const {id}=await host('contact',{exclusive:true,subject:'Demo',message:'Original brief'});
      const read=async who=>(await who('inbox')).find(row=>row.id===id)?.commission;
      let revision=1;
      const step=async(who,action,status=200,extra={})=>{
        const result=await who('exclusive',{id,revision,action,confirmed:true,note:'Reviewed',...extra},status);
        if (status===200) assert.equal(result.revision,++revision);
        return result;
      };
      assert.equal(await read(outsider),undefined);
      await step(guest,'quote',401);
      await step(outsider,'quote',404);
      await step(host,'quote',403);
      await step(artist,'quote',400,{note:' '});
      await step(artist,'quote');
      await step(host,'clarify');
      await step(artist,'quote');
      assert.equal((await read(host)).order,null);
      await step(host,'deposit',400,{confirmed:false});
      const {order}=await step(host,'deposit');
      assert.ok(order);
      await step(host,'deposit',409,{revision:revision-1});
      await step(artist,'release',403);
      await artist('inbox',{id,status:'Complete',message:'Consultation'});
      assert.equal((await read(host)).stage,'deposit');
      assert.equal((await read(host)).paid,50);
      if (end!=='advance refund') {
        await step(artist,'preview');
        await step(host,'revise');
        await step(artist,'preview');
        await step(host,'balance',403);
        await step(host,'accept');
        await step(artist,'release',403);
        assert.equal((await step(host,'balance')).order,order);
        await step(host,'authorize');
      }
      if (end==='release') {
        await step(artist,'release');
        await step(host,'refund',403);
        assert.equal((await read(host)).paid,100);
      } else {
        await step(host,'refund');
        await step(artist,'release',403);
        await step(artist,'endorse');
        assert.deepEqual((await read(artist)).actions,[]);
        await step(artist,'reimburse',403);
        await step(partner,'reimburse');
        await step(partner,'reimburse',403);
        const result=await read(host);
        assert.equal(result.paid,0);
        assert.equal(result.refunded,end==='advance refund'?50:100);
      }
      assert.equal((await read(host)).order,order);
        const entries=(await artist('admin/transactions')).filter(row=>row.reference===order);
        assert.deepEqual(entries.map(row=>row.percent).sort((a,b)=>a-b),
          end==='release'?[50,50]:end==='advance refund'?[-50,50]:[-100,50,50]);
        assert.ok(entries.every(row=>row.amount===null && row.tier==='Exclusive'));
      await guest('guest/'+order,undefined,404);
    }
  });
  await t.test('fictional hosting survives checkout retries and renewal restores the published link',async t=>{
    t.after(()=>{delete process.env.STUDIO_TEST_BASE_MONTHS;});
    const buyer=client(), fields={...login,email:'hosting@example.test'};
    const account=await buyer('register',await verified(buyer,'register',fields));
    const selection={account:account.id,template:'marigold-veranda',version:1,attempt:randomUUID(),
      terms:'review-1',accepted:true,refund:true,months:1,lifetime:false,outcome:'success'};
    process.env.STUDIO_TEST_BASE_MONTHS='1';
    const result=await buyer('checkout/simulate',selection);
    const {eventId:id,orderId}=result;
    delete process.env.STUDIO_TEST_BASE_MONTHS;
    assert.deepEqual(await buyer('checkout/simulate',selection),result);
    const hosting=async()=>(await buyer('orders'))[0].hosting;
    assert.equal((await hosting()).state,'waiting');
    const publish=async(status=200)=>{
      const {card,updated}=(await buyer('events'))[0];
      await buyer('events',{id,updated,card:{...card,names:'Test gathering'},...consent},status);
    };
    const link='guest/'+id;
    // Advance the test clock without rewriting immutable release history.
    let now=Date.UTC(2000,0,1), live;
    const clock=t.mock.method(Date,'now',()=>now);
    try {
      await publish();
      const first=await hosting();
      assert.equal(first.state,'active');
      now+=86400000;
      await publish();
      assert.deepEqual(await hosting(),first);
      live=await guest(link);
    } finally { clock.mock.restore(); }
    assert.equal((await hosting()).expiresAt,Date.UTC(2000,2,1));
    await guest(link,undefined,404);
    await guest(link,{name:'Guest',attending:true},404);
    await publish(409);
    await buyer('orders',{orderId,revision:0,kind:'extend',months:1,confirmed:true});
    assert.equal((await hosting()).state,'active');
    assert.deepEqual(await guest(link),live);
  });

  await t.test('per-tier included months are fixed at checkout and start on publication',async t=>{
    const buyer=client(), fields={...login,email:'tier-duration@example.test'};
    const account=await buyer('register',await verified(buyer,'register',fields));
    t.after(()=>{delete process.env.STUDIO_TEST_BASE_MONTHS;});
    const selection={account:account.id,template:'marigold-veranda',version:1,attempt:randomUUID(),
      terms:'review-1',accepted:true,refund:true,months:0,lifetime:false,outcome:'success'};
    for(const invalid of ['2,','2,0','2,4,6','2.5,4']) {
      process.env.STUDIO_TEST_BASE_MONTHS=invalid;
      await buyer('checkout/simulate',selection,503);
    }
    process.env.STUDIO_TEST_BASE_MONTHS='2,4';
    process.env.STUDIO_TEST_EDIT_DAYS='included';
    t.after(()=>{delete process.env.STUDIO_TEST_EDIT_DAYS;});
    const standard=await buyer('checkout/simulate',selection);
    const premium=await buyer('checkout/simulate',{...selection,template:'moonlit-regatta',attempt:randomUUID()});
    process.env.STUDIO_TEST_BASE_MONTHS='1';
    assert.deepEqual(await buyer('checkout/simulate',selection),standard);
    const start=Date.UTC(2000,0,31);
    t.mock.method(Date,'now',()=>start);
    for(const [order,months] of [[standard,2],[premium,4]]) {
      const read=async()=> (await buyer('orders')).find(row=>row.orderId===order.orderId);
      assert.equal((await read()).hosting.state,'waiting');
      const {id,updated,card}=(await buyer('events')).find(row=>row.id===order.eventId);
      await buyer('events',{id,updated,card,...consent});
      const live=await read();
      assert.equal(live.selection.testBaseMonths,months);
      assert.equal(live.hosting.startedAt,start);
      assert.equal(live.hosting.expiresAt,Date.UTC(2000,months,31));
      assert.equal(live.hosting.editUntil,live.hosting.expiresAt);
    }
  });

  await t.test('scheduled hosting and private renewal',async t=>{
    const buyer=client(), fields={...login,email:'scheduled-hosting@example.test'};
    const account=await buyer('register',await verified(buyer,'register',fields));
    process.env.STUDIO_TEST_BASE_MONTHS='1';
    t.after(()=>{delete process.env.STUDIO_TEST_BASE_MONTHS;});

    async function fixture(t,template='marigold-veranda') {
      let now=Date.UTC(2000,0,1);
      t.mock.method(Date,'now',()=>now);
      const {eventId:id,orderId}=await buyer('checkout/simulate',{
        account:account.id,template,version:1,attempt:randomUUID(),
        terms:'review-1',accepted:true,refund:true,months:0,lifetime:false,outcome:'success'});
      const review=()=>buyer('publication',{id,action:'review'});
      const hosting=async()=>(await buyer('orders')).find(o=>o.orderId===orderId).hosting;
      const renew=()=>buyer('orders',{orderId,revision:0,kind:'extend',months:1,confirmed:true});
      const schedule=async due=>buyer('publication',{id,updated:(await review()).updated,
        ...consent,action:'schedule',zone:'UTC',due});
      const {draft,updated}=await review();
      const card={...draft,names:'Test gathering',venue:'Garden'};
      await buyer('events/draft',{id,updated,card});
      await schedule(now+1000);
      assert.equal((await hosting()).state,'waiting');
      now+=2000;
      const link='guest/'+id;
      assert.equal((await guest(link)).venue,'Garden');
      const active=await hosting();
      assert.equal(active.startedAt,now);
      assert.equal(active.expiresAt,Date.UTC(2000,1,1,0,0,2));
      return {id,link,card,review,hosting,renew,schedule,expiry:active.expiresAt,at:time=>{now=time;}};
    }

    await t.test('checkout fixes the edit cutoff, reminders and renewal preview without extending edit access',async t=>{
      process.env.STUDIO_TEST_EDIT_DAYS='2';
      process.env.STUDIO_TEST_REMINDER_DAYS='7';
      t.after(()=>{delete process.env.STUDIO_TEST_EDIT_DAYS;delete process.env.STUDIO_TEST_REMINDER_DAYS;});
      const {id,link,review,hosting,renew,schedule,expiry,at}=await fixture(t,'moonlit-regatta');
      delete process.env.STUDIO_TEST_EDIT_DAYS;
      delete process.env.STUDIO_TEST_REMINDER_DAYS;
      const active=await hosting();
      assert.equal(active.editUntil,active.startedAt+2*86400000);
      assert.equal(active.expiring,false);
      const draft=await review();
      const changed={...draft.draft,venue:'Later venue'};
      await buyer('events/draft',{id,updated:draft.updated,card:changed});
      await schedule(active.editUntil);
      at(active.editUntil);
      const locked=await review();
      assert.equal(locked.schedule.failed,true);
      assert.equal((await guest(link)).venue,'Garden');
      await buyer('events/draft',{id,updated:locked.updated,card:{...changed,venue:'Changed'}},409);
      await buyer('publication',{id,action:'publish',updated:locked.updated,...consent},409);
      at(expiry-7*86400000);
      assert.equal((await hosting()).expiring,true);
      at(expiry+1000);
      const order=(await buyer('orders')).find(item=>item.eventId===id);
      const preview={orderId:order.orderId,revision:0,kind:'extend',months:1,confirmed:false};
      await host('orders/preview',preview,404);
      await buyer('orders',preview,400);
      const expected=await buyer('orders/preview',preview);
      assert.equal((await hosting()).state,'expired');
      await renew();
      const renewed=await hosting();
      assert.equal(renewed.expiresAt,expected.expiresAt);
      assert.equal(renewed.editUntil,active.editUntil);
      assert.equal(renewed.editingClosed,true);
      assert.equal(renewed.expiring,false);
      await buyer('orders',{orderId:order.orderId,kind:'lifetime',months:0,revision:1,confirmed:true});
      assert.equal((await hosting()).editUntil,active.editUntil);
      await buyer('events',{id,updated:locked.updated,card:changed,published:false});
      await guest(link,undefined,404);
      const privateState=await review();
      await buyer('publication',{id,updated:privateState.updated,action:'rollback',revision:privateState.history[0].revision,...consent});
      assert.equal((await guest(link)).venue,'Garden');
      const current=await review();
      await buyer('events',{id,updated:current.updated,card:changed,...consent},409);
      await buyer('events',{id,updated:current.updated,remove:true});
      await guest(link,undefined,404);
    });

    for (const late of [false,true]) {
      await t.test(late?'renewal before delayed worker cannot release an expired schedule':
        'expiry at scheduled time preserves the last release and reports failure once',async t=>{
        const {id,link,card,review,renew,schedule,expiry,at}=await fixture(t);
        at(expiry-10000);
        await buyer('events/draft',{id,updated:(await review()).updated,card:{...card,venue:'Terrace'}});
        await schedule(expiry);
        at(expiry);
        if (!late) await guest(link,undefined,404);
        at(expiry+1000);
        await renew();
        assert.equal((await guest(link)).venue,'Garden');
        const state=await review();
        assert.equal(state.history.length,1);
        assert.equal(state.schedule.failed,true);
        assert.equal(state.draft.venue,'Terrace');
        assert.equal((await buyer('notifications')).filter(n=>n.target===id && n.kind==='failed').length,1);
        await buyer('publication',{id,action:'early',updated:state.updated,...consent});
        assert.equal((await guest(link)).venue,'Terrace');
      });
    }

    await t.test('an extension before expiry keeps the scheduled update eligible',async t=>{
      const {id,link,card,review,renew,schedule,expiry,at}=await fixture(t);
      at(expiry-10000);
      await buyer('events/draft',{id,updated:(await review()).updated,card:{...card,venue:'Terrace'}});
      await schedule(expiry);
      at(expiry-1);
      await renew();
      at(expiry+1000);
      assert.equal((await guest(link)).venue,'Terrace');
      assert.equal((await review()).history.length,2);
    });

    await t.test('renewal preserves personal links, replies and guest restrictions',async t=>{
      const {id,link,renew,expiry,at}=await fixture(t,'moonlit-regatta');
      const list=()=>buyer('guests',{id,action:'list'});
      await buyer('guests',{id,action:'import',updated:(await list()).rules.updated,
        names:['Guest One'],permission:true});
      const {rules,people}=await list();
      const personal=link+'/'+people[0].token;
      await buyer('guests',{id,action:'settings',updated:rules.updated,restricted:true,photos:false,deadline:null});
      await guest(personal,{name:'Guest One',attending:true,note:''});
      at(expiry);
      await guest(personal,undefined,404);
      await guest(personal,{name:'Guest One',attending:false,note:''},404);
      await renew();
      await guest(link,undefined,404);
      await guest(link+'/unknown',undefined,404);
      assert.equal((await guest(personal)).venue,'Garden');
      const event=(await buyer('events')).find(row=>row.id===id);
      assert.equal(event.replies.length,1);
      assert.ok(event.replies[0].attending);
    });

    await t.test('renewing an unpublished invitation keeps it private until reconfirmed',async t=>{
      const {id,link,card,review,hosting,renew,expiry,at}=await fixture(t);
      await buyer('events',{id,updated:(await review()).updated,card,published:false});
      at(expiry+86400000);
      assert.equal((await hosting()).state,'expired');
      await renew();
      const active=await hosting();
      assert.equal(active.state,'active');
      assert.equal(active.expiresAt,Date.UTC(2000,2,2,0,0,2));
      await guest(link,undefined,404);
      await guest(link,{name:'Guest',attending:true},404);
      const state=await review();
      assert.equal(state.published,false);
      assert.equal(state.history.length,1);
      await buyer('publication',{id,action:'publish',updated:state.updated,...consent});
      assert.equal((await guest(link)).venue,'Garden');
      assert.deepEqual(await hosting(),active);
    });
  });

  await t.test('every new hosted design keeps its occasion and package from checkout through release',async()=>{
    const {collections}=await import('../src/app/core/template-engine.ts');
    const buyer=client(), fields={...login,email:'collection@example.test'};
    const account=await buyer('register',await verified(buyer,'register',fields));
    for (const design of collections) {
      const selection={account:account.id,template:design.id,version:1,attempt:randomUUID(),
        terms:'review-1',accepted:true,refund:true,months:2,lifetime:false,outcome:'success'};
      const {eventId,orderId}=await buyer('checkout/simulate',selection);
      const order=(await buyer('orders')).find(row=>row.orderId===orderId);
      assert.equal(order.selection.tier,design.tier);
      assert.doesNotMatch(order.selection.included,/boat|garden/);
      const draft=(await buyer('events')).find(row=>row.id===eventId);
      assert.equal(draft.card.occasion,design.occasion);
      const revised={...draft.card,names:'Test gathering'};
      const change={id:eventId,updated:draft.updated,...consent};
      await buyer('events',{...change,card:{...revised,occasion:'Wrong occasion'}},422);
      await buyer('events',{...change,card:revised});
      const live=await guest('guest/'+eventId);
      assert.equal(live.template,design.id);
      assert.equal(live.names,revised.names);
      assert.equal(live.occasion,design.occasion);
    }
  });
  await t.test('website tiers apply to publication, draft edits and replies',async tierTest=>{
    const standard={...card,template:'marigold-veranda',theme:'garden',site:{gallery:[]}};
    const premium={...card,template:'moonlit-regatta',occasion:'Birthday',theme:'coast',scene:'cake',
      site:{gallery:[],palette:'lagoon',layout:'art-first',type:'serif',audio:'',audioRights:false,
        monogram:'M',question:'Your wish?',hindi:'नमस्ते',extraTitle:'',extraText:''}};
    const audio='data:audio/mpeg;base64,'+Buffer.from([255,251,144,0,0,0]).toString('base64');
    const image='data:image/jpeg;base64,/9j/AA==';
    for (const invalid of [
      {...standard,site:premium.site},{...standard,theme:'linen'},{...standard,music:true},
      {...standard,site:{gallery:[image]}},
      {...standard,site:{galleryRights:true,gallery:Array(4).fill(image)}},
      {...premium,site:{...premium.site,palette:'custom'}},
      {...premium,site:{...premium.site,audio}},
      {...premium,site:{...premium.site,audioRights:true,audio:'https://example.test/music.mp3'}},
      {...premium,site:{...premium.site,galleryRights:true,gallery:Array(7).fill(image)}}
    ]) await host('events',{card:invalid,...consent},422);
    await host('events',{card:{...standard,package:'Premium'},...consent},400);
    const a=await host('events',{card:standard,...consent});
    const b=await host('events',{card:premium,...consent});
    await host('events/draft',{...a,card:premium},409);
    await host('events/draft',{...b,card:{...premium,site:{...premium.site,audio,audioRights:true}}});
    assert.equal((await guest('guest/'+b.id)).site.audio,'');
    const reply={name:'Guest',attending:true,note:'',answer:'A clear sky'};
    await guest('guest/'+a.id,reply,400);
    await guest('guest/'+b.id,reply);
    const saved=(await host('events')).find(item=>item.id===b.id);
    assert.equal(saved.replies[0].note,'Your wish? A clear sky');
    assert.equal(saved.card.site.audio,audio);
    await tierTest.test('private guest lists, deadlines, personal links, corrections and photo moderation',async()=>{
      const id=b.id;
      const list=()=>host('guests',{id,action:'list'});
      const change=async(action,fields={},expected=200)=>host('guests',{id,action,updated:(await list()).rules.updated,...fields},expected);
      const settings={restricted:true,photos:true,deadline:null};
      await artist('guests',{id,action:'list'},404);
      await guest('guests',{id,action:'list'},401);
      await host('guests',{id:a.id,action:'import',updated:0,names:['Test'],permission:true},403);
      await host('guests',{id:a.id,action:'settings',updated:0,...settings},400);
      await change('import',{names:['Guest One']},400);
      await change('import',{names:['Guest One','guest one'],permission:true},400);
      assert.equal((await list()).people.length,0);
      await change('import',{names:['Guest One','Guest Two'],permission:true});
      const [person,other]=(await list()).people;
      const base='guest/'+id;
      const personal=base+'/'+person.token;
      await change('settings',{...settings,deadline:Date.now()-1000});
      assert.equal((await host('events')).find(row=>row.id===id).restricted,1);
      assert.equal((await host('publication',{id,action:'review'})).restricted,true);
      const views=async()=> (await host('events')).find(row=>row.id===id).views;
      assert.equal(await views(),undefined);
      await guest('analytics',{id,enabled:true},401);
      await artist('analytics',{id,enabled:true},404);
      await host('analytics',{id,enabled:'yes'},400);
      assert.deepEqual(await host('analytics',{id,enabled:true}),{enabled:1,total:0});
      await guest(base,undefined,404);
      await guest(base,reply,404);
      await guest('guest/'+a.id+'/'+person.token,undefined,404);
      assert.equal((await guest(personal)).guestInfo.closed,true);
      await guest(personal,reply,409);
      await change('settings',settings);
      const before=(await list()).rules.updated;
      await guest(personal,{...reply,photo:image},400);
      await guest(personal,{...reply,photo:image,photoRights:true,plusOne:true});
      await guest(personal,reply,409);
      await host('guests',{id,action:'correct',updated:before,guest:person.id,response:'no'},409);
      const privateRow=(await list()).replies.find(row=>row.id===person.id);
      assert.equal(privateRow.name,person.name);
      assert.equal(privateRow.plusOne,1);
      const page=await guest(personal);
      assert.equal(page.views,undefined);
      assert.deepEqual(await views(),{enabled:1,total:2});
      await host('analytics',{id,enabled:false});
      await guest(personal);
      assert.deepEqual(await views(),{enabled:0,total:2});
      assert.deepEqual(page.guestInfo.gallery,[]);
      for (const secret of [person.name,person.token,other.name,other.token,reply.answer]) assert.ok(!JSON.stringify(page).includes(secret));
      await change('approve',{guest:person.id},400);
      await change('approve',{guest:person.id,permission:true});
      assert.deepEqual((await guest(personal)).guestInfo.gallery,[image]);
      await change('reject',{guest:person.id});
      assert.deepEqual((await guest(personal)).guestInfo.gallery,[]);
      await change('correct',{guest:person.id,response:'no'});
      const corrected=(await list()).replies.find(row=>row.id===person.id);
      assert.equal(corrected.attending+corrected.plusOne,0);
      await change('reset',{guest:person.id});
      await change('rotate',{guest:person.id});
      await guest(personal,undefined,404);
      await change('remove',{guest:other.id});
      await guest(base+'/'+other.token,undefined,404);
      await change('settings',{...settings,restricted:false});
      await guest(base);
    });
    for (const row of [a,saved]) await host('events',{id:row.id,updated:row.updated,remove:true});
  });
  for (const [template,scene] of [['petals-on-pichola','swans'],['lemon-tide','coast'],['eight-stars-at-dusk','jali']]) {
    const illustration = {...card,template,scene,theme:scene,music:true};
    const {id} = await host('events',{card:illustration,...consent});
    const guestCard = await guest('guest/'+id);
    assert.equal(guestCard.scene,scene);
    assert.equal(guestCard.theme,scene);
    assert.equal(guestCard.template,template);
  }
  const niqah = {...card,template:'niqah',scene:'lanterns',occasion:'Nikah',music:true};
  const event = await host('events',{card:niqah,...consent});
  const published = await guest('guest/'+event.id);
  assert.equal(published.scene,'lanterns');
  assert.equal(published.template,'niqah');
  assert.equal(published.music,true);
  const riviera = {...card,template:'pastel-riviera',scene:'riviera',theme:'riviera'};
  const seaside = await host('events',{card:riviera,...consent});
  const preview = await guest('guest/'+seaside.id);
  assert.equal(preview.scene,'riviera');
  assert.equal(preview.theme,'riviera');
  assert.equal(preview.template,'pastel-riviera');
  await t.test('scheduled snapshots, retry, cancellation, moderation and rollback keep one guest address',async()=>{
    const first=await host('events',{card});
    const {id}=first;
    const path='guest/'+id;
    const review=()=>host('publication',{id,action:'review'});
    const planned={...first,...consent,action:'schedule',due:Date.now()+3600000,zone:'Asia/Kolkata'};
    await host('publication',{...planned,rightsConfirmed:false},400);
    await host('publication',{...planned,due:Date.now()-1},400);
    await host('publication',{...planned,zone:'bad/zone'},400);
    await artist('publication',planned,404);
    await guest('publication',planned,401);
    const scheduled=await host('publication',planned);
    await guest(path,undefined,404);
    await host('publication',planned,409);
    const edit=await host('events/draft',{id,updated:scheduled.updated,card:{...card,venue:'Working copy'}});
    await host('events',{...edit,card,...consent},422);
    const later=await host('publication',{...planned,updated:edit.updated,action:'reschedule',due:planned.due+60000});
    assert.equal((await review()).schedule.card.venue,'Garden');
    const due=()=>db.run('UPDATE publication_queue SET due=? WHERE event=?',Date.now()-10,id);
    await due();
    const copies=await Promise.all([guest(path),guest(path)]);
    assert.ok(copies.every(row=>row.venue==='Garden'));
    const live=await review();
    assert.equal(live.history.length,1);
    assert.equal(live.draft.venue,'Working copy');
    assert.equal(live.schedule,null);
    assert.ok(live.updated>later.updated);
    await guest(path,{name:'Guest',attending:true,note:''});
    const run=async(action,extra={})=>host('publication',{...planned,action,updated:(await review()).updated,...extra});
    await run('schedule');
    await run('cancel');
    assert.equal((await review()).schedule,null);
    await run('schedule');
    await db.run("UPDATE publication_queue SET digest='invalid' WHERE event=?",id);
    await due();
    assert.equal((await guest(path)).venue,'Garden');
    assert.equal((await review()).schedule.failed,true);
    assert.equal((await host('notifications')).filter(n=>n.target===id && n.kind==='failed').length,1);
    await run('schedule');
    await run('early');
    assert.equal((await guest(path)).venue,'Working copy');
    const revision=live.history[0].revision;
    await artist('publication',{id,action:'review',revision},404);
    await run('rollback',{revision});
    assert.equal((await guest(path)).venue,'Garden');
    assert.equal((await review()).draft.venue,'Working copy');
    assert.equal((await review()).history.length,3);
    assert.equal((await host('events')).find(row=>row.id===id).replies.length,1);
    await run('discard');
    assert.equal((await review()).draft.venue,'Garden');
    await host('events',{id,updated:(await review()).updated,card:{...card,names:'Different event'},...consent},422);
    await run('schedule');
    const stop=startPublicationClock(30);
    try {
      await db.run('UPDATE publication_queue SET due=? WHERE event=?',Date.now()+70,id);
      for(let i=0;i<40;i++) {
        if (!await db.get('SELECT event FROM publication_queue WHERE event=?',id)) break;
        await new Promise(resolve=>setTimeout(resolve,30));
      }
      assert.equal((await db.get('SELECT COUNT(*) AS count FROM releases WHERE event=?',id)).count,4);
    } finally { stop(); }
    await run('schedule');
    await artist('moderation',{id,blocked:true,reason:'Review'});
    assert.equal((await review()).schedule,null);
    await guest(path,undefined,404);
    await host('publication',{...planned,updated:(await review()).updated},403);
    await host('events',{id,updated:(await review()).updated,remove:true});
  });

  await t.test('retry state survives ticks without blocking other releases or duplicating notices',async()=>{
    const {activateDue}=await import('./publishing.mjs');
    const {withSimulatorStore}=await import('./site-store.mjs');
    const first=await host('events',{card:{...card,venue:'Delayed'}});
    const second=await host('events',{card:{...card,venue:'On time'}});
    const plan={...consent,action:'schedule',due:Date.now()+3600000,zone:'UTC'};
    for (const entry of [first,second]) await host('publication',{...entry,...plan});
    await db.run('UPDATE publication_queue SET due=1 WHERE event=?',first.id);
    await db.run('UPDATE publication_queue SET due=2 WHERE event=?',second.id);
    const transient=value=>{if (value.venue==='Delayed') throw Error('Temporary failure');};
    await withSimulatorStore(db,()=>activateDue(transient));
    const review=()=>host('publication',{id:first.id,action:'review'});
    const state=await review();
    assert.equal(state.schedule.attempts,1);
    assert.ok(state.schedule.retryAt>Date.now());
    assert.equal(state.published,false);
    assert.equal((await guest('guest/'+second.id)).venue,'On time');
    assert.ok((await artist('admin/operations')).attention.some(item=>item.id===first.id && item.retry_at));
    const retry=()=>db.run('UPDATE publication_retries SET retry_at=0 WHERE event=?',first.id);
    await retry();
    await withSimulatorStore(db,()=>activateDue(transient));
    assert.equal((await review()).schedule.attempts,2);
    await retry();
    await Promise.all([guest('guest/'+first.id),guest('guest/'+first.id)]);
    assert.equal((await review()).history.length,1);
    assert.equal(!!await db.get('SELECT * FROM publication_retries WHERE event=?',first.id),false);
    const notices=async()=> (await host('notifications')).filter(n=>n.target===first.id);
    assert.deepEqual((await notices()).map(n=>n.kind).sort(),['delayed','published','scheduled']);
    const ids=(await notices()).map(n=>n.id);
    await guest('notifications',undefined,401);
    await host('notifications',{ids:[]},400);
    assert.ok(!(await artist('notifications',{ids})).some(n=>ids.includes(n.id)));
    assert.ok((await notices()).every(n=>!n.seen));
    await host('notifications',{ids});
    assert.ok((await notices()).every(n=>n.seen));
    const owner=(await host('me')).id;
    await db.run("INSERT INTO sessions VALUES('cleanup-test',?,1)",owner);
    const stop=startPublicationClock(30);
    try {
      for(let i=0;i<30 && await db.get("SELECT token FROM sessions WHERE token='cleanup-test'");i++)
        await new Promise(resolve=>setTimeout(resolve,20));
      assert.ok(!await db.get("SELECT token FROM sessions WHERE token='cleanup-test'"));
      assert.equal((await host('me')).id,owner);
    } finally { stop(); }
    for (const {id} of [first,second]) {
      const {updated}=await host('publication',{id,action:'review'});
      await host('events',{id,updated,remove:true});
    }
    assert.ok((await notices()).every(n=>!n.event));
  });

  await t.test('owner-authorized corrections require two administrators and fresh publication',async()=>{
    const original=await host('events',{card,...consent});
    const {id}=original;
    const review=()=>host('publication',{id,action:'review'});
    const edit=async names=>host('events/draft',{id,updated:(await review()).updated,card:{...card,names}});
    const ask=async()=>host('publication',{id,updated:(await review()).updated,action:'requestCorrection',reason:'Spelling',permission:true});
    await edit('First correction');
    const first=await ask();
    await host('publication',{id,action:'withdraw',updated:(await review()).updated});
    await artist('admin/decision',{id:first.id,decision:'endorse',reason:'Checked'},409);
    const second=await ask();
    await artist('admin/decision',{id:second.id,decision:'reject',reason:'Please verify'});
    const third=await ask();
    const endorse={id:third.id,decision:'endorse',reason:'Verified'};
    await artist('admin/decision',{...endorse,decision:'approve'},409);
    await artist('admin/decision',endorse);
    await artist('admin/decision',{...endorse,decision:'approve'},403);
    await edit('Final correction');
    await partner('admin/decision',{...endorse,decision:'approve'},409);
    const current=await ask();
    await artist('admin/decision',{...endorse,id:current.id});
    const [job]=(await partner('admin/operations')).queue.filter(row=>row.event===id);
    assert.deepEqual(job.changes,[{field:'names',before:card.names,after:'Final correction'}]);
    await partner('admin/decision',{...endorse,id:current.id,decision:'approve'});
    assert.equal((await review()).review.status,'approved');
    assert.equal((await guest('guest/'+id)).names,card.names);
    const approved={id,updated:(await review()).updated,action:'publish'};
    await host('publication',approved,400);
    await host('events',{...approved,...consent,card:{...card,names:'Not reviewed'}},422);
    await host('publication',{...approved,...consent});
    assert.equal((await guest('guest/'+id)).names,'Final correction');
    await host('events',{id,updated:(await review()).updated,remove:true});
  });

  await t.test('test pricing preserves reviewed totals across retries and rate changes',async t=>{
    t.after(()=>{delete process.env.STUDIO_TEST_RATES;});
    const buyer=client(), fields={...login,email:'quote@example.test'};
    const {id:account}=await buyer('register',await verified(buyer,'register',fields));
    const path='checkout/simulate';
    const data={account,template:'marigold-veranda',version:1,attempt:randomUUID(),
      terms:'review-1',accepted:true,refund:true,months:2,lifetime:false,outcome:'success'};
    assert.deepEqual(await buyer('checkout/rates'),{rates:null});
    process.env.STUDIO_TEST_RATES='10001,20002,333,4444';
    assert.deepEqual((await buyer('checkout/rates')).rates,{Standard:10001,Premium:20002,monthly:333,lifetime:4444});
    await buyer(path,data,409);
    await buyer(path,{...data,reviewedQuote:'{}'},409);
    await buyer(path,{...data,months:Number.MAX_SAFE_INTEGER},422);
    const quote={currency:'INR',base:10001,hosting:666,total:10667};
    const reviewed={...data,reviewedQuote:JSON.stringify(quote)};
    const receipt=await buyer(path,reviewed);
    process.env.STUDIO_TEST_RATES='11111,20002,333,4444';
    assert.deepEqual(await buyer(path,reviewed),receipt);
    const matched=(await artist('admin/transactions')).filter(row=>row.reference===receipt.orderId);
    assert.equal(matched.length,1);
    assert.equal(matched[0].amount,10667);
    await t.test('simulated invoices are private, stable and based on original prices',async()=>{
      const path='order-document', data={orderId:receipt.orderId,kind:'invoice'};
      await guest(path,data,401);
      await host(path,data,404);
      await buyer(path,{...data,total:0},400);
      await buyer(path,{...data,kind:'credit'},409);
      const invoice=await buyer(path,data);
      assert.equal(invoice.filename,'SIM-INV-'+receipt.orderId+'.html');
      assert.match(invoice.html,/₹106\.67/);
      assert.match(invoice.html,/2 extra hosting months/);
      assert.match(invoice.html,/Simulation only/);
      assert.doesNotMatch(invoice.html,/@example|<script|https?:|costs|private-auth/);
      assert.deepEqual(await artist(path,data),invoice);
      assert.ok(await db.get("SELECT id FROM studio_audit WHERE actor=? AND target=? AND action='simulation document'",admin.id,receipt.orderId));
    });
    await buyer(path,{...reviewed,attempt:randomUUID()},409);
    const [order]=await buyer('orders');
    assert.deepEqual(order.selection.quote,quote);
    assert.equal(order.selection.total,10667);
    const premium={...data,attempt:randomUUID(),template:'moonlit-regatta',lifetime:true,months:0,
      reviewedQuote:JSON.stringify({currency:'INR',base:20002,hosting:4444,total:24446})};
    await buyer(path,premium);
    assert.equal((await buyer('orders')).length,2);
    process.env.STUDIO_TEST_RATES='1,2,0,-1';
    await buyer('checkout/rates',undefined,503);
    await buyer(path,{...premium,attempt:randomUUID()},503);
    assert.equal((await buyer('events')).length,2);
  });

  await t.test('simulated checkout binds a single private workspace to the verified owner',async()=>{
    const path='checkout/simulate';
    const selection={account:(await host('me')).id,template:'marigold-veranda',version:1,
      attempt:randomUUID(),terms:'review-1',accepted:true,refund:true,months:2,lifetime:false,outcome:'success'};
    const before=(await host('events')).length;
    await guest(path,selection,401);
    await guest('orders',undefined,401);
    await guest('referrals',undefined,401);
    const source=client(), fields={...login,email:'referrer@example.test'};
    await source('register',await verified(source,'register',fields));
    const {code}=await source('referrals',{action:'create'});
    assert.equal((await source('referrals',{action:'create'})).code,code);
    const apply={action:'apply',code:code.toLowerCase(),confirmed:true};
    await source('referrals',apply,400);
    await host('referrals',{...apply,confirmed:false},400);
    await host('referrals',{...apply,code:'invalid'},400);
    await host('referrals',apply);
    await host('referrals',apply,409);
    assert.equal((await source('referrals')).history[0].direction,'shared');
    assert.equal((await host('referrals')).history[0].direction,'received');
    await artist(path,selection,409);
    for (const invalid of [{terms:'old'},{accepted:false},{refund:'true'},{total:0},{tier:'Premium'},{outcome:'paid'}])
      await host(path,{...selection,...invalid},400);
    for (const invalid of [{template:'royal-wedding'},{version:2},{months:-1},{months:0.5},{months:0,lifetime:true},
      {template:'moonlit-regatta',lifetime:true}]) await host(path,{...selection,...invalid},422);
    for (const outcome of ['cancelled','declined']) {
      const attempt=randomUUID();
      assert.deepEqual(await host(path,{...selection,outcome,attempt}),{outcome,orderId:null,eventId:null});
      await host(path,{...selection,attempt},409);
    }
    assert.deepEqual(await host('orders'),[]);
    assert.equal((await source('referrals')).history[0].confirmed,null);
    assert.equal((await host('events')).length,before);
    const [one,replay]=await Promise.all([host(path,selection),host(path,selection)]);
    assert.deepEqual(one,replay);
    await host(path,{...selection,months:3},409);
    const two=await host(path,{...selection,attempt:randomUUID()});
    const history=(await source('referrals')).history;
    assert.equal(history.length,1);
    assert.ok(history[0].confirmed);
    assert.equal(history[0].confirmed,(await host('referrals')).history[0].confirmed);
    assert.deepEqual(Object.keys(history[0]).sort(),['confirmed','created','direction']);
    assert.equal((await source('notifications')).filter(n=>n.kind==='referralConfirmed').length,1);
    assert.equal((await artist('admin/operations')).stats.confirmed_referrals,1);
    const premium=await host(path,{...selection,template:'moonlit-regatta',attempt:randomUUID(),months:0,lifetime:true});
    assert.notEqual(one.orderId,two.orderId);
    assert.notEqual(one.eventId,two.eventId);
    const rows=await host('events');
    assert.equal(rows.length,before+3);
    const draft=rows.find(row=>row.id===one.eventId);
    assert.equal(draft.published,0);
    await guest('guest/'+draft.id,undefined,404);
    await artist('events/draft',{id:draft.id,updated:draft.updated,card:draft.card},404);
    assert.deepEqual(await artist('orders'),[]);
    const orders=await host('orders');
    assert.equal(orders.length,3);
    const first=orders.find(row=>row.orderId===one.orderId);
    assert.equal(first.eventId,draft.id);
    assert.equal(first.selection.months,2);
    assert.equal(first.selection.total,null);
    await host('order-document',{orderId:one.orderId,kind:'invoice'},409);
    assert.equal(first.selection.terms.version,'review-1');
    assert.equal(orders.find(row=>row.orderId===premium.orderId).selection.lifetime,true);
    const extension={orderId:one.orderId,kind:'extend',revision:0,months:3,confirmed:true};
    const find=async ref=>(await host('orders')).find(order=>order.orderId===ref.orderId);
    await guest('orders',extension,401);
    await artist('orders',extension,404);
    await host('orders',{...extension,confirmed:false},400);
    await host('orders',{...extension,months:1.5},400);
    await host('orders',{...extension,tier:'Premium'},400);
    await host('orders',{...extension,kind:'lifetime',months:0},422);
    await host('orders',{...extension,orderId:premium.orderId},409);
    await host('orders',extension);
    await host('orders',extension,409);
    await host('orders',{...extension,revision:1,months:4});
    assert.deepEqual((await find(one)).hosting,{months:9,lifetime:false});
    assert.equal((await find(one)).selection.months,2);
    const summary=await artist('admin/lookup',{reference:one.orderId});
    assert.equal(summary.id,one.eventId);
    assert.equal(summary.months,9);
    assert.equal(summary.related.length,3);
    assert.doesNotMatch(JSON.stringify(summary),/example.test|names|photo|card|replies/);
    assert.equal((await find(two)).hosting.months,2);
    const upgrade={...extension,kind:'premium',revision:2,months:0,message:'Please check compatibility.'};
    const request=await host('orders',upgrade);
    await host('orders',{...upgrade,revision:3},409);
    await host('inbox',{id:request.ticket,message:'Keep this design.'});
    await artist('inbox',{id:request.ticket,message:'Under review',status:'For review'});
    assert.equal((await find(one)).activity[2].status,'For review');
    assert.equal((await find(one)).selection.tier,'Standard');
    const support=await host('orders',{...upgrade,kind:'support',orderId:two.orderId,revision:0});
    assert.ok((await host('inbox')).find(row=>row.id===support.ticket).subject.includes(two.orderId));
    const ordinary=await host(path,{...selection,template:'moonlit-regatta',attempt:randomUUID()});
    await host('orders',{...upgrade,orderId:ordinary.orderId,revision:0},422);
    await host('orders',{...extension,orderId:ordinary.orderId,kind:'lifetime',months:0});
    assert.equal((await find(ordinary)).hosting.lifetime,true);
    await host('orders',{...extension,orderId:ordinary.orderId,revision:1},409);
    const exclusive=await host('orders',{...upgrade,orderId:ordinary.orderId,kind:'exclusive',revision:1});
    const proposal={id:exclusive.ticket,action:'quote',confirmed:true,revision:0,note:'New scope'};
    await artist('exclusive',proposal);
    await host('exclusive',{...proposal,action:'deposit',revision:1});
    assert.equal((await find(ordinary)).selection.tier,'Premium');
    assert.equal((await host('inbox')).find(row=>row.id===exclusive.ticket).commission.paid,50);
    assert.deepEqual((await host('events')).find(row=>row.id===draft.id),draft);
    await host('events',{id:draft.id,updated:draft.updated,remove:true});
    await host('orders',{...extension,revision:3},409);
    assert.equal((await find(one)).activity.length,3);
    assert.deepEqual(await host(path,selection),one);
    assert.equal((await host('events')).length,before+3);
    assert.equal((await host('orders')).length,4);
  });
  await host('logout',{});
  assert.equal(await host('me'),null);
  await host('login',await verified(host,'login',login));
  assert.equal((await host('me')).name,login.name);
  await guest('login',await verified(guest,'login',login));
  const sessions=await host('sessions');
  assert.equal(sessions.length,2);
  assert.equal(sessions.filter(s=>s.current).length,1);
  assert.ok(sessions.every(s=>!('token' in s)));
  assert.equal((await host('sessions',{})).length,1);
  assert.equal(await guest('me'),null);
  assert.equal((await artist('me')).admin,1);
  const reset=await verified(guest,'recover',{...login,password:'a new test password'});
  await guest('recover',{...reset,code:'wrong'},400);
  await guest('recover',reset);
  await guest('recover',reset,400);
  assert.equal(await host('me'),null);
  assert.equal(await guest('me'),null);
  await host('login',await verified(host,'login',login),401);
  await host('login',await verified(host,'login',{...login,password:reset.password}));
  await host('code',{email:login.email,purpose:'login'},429);
  assert.equal((await host('me')).name,login.name);
  const limited={...login,email:'limited@example.test'};
  const trial=await verified(guest,'register',limited);
  await guest('code',{email:limited.email,purpose:'register'},429);
  for(let i=0;i<5;i++) await guest('register',{...trial,code:'bad'},400);
  await guest('register',trial,400);
  await guest('sessions',{},401);
  await t.test('transaction history restricts access and separates attempts from orders',async()=>{
    const path='admin/transactions';
    await guest(path,undefined,401);
    await host(path,undefined,403);
    const rows=await partner(path);
    for (const kind of ['declined','cancelled']) {
      assert.ok(rows.some(row=>row.kind===kind && row.amount===null));
    }
    assert.ok(rows.some(row=>row.kind==='success' && row.amount===null));
    assert.ok(rows.every((row,i)=>!i || rows[i-1].created>=row.created));
    for (const row of rows) {
      assert.deepEqual(Object.keys(row).sort(),['amount','created','kind','percent','reference','tier']);
    }
  });
  const owner = (await host('me')).id;
  await t.test('two admins control simulated rates while costs stay private',async t=>{
    const path='admin/pricing', reason='Local review';
    const rates={Standard:10001,Premium:20002,monthly:333,lifetime:4444};
    const costs={Standard:9999,Premium:22222,monthly:0,lifetime:234};
    const proposal={revision:0,action:'propose',rates,costs,reason};
    await guest(path,undefined,401);
    await host(path,undefined,403);
    await host(path,proposal,403);
    await artist(path,{...proposal,reason:''},400);
    await artist(path,{...proposal,rates:{...rates,monthly:0}},400);
    await artist(path,{...proposal,costs:{...costs,Standard:-1}},400);
    await artist(path,proposal);
    await partner(path,proposal,409);
    assert.equal((await artist(path)).canReview,false);
    assert.deepEqual((await partner(path)).pending.plan,{rates,costs});
    assert.deepEqual(await guest('checkout/rates'),{rates:null});
    const decision={revision:1,action:'approve',reason};
    await artist(path,decision,403);
    await partner(path,decision);
    await partner(path,decision,409);
    assert.deepEqual(await guest('checkout/rates'),{rates});
    assert.deepEqual((await artist(path)).current,{rates,costs});
    const selection={account:owner,template:'marigold-veranda',version:1,attempt:randomUUID(),
      terms:'review-1',accepted:true,refund:true,months:0,lifetime:false,outcome:'success'};
    await host('checkout/simulate',selection,409);
    const quote={currency:'INR',base:10001,hosting:0,total:10001};
    const receipt=await host('checkout/simulate',{...selection,reviewedQuote:JSON.stringify(quote)});
    const original=await host('order-document',{orderId:receipt.orderId,kind:'invoice'});
    await partner(path,{action:'reset',revision:2,reason});
    await artist(path,{action:'reject',revision:3,reason});
    assert.deepEqual(await guest('checkout/rates'),{rates});
    await partner(path,{action:'reset',revision:4,reason});
    await artist(path,{...decision,revision:5});
    assert.deepEqual(await guest('checkout/rates'),{rates:null});
    const saved=(await host('orders')).find(row=>row.orderId===receipt.orderId);
    assert.deepEqual(saved.selection.quote,quote);
    await guest('admin/financials',undefined,401);
    await host('admin/financials',undefined,403);
    const [report]=await artist('admin/financials');
    assert.equal(report.rows[0].covered,1);
    assert.equal(report.rows[0].cost,'9999');
    assert.equal(report.rows[0].profit,'2');
    assert.ok(report.rows[0].priced>report.rows[0].covered);
    assert.ok(!JSON.stringify(report).includes(receipt.orderId));
    assert.ok(!JSON.stringify(saved).includes('costs'));
    assert.equal((await db.all("SELECT * FROM studio_audit WHERE action='test pricing'")).length,6);
    await t.test('catalogue refunds require the owner and independent administrators',async()=>{
      const orderId=receipt.orderId, path='admin/refunds';
      const ask={orderId,action:'request',reason:'Duplicate order',confirmed:true,revision:0};
      await guest('refunds',ask,401);
      await host(path,undefined,403);
      await artist('refunds',ask,404);
      await host('refunds',{...ask,amount:1},400);
      await host('refunds',{...ask,reason:'Changed mind'},400);
      await host('refunds',ask);
      await host('refunds',ask,409);
      const decide={...ask,reason:'Internal review',revision:1,action:'refund'};
      await host(path,decide,403);
      await artist(path,decide,409);
      await artist(path,{...decide,action:'reject'});
      await host('refunds',{...ask,revision:2,reason:'Service issue'});
      await partner(path,{...decide,action:'endorse',revision:3});
      await host('order-document',{orderId,kind:'credit'},409);
      const current={...decide,revision:4};
      await partner(path,current,403);
      const row=(await artist(path)).find(item=>item.orderId===orderId);
      assert.equal(row.issue,'Service issue');
      assert.equal(row.amount,10001);
      assert.equal(row.canReview,true);
      await artist(path,current);
      await artist(path,current,409);
      await host('refunds',{...ask,revision:5},409);
      assert.ok(!(await artist(path)).some(item=>item.orderId===orderId));
      const order=(await host('orders')).find(item=>item.orderId===orderId);
      assert.deepEqual(order.refund,{action:'refund',revision:5});
      assert.deepEqual(order.selection.quote,quote);
      const entries=(await partner('admin/transactions')).filter(item=>item.reference===orderId);
      assert.deepEqual(await host('order-document',{orderId,kind:'invoice'}),original);
      const credit=await host('order-document',{orderId,kind:'credit'});
      assert.equal(credit.filename,'SIM-CR-'+orderId+'.html');
      assert.ok(credit.html.includes('SIM-INV-'+orderId));
      assert.match(credit.html,/−₹100\.01/);
      assert.doesNotMatch(credit.html,/Internal review|Service issue|99\.99/);
      assert.deepEqual(await partner('order-document',{orderId,kind:'credit'}),credit);
      assert.deepEqual(entries.map(item=>item.kind).sort(),['refund','success']);
      assert.ok(entries.every(item=>item.amount===10001));
      assert.ok((await host('notifications')).some(item=>item.kind==='refund' && item.target===orderId));
      assert.equal((await db.all("SELECT * FROM studio_audit WHERE target=? AND action='catalogue refund'",orderId)).length,5);
      const [after]=await partner('admin/financials');
      assert.equal(after.rows[0].profit,'-9999');
      assert.equal(after.rows[0].refunds,'10001');
    });
  });
  const savedSession = await db.get('SELECT token FROM sessions WHERE owner=?',owner);
  assert.ok(!savedSession.token.includes(host.token()));
  await db.run('DELETE FROM sessions WHERE owner=?',owner);
  await db.run('INSERT INTO sessions VALUES(?,?,?)',savedSession.token,owner,Date.now()-1);
  assert.equal(await host('me'),null);
  await host('events',undefined,401);
  await db.run('INSERT INTO sessions VALUES(?,?,?)',host.token(),owner,Date.now()+60000);
  assert.equal(await host('me'),null);
  await t.test('isolated account listener verifies mail, limits traffic and revokes secure sessions',async t=>{
    const {accountServer}=await import('./account-server.mjs');
    const {websiteDraft,currentMaster}=await import('../src/app/core/template-engine.ts');
    const card=websiteDraft(currentMaster('marigold-veranda'));
    const {rowLock}=await import('./store.mjs');
    const origin='https://studio.example.test';
    let message;
    let accountDb=db,siteDb=db,writer=db;
    if (rowLock) {
      const {openPool}=await import('./postgres/store.mts');
      accountDb=await openPool({host:'127.0.0.1',port:Number(process.env.STUDIO_PG_PORT),database:'studio_dev',
        user:'studio_accounts',password:process.env.STUDIO_TEST_ACCOUNT_PASSWORD});
      t.after(()=>accountDb.close());
      siteDb=await openPool({host:'127.0.0.1',port:Number(process.env.STUDIO_PG_PORT),database:'studio_dev',
        user:'studio_site',password:process.env.STUDIO_TEST_SITE_PASSWORD});
      t.after(()=>siteDb.close());
      writer=await openPool({host:'127.0.0.1',port:Number(process.env.STUDIO_PG_PORT),database:'studio_dev',
        user:'studio_fulfillment',password:process.env.STUDIO_TEST_FULFILLMENT_PASSWORD});
      t.after(()=>writer.close());
      for (const role of [accountDb,siteDb,db]) {
        await assert.rejects(role.get('SELECT * FROM purchase_receipts'),{code:'42501'});
        await assert.rejects(role.get('SELECT * FROM purchase_reservations'),{code:'42501'});
      }
      for (const sql of ['SELECT hash FROM users','SELECT token FROM sessions','DELETE FROM purchase_receipts WHERE false',
        'UPDATE events SET card=card WHERE false','DELETE FROM hosting_orders WHERE false']) {
        await assert.rejects(writer.run(sql),{code:'42501'});
      }
      for (const query of ['SELECT hash FROM users','SELECT token FROM sessions',
        'SELECT * FROM account_private.factor_steps','SELECT * FROM account_private.buckets',
        'UPDATE users SET admin=1 WHERE false','DELETE FROM simulated_checkouts WHERE false','SELECT * FROM simulated_checkouts',
        'UPDATE hosting_orders SET owner=owner WHERE false','DELETE FROM hosting_changes WHERE false',
        'DELETE FROM studio_audit WHERE false','SELECT * FROM change_history']) {
        await assert.rejects(siteDb.run(query),{code:'42501'});
      }
      await assert.rejects(accountDb.get('SELECT card FROM events LIMIT 1'),{code:'42501'});
      await assert.rejects(accountDb.run('UPDATE users SET admin=1 WHERE false'),{code:'42501'});
      await assert.rejects(db.run('DELETE FROM change_history WHERE false'),{code:'42501'});
      await assert.rejects(db.get('SELECT * FROM account_private.buckets'),{code:'42501'});
    } else {
      const {installHostingFixture}=await import('../tools/hosting-fixture.mjs');
      await installHostingFixture(db);
      await db.run("ATTACH DATABASE ':memory:' AS account_private");
      await db.run('CREATE TABLE account_private.factor_steps(owner text PRIMARY KEY,last_step integer)');
      await db.run('CREATE TABLE account_private.buckets(id text PRIMARY KEY,kind text,state text,expires integer)');
    }
    const options={store:accountDb,origin,rowLock,stateKey:'ef'.repeat(32),deliver:item=>{message=item;}};
    const services=[accountServer(options),accountServer(options)];
    const {adminFactors}=await import('./authenticator.mjs');
    const seed=Buffer.alloc(20,37);
    const {siteServer}=await import('./site-server.mjs');
    const staffKeys=[[admin.id,seed]];
    const integrated=()=>rowLock
      ? siteServer({...options,accounts:accountDb,site:siteDb,roster:staffKeys})
      : accountServer({...options,application:siteRoutes(siteDb),administrators:adminFactors(staffKeys)});
    const customer=integrated(),replica=integrated();
    for (const service of [...services,customer,replica]) {
      await new Promise(resolve=>service.listen(0,'127.0.0.1',resolve));
      t.after(()=>new Promise(resolve=>service.close(resolve)));
    }
    let worker=0;
    const {request}=await import('node:http');
    let cookie='';
    async function call(path,data,status=200,extra={},listener=services[worker++%2]) {
      const response=await new Promise((resolve,reject)=>{
        const req=request({host:'127.0.0.1',port:listener.address().port,path:'/api/'+path,
          method:data?'POST':'GET',headers:{host:'studio.example.test',origin,'x-real-ip':'192.0.2.1',
            'content-type':'application/json',cookie,...extra}},resolve);
        req.on('error',reject);
        req.end(JSON.stringify(data));
      });
      let text='';
      for await (const chunk of response) text+=chunk;
      assert.equal(response.statusCode,status,path);
      assert.equal(response.headers['cache-control'],'no-store');
      const header=response.headers['set-cookie']?.[0];
      if (header) {
        assert.match(header,/^__Host-studio-account=.*HttpOnly; SameSite=Lax; Path=\/; Secure;/);
        cookie=header.split(';')[0];
      }
      return JSON.parse(text);
    }
    const email='isolated@example.test';
    await call('checkout/simulate',{},404);
    await call('code',{email,purpose:'register'},403,{origin:'https://other.example.test'});
    assert.equal(message,undefined);
    const code=async (purpose,address=email)=>{
      const challenge=await call('code',{email:address,purpose});
      assert.deepEqual(challenge,{challenge:message.id});
      return {...challenge,code:message.code,email:address,password:'fictional password'};
    };
    await call('register',{...await code('register'),name:'Example'});
    assert.equal((await call('me')).email,email);
    const site=(path,data,status,headers)=>call(path,data,status,headers,customer);
    await call('events',undefined,404);
    await site('health/ready');
    const query=siteDb.get;
    try {
      siteDb.get=async sql=>{
        if (sql.includes('event_check')) throw Error('Application unavailable');
        return query(sql);
      };
      assert.deepEqual(await site('health/ready',undefined,503),{status:'unavailable'});
      assert.deepEqual(await site('health/live'),{status:'live'});
    } finally {siteDb.get=query;}
    await site('health/ready');
    await site('admin/operations',undefined,403);
    await site('orders',{},404);
    assert.deepEqual(await site('orders'),[]);
    await site('admin/pricing',{},404);
    await site('admin/../events',undefined,404);
    await site('events?preview=1',undefined,404);
    await site('events',undefined,403,{host:'wrong.example.test'});
    await site('checkout/simulate',{},404);
    assert.deepEqual(await site('checkout/rates'),{available:false,rates:null});
    await site('events',{card},403,{origin:'https://other.example.test'});
    const saved=await site('events',{card});
    const publicPath='guest/'+saved.id;
    await site(publicPath,undefined,404,{cookie:''});
    const {recordHostingOrder,recordHostingChange}=await import('./hosting-orders.mjs');
    const ownerId=(await site('me')).id;
    const createdAt=Date.now();
    const purchase={orderId:randomUUID(),eventId:saved.id,owner:ownerId,created:createdAt,
      template:card.template,templateVersion:1,tier:'Standard',months:2,lifetime:false,
      prepareUntil:createdAt+86400000,editDays:7,reminderDays:3};
    await site('events',{...saved,card,...consent,paid:true,orderId:purchase.orderId},409);
    await site('events',{card,...consent},409);
    await site('publication',{...saved,action:'publish',...consent},409);
    await assert.rejects(recordHostingOrder(writer,{...purchase,owner:admin.id}),{status:409});
    await assert.rejects(recordHostingOrder(writer,{...purchase,template:'birthday'}),{status:409});
    const {preparePurchase,reservePurchase,fulfillCapture,reconcileCaptures,pricePurchase}=await import('./fulfillment.mjs');
    const policy={currency:'INR',version:'fictional-price-v1',termsVersion:'fictional-terms-v1',
      effectiveFrom:createdAt-1000,validUntil:createdAt+3600000,
      Standard:{monthlyPaise:4321,basePaise:12345,includedMonths:2,prepareDays:1,editDays:7,reminderDays:3}};
    const reserve=offer=>reservePurchase(writer,offer,policy);
    const context={owner:ownerId,eventId:saved.id,created:createdAt,expires:createdAt+60000};
    const accepted={template:card.template,templateVersion:1,policyVersion:policy.version,
      termsVersion:policy.termsVersion,at:createdAt,extraMonths:0,lifetime:false,totalPaise:12345,currency:'INR'};
    const prepared=await preparePurchase(writer,policy,context,accepted);
    purchase.orderId=prepared.orderId;
    const quote={...prepared,payment:randomUUID()};
    await t.test('checkout derives the offer from the owned hosted draft and accepted version',async()=>{
      assert.ok(Object.isFrozen(prepared));
      assert.equal(prepared.owner,ownerId);
      assert.equal(prepared.months,2);
      assert.equal(prepared.tier,'Standard');
      for (const patch of [{policyVersion:'old'},{termsVersion:'old'},{extraMonths:-1},{totalPaise:1},
        {template:'moonlit-regatta'},{templateVersion:2},{currency:'USD'},{lifetime:true},{at:createdAt+1}])
        await assert.rejects(preparePurchase(writer,policy,context,{...accepted,...patch}),{status:409});
      await assert.rejects(preparePurchase(writer,policy,{...context,owner:admin.id},accepted),{status:409});
      const added=await preparePurchase(writer,policy,context,{...accepted,extraMonths:1,totalPaise:16666,
        owner:admin.id,tier:'Premium',months:900,editDays:999,orderId:'ignored'});
      assert.equal(added.months,3);
      assert.equal(added.editDays,7);
      assert.equal(added.owner,ownerId);
      assert.equal(added.tier,'Standard');
      assert.notEqual(added.orderId,'ignored');
      assert.deepEqual(await site('orders'),[]);
      await assert.rejects(reserve({...quote,policyVersion:'previous'}),{status:409});
      await assert.rejects(reserve({...quote,template:'royal-wedding'}),{status:409});
    });
    const capture={attempt:quote.attempt,payment:quote.payment,amount:quote.amount,owner:ownerId,
      currency:'INR',state:'captured',captured:quote.created};
    await t.test('fulfillment matches the original reservation and commits once across retries',async()=>{
      await site('checkout/capture',capture,404);
      assert.equal(pricePurchase(policy,{...quote,months:3}),16666);
      assert.throws(()=>pricePurchase(undefined,quote));
      for (const patch of [{amount:1},{acceptedTerms:'old'},{acceptedAt:null},{editDays:30},{months:1},{lifetime:true}])
        await assert.rejects(reserve({...quote,...patch}),{status:409});
      await assert.rejects(fulfillCapture(writer,capture),{status:409});
      assert.equal(await reserve(quote),true);
      assert.equal(await reserve(quote),false);
      await assert.rejects(reserve({...quote,amount:1}),{status:409});
      await assert.rejects(reserve({...quote,attempt:randomUUID(),payment:randomUUID()}),{status:409});
      for (const patch of [{amount:1},{currency:'USD'},{payment:randomUUID()},{owner:admin.id},
        {state:'authorized'},{captured:quote.created-1}]) {
        await assert.rejects(fulfillCapture(writer,{...capture,...patch}),{status:409});
      }
      assert.deepEqual(await site('orders'),[]);
      const expected={orderId:purchase.orderId,eventId:saved.id,revision:0};
      const pair=await Promise.all([fulfillCapture(writer,capture),fulfillCapture(writer,capture)]);
      assert.deepEqual(pair,[expected,expected]);
      assert.deepEqual(await fulfillCapture(writer,capture),expected);
      await assert.rejects(fulfillCapture(writer,{...capture,captured:quote.created+1}),{status:409});
      assert.equal((await writer.get('SELECT count(*) AS n FROM purchase_receipts WHERE attempt=?',quote.attempt)).n,1);
    });
    await t.test('a failed grant rolls back its receipt and unresolved captures stay visible',async()=>{
      const extra=await site('events',{card});
      const another={...quote,eventId:extra.id,orderId:randomUUID(),payment:randomUUID(),attempt:randomUUID()};
      await reserve(another);
      await site('events',{...extra,remove:true});
      const orphan={...capture,attempt:another.attempt,payment:another.payment};
      await assert.rejects(fulfillCapture(writer,orphan),{status:409});
      assert.equal(await writer.get('SELECT attempt FROM purchase_receipts WHERE attempt=?',another.attempt),undefined);
      const reconcile=list=>reconcileCaptures(writer,quote.created,quote.expires,list);
      assert.deepEqual(await reconcile([capture]),{issues:[],recordedPaise:'12345',capturedPaise:'12345'});
      assert.deepEqual((await reconcile([orphan])).issues.map(row=>row.reason),['missing receipt','missing capture']);
      assert.deepEqual((await reconcile([{...capture,amount:1},capture])).issues.map(row=>row.reason),['mismatch','duplicate']);
      const actual=Date.now;
      try {
        Date.now=()=>quote.expires;
        await assert.rejects(fulfillCapture(writer,{...capture,captured:quote.expires}),{status:409});
        assert.equal((await fulfillCapture(writer,capture)).orderId,purchase.orderId);
      } finally { Date.now=actual; }
    });
    assert.equal(await recordHostingOrder(writer,purchase),false);
    await assert.rejects(recordHostingOrder(writer,{...purchase,months:4}),{status:409});
    await site('publication',{...saved,action:'schedule',zone:'UTC',due:purchase.prepareUntil,...consent},409);
    assert.equal((await site('orders'))[0].hosting.state,'waiting');
    const live=await site('events',{...saved,card,...consent});
    const [purchased]=await site('orders');
    assert.equal(purchased.hosting.state,'active');
    assert.equal(purchased.orderId,purchase.orderId);
    const draft={...card,venue:'Private revision'};
    const revision=await site('events/draft',{...live,card:draft});
    await site('events/draft',{...live,card},409);
    await site('publication',{...revision,action:'schedule',zone:'UTC',due:purchased.hosting.editUntil,...consent},409);
    assert.equal((await site(publicPath,undefined,200,{cookie:''})).venue,card.venue);
    await site(publicPath,{name:'Guest',attending:true},200,{cookie:''});
    assert.equal((await site('events'))[0].replies.length,1);
    const listRequest={id:saved.id,action:'list'};
    const roster=()=>site('guests',listRequest);
    const editRoster=async(action,fields)=>site('guests',{
      id:saved.id,action,updated:(await roster()).rules.updated,...fields
    });
    await editRoster('add',{name:'First invitee',permission:true});
    await editRoster('add',{name:'Second invitee',permission:true});
    const {people:[firstGuest,secondGuest],rules}=await roster();
    const rotate={id:saved.id,action:'rotate',guest:firstGuest.id,updated:rules.updated};
    const personal=person=>publicPath+'/'+person.token;
    const visit=(path,data,status=200)=>site(path,data,status,{cookie:''});
    assert.equal((await visit(personal(firstGuest))).venue,card.venue);
    const session=cookie;
    cookie='';
    await call('register',{...await code('register','second-owner@example.test'),name:'Second owner'});
    assert.deepEqual(await site('events'),[]);
    await site('events/draft',{...revision,card},404);
    assert.deepEqual(await site('orders'),[]);
    await site('events',{...revision,card,...consent},404);
    await site('guests',listRequest,404);
    await site('guests',rotate,404);
    assert.equal((await site(publicPath)).venue,card.venue);
    await call('logout',{});
    cookie=session;
    assert.equal((await site('events'))[0].card.venue,draft.venue);
    await call('recover',{...await code('recover'),password:'different password'});
    await site('events',undefined,401,{cookie:session});
    await site('guests',rotate,401,{cookie:session});
    await visit(personal(firstGuest));
    assert.equal(await call('me'),null);
    await call('login',{...await code('login'),password:'different password'});
    assert.notEqual(cookie,session);
    const [restored]=await site('events');
    assert.equal(restored.id,saved.id);
    assert.equal(restored.card.venue,draft.venue);
    assert.equal(restored.replies.length,1);
    assert.equal((await site(publicPath,undefined,200,{cookie:''})).venue,card.venue);
    await t.test('recovered owner can replace and revoke individual guest links',async()=>{
      const reply={attending:true};
      const unavailable=async path=>{
        await visit(path,undefined,404);
        await visit(path,reply,404);
      };
      const settings={restricted:true,photos:false,deadline:null};
      await editRoster('settings',settings);
      await unavailable(publicPath);
      await visit(personal(firstGuest),reply);
      await site('guests',rotate,409);
      await editRoster('rotate',{guest:firstGuest.id});
      await unavailable(personal(firstGuest));
      const replacement=(await roster()).people.find(person=>person.id===firstGuest.id);
      assert.notEqual(replacement.token,firstGuest.token);
      assert.equal((await visit(personal(replacement))).venue,card.venue);
      await visit(personal(replacement),reply,409);
      await visit(personal(secondGuest),reply);
      await editRoster('remove',{guest:firstGuest.id});
      await unavailable(personal(replacement));
      const remaining=await roster();
      assert.deepEqual(remaining.people,[secondGuest]);
      assert.deepEqual(remaining.replies.map(row=>row.id).sort(),
        [restored.replies[0].id,secondGuest.id].sort());
      const review=()=>site('publication',{id:saved.id,action:'review'});
      await site('events',{id:saved.id,updated:(await review()).updated,card:draft,published:false});
      await unavailable(personal(secondGuest));
      await unavailable(publicPath);
      const hidden=await review();
      assert.equal(hidden.published,false);
      await site('publication',{id:saved.id,action:'rollback',revision:hidden.history[0].revision,
        updated:hidden.updated,...consent});
      await unavailable(publicPath);
      await unavailable(personal(replacement));
      assert.equal((await visit(personal(secondGuest))).venue,card.venue);
      await visit(personal(secondGuest),reply,409);
      assert.deepEqual((await roster()).replies,remaining.replies);
      await editRoster('settings',{...settings,restricted:false});
      await visit(publicPath);
      await unavailable(personal(firstGuest));
      await unavailable(personal(replacement));
      await visit(personal(secondGuest));
    });
    await t.test('confirmed hosting changes and revocation cover personal links, replies and rollback',async()=>{
      const orderId=purchase.orderId;
      const change={reference:randomUUID(),orderId,revision:1,created:Date.now(),kind:'extend',months:1};
      await assert.rejects(recordHostingChange(writer,{...change,revision:2}),{status:409});
      await assert.rejects(recordHostingChange(writer,{...change,months:0,kind:'lifetime'}),{status:409});
      const extension={...quote,...change,attempt:change.reference,payment:randomUUID(),amount:4321,expires:change.created+60000};
      assert.equal(await reserve(extension),true);
      const paid={...capture,attempt:extension.attempt,payment:extension.payment,amount:extension.amount,captured:change.created};
      const results=await Promise.all([fulfillCapture(writer,paid),fulfillCapture(writer,paid)]);
      assert.deepEqual(results[0],results[1]);
      assert.deepEqual((await reconcileCaptures(writer,quote.created,extension.expires,[capture,paid])).issues,[]);
      assert.equal(await recordHostingChange(writer,change),false);
      await assert.rejects(recordHostingChange(writer,{...change,months:2}),{status:409});
      const [extended]=await site('orders');
      assert.equal(extended.hosting.months,3);
      assert.equal(extended.hosting.editUntil,purchased.hosting.editUntil);
      assert.ok(extended.hosting.expiresAt>purchased.hosting.expiresAt);
      const {orderWindow}=await import('./hosting.mjs');
      const origin={created:purchase.created,snapshot:JSON.stringify(purchase),started:purchased.hosting.startedAt};
      const deadline=extended.hosting.expiresAt;
      assert.equal(orderWindow(origin,[change],deadline).state,'expired');
      const renewal={...change,revision:2,created:deadline+86400000};
      const restoredWindow=orderWindow(origin,[change,renewal],renewal.created);
      assert.equal(restoredWindow.state,'active');
      assert.equal(restoredWindow.editingClosed,true);
      assert.equal(restoredWindow.editUntil,purchased.hosting.editUntil);
      const revoke={reference:randomUUID(),orderId,revision:2,created:Date.now(),kind:'revoke'};
      assert.equal(await recordHostingChange(writer,revoke),true);
      assert.equal(await recordHostingChange(writer,revoke),false);
      await assert.rejects(recordHostingChange(writer,{...change,reference:randomUUID(),revision:3,created:Date.now()}),{status:409});
      await visit(publicPath,undefined,404);
      await visit(personal(secondGuest),undefined,404);
      await visit(publicPath,{name:'Late',attending:true},404);
      const review=await site('publication',{id:saved.id,action:'review'});
      await site('publication',{id:saved.id,action:'rollback',revision:review.history[0].revision,
        updated:review.updated,...consent},409);
      assert.equal((await site('orders'))[0].hosting.state,'revoked');
    });
    await t.test('scheduled publication requires preparation coverage and rechecks revocation',async()=>{
      const next=await site('events',{card});
      const order={...purchase,orderId:randomUUID(),eventId:next.id,created:Date.now(),prepareUntil:Date.now()+60000};
      await recordHostingOrder(writer,order);
      const schedule={...next,action:'schedule',zone:'UTC',due:order.prepareUntil+30000,...consent};
      await site('publication',schedule,409);
      await recordHostingChange(writer,{reference:randomUUID(),orderId:order.orderId,revision:1,created:Date.now(),
        kind:'prepare',prepareUntil:schedule.due+60000});
      await site('publication',schedule);
      await recordHostingChange(writer,{reference:randomUUID(),orderId:order.orderId,revision:2,created:Date.now(),kind:'revoke'});
      const actual=Date.now;
      try {
        Date.now=()=>schedule.due+1;
        await visit('guest/'+next.id,undefined,404);
      } finally {Date.now=actual;}
      const review=await site('publication',{id:next.id,action:'review'});
      assert.equal(review.schedule.failed,true);
      assert.equal(review.history.length,0);
      assert.equal(review.published,false);
      await site('publication',{...schedule,action:'early',updated:review.updated},409);
    });
    await t.test('Premium hosting starts only after capture and confirmed publication',async()=>{
      const premium=websiteDraft(currentMaster('moonlit-regatta'));
      const draft=await site('events',{card:premium});
      const created=Date.now()-1000;
      const orderContext={owner:ownerId,eventId:draft.id,created,expires:created+60000};
      const pricing={...policy,Premium:{...policy.Standard,basePaise:20002,lifetimePaise:4444,
        prepareDays:60,includedMonths:4,editDays:null,editMonths:4}};
      const selection={...accepted,template:premium.template,lifetime:true,totalPaise:24446,at:created};
      const plan=await preparePurchase(writer,pricing,orderContext,selection);
      assert.equal(plan.tier,'Premium');
      assert.equal(plan.amount,24446);
      await assert.rejects(preparePurchase(writer,pricing,orderContext,{...selection,extraMonths:1}),{status:409});
      await assert.rejects(preparePurchase(writer,policy,orderContext,selection),{status:409});
      const payment=randomUUID();
      await reservePurchase(writer,{...plan,payment},pricing);
      const publish={...draft,action:'publish',...consent};
      await site('publication',publish,409);
      const recorded={...capture,attempt:plan.attempt,payment,amount:plan.amount,captured:created+1000};
      await fulfillCapture(writer,recorded);
      const mine=async()=> (await site('orders')).find(row=>row.orderId===plan.orderId);
      assert.equal((await mine()).hosting.state,'waiting');
      assert.equal((await mine()).hosting.prepareUntil,recorded.captured+60*86400000);
      await site('publication',publish);
      const active=await mine();
      assert.equal(active.hosting.lifetime,true);
      assert.equal(active.hosting.state,'lifetime');
      const first=new Date(active.hosting.startedAt);
      const lastDay=new Date(Date.UTC(first.getUTCFullYear(),first.getUTCMonth()+5,0)).getUTCDate();
      first.setUTCMonth(first.getUTCMonth()+4,Math.min(lastDay,first.getUTCDate()));
      assert.equal(active.hosting.editUntil,+first);
      assert.equal((await site('guest/'+draft.id,undefined,200,{cookie:''})).venue,premium.venue);
      assert.equal(JSON.stringify(active).includes(payment),false);
    });
    const beforeLogout=cookie;
    await call('logout',{});
    await site('events',undefined,401,{cookie:beforeLogout});
    assert.equal(await call('me'),null);
    await t.test('integrated staff access needs an enrolled factor and a fresh session',async()=>{
      const headers={'x-real-ip':'192.0.2.18'};
      const staff=(path,data,status=200,listener=customer)=>call(path,data,status,headers,listener);
      await staff('admin/operations',undefined,401);
      const challenge=await staff('code',{email:artistFields.email,purpose:'login'});
      const login={...artistFields,...challenge,code:message.code,
        authenticator:totp(seed,Math.floor(Date.now()/30000))};
      assert.equal((await staff('login',login,200,replica)).admin,1);
      assert.ok(Array.isArray((await staff('admin/operations')).queue));
      const found=await staff('admin/lookup',{reference:purchase.orderId});
      assert.equal(found.id,saved.id);
      assert.equal(found.related.length,3); // Original, scheduled and Premium invitations.
      assert.equal(await staff('me',undefined,200,services[0]),null);
      await staff('admin/pricing',{},404);
      await staff('admin/refunds',{},404);
      await staff('orders',{},404);
      await staff('checkout/simulate',{},404);
      const last=await accountDb.get('SELECT last_step FROM account_private.factor_steps WHERE owner=?',admin.id);
      const factors=adminFactors([[admin.id,seed]]);
      const verify=(service,code,time)=>accountDb.transaction(tx=>service.verifyFactor({...admin,admin:1},code,time,tx));
      await assert.rejects(verify(factors,login.authenticator,last.last_step*30000),{status:401});
      await assert.rejects(verify(factors,'',Date.now()),{status:401});
      await assert.rejects(verify(adminFactors([]),login.authenticator,Date.now()),{status:401});
      assert.throws(()=>adminFactors([[admin.id,seed],[peer.id,seed]]));
      const next=last.last_step+2;
      const race=await Promise.allSettled([factors,adminFactors([[admin.id,seed]])].map(service=>
        verify(service,totp(seed,next),next*30000)));
      assert.deepEqual(race.map(r=>r.status).sort(),['fulfilled','rejected']);
      assert.equal(race.find(r=>r.status==='rejected').reason.status,401);
      const old=cookie;
      await staff('logout',{},200,replica);
      await call('admin/operations',undefined,401,{...headers,cookie:old},customer);
    });
    const headers={'x-real-ip':'192.0.2.2'};
    for (let i=0;i<30;i++) await call('me',undefined,200,headers);
    await call('me',undefined,429,headers);
    await call('health/ready',undefined,200,headers);
    const {sharedCodes}=await import('./shared-codes.mjs');
    const first=sharedCodes(options);
    const second=sharedCodes(options);
    const address='race@example.test';
    const now=Date.now();
    await first.issue(address,'register',now);
    const data={challenge:message.id,code:message.code};
    const rows=JSON.stringify(await accountDb.all('SELECT * FROM account_private.buckets'));
    assert.ok(!rows.includes(address) && !rows.includes(JSON.stringify(data.code)) && !rows.includes('192.0.2.'));
    const race=await Promise.allSettled([first,second].map(worker=>worker.consume(address,'register',data,now)));
    assert.deepEqual(race.map(r=>r.status).sort(),['fulfilled','rejected']);
    assert.equal(race.find(r=>r.status==='rejected').reason.status,400);
    await first.issue(address,'login',now);
    const login={challenge:message.id,code:message.code};
    for (let i=0;i<5;i++) await assert.rejects((i%2?first:second).consume(address,'login',
      {...login,code:'invalid'},now),{status:400});
    await assert.rejects(first.consume(address,'login',login,now),{status:400});
    await first.issue(address,'recover',now);
    const old={challenge:message.id,code:message.code};
    const failing=sharedCodes({...options,deliver:()=>{throw Error('offline');}});
    await assert.rejects(failing.issue(address,'recover',now+31000),{status:503});
    await second.consume(address,'recover',old,now+31000);
    const started=Promise.withResolvers();
    const release=Promise.withResolvers();
    const slow=sharedCodes({...options,deliver:item=>{started.resolve(item);return release.promise;}});
    const pending=slow.issue(address,'recover',now+31001);
    const sent=await started.promise;
    await assert.rejects(second.issue(address,'recover',now+31001),{status:429});
    await accountDb.transaction(tx=>second.cancelCodes(address,tx));
    release.resolve();
    await assert.rejects(pending,{status:503});
    await assert.rejects(first.consume(address,'recover',{challenge:sent.id,code:sent.code},Date.now()),{status:400});
    await first.issue(address,'login',Date.now());
    await assert.rejects(second.issue(address,'register',Date.now()),{status:429});
  });
});
