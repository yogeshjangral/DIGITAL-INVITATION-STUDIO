// A new process per scan keeps the register, lockfile and evidence fresh.
// Only this public projection crosses the admin API or the editor process boundary.
const {inventory,draftInventory}=require('./check-assets.cjs');
const {check}=require('./check-licenses.cjs');
const {template,assess,prerequisites,readEvidence}=require('./check-commercial.cjs');
const register=require('../asset-register.json');

function expiryAlert(expires,today) {
  if (!expires) return null;
  const days=(Date.parse(expires)-Date.parse(today))/86400000;
  if (days<0 || days>30) return null;
  return {days,threshold:days<=7?7:days<=15?15:30};
}

function report() {
  const checkedAt=new Date().toISOString();
  const today=checkedAt.slice(0,10);
  const required=template();
  const {actual,problems}=inventory();
  const issues=[];
  let supplied;
  try { supplied=readEvidence(); }
  catch { issues.push('Configure a private evidence directory with a readable reviews.json file.'); }
  const evidenceUnreadable=!!process.env.STUDIO_EVIDENCE_DIR &&
    (!supplied?.reviews || typeof supplied.reviews!=='object' || Array.isArray(supplied.reviews));
  if (supplied) issues.push(...prerequisites(required,supplied,process.env.STUDIO_COPYRIGHT_EMAIL));
  const current=supplied?.fingerprint===required.fingerprint;
  const checks={};
  const alerts=[];
  for (const [key,expected] of Object.entries(required.reviews)) {
    const state=assess(expected,supplied?.reviews?.[key],process.env.STUDIO_EVIDENCE_DIR,today);
    if(state.status==='approved' && !current) {
      state.status='unverified';
      state.reason='The project has changed since approval. Renew the review.';
    }
    checks[key]=state;
    const alert=expiryAlert(state.expires,today);
    if(alert) alerts.push({key,expires:state.expires,...alert});
  }
  alerts.sort((a,b)=>a.days-b.days);
  const assets=[];
  for(const file of new Set([...actual,...problems.keys()])) {
    const group=register.files[file]?.group;
    const keys=['assets/'+group,'image-search/'+file];
    const reviews=keys.map(key=>checks[key]).filter(Boolean);
    const worst=reviews.find(r=>r.status==='blocked') || reviews.find(r=>r.status==='unverified') || reviews[0];
    const expires=reviews.map(r=>r.expires).filter(Boolean).sort()[0] || null;
    const problem=problems.get(file);
    const state=worst?.status==='blocked' && problem?.status!=='blocked' ? worst : problem ?? worst;
    assets.push({file,group:group || 'unregistered',status:state.status,reason:state.reason,expires,problem:!!problem});
  }
  let dependencies;
  try {
    check({quiet:true});
    dependencies=Object.keys(require('../package-lock.json').packages).length-1;
  } catch {
    issues.push('Dependency checks failed. Run npm run check:licenses and resolve the reported packages.');
    dependencies=null;
  }
  // A standalone register never grants approval or contributes files to a release.
  // Explicit restrictions and expired evidence still apply to development.
  const drafts=draftInventory();
  for (const draft of drafts) {
    for (const item of draft.assets) {
      for (const key of ['assets/'+draft.dir,'image-search/'+item.file]) {
        const state=assess({permissions:{}},supplied?.reviews?.[key],process.env.STUDIO_EVIDENCE_DIR,today);
        if (state.status==='blocked') Object.assign(item,state,{problem:true});
      }
    }
  }
  const reviews=Object.entries(checks).map(([key,state])=>({key,...state}));
  const ready=!issues.length && [...reviews,...assets].every(item=>item.status==='approved');
  return {checkedAt,ready,dependencies,issues,assets,drafts,reviews,alerts,evidenceUnreadable};
}

if(require.main===module) process.stdout.write(JSON.stringify(report()));
module.exports={report,expiryAlert};
