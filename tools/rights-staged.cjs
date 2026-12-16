const {execFileSync}=require('node:child_process');
const {media}=require('./check-assets.cjs');
const {report}=require('./rights-report.cjs');

function git(...args) {
  return execFileSync('git',args,{encoding:'utf8',windowsHide:true}).split('\0').filter(Boolean);
}

function checkStaged() {
  const staged=git('diff','--cached','--no-renames','--name-only','--diff-filter=ACMRT','-z');
  const files=staged.filter(file=>file.startsWith('src/assets/') || file.startsWith('public/') || media.test(file));
  const source=staged.filter(file=>/^tools\/(?:draw-art|render-landscapes|verify-scores)\.cjs$/.test(file) ||
    /^src\/app\/(?:core\/invitations\.ts|shared\/ui\/icon\.ts|shared\/experience\/(?:theatre|ornament|film|couple|portrait|landscapes|card|files)\.ts|features\/templates\/)/.test(file));
  const packages=staged.some(file=>/^package(?:-lock)?\.json$/.test(file));
  const fonts=staged.includes('src/styles/typography.css');
  if(!files.length && !source.length && !packages && !fonts && !staged.includes('asset-register.json')) return;
  // The approval fingerprint is taken from disk. Reject partial staging of review inputs.
  const inputs=['package.json','package-lock.json','asset-register.json','rights/retired-images.json',
    'angular.json','tsconfig.json','tsconfig.app.json','.postcssrc.json','src','tools','server','public',...files];
  const different=git('diff','--name-only','-z','--',...(files.length || source.length || fonts ? inputs : staged));
  if(different.length) throw Error('The staged and checked versions differ. Review partial changes in '+different.join(', '));
  const data=report();
  const failures=[],pending=[];
  function inspect(name,item) {
    // A missing register entry is also "unverified", but must never pass as a pending review.
    if(!item || item.problem || !['approved','unverified'].includes(item.status)) {
      failures.push(name+' — '+(item?.reason || 'Move media into src/assets and register it.'));
    } else if(item.status==='unverified') pending.push(name);
  }
  if(data.evidenceUnreadable) failures.push('Cannot read configured reviews. Check STUDIO_EVIDENCE_DIR and reviews.json.');
  if(data.dependencies===null) failures.push('Run npm run check:licenses and resolve the reported dependencies.');
  for(const file of files) inspect(file,data.assets.find(row=>row.file===file));
  for(const row of data.assets) {
    if(!files.includes(row.file) && (row.problem || (fonts && row.group==='font'))) inspect(row.file,row);
  }
  if(source.length) {
    const required=new Set(['contributors-and-software','motion-and-layout-review','image-search/inline-icons-and-ornaments']);
    if(source.includes('tools/verify-scores.cjs')) required.add('assets/music');
    for(const review of data.reviews) {
      const title=source.includes('src/app/core/invitations.ts') && review.key.startsWith('ip-india/');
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
module.exports={checkStaged};
