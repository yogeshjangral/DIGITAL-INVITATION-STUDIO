import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { createReadinessProbe } from './health.mjs';
import { readiness } from '../tools/check-readiness.mjs';
import { accountConfig, mailDelivery } from './account-server.mjs';
import {previewPrices} from '../tools/policy-preview.mjs';
import {policyIssues} from './hosting-policy.mjs';
import blankPolicy from '../docs/hosting-policy.example.json' with {type:'json'};

test('unapproved terms have no default prices and policy feedback contains only known keys',()=>{
  assert.ok(policyIssues(blankPolicy).includes('Premium.basePaise'));
  const plan={basePaise:1234,monthlyPaise:100,includedMonths:2,prepareDays:7,editDays:3,reminderDays:null};
  const policy={version:'fixture',termsVersion:'review',currency:'INR',effectiveFrom:1,validUntil:2,
    Standard:plan,Premium:{...plan,lifetimePaise:null}};
  assert.deepEqual(policyIssues(policy),[]);
  const calendar={...plan,editDays:null,editMonths:plan.includedMonths};
  assert.deepEqual(policyIssues({...policy,Standard:calendar}),[]);
  for(const invalid of [{editDays:1},{editMonths:1},{editMonths:0},{editMonths:'2'}])
    assert.deepEqual(policyIssues({...policy,Standard:{...calendar,...invalid}}),['Standard.editMonths']);
  assert.deepEqual(policyIssues({...policy,validUntil:1,Standard:{...plan,basePaise:'private',editDays:1.2},
    Premium:{...plan,lifetimePaise:0}}),['validUntil','Standard.basePaise','Standard.editDays','Premium.lifetimePaise']);
});

test('offline policy preview separates original purchases, renewals and lifetime upgrades',()=>{
  const plan={basePaise:20002,monthlyPaise:333,includedMonths:3,prepareDays:10,editDays:2,reminderDays:null};
  const candidate={version:'draft',termsVersion:'fixture',currency:'INR',effectiveFrom:1,validUntil:1000,
    Standard:{...plan,basePaise:10001},Premium:{...plan,lifetimePaise:4444}};
  assert.deepEqual(previewPrices(candidate),[
    {tier:'Standard',includedMonths:3,basePaise:10001,withOneExtraMonthPaise:10334,
      extendOneMonthPaise:333,withLifetimePaise:null,lifetimeUpgradePaise:null},
    {tier:'Premium',includedMonths:3,basePaise:20002,withOneExtraMonthPaise:20335,
      extendOneMonthPaise:333,withLifetimePaise:24446,lifetimeUpgradePaise:4444}
  ]);
  assert.throws(()=>previewPrices(blankPolicy));
  assert.throws(()=>previewPrices({...candidate,Standard:{...plan,basePaise:Number.MAX_SAFE_INTEGER}}));
  assert.throws(()=>previewPrices({...candidate,Standard:{...plan,lifetimePaise:1}}));
  const [,disabled]=previewPrices({...candidate,Premium:{...plan,lifetimePaise:null,includedMonths:99999}});
  assert.equal(disabled.withOneExtraMonthPaise,null);
  assert.equal(disabled.withLifetimePaise,null);
  assert.equal(disabled.lifetimeUpgradePaise,null);
});

test('account configuration isolates local settings and requires TLS and a dedicated database',()=>{
  const env={NODE_ENV:'production',ACCOUNT_ORIGIN:'https://studio.example.test',ACCOUNT_MAIL_URL:'https://mail.example.test/send',
    ACCOUNT_MAIL_TOKEN:'fixture',ACCOUNT_PORT:'4550',ACCOUNT_DB_HOST:'db.example.test',ACCOUNT_DB_NAME:'accounts',
    ACCOUNT_STATE_KEY:'ab'.repeat(32),ACCOUNT_DB_USER:'app',ACCOUNT_DB_PASSWORD:'fixture'};
  assert.equal(accountConfig(env).db.ssl.rejectUnauthorized,true);
  for (const change of [{NODE_ENV:'test'},{STUDIO_LOCAL_CODES:'1'},{STUDIO_TEST_BASE_MONTHS:'1'},
    {ACCOUNT_STATE_KEY:''},{ACCOUNT_STATE_KEY:'bad'},{ACCOUNT_MAIL_TOKEN:'ab'.repeat(32)},{ACCOUNT_MAIL_TOKEN:''},{ACCOUNT_DB_NAME:'studio_dev'},{ACCOUNT_ORIGIN:'http://studio.example.test'},
    {ACCOUNT_MAIL_URL:'https://mail.example.test/send?secret=x'}]) assert.throws(()=>accountConfig({...env,...change}));
});

test('mail relay sends only verification fields and accepts only the agreed response',async()=>{
  const signal=new AbortController().signal;
  const message={id:'challenge',to:'user@example.test',purpose:'recover',code:'00123456',expires:100};
  for (const status of [202,200,302,503]) {
    const deliver=mailDelivery({relay:'https://mail.example.test',secret:'fixture'},async(url,options)=>{
      assert.equal(options.signal,signal);
      assert.equal(options.redirect,'error');
      assert.equal(options.headers['Idempotency-Key'],message.id);
      assert.deepEqual(JSON.parse(options.body),{to:message.to,purpose:message.purpose,code:message.code,expires:100});
      return new Response(null,{status});
    });
    if (status===202) await deliver(message,signal);
    else await assert.rejects(deliver(message,signal),/not accepted/);
  }
});

test('local entry points reject production before storage initialization',t=>{
  const root=mkdtempSync(join(tmpdir(),'studio-runtime-'));
  t.after(()=>rmSync(root,{recursive:true,force:true,maxRetries:3}));
  const env={...process.env,STUDIO_DATABASE:'sqlite',STUDIO_AUTH_DIR:root,STUDIO_DATA:root,
    STUDIO_LOCAL_CODES:'1',STUDIO_TEST_RATES:'100,200,1,5'};
  for (const [mode,...args] of [
    ['production','server/api.mjs'],
    [' Production ','server/dev.mjs','--api-only'],
    ['production','tools/beta.mjs','--serve'],
    ['production','server/postgres/rehearse.mjs','--serve'],
    ['staging','server/api.mjs']
  ]) {
    const result=spawnSync(process.execPath,args,{env:{...env,NODE_ENV:mode},
      cwd:new URL('../',import.meta.url),encoding:'utf8',timeout:8000,windowsHide:true});
    assert.equal(result.status,1,args[0]);
    assert.match(result.stderr,/Error: Local Studio runtime only/);
    assert.deepEqual(readdirSync(root),[]);
  }
});

test('site composition imports without local files or network and requires separate service pools',t=>{
  const root=mkdtempSync(join(tmpdir(),'studio-import-'));
  t.after(()=>rmSync(root,{recursive:true,force:true,maxRetries:3}));
  const probe=`
    import assert from 'node:assert/strict';
    import {siteServer} from './server/site-server.mjs';
    import {store,withSiteStore} from './server/site-store.mjs';
    const accounts={get:()=>({ok:1})},site={get:()=>({ok:2})};
    const options={origin:'https://studio.example.test',stateKey:'cd'.repeat(32),accounts,site,
      deliver:async()=>{}};
    assert.throws(()=>siteServer({...options,site:accounts}));
    assert.throws(()=>siteServer({...options,origin:'http://studio.example.test'}));
    assert.throws(()=>siteServer({...options,deliver:null}));
    assert.equal(siteServer(options).listening,false);
    assert.throws(()=>store.get('unbound'));
    const results=await Promise.all([site,accounts].map(pool=>withSiteStore(pool,async()=>{
      await new Promise(resolve=>setImmediate(resolve));
      return store.get('probe').ok;
    })));
    assert.deepEqual(results,[2,1]);
    assert.throws(()=>store.get('unbound'));
  `;
  const result=spawnSync(process.execPath,['--input-type=module','-e',probe],{
    env:{...process.env,NODE_ENV:'production',STUDIO_DATA:root,STUDIO_AUTH_DIR:root,STUDIO_DATABASE:'invalid'},
    cwd:new URL('../',import.meta.url),encoding:'utf8',timeout:8000,windowsHide:true});
  assert.equal(result.status,0,result.stderr);
  assert.deepEqual(readdirSync(root),[]);
});

test('PostgreSQL startup bounds temporary retries and rejects credentials and incompatible schemas immediately',async t=>{
  const {default:pg}=await import('pg');
  const {connect}=await import('./postgres/store.mts');
  for (const [key,value] of Object.entries({STUDIO_PG_PORT:'5432',STUDIO_PG_PASSWORD:'fixture'})) {
    const prior=process.env[key];
    t.after(()=>{if (prior===undefined) delete process.env[key]; else process.env[key]=prior;});
    process.env[key]=value;
  }
  const warning=t.mock.method(console,'warn',()=>{});
  let code='ECONNREFUSED',calls=0;
  t.mock.method(pg.Pool.prototype,'query',async sql=>{
    assert.equal(sql,'SELECT version FROM studio.schema_version');
    calls++;
    if (code) throw Object.assign(Error('Test database unavailable'),{code});
    return {rows:[{version:2}]};
  });
  await assert.rejects(connect(),{code:'ECONNREFUSED'});
  assert.equal(calls,5);
  calls=0;
  code='28P01';
  await assert.rejects(connect(),{code:'28P01'});
  assert.equal(calls,1);
  calls=0;
  code=null;
  await assert.rejects(connect(),/Unsupported studio schema/);
  assert.equal(calls,1);
  assert.equal(warning.mock.callCount(),4);
});

test('concurrent and timed-out health requests share one database check and recover',async()=>{
  let calls=0,finish;
  const ready=createReadinessProbe({get:()=>{
    calls++;
    return new Promise(resolve=>{finish=resolve;});
  }},30);
  assert.deepEqual(await Promise.all([ready(),ready()]),[false,false]);
  assert.equal(calls,1);
  const recovery=ready();
  finish({ok:1});
  assert.equal(await recovery,true);
  assert.equal(calls,1);
  const next=ready();
  await Promise.resolve();
  assert.equal(calls,2);
  finish({ok:0});
  assert.equal(await next,false);
});

test('readiness errors and missing results do not expose store details',async()=>{
  const results=[()=>{throw Error('private path');},()=>undefined,()=>({ok:1})];
  const ready=createReadinessProbe({get:()=>results.shift()()});
  assert.equal(await ready(),false);
  assert.equal(await ready(),false);
  assert.equal(await ready(),true);
});

test('release report lists setting names only and keeps runtime and rights separate',()=>{
  const scan=()=>({ready:false,evidenceUnreadable:true,
    assets:[{file:'private-file',status:'blocked'}],
    reviews:['assets/private-group','ip-india/private-title','image-search/private-image','ip-lawyer-review']
      .map(key=>({key,status:'unverified',reason:'private-reason'}))});
  const result=readiness({STUDIO_TEST_RATES:'private-value',STUDIO_PG_PASSWORD:'private-value',
    STUDIO_TEST_BASE_MONTHS:'private-value',STUDIO_TEST_CLOCK:'private-value',
    STUDIO_EVIDENCE_DIR:'private-path'},args=>args[0]==='--test',scan);
  assert.deepEqual(result.localSettings,['STUDIO_TEST_RATES','STUDIO_TEST_BASE_MONTHS','STUDIO_TEST_CLOCK','STUDIO_PG_PASSWORD']);
  assert.doesNotMatch(JSON.stringify(result),/private-/);
  assert.equal(result.runtimeChecks,'passed');
  assert.equal(result.commercialChecks,'blocked');
  assert.equal(result.rights.evidence,'unreadable');
  assert.equal(result.rights.assets.blocked,1);
  assert.equal(result.rights.reviews.unverified,4);
  for (const group of Object.values(result.rights.groups)) assert.equal(group.unverified,1);
  assert.equal(readiness({},()=>false,scan).runtimeChecks,'failed');
  assert.equal(readiness({},()=>false,scan).rights.evidence,'unconfigured');
});

test('rights diagnostics cannot approve deployment or expose failed scan details',()=>{
  for (const scan of [()=>{throw Error('private-error');},()=>({assets:[],reviews:[{key:'private',status:'unknown'}]})]) {
    const result=readiness({},()=>true,scan);
    assert.equal(result.rights.ready,false);
    assert.equal(result.rights.evidence,'scan failed');
    assert.doesNotMatch(JSON.stringify(result),/private/);
  }
  const result=readiness({STUDIO_EVIDENCE_DIR:'private-path'},()=>true,()=>({
    ready:true,assets:[{status:'approved'}],reviews:[{key:'assets/font',status:'approved'}]
  }));
  assert.equal(result.rights.evidence,'readable');
  assert.equal(result.rights.groups.media.approved,1);
  assert.equal(result.runtime,'local-only');
  assert.ok(result.blockers.some(reason=>reason.includes('production API')));
});
