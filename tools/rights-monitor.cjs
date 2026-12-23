const fs=require('node:fs');
const {draftRoots}=require('./check-assets.cjs');
const path=require('node:path');
const {execFile}=require('node:child_process');
const {promisify}=require('node:util');
const run=promisify(execFile);
const scan=async()=>{
  const {stdout}=await run(process.execPath,[path.join(__dirname,'rights-report.cjs')],{
    windowsHide:true,timeout:30000,maxBuffer:4*1024*1024
  });
  return JSON.parse(stdout);
};

function notifications(report,previous,changed=[]) {
  const messages=[];
  const add=(file,text,level='warning')=>messages.push({file,text,level});
  const touched=new Set(changed);
  const allAssets=data=>[...data.assets,...(data.drafts || []).flatMap(draft=>draft.assets)];
  const old=new Map(previous && allAssets(previous).map(row=>[row.file,row]));
  for(const row of allAssets(report)) {
    const before=old.get(row.file);
    const important=row.problem || row.status==='blocked' || touched.has(row.file) || (previous && before?.status!==row.status);
    if(!important || (!touched.has(row.file) && before && before.reason===row.reason && before.status===row.status)) continue;
    if(row.status==='approved') add(row.file,'Registered evidence verified.','info');
    else add(row.file,'Do not use commercially. '+row.reason,row.status==='blocked'?'error':'warning');
  }
  if(report.dependencies===null && (!previous || previous.dependencies!==null || changed.some(f=>f.startsWith('package')))) {
    add('package-lock.json','Dependency licenses failed. Run npm run check:licenses for details.','error');
  }
  for(const alert of report.alerts) {
    if(previous?.alerts.some(a=>a.key===alert.key && a.threshold===alert.threshold && a.expires===alert.expires)) continue;
    add('asset-register.json',alert.key+' expires '+alert.expires+' UTC ('+alert.days+' days left). Renew before expiry.');
  }
  for(const review of report.reviews) {
    if(review.status==='blocked' && !previous?.reviews.some(r=>r.key===review.key && r.reason===review.reason)) {
      add('asset-register.json',review.key+' — '+review.reason,'error');
    }
  }
  if(!report.ready) {
    for(const file of changed) {
      if(/^src\/.+\.(?:html|css|scss|ts|js)$/.test(file) && !file.endsWith('.spec.ts') ||
         /^tools\/(?:draw-art|render-landscapes|verify-scores)\.cjs$/.test(file)) {
        add(file,'Source changed. Check any new artwork, templates, copy or music before release.');
      }
    }
  }
  if(!previous || report.ready!==previous.ready || changed.some(file=>file==='asset-register.json' || file==='reviews.json')) {
    const pending=report.assets.filter(row=>row.status!=='approved').length;
    if(report.ready) add('asset-register.json','Recorded evidence checks passed. Run the commercial gate before release.','info');
    else add('asset-register.json','Commercial release blocked. '+pending+' of '+report.assets.length+
      ' files need review. '+(report.issues[0] || 'Open Admin for details.'));
  }
  return messages;
}

function print(messages) {
  if(!messages.length) return;
  if(process.argv.includes('--json')) { console.log(JSON.stringify(messages)); return; }
  for (const {file,text,level} of messages) {
    const line='[Copyright '+level+'] '+file+' — '+text;
    console.log(line.replace(/[\x00-\x1f\x7f]/g,' '));
  }
}
function watch(send=print) {
  const dirty=new Set();
  let running=false,closed=false,timer,previous;
  async function refresh() {
    if(running || closed) return;
    running=true;
    const changed=[...dirty];
    dirty.clear();
    try {
      const result=await scan();
      if(!closed) send(notifications(result,previous,changed));
      previous=result;
    } catch {
      send([{file:'asset-register.json',level:'error',text:'Rights scan failed. Check the register and package files. Do not release.'}]);
      previous=undefined;
    } finally {
      running=false;
      if(dirty.size && !closed) queue();
    }
  }
  function queue(file) {
    if(file) dirty.add(file);
    clearTimeout(timer);
    timer=setTimeout(refresh,400);
  }
  const watchers=new Set();
  function listen(dir,recursive,handler) {
    const warn=()=>send([{file:'asset-register.json',level:'error',text:'File monitoring interrupted. Restart the watcher.'}]);
    try {
      const watcher=fs.watch(dir,{recursive},(_,name)=>handler(name?.replaceAll('\\','/')));
      watchers.add(watcher);
      watcher.on('error',warn).on('close',()=>watchers.delete(watcher));
      return watcher;
    }
    catch { warn(); }
  }
  const dirs=['src','tools','server','rights','public',...draftRoots];
  const nested=new Map();
  function attach(dir) {
    nested.get(dir)?.close();
    if(fs.existsSync(dir)) {
      const watcher=listen(dir,true,name=>queue(name?dir+'/'+name:dir));
      if(watcher) nested.set(dir,watcher);
    }
  }
  dirs.forEach(attach);
  listen('.',false,name=>{
    if(dirs.includes(name)) attach(name);
    if(!name || /^(?:asset-register|package(?:-lock)?|angular|tsconfig(?:\.app)?|\.postcssrc)\.json$/.test(name) || dirs.includes(name)) queue(name);
  });
  if(process.env.STUDIO_EVIDENCE_DIR && fs.existsSync(process.env.STUDIO_EVIDENCE_DIR)) {
    listen(process.env.STUDIO_EVIDENCE_DIR,false,()=>queue('reviews.json'));
  }
  // Refresh across UTC date changes and recover from missed filesystem events.
  const interval=setInterval(()=>queue(),15*60*1000);
  void refresh();
  return ()=>{closed=true;clearInterval(interval);clearTimeout(timer);watchers.forEach(w=>w.close());};
}
if(require.main===module) {
  if(process.argv.includes('--once')) {
    scan().then(result=>{
      print(notifications(result));
      for(const row of result.assets) console.log(row.status.toUpperCase(),row.file,row.reason);
      for (const draft of result.drafts) {
        for (const row of draft.assets) console.log(row.status.toUpperCase(),row.file,row.reason);
      }
      if(!result.ready || result.drafts.some(draft=>draft.assets.some(row=>row.problem))) process.exitCode=1;
    }).catch(()=>{console.error('Rights scan failed. Do not release.');process.exitCode=1;});
  } else {
    const close=watch();
    if(process.argv.includes('--json')) {
      process.stdin.once('end',close);
      process.stdin.resume();
    }
    process.once('SIGINT',close);
    process.once('SIGTERM',close);
  }
}
module.exports={scan,watch,notifications};
