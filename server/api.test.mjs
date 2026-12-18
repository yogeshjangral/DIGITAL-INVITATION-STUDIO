import { randomUUID } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import publication from '../src/app/core/publication.json' with { type: 'json' };
import { createServer } from 'node:http';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
// Each test run owns a temporary database. No studio records are used.
test('host drafts, guest replies, messages and newsletter', async t => {
  const privateDir = mkdtempSync(join(tmpdir(),'studio-accounts-'));
  process.env.STUDIO_AUTH_DIR = privateDir;
  process.env.STUDIO_LOCAL_CODES = '1';
  t.after(()=>rmSync(privateDir,{recursive:true,force:true}));
  const {localMessage,provision,factor,totp,issue,consume} = await import('./local-auth.mjs');
  assert.equal(totp(Buffer.from('12345678901234567890'),1),'287082');
  const expired = issue('expired@example.test','login', Date.now()-610000);
  const expiredCode = localMessage.bind(null,expired.challenge);
  assert.throws(expiredCode);
  const timed = issue('timed@example.test','login',Date.now());
  const valid = {...timed,code:localMessage(timed.challenge).code};
  assert.throws(()=>consume('timed@example.test','login',valid,Date.now()+610000));
  await t.test('local code command requires the issuing directory and a current challenge', () => {
    const cli = (args, root = privateDir) => spawnSync(process.execPath, ['server/local-code.mjs', ...args], {
      env: { ...process.env, STUDIO_AUTH_DIR: root }, encoding: 'utf8', windowsHide: true
    });
    const email = 'cli@example.test';
    const {challenge} = issue(email, 'login', Date.now());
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
  const { api, startPublicationClock } = await import('./api.mjs');
  const { store:db } = await import('./store.mjs');
  const server = createServer(api);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(async () => {
    await new Promise(resolve => server.close(resolve));
    await db.close();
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
    const {challenge} = await client('code',{email:fields.email,purpose});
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
      await guest('guest/'+order,undefined,404);
    }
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
    const first=await host('events',{card:{...card,venue:'Delayed'}});
    const second=await host('events',{card:{...card,venue:'On time'}});
    const plan={...consent,action:'schedule',due:Date.now()+3600000,zone:'UTC'};
    for (const entry of [first,second]) await host('publication',{...entry,...plan});
    await db.run('UPDATE publication_queue SET due=1 WHERE event=?',first.id);
    await db.run('UPDATE publication_queue SET due=2 WHERE event=?',second.id);
    const transient=value=>{if (value.venue==='Delayed') throw Error('Temporary failure');};
    await activateDue(transient);
    const review=()=>host('publication',{id:first.id,action:'review'});
    const state=await review();
    assert.equal(state.schedule.attempts,1);
    assert.ok(state.schedule.retryAt>Date.now());
    assert.equal(state.published,false);
    assert.equal((await guest('guest/'+second.id)).venue,'On time');
    assert.ok((await artist('admin/operations')).attention.some(item=>item.id===first.id && item.retry_at));
    const retry=()=>db.run('UPDATE publication_retries SET retry_at=0 WHERE event=?',first.id);
    await retry();
    await activateDue(transient);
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
  const owner = (await host('me')).id;
  const savedSession = await db.get('SELECT token FROM sessions WHERE owner=?',owner);
  assert.ok(!savedSession.token.includes(host.token()));
  await db.run('DELETE FROM sessions WHERE owner=?',owner);
  await db.run('INSERT INTO sessions VALUES(?,?,?)',savedSession.token,owner,Date.now()-1);
  assert.equal(await host('me'),null);
  await host('events',undefined,401);
  await db.run('INSERT INTO sessions VALUES(?,?,?)',host.token(),owner,Date.now()+60000);
  assert.equal(await host('me'),null);
});
