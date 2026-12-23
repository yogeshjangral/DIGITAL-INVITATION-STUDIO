const fs = require('node:fs');
const {walk, digest} = require('./check-assets.cjs');
const {files} = require('../asset-register.json');
const outputRoot = process.argv[2]==='--journey' ? 'out-tsc/journey/' : 'dist/studio/';
const dir = outputRoot+'browser/';
const expected = new Map();
const fonts = new Set();
for(const [file,record] of Object.entries(files)) {
  if (file.startsWith('src/assets/')) expected.set(file.slice(4),record.sha256);
  else fonts.add(record.sha256);
}
for(const entry of require('../angular.json').projects.studio.architect.build.options.assets) {
  if(entry.glob==='LICENSE') expected.set(entry.output+'/LICENSE',digest(entry.input+'/LICENSE'));
}
const notices = 'out-tsc/notices/';
expected.set('assets/notices/mediabunny-source.tar.gz',digest(notices+'mediabunny-source.tar.gz'));
const licenses=fs.readFileSync(outputRoot+'3rdpartylicenses.txt','utf8');
const software='assets/notices/software.txt';
expected.set(software,digest(notices+'software.txt'));

for(const file of walk(dir)) {
  const output=file.slice(dir.length);
  if (/^(?:index\.html|[\w-]+\.(?:js|css))$/.test(output)) continue;
  const hash=digest(file);
  if (/^media\/[^/]+\.woff2$/.test(output) && fonts.delete(hash)) continue;
  if (expected.get(output)!==hash) throw Error('Unregistered or changed build output '+output);
  expected.delete(output);
}
if(expected.size || fonts.size) throw Error('Missing outputs: '+[...expected.keys(),...fonts].join(', '));
fs.appendFileSync(dir+software,'\n\nAdditional notices extracted from the production build\n'+licenses);
console.log('Verified packaged assets, font licenses, notices and matching source archive.');
