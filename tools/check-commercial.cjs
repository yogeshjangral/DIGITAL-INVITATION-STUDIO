// Validate reviewed evidence, never grant permission or infer it from a hash.
const fs=require('node:fs');
const path=require('node:path');
const {execFileSync}=require('node:child_process');
const {checkAssets,walk,sha256,digest}=require('./check-assets.cjs');
const {check:checkLicenses}=require('./check-licenses.cjs');
const register=require('../asset-register.json');

const scopes=['commercialTemplates','customization','guestHosting','sampleDownloads','customerExports','customerSharing'];
function template() {
  // Include inline SVG, CSS, motion code, copy and server terms in the reviewed version.
  const inputs=['package.json','package-lock.json','angular.json','asset-register.json','rights/retired-images.json','tsconfig.json','tsconfig.app.json','.postcssrc.json',
    ...walk('src').filter(file=>!file.startsWith('src/assets/')), ...walk('server'), ...walk('tools')];
  const fingerprint=sha256(JSON.stringify(inputs.sort().map(file=>[file,
    sha256(fs.readFileSync(file,'utf8').replaceAll('\r\n','\n'))])));
  const reviews={};
  const add=(key,rights=[])=>{
    reviews[key]={approved:false,reviewer:'',date:'',validThrough:'',document:'',sha256:'',
      permissions:Object.fromEntries(rights.map(right=>[right,false]))};
  };
  for (const group of new Set(Object.values(register.files).map(record=>record.group))) {
    add('assets/'+group,group==='music' ? [...scopes,'composition','master','synchronization','embeddedRedistribution'] :
      group==='font' ? ['fontRedistribution','exportedLettering'] : scopes);
  }
  add('contributors-and-software',scopes);
  add('motion-and-layout-review');
  add('registration-review');
  add('ip-lawyer-review');
  add('monitored-mailbox');
  const designs=fs.readFileSync('src/app/core/invitations.ts','utf8');
  const brand=fs.readFileSync('src/index.html','utf8').match(/<title>([^<]+)<\/title>/)[1];
  add('ip-india/'+brand);
  for(const [,title] of designs.matchAll(/name: '([^']+)', category:/g)) add('ip-india/'+title);
  for(const file of Object.keys(register.files)) if (/\.(?:webp|svgz?|png|gif|bmp|tiff?|ico|jpe?g|avif|heic)$/i.test(file)) add('image-search/'+file);
  add('image-search/inline-icons-and-ornaments');
  return {fingerprint,licensee:'',mailbox:'',reviews};
}

function validDate(value) {
  return typeof value==='string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value))
    && new Date(value).toISOString().slice(0,10)===value;
}
function readEvidence(folder=process.env.STUDIO_EVIDENCE_DIR) {
  if (!folder || !fs.existsSync(folder)) throw Error('Missing STUDIO_EVIDENCE_DIR. See rights/README.md.');
  const relative=path.relative(fs.realpathSync('.'),fs.realpathSync(folder));
  if(!path.isAbsolute(relative) && relative!=='..' && !relative.startsWith('..'+path.sep)) throw Error('Keep evidence outside this checkout.');
  const file=path.join(folder,'reviews.json');
  if(!fs.lstatSync(file).isFile()) throw Error('Invalid private review file.');
  return JSON.parse(fs.readFileSync(file,'utf8'));
}

function assess(expected,review,folder,today) {
  const until=review?.validThrough;
  const expires=validDate(until) ? until : null;
  const result=(status,reason)=>({status,reason,expires});
  if (review?.blocked===true) return result('blocked','Permission denied or withdrawn. Replace this work.');
  if (expires && expires<today) return result('blocked','Permission expired. Obtain a renewal before use.');
  if (review?.approved!==true || typeof review.reviewer!=='string' || !review.reviewer.trim()
      || !validDate(review.date) || review.date>today || (!expires && until!=='perpetual')
      || Object.keys(expected.permissions).some(right=>review.permissions?.[right]!==true)) {
    return result('unverified','Approval or required permissions are missing.');
  }
  const name=review.document;
  const file=typeof name==='string' && /^[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(name) && path.join(folder,name);
  const stat=file && fs.lstatSync(file,{throwIfNoEntry:false});
  if(!stat || !stat.isFile() || !stat.size || digest(file)!==review.sha256) {
    return result('blocked','Evidence missing or changed. Verify the original document.');
  }
  return result('approved','Evidence and permissions match this review.');
}

function prerequisites(required,supplied,email) {
  const issues=[];
  if (supplied?.fingerprint!==required.fingerprint) issues.push('Missing or stale release fingerprint');
  if (typeof supplied?.licensee!=='string' || !supplied.licensee.trim()) issues.push('Missing licensee');
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || supplied?.mailbox!==email
    || /@(?:example\.(?:org|com|net)|[^@]*\.(?:test|invalid|example|localhost))$/i.test(email)) {
    issues.push('Set STUDIO_COPYRIGHT_EMAIL to the reviewed, monitored mailbox');
  }
  return issues;
}
function validate(required, supplied, folder, email, today) {
  const issues=prerequisites(required,supplied,email);
  for(const [key,expected] of Object.entries(required.reviews)) {
    const review=assess(expected,supplied?.reviews?.[key],folder,today);
    if (review.status!=='approved') issues.push(key+' — '+review.reason);
  }
  return issues;
}

function main() {
  checkLicenses();
  const blank=process.argv.includes('--template');
  checkAssets({index:!blank && fs.existsSync('.git')});
  const required=template();
  if (blank) {
    fs.mkdirSync('out-tsc',{recursive:true});
    fs.writeFileSync('out-tsc/review-template.json',JSON.stringify(required,null,2)+'\n');
    console.log('Blank form written to out-tsc/review-template.json. Complete a private copy outside this checkout.');
    return;
  }
  const folder=process.env.STUDIO_EVIDENCE_DIR;
  let report;
  try { report=readEvidence(folder); }
  catch { throw Error('Commercial release blocked. Set STUDIO_EVIDENCE_DIR to an external folder with valid reviews.json. See rights/README.md.'); }
  const issues=validate(required,report,folder,process.env.STUDIO_COPYRIGHT_EMAIL,new Date().toISOString().slice(0,10));
  if(issues.length) throw Error('Commercial release blocked.\n'+issues.join('\n'));
  console.log('Recorded permissions and evidence hashes match for '+required.fingerprint);
  if(process.argv.includes('--package')) {
    // Never package an old dist tree. Build and validate the current review output first.
    execFileSync(process.execPath,[process.env.npm_execpath,'run','build:review'],{stdio:'inherit'});
    execFileSync(process.execPath,[__filename],{stdio:'inherit'});
    if (template().fingerprint!==required.fingerprint) throw Error('Release inputs changed during build.');
    const archive='dist/commercial-'+required.fingerprint+'.tar.gz';
    execFileSync('tar',['-czf',archive,'-C','dist/studio/browser','.']);
    console.log('Commercial browser archive '+archive);
  }
}
if(require.main===module) {
  try { main(); }
  catch(error) { console.error(error.message); process.exitCode=1; }
}
module.exports={validate,template,assess,prerequisites,readEvidence};
