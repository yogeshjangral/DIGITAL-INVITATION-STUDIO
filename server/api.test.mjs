import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
// Each test run owns a temporary database. No studio records are used.
test('host drafts, guest replies, messages and newsletter', async t => {
  process.env.STUDIO_DATA = ':memory:';
  const { api } = await import('./api.mjs');
  const { db } = await import('./database.mjs');
  const server = createServer(api);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(async () => {
    await new Promise(resolve => server.close(resolve));
    db.close();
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
      if (res.headers.has('set-cookie')) cookie=res.headers.get('set-cookie').split(';')[0];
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
  const {id}=await host('events',{card});
  await guest('guest/'+id,undefined,404);
  await host('events',{id,card,published:true});
  assert.equal((await guest('guest/'+id)).venue,'Garden');
  await guest('guest/'+id,{name:'Guest',attending:true,plusOne:true,note:'Vegetarian'});
  await host('events',{id,card:{...card,venue:'Terrace'},published:true});
  const [saved]=await host('events');
  assert.equal(saved.replies.length,1);
  assert.equal(saved.replies[0].plusOne,1);
  assert.equal(saved.card.venue,'Terrace');
  await guest('subscribe',{email:'bad'},400);
  await guest('subscribe',{email:'news@example.test'});
  const ticket=await host('contact',{subject:'New design',message:'Use roses.'});
  db.prepare('UPDATE users SET admin=1 WHERE id=?').run(admin.id);
  await artist('inbox',{id:ticket.id,message:'Ready',status:'For review'});
  assert.equal((await host('inbox'))[0].messages[0].message,'Ready');
  assert.equal((await artist('subscriptions')).length,1);
  await host('events',{id,card,published:false});
  await guest('guest/'+id,undefined,404);
  await host('events',{id,remove:true});
  assert.equal((await host('events')).length,0);
  const niqah = {...card,template:'niqah',scene:'lanterns',occasion:'Nikah',music:true};
  const event = await host('events',{card:niqah,published:true});
  const published = await guest('guest/'+event.id);
  assert.equal(published.scene,'lanterns');
  assert.equal(published.template,'niqah');
  assert.equal(published.music,true);
  const riviera = {...card,template:'pastel-riviera',scene:'riviera',theme:'riviera'};
  const seaside = await host('events',{card:riviera,published:true});
  const preview = await guest('guest/'+seaside.id);
  assert.equal(preview.scene,'riviera');
  assert.equal(preview.theme,'riviera');
  assert.equal(preview.template,'pastel-riviera');
  await host('logout',{});
  assert.equal(await host('me'),null);
  await host('login',login);
  assert.equal((await host('me')).name,login.name);
});
