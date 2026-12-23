const {execFileSync}=require('node:child_process');
const {media,draftRoots}=require('./check-assets.cjs');
const {report}=require('./rights-report.cjs');
const {brandReviewKey}=require('./check-commercial.cjs');
const {groups}=require('../asset-register.json');
const titleSources=['src/app/core/invitations.ts','src/app/core/product-release.mjs'];

function sourceReviews(staged) {
  const keys=new Set();
  for(const [group,record] of Object.entries(groups)) {
    if(Array.isArray(record.sources) && record.sources.some(file=>staged.includes(file))) {
      keys.add('assets/'+group);
    }
  }
  // Website covers and teasers are rendered from code, without standalone media files.
  const creative=staged.some(file=>
    /^tools\/(?:draw-art|render-landscapes|verify-scores)\.cjs$/.test(file) ||
    titleSources.includes(file) || file==='src/app/core/template-engine.ts' ||
    /^src\/app\/shared\/experience\/(?:theatre|ornament|film|couple|portrait|landscapes|card|files|record|soundtrack)\.ts$/.test(file) ||
    file.startsWith('src/app/shared/experience/websites/') ||
    file.startsWith('src/app/features/templates/') ||
    file==='src/app/shared/ui/icon.ts'
  );
  if(creative || keys.size) {
    keys.add('contributors-and-software');
    keys.add('motion-and-layout-review');
    keys.add('image-search/inline-icons-and-ornaments');
  }
  if(staged.includes('tools/verify-scores.cjs')) keys.add('assets/music');
  if(staged.includes('src/index.html')) keys.add(brandReviewKey());
  return keys;
}

function git(...args) {
  return execFileSync('git',args,{encoding:'utf8',windowsHide:true}).split('\0').filter(Boolean);
}

function checkStaged() {
  const staged=git('diff','--cached','--no-renames','--name-only','--diff-filter=ACMRT','-z');
  const files=staged.filter(file=>file.startsWith('src/assets/') || file.startsWith('public/') || media.test(file));
  const required=sourceReviews(staged);
  const draftChanges=git('diff','--cached','--no-renames','--name-only','-z','--',...draftRoots);
  const draftInputs=draftChanges.some(file=>file.endsWith('/asset-register.json') ||
    /\.(?:js|css|html|md)$/.test(file) || file.endsWith('/SHA256SUMS') || media.test(file));
  const packages=staged.some(file=>/^package(?:-lock)?\.json$/.test(file));
  const fonts=staged.includes('src/styles/typography.css');
  if(!draftInputs && !files.length && !required.size && !packages && !fonts && !staged.includes('asset-register.json')) return;
  // The approval fingerprint is taken from disk. Reject partial staging of review inputs.
  const inputs=['package.json','package-lock.json','asset-register.json','rights/retired-images.json',
    'angular.json','tsconfig.json','tsconfig.app.json','.postcssrc.json','src','tools','server','public',...files,
    ...draftChanges.filter(file=>file.endsWith('/asset-register.json'))];
  const different=git('diff','--name-only','-z','--',...(files.length || draftInputs || required.size || fonts ? inputs : staged));
  if(different.length) throw Error('The staged and checked versions differ. Review partial changes in '+different.join(', '));
  const data=report();
  const failures=[],pending=[];
  function inspect(name,item) {
    // A missing register entry is also "unverified", but must never pass as a pending review.
    if(!item || item.problem || !['approved','unverified'].includes(item.status)) {
      failures.push(name+' — '+(item?.reason || 'Register distributed media under src/assets or provide a standalone asset-register.json beside the draft.'));
    } else if(item.status==='unverified') pending.push(name);
  }
  if(data.evidenceUnreadable) failures.push('Cannot read configured reviews. Check STUDIO_EVIDENCE_DIR and reviews.json.');
  if(data.dependencies===null) failures.push('Run npm run check:licenses and resolve the reported dependencies.');
  const registered=new Map(data.assets.map(row=>[row.file,row]));
  for (const draft of data.drafts) {
    if (!draftChanges.some(file=>file.startsWith(draft.dir+'/'))) continue;
    // Never accept a working-copy manifest, source or asset absent from the commit.
    const tracked=new Set(git('ls-files','-z','--',draft.dir));
    const partial=new Set(git('diff','--name-only','-z','--',draft.dir));
    for (const input of draft.inputs) {
      if (!tracked.has(input) || partial.has(input)) failures.push(input+' — stage the matching standalone review inputs.');
    }
    for (const item of draft.assets) {
      registered.set(item.file,item);
      if (!files.includes(item.file)) inspect(item.file,item);
    }
    for (const key of ['contributors-and-software','motion-and-layout-review','image-search/inline-icons-and-ornaments']) {
      required.add(key);
    }
  }
  for(const file of files) inspect(file,registered.get(file));
  for(const row of data.assets) {
    if(!files.includes(row.file) && (row.problem || (fonts && row.group==='font'))) inspect(row.file,row);
  }
  if(required.size) {
    for(const review of data.reviews) {
      const title=titleSources.some(file=>staged.includes(file)) && review.key.startsWith('ip-india/');
      if(title || required.has(review.key)) inspect(review.key,review);
    }
  }
  if(failures.length) throw Error(failures.join('\n'));
  if(pending.length) {
    const summary=pending.slice(0,4).join(', ')+(pending.length>4?' and '+(pending.length-4)+' more':'');
    console.warn('COPYRIGHT WARNING — pending commercial review for '+summary+
      '.\nDevelopment commit allowed. Do not publish. Run npm run rights:status for details.');
  }
}
if(require.main===module) {
  try { checkStaged(); }
  catch(error) {
    console.error('COPYRIGHT WARNING — commit blocked. Do not use unverified work.\n'+error.message+
      '\nReview the affected files with npm run rights:status. See rights/README.md.');
    process.exitCode=1;
  }
}
module.exports={checkStaged,sourceReviews};
