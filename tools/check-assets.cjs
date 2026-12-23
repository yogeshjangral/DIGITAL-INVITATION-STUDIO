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
function checkFile(file,record,group,flag) {
  if (!fs.existsSync(file)) return flag(file,'Missing media file');
  const hash=digest(file);
  if (retired.test(file) || excluded.has(hash)) flag(file,'Retired media. Remove or replace it.');
  else if (!record || !group?.origin?.trim() || !group.holder?.trim() || !group.terms?.trim() ||
           !Array.isArray(group.sources) || !group.sources.length) {
    flag(file,'Missing source or rights record. Document permission in the asset register.','unverified');
  } else if (hash!==record.sha256) flag(file,'File changed. Verify the source and license before updating the hash.');
  else if (group.sources.some(source=>!fs.existsSync(source))) flag(file,'A registered source is missing.');
  else if (record.blocked===true || group.blocked===true) flag(file,'Use restricted in the asset register.');
}

// Standalone art stays outside the application inventory and distribution.
// Only a local register and regular files under the same draft are eligible.
const draftRoots=['PRODUCT-DRAFTS','INVITATION-WEBSITE-PRODUCTS'];
function draftInventory() {
  const drafts=[];
  for (const root of draftRoots) {
    if (!fs.existsSync(root)) continue;
    if (!fs.lstatSync(root).isDirectory()) throw Error('Unexpected draft root '+root);
    for (const entry of fs.readdirSync(root,{withFileTypes:true})) {
      if (!entry.isDirectory() || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(entry.name)) continue;
      if (root==='INVITATION-WEBSITE-PRODUCTS' && ['products','origin-v1'].includes(entry.name)) continue;
      const dir=root+'/'+entry.name;
      const manifest=dir+'/asset-register.json';
      const stat=fs.lstatSync(manifest,{throwIfNoEntry:false});
      if (stat && !stat.isFile()) throw Error('Unexpected register '+manifest);
      const folder=root==='PRODUCT-DRAFTS'?'public':'art';
      const local=name=>{
        let file=dir;
        for (const part of name.split('/')) {
          if (!/^[\w-][\w. -]*$/.test(part)) throw Error('Invalid local path in '+manifest);
          file+='/'+part;
          if (fs.lstatSync(file,{throwIfNoEntry:false})?.isSymbolicLink()) throw Error('Unexpected symlink '+file);
        }
        return file;
      };
      const mediaDir=local(folder);
      const files=new Set(fs.existsSync(mediaDir)?walk(mediaDir).filter(file=>media.test(file)):[]);
      if (!stat && !files.size) continue;
      const group=stat ? JSON.parse(fs.readFileSync(manifest,'utf8')) : {};
      for (const name of Object.keys(group.files || {})) {
        if (!name.startsWith(folder+'/') || !media.test(name)) throw Error('Invalid media path in '+manifest);
        files.add(local(name));
      }
      if (!files.size) throw Error('Missing media in '+manifest);
      group.sources=Array.isArray(group.sources)?group.sources.map(local):[];
      const missingSource=group.sources.some(source=>!fs.statSync(source,{throwIfNoEntry:false})?.isFile());
      const inputs=[manifest,...group.sources,...files];
      const assets=[];
      for (const file of files) {
        const record=group.files?.[file.slice(dir.length+1)];
        const item={file,group:dir,status:'unverified',reason:'Standalone preview only. Commercial review pending.',problem:false};
        const fail=(_file,reason)=>Object.assign(item,{problem:true,status:'blocked',reason});
        checkFile(file,record,group,fail);
        if (missingSource) fail(file,'A registered source is missing.');
        assets.push(item);
      }
      drafts.push({dir,inputs,assets});
    }
  }
  return drafts;
}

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
    checkFile(file,record,group,flag);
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
module.exports={checkAssets,inventory,media,walk,digest,sha256,retired,draftInventory,draftRoots};
