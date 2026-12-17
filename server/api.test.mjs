import { test } from 'node:test';
import assert from 'node:assert/strict';
import publication from '../src/app/core/publication.json' with { type: 'json' };
import { createServer } from 'node:http';
// Each test run owns a temporary database. No studio records are used.
test('host drafts, guest replies, messages and newsletter', async t => {
  process.env.STUDIO_DATA = ':memory:';
  if (process.env.STUDIO_TEST_CLUSTER !== 'temporary') process.env.STUDIO_DATABASE='sqlite';
  const { api } = await import('./api.mjs');
  const { store:db } = await import('./store.mjs');
  const server = createServer(api);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(async () => {
    await new Promise(resolve => server.close(resolve));
    await db.close();
  });

  function client() {
    let cookie = '';
    return async (path, data, expected=200) => {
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
  }
  const host=client(), guest=client(), artist=client();
  const login={name:'Host',email:'test@example.test',password:'example only'};
  await host('register',login);
  const admin=await artist('register',{...login,email:'studio@example.test'});
  const card={
    names:'J & K',template:'royal-wedding',scene:'dance',theme:'palace',occasion:'Wedding',
    date:'2028-04-05',time:'12:00',venue:'Garden',rsvp:true,plusOne:true,
  };
  const consent = {published:true, rightsConfirmed:true, terms:publication.version};
  await host('events',{card,published:true},400);
  await host('events',{card,...consent,terms:'old'},400);
  await host('events',{card,...consent,rightsConfirmed:'true'},400);
  assert.equal((await db.get('SELECT COUNT(*) AS count FROM publication_acceptances')).count,0);
  const {id}=await host('events',{card});
  await artist('events',{id,card,...consent},404);
  await guest('guest/'+id,undefined,404);
  await host('events',{id,card,...consent});
  if(process.env.STUDIO_DATABASE==='postgres') {
    await db.run('UPDATE events SET card=? WHERE id=?',JSON.stringify({...card,venue:'Private edit'}),id);
  }
  assert.equal((await guest('guest/'+id)).venue,'Garden');
  await guest('guest/'+id,{name:'Guest',attending:true,plusOne:true,note:'Vegetarian'});
  await host('events',{id,card:{...card,venue:'Terrace'},...consent});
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
  await guest('subscribe',{email:'bad'},400);
  await guest('subscribe',{email:'news@example.test'});
  const ticket=await host('contact',{subject:'New design',message:'Use roses.'});
  await db.run('UPDATE users SET admin=1 WHERE id=?',admin.id);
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
  await host('events',{id,card,...consent},403);
  await host('events',{id,card,published:false});
  await host('events',{id,card,...consent},403);
  await artist('moderation',{...disable,blocked:false,reason:'Resolved'});
  await guest('guest/'+id,undefined,404);
  await host('events',{id,card,...consent});
  await host('events',{id,card,published:false});
  await guest('guest/'+id,undefined,404);
  await host('events',{id,remove:true});
  assert.equal((await db.get('SELECT COUNT(*) AS count FROM publication_acceptances WHERE event=?',id)).count,3);
  const complaint=await guest('contact',{subject:'Copyright complaint',email:'case@example.test',message:'Disputed illustration'});
  assert.ok((await artist('inbox')).some(row=>row.id===complaint.id));
  assert.ok(!(await host('inbox')).some(row=>row.id===complaint.id));
  assert.equal((await host('events')).length,0);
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
  await host('logout',{});
  assert.equal(await host('me'),null);
  await host('login',login);
  assert.equal((await host('me')).name,login.name);
});
