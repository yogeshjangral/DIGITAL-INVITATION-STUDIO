const {test}=require('node:test');
const assert=require('node:assert/strict');
const {basename}=require('node:path');
const {template,validate,worksheet}=require('./check-commercial.cjs');
const {permitted}=require('./check-licenses.cjs');
const {retired,digest,sha256,walk}=require('./check-assets.cjs');
const {files,groups}=require('../asset-register.json');
const {expiryAlert}=require('./rights-report.cjs');
const {notifications}=require('./rights-monitor.cjs');
const {assess}=require('./check-commercial.cjs');
const {sourceReviews}=require('./rights-staged.cjs');

test('staged website renderers and registered sources trigger the relevant reviews',()=>{
  for(const name of ['venue.ts','collection-art.ts','cover.ts','hosted.css','teaser.ts']) {
    const keys=sourceReviews(['src/app/shared/experience/websites/'+name]);
    assert.ok(keys.has('motion-and-layout-review'));
    assert.ok(keys.has('contributors-and-software'));
  }
  assert.ok(sourceReviews(['src/app/core/template-engine.ts']).has('motion-and-layout-review'));
  assert.ok(sourceReviews(['src/app/core/product-release.mjs']).has('motion-and-layout-review'));
  const music=sourceReviews(['src/app/shared/experience/soundtrack.ts']);
  for(const group of ['music','films','dance','cake']) assert.ok(music.has('assets/'+group));
  assert.ok(sourceReviews(['src/app/shared/ui/brand-logo.ts']).has('assets/icons'));
  assert.equal(sourceReviews(['docs/README.md']).size,0);
});

test('inline SVG artwork is listed in the source register',()=>{
  const fs=require('node:fs');
  for(const file of walk('src/app')) {
    if(!/\.(html|ts)$/.test(file) || file.endsWith('.spec.ts')) continue;
    if(/<svg\b/i.test(fs.readFileSync(file,'utf8'))) assert.ok(groups.icons.sources.includes(file),file);
  }
});

test('sample films contain only their assigned AAC packets and intros stay silent',async()=>{
  const fs=require('node:fs');
  const {Input,MP4,BufferSource,EncodedPacketSink}=await import('mediabunny');
  async function audio(file) {
    const input=new Input({formats:[MP4],source:new BufferSource(fs.readFileSync(file))});
    try {
      const tracks=await input.getAudioTracks();
      if (!tracks.length) return [];
      assert.equal(tracks.length,1,file);
      assert.equal(tracks[0].codec,'aac',file);
      const hashes=[];
      for await (const packet of new EncodedPacketSink(tracks[0]).packets()) {
        // The export path skips negative-timestamp encoder priming in the source score.
        if (packet.timestamp<0 && file.endsWith('.m4a')) continue;
        hashes.push(sha256(packet.data));
      }
      return hashes;
    } finally { input.dispose(); }
  }
  const waltz=await audio('src/assets/music/waltz.m4a');
  const candlelight=await audio('src/assets/music/candlelight.m4a');
  assert.ok(waltz.length && candlelight.length);
  for(const [file,record] of Object.entries(files)) {
    if(!file.startsWith('src/assets/videos/') || !file.endsWith('.mp4')) continue;
    const expected=file.endsWith('-intro.mp4')?[]:record.group==='cake'?candlelight:waltz;
    const actual=await audio(file);
    assert.equal(actual.length,expected.length,file);
    assert.ok(actual.every((hash,i)=>hash===expected[i]),file);
  }
});

test('expiry notifications use UTC days and only repeat when crossing a threshold',()=>{
  const until='2027-01-01';
  const alert=date=>expiryAlert(until,date);
  assert.equal(alert('2026-12-01'),null);
  assert.equal(alert('2026-12-02').threshold,30);
  assert.equal(alert('2026-12-17').threshold,15);
  assert.equal(alert('2026-12-25').threshold,7);
  assert.equal(alert('2027-01-01').days,0);
  assert.equal(alert('2027-01-02'),null);
  assert.equal(expiryAlert(null,'2027-01-01'),null);
  const state=day=>({ready:false,assets:[],reviews:[],dependencies:1,issues:[],alerts:[{key:'score',expires:until,...alert(day)}]});
  assert.equal(notifications(state('2026-12-03'),state('2026-12-02')).length,0);
  assert.equal(notifications(state('2026-12-17'),state('2026-12-16')).length,1);
  assert.equal(assess({}, {validThrough:until}, '', '2027-01-02').status,'blocked');
  assert.equal(assess({}, {blocked:true}, '', '2027-01-02').status,'blocked');
});

test('a new image produces a file-specific warning and a cleared warning does not repeat',()=>{
  const before={ready:false,assets:[],reviews:[],alerts:[],issues:[],dependencies:1};
  const file='src/assets/new.png';
  const after={...before,assets:[{file,status:'unverified',reason:'Missing source',problem:true}]};
  const [warning]=notifications(after,before,[file]);
  assert.equal(warning.file,file);
  assert.match(warning.text,/Do not use commercially/);
  assert.equal(notifications(after,after).length,0);
  const template='src/app/features/templates/new-design.ts';
  assert.equal(notifications(before,before,[template])[0].file,template);
  assert.equal(notifications({...before,dependencies:null},before)[0].level,'error');
});


// Tiny private checkout so a live watcher can observe real file and index changes
// without writing trial assets into the application or using customer evidence.
test('live detection, removal and staged checks use new bytes and fresh reviews', {timeout:60000}, async t=>{
  const fs=require('node:fs');
  const path=require('node:path');
  const {tmpdir}=require('node:os');
  const {execFileSync,spawn,spawnSync}=require('node:child_process');
  const {createInterface}=require('node:readline');
  const {once}=require('node:events');
  const root=fs.mkdtempSync(path.join(tmpdir(),'studio-test-'));
  const cwd=path.join(root,'project'),evidence=path.join(root,'evidence');
  const env={...process.env,STUDIO_EVIDENCE_DIR:evidence,STUDIO_COPYRIGHT_EMAIL:'review@unit.fixture'};
  for(const key of Object.keys(env)) if(key.startsWith('GIT_')) delete env[key];
  const opts={cwd,env,windowsHide:true,encoding:'utf8'};
  const write=(file,body)=>fs.writeFileSync(path.join(cwd,file),body);
  let watcher;
  t.after(()=>{
    watcher?.kill();
    fs.rmSync(root,{recursive:true,force:true});
  });
  for(const dir of ['tools','src/assets','src/app/core','src/styles','server','rights']) {
    fs.mkdirSync(path.join(cwd,dir),{recursive:true});
  }
  fs.mkdirSync(evidence);
  for(const file of ['check-commercial','check-licenses','check-assets','rights-report','rights-monitor','rights-staged']) {
    fs.copyFileSync('tools/'+file+'.cjs',path.join(cwd,'tools',file+'.cjs'));
  }
  for(const file of ['tsconfig.json','tsconfig.app.json','.postcssrc.json','package.json']) write(file,'{}');
  write('package-lock.json','{"packages":{"":{}}}');
  write('src/index.html','<title>Test</title>');
  write('src/styles/typography.css','');
  write('src/app/core/invitations.ts','');
  const font='node_modules/@fontsource/fixture';
  fs.mkdirSync(path.join(cwd,font),{recursive:true});
  write(font+'/LICENSE','Fixture notice');
  write('angular.json',JSON.stringify({projects:{studio:{architect:{build:{options:{
    assets:[{glob:'LICENSE',input:font,output:'assets/licenses/fixture'}]
  }}}}}}));
  write('rights/retired-images.json','{"retired":[]}');
  write('asset-register.json','{"groups":{},"files":{}}');
  const git=(...args)=>execFileSync('git',args,opts);
  git('init','--quiet');
  git('config','core.autocrlf','false');
  const cli=(...args)=>execFileSync(process.execPath,args,{...opts,stdio:'pipe'});
  const check=()=>cli('tools/rights-staged.cjs');
  const rejected=message=>assert.throws(check,err=>err.status===1 && err.stderr.includes(message));
  // Only the browser title is staged. No registered media or catalogue changes.
  git('add','src/index.html');
  const brand='ip-india/Test';
  const saveBrand=entry=>fs.writeFileSync(path.join(evidence,'reviews.json'),
    JSON.stringify({reviews:{[brand]:entry}}));
  saveBrand({blocked:true});
  rejected(brand);
  saveBrand({validThrough:'2020-01-01'});
  rejected('expired');
  saveBrand({});
  const titleWarning=spawnSync(process.execPath,['tools/rights-staged.cjs'],opts);
  assert.equal(titleWarning.status,0,titleWarning.stderr);
  assert.ok(titleWarning.stderr.includes(brand));
  write('src/index.html','<title>Other</title>');
  rejected('staged and checked versions differ');
  write('src/index.html','<title>Test</title>');
  fs.unlinkSync(path.join(evidence,'reviews.json'));
  git('add','.');
  watcher=spawn(process.execPath,['tools/rights-monitor.cjs','--json'],opts);
  const lines=createInterface({input:watcher.stdout});
  const next=async()=>JSON.parse((await once(lines,'line'))[0]);
  await next();
  const file='src/assets/probe.png';
  write(file,'new artwork');
  const warning=(await next()).find(row=>row.file===file);
  assert.match(warning.text,/Do not use commercially/);
  watcher.kill();
  await once(watcher,'exit');
  git('add',file);
  rejected('Missing source');
  const register={groups:{drawn:{origin:'test',holder:'test',terms:'test',sources:['src/index.html']}},
    files:{[file]:{group:'drawn',sha256:digest(path.join(cwd,file))}}};
  write('asset-register.json',JSON.stringify(register));
  git('add','asset-register.json');
  rejected('Cannot read configured reviews');
  delete env.STUDIO_EVIDENCE_DIR;
  const pending=spawnSync(process.execPath,['tools/rights-staged.cjs'],opts);
  assert.equal(pending.status,0,pending.stderr);
  assert.match(pending.stderr,/Development commit allowed\. Do not publish/);
  assert.ok(pending.stderr.includes(file));
  assert.throws(()=>cli('tools/check-commercial.cjs'),/Commercial release blocked/);
  env.STUDIO_EVIDENCE_DIR=evidence;
  cli('tools/check-commercial.cjs','--template');
  const review=JSON.parse(fs.readFileSync(path.join(cwd,'out-tsc/review-template.json')));
  const worksheetText=fs.readFileSync(path.join(cwd,'out-tsc/review-worksheet.md'),'utf8');
  assert.ok(worksheetText.includes(review.fingerprint));
  assert.ok(!worksheetText.includes(evidence));
  const save=()=>fs.writeFileSync(path.join(evidence,'reviews.json'),JSON.stringify(review));
  save();
  check();
  assert.throws(()=>cli('tools/check-commercial.cjs'),/Approval or required permissions are missing/);
  review.reviews['motion-and-layout-review'].blocked=true;
  save();
  rejected('Permission denied');
  delete review.reviews['motion-and-layout-review'].blocked;
  const doc=path.join(evidence,'test.txt');
  fs.writeFileSync(doc,'unit test');
  for(const item of Object.values(review.reviews)) {
    Object.assign(item,{approved:true,date:'2020-01-01',validThrough:'perpetual',
      reviewer:'Test reviewer',document:'test.txt',sha256:digest(doc)});
    for(const key of Object.keys(item.permissions)) item.permissions[key]=true;
  }
  review.licensee='Test';
  review.mailbox=env.STUDIO_COPYRIGHT_EMAIL;
  save();
  check();
  const status=()=>JSON.parse(cli('tools/rights-report.cjs'));
  assert.equal(status().ready,true);
  await t.test('standalone media require matching staged records and never receive release approval',()=>{
    const dir='PRODUCT-DRAFTS/garden';
    const asset=dir+'/public/rose.png';
    const manifest=dir+'/asset-register.json';
    fs.mkdirSync(path.join(cwd,dir,'public'),{recursive:true});
    write(asset,'test rose');
    git('add',asset);
    rejected('Missing source');
    const draft={origin:'Fixture drawing',holder:'Pending',terms:'Private preview only',
      sources:['ORIGINS.md'],files:{'public/rose.png':{sha256:digest(path.join(cwd,asset))}}};
    function stageRegister() {
      write(manifest,JSON.stringify(draft));
      git('add',manifest);
    }
    stageRegister();
    rejected('registered source is missing');
    write(dir+'/ORIGINS.md','Fixture source');
    rejected('stage the matching standalone review inputs');
    git('add',dir);
    const allowed=spawnSync(process.execPath,['tools/rights-staged.cjs'],opts);
    assert.equal(allowed.status,0,allowed.stderr);
    assert.ok(allowed.stderr.includes(asset));
    assert.match(allowed.stderr,/Development commit allowed/);
    const report=status();
    assert.equal(report.drafts[0].assets[0].status,'unverified');
    assert.ok(!report.assets.some(row=>row.file===asset));
    assert.equal(report.ready,true,'A private draft cannot change the studio release');

    write(manifest,'{}');
    rejected('staged and checked versions differ');
    stageRegister();
    write(asset,'different');
    git('add',asset);
    rejected('File changed');
    write(asset,'test rose');
    git('add',asset);
    draft.blocked=true;
    stageRegister();
    rejected('Use restricted');
    delete draft.blocked;
    stageRegister();
    const key='image-search/'+asset;
    review.reviews[key]={blocked:true};
    save();
    rejected('Permission denied');
    review.reviews[key]={validThrough:'2020-01-01'};
    save();
    rejected('expired');
    delete review.reviews[key];
    save();
    draft.sources=['../not-local.md'];
    stageRegister();
    rejected('Invalid local path');
    draft.sources=['ORIGINS.md'];
    stageRegister();
    write(dir+'/public/extra.svg','test extra');
    git('add',dir);
    rejected('Missing source');
    fs.unlinkSync(path.join(cwd,dir,'public','extra.svg'));
    git('add',dir);
    check();
  });
  write(font+'/LICENSE','Changed fixture notice');
  assert.equal(status().ready,false,'Changed distributed license must invalidate the approved fingerprint');
  assert.throws(()=>cli('tools/check-commercial.cjs'),/stale release fingerprint/);
  write(font+'/LICENSE','Fixture notice');
  assert.equal(status().ready,true);
  fs.writeFileSync(doc,'altered');
  rejected('Evidence missing or changed');
  fs.writeFileSync(doc,'unit test');
  write(file,'changed');
  git('add',file);
  rejected('File changed');
  write(file,'new artwork');
  rejected('staged and checked versions differ');
  git('add',file);
  review.reviews['assets/drawn'].validThrough='2020-02-01';
  save();
  rejected('expired');
  assert.equal(status().assets[0].status,'blocked');
  fs.unlinkSync(path.join(cwd,file));
  assert.equal(status().assets[0].status,'blocked');
});

test('unrecognized or restricted license metadata needs review',()=>{
  assert.ok(permitted('mediabunny','MPL-2.0',false));
  assert.ok(permitted('caniuse-lite','CC-BY-4.0',true));
  assert.ok(!permitted('caniuse-lite','CC-BY-4.0',false));
  for(const value of ['UNLICENSED','MIT OR Proprietary',undefined,'MPL-2.0','OFL-1.1']) {
    assert.ok(!permitted('other',value,false));
  }
});

test('blank worksheet maps every review once and lists its registered file evidence',()=>{
  const required=template(), body=worksheet(required);
  const checklist=[...body.matchAll(/^- \[ \] `([^`]+)`/gm)].map(match=>match[1]);
  assert.deepEqual(checklist.sort(),Object.keys(required.reviews).sort());
  assert.ok(!body.includes('[x]'));
  for(const file of groups.font.sources.filter(source=>source.endsWith('/LICENSE'))) {
    assert.ok(body.includes('| `'+file+'` | `'+digest(file)+'` |'),file);
  }
  for(const [file,record] of Object.entries(files)) {
    const section=body.split('### assets/'+record.group+'\n')[1].split('\n##')[0];
    assert.ok(section.includes('| `'+file+'` | `'+record.sha256+'` |'),file);
    for(const source of groups[record.group].sources) assert.ok(section.includes(source),source);
    for(const permission of Object.keys(required.reviews['assets/'+record.group].permissions))
      assert.ok(section.includes(permission),permission);
  }
});

test('the release form includes every current illustration, brand, template and music right',()=>{
  const {reviews}=template();
  assert.equal(reviews['assets/font'].permissions.ownerApproval,false);
  const fontReview={approved:true,reviewer:'Fixture',date:'2020-01-01',validThrough:'perpetual',
    document:basename(__filename),sha256:digest(__filename),
    permissions:{fontRedistribution:true,exportedLettering:true}};
  assert.equal(assess(reviews['assets/font'],fontReview,__dirname,'2026-12-19').status,'unverified');
  for (const file of Object.keys(files)) {
    assert.ok(!retired.test(file));
    if (/\.(webp|svg)$/.test(file)) assert.equal(reviews['image-search/'+file].approved,false);
  }
  assert.equal(Object.keys(reviews).filter(k=>k.startsWith('ip-india/')).length,24);
  for (const name of ['Marigold Veranda','Moonlit Regatta','Amber Stepwell','Kite Picnic','Citrus Arcade','Jazz Atrium','Orbit of Roses','Cloud Cradle','Evening Lamps','Summit Lines','Harvest Table']) assert.equal(reviews['ip-india/'+name].approved,false);
  assert.equal(reviews['ip-india/Candlelight'].approved,false);
  assert.equal(reviews['ip-india/Digital Invitation Studio'].approved,false);
  for(const name of ['composition','master','synchronization','embeddedRedistribution','customerSharing']) {
    assert.equal(reviews['assets/music'].permissions[name],false);
  }
  const fingerprints=new Set(Object.values(files).map(record=>record.sha256));
  const history=require('../rights/retired-images.json').retired;
  assert.equal(history.length,17);
  for(const record of history) assert.ok(!fingerprints.has(record.retiredSha256));
  for (const file of ['hero-mobile.webp','swan-serenade-intro.mp4','moonlit-jali.mp4','flourish.svg','art-ruby-hour.webp']) {
    assert.ok(retired.test('src/assets/'+file));
  }
});

test('only a complete, current review with matching evidence passes',()=>{
  const required={fingerprint:'test',reviews:{score:{permissions:{composition:false,master:false}}}};
  const mailbox='rights@unit.fixture';
  const sample={fingerprint:'test',licensee:'Test fixture',mailbox,reviews:{score:{
    approved:true,reviewer:'Unit test',date:'2026-12-01',validThrough:'2026-12-17',
    permissions:{composition:true,master:true},document:basename(__filename),sha256:digest(__filename)
  }}};
  const check=data=>validate(required,data,__dirname,mailbox,'2026-12-17');
  assert.deepEqual(check(sample),[]);
  assert.ok(check(required).length);
  assert.ok(check({...sample,fingerprint:'different'}).length);
  assert.ok(check({...sample,mailbox:''}).length);
  assert.ok(check({...sample,reviews:{}}).length);
  for(const partial of [{approved:false},{reviewer:''},{date:'2026-12-18'},{validThrough:'2026-12-16'},
      {validThrough:'2027-02-30'},{permissions:{composition:true}},{document:'../other'},{sha256:'different'}]) {
    assert.ok(check({...sample,reviews:{score:{...sample.reviews.score,...partial}}}).length);
  }
});
