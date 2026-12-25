// Optional end-to-end test. Uses only a disposable local beta store.
import '../server/local-runtime.mjs';
import { products } from '../src/app/core/product-release.mjs';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { spawn } from 'node:child_process';
import { randomUUID, randomBytes } from 'node:crypto';
import { totp as staffCode } from '../server/authenticator.mjs';
import { once } from 'node:events';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { setTimeout as wait } from 'node:timers/promises';
import { Worker } from 'node:worker_threads';

// Chrome DevTools Protocol over private pipes. No debugging port or existing profile.
async function browser(root, origin) {
  const chrome=process.env.STUDIO_CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
  const child=spawn(chrome, ['--headless','--no-first-run','--disable-background-networking',
    '--remote-debugging-pipe','--user-data-dir='+join(root,'browser')],
    {windowsHide:true,stdio:['ignore','ignore','ignore','pipe','pipe']});
  await once(child,'spawn');
  const closed=once(child,'close');
  let id=0, buffer='', sessionId;
  const pending=new Map(), profiles=new Map();
  function send(method,params={},session=sessionId) {
    return new Promise((resolve,reject)=>{
      const call=++id;
      const timer=setTimeout(()=>{
        pending.delete(call);
        reject(Error('Chrome timeout in '+method));
      },15000);
      pending.set(call,msg=>{
        clearTimeout(timer);
        if (msg.error) reject(Error('Chrome failed in '+method));
        else resolve(msg.result);
      });
      child.stdio[3].write(JSON.stringify({id:call,method,params,sessionId:session})+'\0');
    });
  }
  child.stdio[4].setEncoding('utf8').on('data',chunk=>{
    const messages=(buffer+chunk).split('\0');
    buffer=messages.pop();
    for (const raw of messages) {
      const msg=JSON.parse(raw);
      pending.get(msg.id)?.(msg);
      pending.delete(msg.id);
    }
  });
  async function mobileViewport(width,height) {
    await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:2,mobile:true,
      screenWidth:width,screenHeight:height,screenOrientation:width>height
        ? {type:'landscapePrimary',angle:90} : {type:'portraitPrimary',angle:0}});
    await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
  }
  async function profile(name,width=390,motion='reduce') {
    sessionId=undefined;
    if (!profiles.has(name)) {
      const {browserContextId}=await send('Target.createBrowserContext');
      const {targetId}=await send('Target.createTarget',{url:'about:blank',browserContextId});
      const attached=await send('Target.attachToTarget',{targetId,flatten:true});
      profiles.set(name,{session:attached.sessionId,targetId});
      await send('Emulation.setDeviceMetricsOverride',{width,height:850,deviceScaleFactor:1,mobile:false},attached.sessionId);
      await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:motion}]},attached.sessionId);
    }
    const {targetId,session}=profiles.get(name);
    await send('Target.activateTarget',{targetId});
    sessionId=session;
  }
  async function evaluate(expression) {
    const result=await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});
    // Never include page data, credentials, verification codes or links in failures.
    if (result.exceptionDetails) throw Error('Browser evaluation failed');
    return result.result.value;
  }
  async function until(expression,label) {
    for (let i=0;i<100;i++) {
      if (await evaluate(expression)) return;
      await wait(75);
    }
    throw Error('Timed out waiting for '+label);
  }
  const quote=JSON.stringify;
  const element=selector=>'document.querySelector('+quote(selector)+')';
  const see=selector=>until('!!'+element(selector),selector);
  const text=value=>until('document.body.innerText.includes('+quote(value)+')',value);
  async function go(path) {
    const url=new URL(path,origin);
    assert.ok(url.origin===origin);
    const {loaderId}=await send('Page.navigate',{url:url.href});
    assert.ok(loaderId);
    // Wait for the new document even on a full reload of the same route.
    for (let i=0;i<100;i++) {
      const {frameTree}=await send('Page.getFrameTree');
      if (frameTree.frame.loaderId===loaderId && await evaluate("document.readyState!=='loading'")) return;
      await wait(50);
    }
    throw Error('Navigation did not finish');
  }
  async function fill(selector,value) {
    await see(selector);
    await evaluate(`(()=>{const input=${element(selector)};
      input.value=${quote(value)};
      for (const type of ['input','change']) input.dispatchEvent(new Event(type,{bubbles:true}));
    })()`);
    await wait(40);
  }
  async function click(selector) {
    await until(element(selector)+"?.matches(':enabled')",selector);
    await evaluate(element(selector)+'.click()');
  }
  async function tap(selector) {
    await until(element(selector)+"?.matches(':enabled')",selector);
    const point=await evaluate(`(async()=>{
      const target=${element(selector)};
      target.scrollIntoView({block:'center',inline:'center',behavior:'instant'});
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
      const rect=target.getBoundingClientRect();
      const x=rect.left+rect.width/2,y=rect.top+rect.height/2;
      if(!navigator.maxTouchPoints || !target.contains(document.elementFromPoint(x,y))) return null;
      return {x,y};
    })()`);
    assert.ok(point,'Touch target obstructed or unavailable: '+selector);
    await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
    await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  }
  async function button(label) {
    const control=`Array.from(document.querySelectorAll('button')).find(b=>
      b.textContent.trim()===${quote(label)} && b.matches(':enabled') && b.getClientRects().length)`;
    await until('!!'+control,label);
    await evaluate(control+'.click()');
  }
  const api=path=>evaluate('fetch('+quote('/api/'+path)+').then(r=>r.json())');
  const roles=new Set(['button','link','textbox','searchbox','checkbox','radio','combobox',
    'listbox','spinbutton','slider','switch','tab','DisclosureTriangle','Date','DateTime','InputTime']);
  async function checkNames(screen) {
    assert.ok(await evaluate('document.documentElement.scrollWidth<=innerWidth+1'),screen+' overflows the viewport');
    assert.ok(await evaluate(`(()=>{const ids=Array.from(document.querySelectorAll('[id]'),e=>e.id);
      return new Set(ids).size===ids.length})()`),screen+' has duplicate IDs');
    const {nodes}=await send('Accessibility.getFullAXTree');
    const controls=nodes.filter(node=>!node.ignored && roles.has(node.role?.value));
    assert.ok(controls.length,screen+' has no exposed controls');
    const missing=controls.filter(node=>!node.name?.value?.trim()).map(node=>node.role.value);
    assert.deepEqual(missing,[],screen+' has unnamed controls: '+missing.join(', '));
    return (role,name,property,value)=>{
      const matches=controls.filter(node=>node.role.value===role && name.test(node.name.value));
      const label=screen+' '+role+' '+name;
      assert.equal(matches.length,1,label);
      if(property) assert.equal(matches[0].properties.find(p=>p.name===property)?.value.value,
        value,label+' '+property);
    };
  }
  async function press(key) {
    const windowsVirtualKeyCode={Tab:9,ArrowLeft:37,ArrowRight:39,Enter:13,Escape:27}[key];
    // Native buttons activate on the Enter keypress generated from carriage return.
    await send('Input.dispatchKeyEvent',{type:'keyDown',key,code:key,windowsVirtualKeyCode,
      text:key==='Enter'?'\r':''});
    await send('Input.dispatchKeyEvent',{type:'keyUp',key,code:key,windowsVirtualKeyCode});
  }
  return {profile,evaluate,until,see,text,go,fill,click,tap,mobileViewport,button,api,checkNames,press,
    async close(){child.kill();await closed;}};
}

async function startJourney(t,accountJourney=false) {
  const parent=resolve(tmpdir());
  const root=mkdtempSync(join(parent,'studio-journey-'));
  const staff=accountJourney?{password:randomUUID(),seed:randomBytes(20)}:undefined;
  const worker=new Worker(new URL('./beta-server.mjs',import.meta.url),{
    workerData:{mode:'serve',journey:true,accountJourney,staff},
    env:{...process.env,STUDIO_DATA:root,STUDIO_AUTH_DIR:root,STUDIO_DATABASE:'sqlite',
      STUDIO_TEST_RATES:'10001,20002,333,4444',STUDIO_BETA:'1',STUDIO_LOCAL_CODES:'1',STUDIO_COPYRIGHT_EMAIL:''}
  });
  let chrome;
  t.after(async()=>{
    try { await chrome?.close(); }
    finally {
      await worker.terminate();
      if (dirname(root)===parent && /^studio-journey-[a-zA-Z0-9]{6}$/.test(basename(root)))
        rmSync(root,{recursive:true,force:true,maxRetries:5});
    }
  });
  const [{origin}]=await once(worker,'message');
  assert.match(origin,/^http:\/\/127\.0\.0\.1:\d+$/);
  chrome=await browser(root,origin);
  return {chrome,worker,origin,root,staff};
}

test('mobile discovery, customization and draft preview preserve input',{timeout:60000},async t=>{
  const {chrome,worker}=await startJourney(t,true);
  const {profile,go,see,evaluate,fill,click,until}=chrome;
  await profile('mobile-editor',390);
  await go('/#personalize');
  await see('#names');
  await fill('#names','Garden couple');
  await fill('#trial-date','2028-01-03');
  await click('app-sample .continue');
  await see('input[name=names]');
  assert.equal(await evaluate("document.querySelector('input[name=names]').value"),'Garden couple');
  assert.equal(await evaluate("document.querySelector('input[name=date]').value"),'2028-01-03');
  assert.equal(await evaluate("location.href.includes('Garden')"),false);
  assert.equal(await evaluate("!!document.querySelector('.draft .jump')"),false);
  await go('/templates');
  await see('.websites article');
  await evaluate('document.fonts.ready.then(()=>true)');
  const top=selector=>evaluate('document.querySelector('+JSON.stringify(selector)+').getBoundingClientRect().top');
  const artwork=await top('.websites article');
  t.diagnostic('First website at '+Math.round(artwork)+'px');
  assert.ok(artwork<650);
  assert.equal(await evaluate("document.body.innerText.includes('Clear all filters')"),false);
  assert.equal(await evaluate("document.querySelectorAll('.websites article').length"),products.filter(p=>p.listed).length);
  await fill('.occasion-picker','wedding');
  await until("location.search.includes('category=wedding')",'occasion filter');
  await chrome.text('Clear all filters');
  await go('/templates/marigold-veranda');
  await see('a.customize');
  assert.ok(await top('a.customize')<400);
  await evaluate("document.querySelector('a.customize').click()");
  await see('input[name=names]');
  assert.ok(await top('input[name=names]')<await top('select[name=design]'));
  assert.ok(await top('input[name=date]')<await top('select[name=design]'));
  assert.ok(await top('.save-help')<await top('input[name=names]'));
  assert.equal(await evaluate("document.querySelector('#draft-preview').hidden"),true);
  await fill('input[name=names]','Garden rehearsal');
  await click('.toggle-preview');
  await see('#draft-preview app-hosted');
  assert.ok(await top('#draft-preview')<await top('form'));
  await click('.toggle-preview');
  await until("document.querySelector('#draft-preview').hidden",'collapse preview');
  await evaluate("document.querySelector('input[name=venue]').focus(); document.activeElement.scrollIntoView({block:'center',behavior:'instant'})");
  await fill('input[name=venue]','Rehearsal Hall');
  await see('.draft .jump');
  const venueTop=await top('input[name=venue]');
  assert.ok(await top('.draft .jump')<120);
  await click('.draft .jump');
  await until("document.activeElement.matches('.toggle-preview') && document.activeElement.getAttribute('aria-expanded')==='true'",'focus preview return');
  await chrome.press('Enter');
  await until("document.activeElement.name==='venue' && document.querySelector('#draft-preview').hidden",'return to venue');
  assert.ok(Math.abs(await top('input[name=venue]')-venueTop)<4);
  assert.equal(await evaluate("document.activeElement.value"),'Rehearsal Hall');
  assert.equal(await evaluate("document.querySelector('input[name=names]').value"),'Garden rehearsal');
  await evaluate("document.querySelector('.save-help a').click()");
  await until("location.pathname==='/login' && location.search.includes('resume=marigold-veranda')",'resume draft');
  await see('a[href^="/register"]');
  await evaluate("document.querySelector('a[href^=\"/register\"]').click()");
  await until("location.pathname==='/register' && location.search.includes('resume=marigold-veranda')",'register with draft');
  await fill('input[name=email]','draft@example.test');
  const delivery=once(worker,'message');
  await click('button.primary');
  await see('input[name=code]');
  const [{code}]=await delivery;
  await fill('input[name=code]',code);
  await fill('input[name=name]','Customer');
  await fill('input[name=password]',randomUUID());
  await click('button.primary');
  await chrome.text('Customer Dashboard');
  const [draft]=await chrome.api('events');
  assert.equal(draft.card.names,'Garden rehearsal');
  assert.equal(draft.published,0);
});

test('package estimates follow hosting choices through comparison and checkout',{timeout:60000},async t=>{
  const {chrome}=await startJourney(t);
  const {profile,go,see,until,evaluate,click,button,checkNames,fill}=chrome;
  const follow=selector=>evaluate("document.querySelector("+JSON.stringify(selector)+").click()");
  const content=selector=>evaluate("document.querySelector("+JSON.stringify(selector)+").innerText");
  for(const width of [1280,320]) {
    await profile('plans'+width,width);
    await go('/#pricing');
    await see('#pricing .choose');
    await checkNames('pricing '+width);
    assert.match(await content('.featured strong'),/1,999/);
    await button('+3 months');
    await until("document.querySelector('.featured strong').innerText.includes('2,296')",'extra hosting estimate');
    assert.match(await content('.range'),/5,999.*11,999/);
    await follow('.featured .choose');
    await see('.websites .select-plan');
    assert.match(await content('.websites .rate'),/2,296.*7 months/);
    await click('[data-compare="moonlit-regatta"]');
    await click('.websites [data-compare]:not([data-compare="moonlit-regatta"])');
    await button('Compare designs');
    await see('dialog[open] .checkout');
    await checkNames('package comparison '+width);
    assert.match(await content('dialog[open]'),/7 months of hosting.*4 months to edit/);
    await follow('dialog[open] .checkout');
    await see('input[name=months]');
    await checkNames('package checkout '+width);
    assert.equal(await evaluate("document.querySelector('input[name=months]').value"),'3');
    assert.match(await content('.estimate'),/2,296/);
    await fill('input[name=months]','1');
    assert.match(await content('.estimate'),/2,098/);
    await follow('.details a');
    await see('.websites .rate');
    await follow('.websites article > a');
    await see('a[href^="/checkout/"]');
    await follow('a[href^="/checkout/"]');
    await see('.estimate');
    assert.match(await content('.estimate'),/2,098/);
  }
});

test('homepage types the studio name and lifts away without blocking navigation',{timeout:45000},async t=>{
  const {chrome}=await startJourney(t);
  const {profile,go,see,until,evaluate,press,mobileViewport,tap}=chrome;
  const intro='app-studio-intro';
  const gone=()=>until("!document.querySelector('app-studio-intro')",'introduction dismissed');
  await profile('intro',1100,'no-preference');
  await go('/');
  await see(intro+' button');
  await until("document.querySelector('app-studio-intro .letter:last-child')?.getBoundingClientRect().width>0 && getComputedStyle(document.querySelector('app-studio-intro .letter:last-child')).opacity==='1'",'typed wordmark');
  await until("document.querySelector('app-studio-intro button')?.getBoundingClientRect().top<0",'upward reveal');
  await gone();
  await see('app-home h1');
  await go('/?source=direct#personalize');
  await see('app-home h1');
  assert.equal(await evaluate("!!document.querySelector('app-studio-intro')"),false);
  await go('/');
  await see(intro+' button');
  await press('Tab');
  await gone();
  await go('/templates');
  await see('.brand');
  await evaluate("document.querySelector('app-site-header a.brand').click()");
  await see('app-home h1');
  assert.equal(await evaluate("!!document.querySelector('app-studio-intro')"),false);
  await mobileViewport(320,640);
  await go('/');
  await see(intro+' button');
  assert.ok(await evaluate("document.querySelector('app-studio-intro .identity').getBoundingClientRect().width<=innerWidth"));
  await tap(intro+' button');
  await gone();
  await profile('reduced');
  await go('/');
  await see('app-home h1');
  assert.equal(await evaluate("!!document.querySelector('app-studio-intro')"),false);
});

test('keyboard navigation and comparison at narrow desktop widths',{timeout:60000},async t=>{
  const {chrome}=await startJourney(t);
  const {profile,go,see,press,until,checkNames,click,evaluate}=chrome;
  const focus=selector=>until('document.activeElement.matches('+JSON.stringify(selector)+')','focus '+selector);
  for (const width of [640,320]) {
    // Desktop reflow at equivalent CSS widths, without mobile touch emulation.
    await profile('keyboard'+width,width);
    await go('/templates');
    await see('input[type=search]');
    await checkNames('catalogue '+width);
    await press('Tab');
    await focus('.skip-link');
    await press('Enter');
    await focus('main#main');
    await press('Tab');
    assert.ok(await evaluate("document.activeElement.matches('main :focus-visible')"));
    await click('[data-compare="marigold-veranda"]');
    await click('[data-compare="moonlit-regatta"]');
    await see('aside button.review:enabled');
    await evaluate("document.querySelector('aside button.review').focus()");
    await press('Enter');
    await focus('dialog[open] button[autofocus]');
    await see('dialog[open] a[href]');
    await checkNames('comparison '+width);
    assert.ok(await evaluate("document.querySelector('dialog').scrollWidth<=document.querySelector('dialog').clientWidth+1"),'comparison needs horizontal scrolling');
    await press('Tab');
    await focus('dialog[open] a');
    await press('Escape');
    await focus('aside button.review');
    assert.equal(await evaluate("!!document.querySelector('dialog[open]')"),false);
  }
});

test('customer account cookie survives browser reload and ends at logout',{timeout:60000},async t=>{
  const {chrome,worker,staff}=await startJourney(t,true);
  const {profile,go,fill,click,see,text,api,button,until}=chrome;
  const email='customer@example.test';
  async function submit(mode,password,reviewer=false) {
    await go('/'+mode);
    await fill('input[name=email]',reviewer?'staff@example.test':email);
    const delivery=once(worker,'message');
    await click('button.primary');
    await see('input[name=code]');
    const [{code}]=await delivery;
    await fill('input[name=code]',code);
    if (mode==='register') await fill('input[name=name]','Customer');
    await fill('input[name=password]',password);
    if (reviewer) await fill('input[name=authenticator]',staffCode(staff.seed,Math.floor(Date.now()/30000)));
    await click('button.primary');
  }
  await profile('account');
  await submit('register',randomUUID());
  await text('Customer Dashboard');
  await go('/dashboard');
  await text('Customer Dashboard');
  assert.equal((await api('me')).email,email);
  assert.deepEqual(await api('events'),[]);
  await go('/checkout/marigold-veranda');
  await text('Checkout unavailable');
  assert.equal(await chrome.evaluate("document.querySelector('app-checkout form')===null"),true);
  await profile('recovery');
  const password=randomUUID();
  await submit('recover',password);
  await text('Password changed');
  await profile('account');
  assert.equal(await api('me'),null);
  assert.equal(await chrome.evaluate("fetch('/api/events').then(r=>r.status)"),401);
  await profile('recovery');
  await submit('login',password);
  await text('Customer Dashboard');
  assert.equal((await api('me')).email,email);
  await button('Log out');
  await until("location.pathname==='/'",'account sign out');
  assert.equal(await api('me'),null);
  await profile('staff');
  await submit('login',staff.password,true);
  await text('Admin Dashboard');
  assert.equal((await api('me')).admin,1);
  await text('Recent orders');
  assert.equal(await chrome.evaluate("document.querySelector('#ops-Finance, app-rights-panel')===null"),true);
  assert.ok(Array.isArray((await api('admin/operations')).queue));
  assert.equal(await chrome.evaluate("fetch('/api/admin/pricing').then(r=>r.status)"),404);
  await button('Log out');
  await until("location.pathname==='/'",'administrator sign out');
  assert.equal(await chrome.evaluate("fetch('/api/admin/operations').then(r=>r.status)"),401);
  assert.equal(await api('me'),null);
});

test('two buyers, one guest and two independent refund reviewers', {timeout:150000}, async t=>{
  const {chrome,root,origin}=await startJourney(t);
  process.env.STUDIO_AUTH_DIR=root;
  const {localMessage,provision,factor,totp}=await import('../server/local-auth.mjs');
  const {profile,evaluate,until,see,text,go,fill,click,tap,mobileViewport,button,api,checkNames,press}=chrome;
  const passwords=new Map();
  async function verifyEmail(name) {
    await fill('input[name=email]',name+'@example.test');
    await click('button.primary');
    await see('input[name=code]');
    const challenge=await evaluate("document.querySelector('code').textContent.trim().split(' ').pop()");
    await fill('input[name=code]',localMessage(challenge).code);
  }
  async function account(name,reviewer,checkout='') {
    const mode=passwords.has(name)?'login':'register';
    await go('/'+mode+(checkout?'?checkout='+checkout+'&version=1&extra=2':''));
    if (mode==='register') passwords.set(name,randomUUID());
    await verifyEmail(name);
    await checkNames(mode);
    if (mode==='register') await fill('input[name=name]',name);
    await fill('input[name=password]',passwords.get(name));
    if (reviewer) await fill('input[name=authenticator]',totp(Buffer.from(factor(reviewer).key,'hex'),Math.floor(Date.now()/30000)));
    await click('button.primary');
    if (checkout) {
      await until("location.pathname==="+JSON.stringify('/checkout/'+checkout),'checkout return');
      await see('.test-amounts summary');
      assert.equal(await evaluate("document.querySelector('.test-amounts').open"),false);
      await evaluate("document.querySelector('.test-amounts summary').click()");
      await text('106.67');
      return api('me');
    }
    await until(reviewer?"location.pathname==='/admin'":"location.pathname==='/dashboard'",mode+' destination');
    await text(reviewer?'Admin Dashboard':'Customer Dashboard');
    return api('me');
  }
  async function buy(id,{loseConfirmation=false,touch=false}={}) {
    await go('/checkout/'+id+'?version=1');
    const activate=touch?tap:click;
    await activate('input[name=accepted]');
    await activate('input[name=refund]');
    await until("document.querySelector('input[name=refund]').checked",'checkout acknowledgements');
    const checkout=await checkNames('checkout '+id);
    checkout('checkbox',/one celebration/,'checked','true');
    checkout('checkbox',/refund policy/,'checked','true');
    checkout('button',/^Run simulation$/);
    for (const outcome of ['cancelled','declined','success']) {
      await fill('select[name=outcome]',outcome);
      if (loseConfirmation && outcome==='success') {
        await evaluate(`(()=>{
          const original=window.fetch;
          window.fetch=async (...args)=>{
            if(args[0]!=='/api/checkout/simulate') return original(...args);
            window.fetch=original;
            const response=await original(...args);
            if(!response.ok) return response;
            await response.json();
            throw new TypeError('Simulated lost checkout confirmation');
          };
        })()`);
      }
      if (touch) await tap('app-checkout button.button-primary');
      else await button('Run simulation');
      if (outcome!=='success') await text('Simulation '+outcome);
      else if (loseConfirmation) {
        await text('Simulated lost checkout confirmation');
        const orders=await api('orders');
        assert.equal(orders.length,1);
        await evaluate('setTimeout(()=>location.reload(),0)');
        await until("!!document.querySelector('input[name=accepted]') && !document.querySelector('input[name=accepted]').checked",'fresh checkout after reload');
        assert.ok(await evaluate("!document.querySelector('input[name=refund]').checked && document.querySelector('app-checkout button.button-primary').disabled"));
        await click('input[name=accepted]');
        await click('input[name=refund]');
        await button('Run simulation');
        await text('Private invitation ready');
        const retried=await api('orders');
        assert.equal(retried.length,1,'reloading after lost confirmation duplicated the purchase');
        assert.ok(retried[0].orderId===orders[0].orderId);
      }
    }
    await see('a[href*="edit="]');
    const link=await evaluate("document.querySelector('a[href*=\"edit=\"]').getAttribute('href')");
    return {link,id:new URL(link,origin).searchParams.get('edit')};
  }
  async function checkOrders(pair) {
    await go('/dashboard');
    await see('app-order-panel');
    assert.equal(await evaluate("document.querySelectorAll('app-order-panel').length"),2);
    const orders=await api('orders'), events=await api('events');
    assert.equal(orders.length,2);
    assert.equal(events.length,2);
    for (const item of pair) assert.ok(events.some(e=>e.id===item.id));
    return orders;
  }
  async function reviewer(name,action) {
    await profile(name,action==='endorse'?320:390);
    const user=await account(name);
    await button('Log out');
    await until("location.pathname==='/'",'signed out');
    // Provision only the newly registered reviewer in this test's temporary store.
    const db=new DatabaseSync(join(root,'studio.sqlite'));
    try {
      assert.equal(db.prepare('UPDATE users SET admin=1 WHERE id=? AND email=?')
        .run(user.id,name.toLowerCase()+'@example.test').changes,1);
      provision(user.id);
    } finally { db.close(); }
    assert.ok((await account(name,user)).admin);
    await see('#ops-Overview');
    await see('app-rights-panel .summary');
    await fill('app-rights-panel input[type=search]','studio.svg');
    await until("document.querySelector('app-rights-panel ul').innerText.includes('studio.svg')",'registered mark');
    await fill('app-rights-panel input[type=search]','');
    await checkNames('admin overview');
    await evaluate("document.querySelector('app-dashboard a[href=\"/dashboard\"]').click()");
    await text('Customer Dashboard');
    await evaluate("document.querySelector('app-dashboard a[href=\"/admin\"]').click()");
    await see('#ops-Overview');
    await evaluate("document.querySelector('#ops-Overview').focus()");
    await press('ArrowLeft');
    await until("document.activeElement.id==='ops-Audit'",'admin tab wrap');
    await press('ArrowRight');
    await press('ArrowRight');
    await until("document.activeElement.id==='ops-Orders' && !document.querySelector('#panel-Overview').hidden",'focus without activation');
    await press('Enter');
    await fill('input[name=lookup]',first.id);
    await button('Look up');
    await see('#panel-Orders article');
    assert.ok(await evaluate("document.querySelector('#panel-Orders article').innerText.includes("+JSON.stringify(first.id)+")"));
    await checkNames('admin order lookup');
    await click('#ops-Approvals');
    await text('No requests awaiting review.');
    await evaluate("document.querySelector('#ops-Approvals').focus()");
    await press('ArrowLeft');
    await until("document.activeElement.id==='ops-Finance'",'focus Finance');
    await press('Enter');
    await button('Pricing');
    await see('app-pricing');
    await checkNames('admin pricing');
    await button('Refunds');
    await button('Review request');
    await fill('app-refunds select',action);
    const decision=await checkNames('refund decision');
    decision('textbox',/^Internal reason/);
    decision('button',/^Record decision$/,'disabled',true);
    await fill('app-refunds input[maxlength]','Fictional service review');
    await click('app-refunds input[type=checkbox]');
    await button('Record decision');
    await text('Decision recorded.');
    if (action==='endorse') {
      await text('Waiting for a different administrator.');
      assert.equal(await evaluate("document.querySelector('app-refunds').innerText.includes('Review request')"),false);
    }
  }

  async function contact(query,subject,note) {
    await go('/contact'+query);
    await see('textarea[name=note]');
    if (subject) await fill('input[name=subject]',subject);
    else await fill('input[name=email]','visitor@example.test');
    await fill('textarea[name=note]',note);
    await checkNames('contact '+query);
    await button('Send request');
    await text(subject?'Your request is in the studio inbox.':'Complaint received. Case reference');
  }
  async function thread(subject) {
    await fill('app-inbox input[type=search]',subject);
    await until("document.querySelectorAll('app-inbox details').length===1",'single matching conversation');
    await evaluate("document.querySelector('app-inbox details').open=true");
    await text(subject);
  }
  async function commission(who,label,result,note) {
    await profile(who);
    await button('Refresh messages');
    await button(label);
    if (note) await fill('app-commission textarea',note);
    await button('Confirm and continue');
    await until("document.querySelector('app-commission h3')?.innerText.trim()==="+JSON.stringify(result),result);
    await checkNames('Exclusive '+result);
  }
  await profile('buyerA');
  await go('/');
  await see('a[href="/templates"]');
  await checkNames('home');
  await until("performance.getEntriesByName('first-contentful-paint').length>0",'home paint');
  t.diagnostic('Local Chrome home first contentful paint (ms): '+await evaluate("Math.round(performance.getEntriesByName('first-contentful-paint')[0].startTime)"));
  await go('/templates');
  await see('input[type=search]');
  await checkNames('catalogue');
  await click('[data-compare="marigold-veranda"]');
  await click('[data-compare="moonlit-regatta"]');
  await button('Compare designs');
  await see('dialog[open]');
  await checkNames('comparison');
  await press('Escape');
  await until("!document.querySelector('dialog[open]')",'close comparison');
  await account('buyerA');
  await go('/admin');
  await text('Studio administrator access is required.');
  assert.equal(await evaluate("!!document.querySelector('app-operations')"),false);
  const first=await buy('marigold-veranda',{loseConfirmation:true});
  await go(first.link);
  // Drop one successful response after the real API has committed the private draft.
  const dropDraftResponse=()=>evaluate(`(()=>{
    const original=window.fetch;
    window.fetch=async (...args)=>{
      if(args[0]!=='/api/events/draft') return original(...args);
      window.fetch=original;
      const response=await original(...args);
      if(!response.ok) return response;
      await response.json();
      throw new TypeError('Simulated lost response');
    };
  })()`);
  await dropDraftResponse();
  await fill('input[name=names]','Fictional Garden ');
  await text('Retry private save');
  const initial=(await api('events')).find(item=>item.id===first.id);
  assert.equal(initial.card.names,'Fictional Garden');
  await checkNames('editor');
  await button('Save invitation');
  await until("location.pathname==='/dashboard'",'manual recovery');
  assert.equal((await api('events')).find(item=>item.id===first.id).updated,initial.updated);
  await text('Fictional Garden');
  assert.equal(await evaluate("getComputedStyle(document.querySelector('.overview p:not(.eyebrow)')).color"),'rgb(255, 249, 239)');
  await profile('guest',320);
  await mobileViewport(320,640);
  await go('/i/'+first.id);
  await see('app-guest button');
  assert.equal(await evaluate("document.body.innerText.includes('Fictional Garden')"),false);

  await profile('buyerA');
  await go('/publish/'+first.id);
  await click('input[name=rights]');
  await checkNames('publish');
  await button('Publish draft now');
  await text('Guest link updated.');
  await profile('guest');
  await go('/i/'+first.id);
  await text('Fictional Garden');
  await press('Tab');
  await until("document.activeElement.matches('.skip-link')",'guest skip link');
  await press('Enter');
  await until("document.activeElement.matches('main#main')",'guest main landmark');
  await press('Tab');
  await until("document.activeElement.innerText==='View seal'",'guest seal control');
  await press('Enter');
  await until("document.activeElement.matches('button.seal')",'guest open invitation');
  await press('Enter');
  await until("document.activeElement.matches('.paper')",'guest invitation focus');
  await fill('input[name=name]','Test Visitor');
  await mobileViewport(640,320);
  await until('innerWidth===640','guest landscape');
  await checkNames('landscape guest RSVP');
  await mobileViewport(320,640);
  await until('innerWidth===320','guest portrait');
  assert.equal(await evaluate("document.querySelector('input[name=name]').value"),'Test Visitor');
  const rsvp=await checkNames('guest RSVP');
  rsvp('button',/^Send RSVP$/);
  await tap('app-guest form button.button-primary');
  await text('sent to the host');
  await until("document.activeElement?.matches('[role=status]') && document.activeElement.innerText.includes('sent to the host')",'RSVP confirmation focus');
  await profile('buyerA');
  await go('/guests/'+first.id);
  await text('Test Visitor');
  await click('input[name=permission]');
  await fill('input[name=person]','New Visitor');
  await button('Add guest');
  await text('New Visitor');
  await checkNames('guest list');
  await fill('input[name=search]','Visitor missing');
  await text('No guests match these filters.');
  await button('Clear search and filters');
  await text('New Visitor');
  const correctGuest=async (name,label)=>{
    await evaluate(`Array.from(document.querySelectorAll('details.person')).forEach(row=>row.open=row.querySelector('summary').innerText.includes(${JSON.stringify(name)}))`);
    await evaluate(`Array.from(document.querySelectorAll('details.person[open] button')).find(b=>b.textContent.trim()===${JSON.stringify(label)}).click()`);
  };
  await correctGuest('New Visitor','Attending');
  await text('Changed from Pending to Attending');
  await until("document.querySelector('details.person[open] .result')?.innerText.includes('Changed from Pending')",'local RSVP result');
  await button('Undo correction');
  await text('Restored Pending');
  await correctGuest('Test Visitor','Declined');
  await text('Changed from Attending to Declined');
  await button('Undo correction');
  await text('Restored Attending');
  await checkNames('guest corrections');
  await go(first.link);
  await dropDraftResponse();
  await fill('input[name=venue]','Unpublished studio edit');
  await text('Retry private save');
  const committed=(await api('events')).find(item=>item.id===first.id);
  assert.equal(committed.card.venue,'Unpublished studio edit');
  await button('Retry private save');
  await until("document.body.innerText.includes('Saved privately at') || document.body.innerText.includes('Reload latest')",'private retry result');
  assert.equal(await evaluate("document.body.innerText.includes('Reload latest')"),false,'own saved draft treated as a conflict');
  await text('Saved privately at');
  assert.equal((await api('events')).find(item=>item.id===first.id).updated,committed.updated);
  assert.equal(await evaluate("document.querySelector('button[name=publishChanges]').closest('details').open"),false);
  assert.equal(await evaluate("document.querySelector('button[name=publishChanges]').disabled"),true);
  await button('Save private changes');
  await text('Customer Dashboard');
  await button('Unpublish');
  await until("document.querySelector('dialog[open]')?.innerText.includes('Fictional Garden') && document.activeElement.textContent.trim()==='Cancel'",'unpublish confirmation defaults to Cancel');
  assert.match(await evaluate("document.querySelector('dialog[open]').innerText"),/Guests will lose access/);
  await press('Escape');
  await until("!document.querySelector('dialog[open]')",'dismiss unpublish');
  await button('Unpublish');
  await button('Cancel');
  assert.equal((await api('events')).find(item=>item.id===first.id).published,1);
  await profile('guest');
  await go('/i/'+first.id);
  await text('Fictional Garden');
  assert.equal(await evaluate("document.body.innerText.includes('Unpublished studio edit')"),false);

  await profile('buyerB',320);
  await mobileViewport(320,640);
  await account('buyerB');
  const other=await checkOrders([await buy('marigold-veranda',{touch:true}),await buy('moonlit-regatta',{touch:true})]);
  assert.equal(await evaluate("document.body.innerText.includes('Fictional Garden')"),false);
  assert.ok((await api('events')).every(event=>event.replies.length===0));
  await profile('buyerA');
  const own=await checkOrders([first,await buy('moonlit-regatta')]);
  assert.ok(own.every(order=>!other.some(row=>row.orderId===order.orderId)));
  await evaluate(`(()=>{
    const panel=Array.from(document.querySelectorAll('app-order-panel')).find(e=>e.textContent.includes('Standard order'));
    panel.dataset.test='target';
    panel.querySelectorAll('details').forEach(e=>e.open=true);
  })()`);
  const refund='[data-test=target] details details ';
  await fill(refund+'select','Service issue');
  await checkNames('customer refund');
  await click(refund+'input[type=checkbox]');
  await button('Submit refund request');
  await until("document.body.textContent.includes('Awaiting studio review')",'refund request');

  await reviewer('ReviewerOne','endorse');
  await reviewer('ReviewerTwo','refund');
  await button('Audit');
  await see('#panel-Audit article');
  await fill('#panel-Audit input','no-such-action-12345');
  await until("!document.querySelector('#panel-Audit article')",'audit filter');
  await fill('#panel-Audit input','');
  await see('#panel-Audit article');
  await checkNames('admin audit');
  await button('Finance');
  await button('Transactions');
  await see('app-transactions .totals');
  const amounts=selector=>evaluate(`Array.from(document.querySelectorAll(${JSON.stringify(selector)}),e=>e.textContent.trim())`);
  // Four purchases, four cancellations, four declines and one refund.
  const totals=await amounts('app-transactions .totals strong');
  assert.deepEqual(totals.slice(0,2),['13','4']);
  await button('Financials');
  await see('app-financials .metrics');
  assert.deepEqual((await amounts('app-financials .metrics dd')).slice(0,3),['₹600.06','₹100.01','₹500.05']);
  await button('Reconcile');
  await button('Generate practice rows');
  await button('Compare with studio');
  await text('5 matched · 0 to review');
  assert.deepEqual(await amounts('app-reconciliation dl dd'),['₹500.05','₹500.05','₹0.00']);
  await button('Settlements');
  await button('Day 4');
  await text('Batch C arrived late');
  const settlement=await checkNames('settlements');
  settlement('button',/^Day 4$/,'pressed','true');

  await profile('buyerA');
  await go('/dashboard');
  await until("document.body.textContent.includes('Full refund simulated')",'completed refund');
  assert.equal(await evaluate("document.querySelectorAll('app-order-document').length"),3);
  // Inspect the generated files in memory. Nothing enters the user's Downloads folder.
  await evaluate(`(()=>{
    const panel=Array.from(document.querySelectorAll('app-order-panel')).find(e=>e.textContent.includes('Full refund simulated'));
    panel.querySelector('details').open=true;
    window.testDocuments=[];
    HTMLAnchorElement.prototype.click=async function(){
      if(this.download && this.href.startsWith('blob:')){
        const html=await (await fetch(this.href)).text();
        window.testDocuments.push({name:this.download,html});
      }
    };
    panel.querySelectorAll('app-order-document button').forEach(button=>button.click());
  })()`);
  await until('window.testDocuments.length===2','invoice and credit note');
  const documents=await evaluate('window.testDocuments');
  const invoice=documents.find(doc=>doc.name.startsWith('SIM-INV-'));
  const credit=documents.find(doc=>doc.name.startsWith('SIM-CR-'));
  assert.ok(invoice && credit && credit.html.includes(invoice.name.replace('.html','')));
  assert.ok(invoice.html.includes('₹100.01') && credit.html.includes('−₹100.01'));
  await go(first.link);
  await until("document.querySelector('input[name=venue]')?.value==='Unpublished studio edit'",'refund preserves private draft');
  await contact('','Order help','Fictional delivery question');
  await contact('?custom=yes','Garden commission','A private celebration in May');
  await go('/dashboard');
  await thread('Garden commission');
  await profile('guest');
  await contact('?complaint=yes',null,'Fictional training report');
  await profile('ReviewerTwo');
  await go('/admin');
  await thread('Copyright complaint');
  await text('Fictional training report');
  await thread('Order help');
  await fill('app-inbox textarea','Fictional support reply');
  await fill('app-inbox select','For review');
  await button('Post update');
  await text('Fictional support reply');
  await thread('Garden commission');
  const staff='ReviewerTwo', buyer='buyerA';
  await commission(staff,'Share proposal','Proposal ready','One original layout and one revision');
  await commission(buyer,'Simulate 50% advance','Advance recorded');
  await commission(staff,'Share private preview','Preview ready','First layout');
  await commission(buyer,'Request revision','Revision requested','Move the date');
  await commission(staff,'Share private preview','Preview ready','Second layout');
  await commission(buyer,'Accept preview','Preview accepted');
  await commission(buyer,'Simulate 50% balance','Balance recorded');
  await commission(buyer,'Authorize release','Ready for assisted release');
  await commission(staff,'Simulate assisted release','Release simulated');
  await text('100% paid');
  await profile(buyer);
  await thread('Order help');
  await text('Fictional support reply');
  assert.ok(!(await api('inbox')).some(item=>item.subject==='Copyright complaint'));
  // Change accounts in the same browser context and check the old dashboard is gone.
  await button('Log out');
  await until("location.pathname==='/'",'buyer sign out');
  await account('buyerB');
  await see('app-order-panel');
  assert.equal((await api('inbox')).length,0);
  assert.equal(await evaluate("document.body.textContent.includes('Fictional Garden')"),false);
  assert.equal(await evaluate("document.body.textContent.includes('Full refund simulated')"),false);
  assert.ok((await api('orders')).every(order=>other.some(row=>row.orderId===order.orderId)));
  // Reset from a signed-out context. Both existing buyer B sessions must end.
  await profile('recovery',320);
  await go('/recover');
  await verifyEmail('buyerB');
  await checkNames('password recovery');
  passwords.set('buyerB',randomUUID());
  await fill('input[name=password]',passwords.get('buyerB'));
  await click('button.primary');
  await text('Password changed.');
  for (const session of ['buyerA','buyerB']) {
    await profile(session);
    assert.equal(await api('me'),null);
  }
  await profile('recovery');
  await account('buyerA',null,'marigold-veranda');
  assert.equal((await api('orders')).length,2);
  await profile('guest');
  await go('/i/'+first.id);
  await text('Fictional Garden');
});
