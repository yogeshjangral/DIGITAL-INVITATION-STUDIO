const fs = require('node:fs');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const {createHash} = require('node:crypto');
const register = require('../asset-register.json');
const excluded = new Set(require('../rights/retired-images.json').retired.map(item=>item.retiredSha256));

const sha256 = data=>createHash('sha256').update(data).digest('hex');
const digest = file=>sha256(fs.readFileSync(file));
const retired = /(?:^|\/)(?:(?:art-)?ruby-hour|swan-serenade|niqah|moonlit-jali|pastel-riviera|riviera(?:-cover)?|stationery(?:-mobile)?|hero-mobile|flourish|wedding-portraits)(?:-intro)?\./i;

function walk(root) {
  return fs.readdirSync(root,{recursive:true,withFileTypes:true}).flatMap(entry=>{
    if (entry.isSymbolicLink()) throw Error('Unexpected symlink '+entry.name);
    return entry.isFile() ? [path.join(entry.parentPath,entry.name).replaceAll('\\','/')] : [];
  }).sort();
}

const media = /\.(?:webp|png|gif|bmp|tiff?|svgz?|ico|jpe?g|avif|heic|mp[34]|m4[av]|wav|flac|aac|ogg|opus|webm|mov|avi|mkv|woff2?|[ot]tf|eot|glb|gltf|fbx|pdf)$/i;
function inventory() {
  const {groups,files}=register;
  const actual = new Set(walk('src').filter(file=>file.startsWith('src/assets/') || media.test(file)));
  if (fs.existsSync('public')) for(const file of walk('public')) actual.add(file);
  const css=fs.readFileSync('src/styles/typography.css','utf8');
  for(const match of css.matchAll(/(node_modules\/[^"']+\.woff2)/g)) actual.add(match[1]);
  const problems=new Map();
  const flag=(file,reason,status='blocked')=>problems.set(file,{status,reason});
  for (const file of actual) {
    const record=files[file];
    const group=groups[record?.group];
    if (!fs.existsSync(file)) { flag(file,'Missing media file'); continue; }
    const hash=digest(file);
    if (retired.test(file) || excluded.has(hash)) flag(file,'Retired media. Remove or replace it.');
    else if (!group?.origin?.trim() || !group.holder?.trim() || !group.terms?.trim() ||
             !Array.isArray(group.sources) || !group.sources.length) {
      flag(file,'Missing source or rights record. Document permission in the asset register.','unverified');
    } else if (hash!==record.sha256) flag(file,'File changed. Verify the source and license before updating the hash.');
    else if (group.sources.some(source=>!fs.existsSync(source))) flag(file,'A registered source is missing.');
    else if (record.blocked===true || group.blocked===true) flag(file,'Use restricted in the asset register.');
  }
  for (const file of Object.keys(files)) if(!actual.has(file)) flag(file,'Stale register entry. Check the missing file.');
  return {actual,problems};
}

function checkAssets({index=false}={}) {
  const {actual,problems}=inventory();
  const errors=Array.from(problems,([file,item])=>file+' — '+item.reason);
  if (index) {
    const git=(...args)=>execFileSync('git',args,{encoding:'utf8'});
    const staged=git('ls-files','-z','--','src/assets/').split('\0').filter(Boolean);
    for (const file of staged) if (retired.test(file) || !actual.has(file)) errors.push('Remove from Git index: '+file);
    for (const file of actual) if (file.startsWith('src/assets/') && !staged.includes(file)) errors.push('Missing from Git index: '+file);
    if (git('diff','--name-only','--','src/assets/','asset-register.json').trim()) errors.push('Git index differs from the reviewed media or register.');
  }
  if(errors.length) throw Error(errors.join('\n'));
  console.log(actual.size+' registered media and font files match. This checks integrity only.');
}
if (require.main===module) checkAssets({index:process.argv.includes('--index')});
module.exports={checkAssets,inventory,media,walk,digest,sha256,retired};
