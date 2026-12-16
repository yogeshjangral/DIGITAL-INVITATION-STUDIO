// Build the public download files from the installed versions, including full
// license text, accompanying notices and a local copy of the MPL-covered source.
const fs = require('node:fs');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const destination = 'out-tsc/notices';
const {distributed, noticeFiles} = require('./check-licenses.cjs');
const lock = require('../package-lock.json');
fs.mkdirSync(destination, {recursive:true});
const notices = [];
const packages = distributed();
for (const folder of packages) {
  const name = folder.split('node_modules/').pop();
  const meta = JSON.parse(fs.readFileSync(folder+'/package.json','utf8'));
  if (meta.version !== lock.packages[folder]?.version) throw Error('Version mismatch for '+name);
  const documents = noticeFiles(folder);
  if (!documents.some(file=>/^licen/i.test(file))) throw Error('Check licensing for '+name);
  notices.push([name+' '+meta.version+' ('+meta.license+')',
    ...documents.map(file=>fs.readFileSync(path.join(folder,file),'utf8'))].join('\n\n'));
}
fs.writeFileSync(destination+'/software.txt',notices.join('\n\n'+'-'.repeat(70)+'\n\n'));
execFileSync('tar',['-czf',path.resolve(destination,'mediabunny-source.tar.gz'),
  '-C','node_modules/mediabunny','LICENSE','package.json','README.md','src']);
console.log('Prepared '+packages.length+' software and font notices with Mediabunny source.');
