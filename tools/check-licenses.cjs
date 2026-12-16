const fs = require('node:fs');
const assert = require('node:assert/strict');
const pkg = require('../package.json');
const {packages} = require('../package-lock.json');

// Review new license families and conditional licenses before accepting them.
const allowed = new Set(['MIT','MIT-0','ISC','0BSD','BSD-2-Clause','BSD-3-Clause','Apache-2.0','BlueOak-1.0.0','CC0-1.0']);
function permitted(name, license, dev) {
  if (license === 'OFL-1.1') return /^@fontsource(-variable)?\//.test(name);
  if (license === 'MPL-2.0') return name === 'mediabunny' || (dev && /^lightningcss(-|$)/.test(name));
  if (license === 'CC-BY-4.0') return dev && name === 'caniuse-lite';
  if (license === 'CC-BY-3.0') return dev && name === 'spdx-exceptions';
  return allowed.has(license);
}

function noticeFiles(folder) {
  return fs.readdirSync(folder).filter(file =>
    /^(license|licence|notice|copyrightnotice|copyright)(\.(md|txt))?$/i.test(file)).sort();
}

function distributed() {
  return Object.keys(packages).filter(folder=>folder && (!packages[folder].dev || folder==='node_modules/tailwindcss')).sort();
}

function check({quiet=false}={}) {
  for (const key of ['dependencies','devDependencies','optionalDependencies','peerDependencies']) {
    assert.deepEqual(pkg[key], packages[''][key], 'Refresh package-lock.json for '+key);
    for (const name of Object.keys(pkg[key] ?? {})) {
      assert.ok(packages['node_modules/'+name], 'Missing locked dependency '+name);
    }
  }
  const problems=[];
  for (const [folder, entry] of Object.entries(packages)) {
    if (!folder) continue;
    const name = folder.split('node_modules/').pop();
    if (!entry.version || !permitted(name,entry.license,!!entry.dev)) {
      problems.push(folder+' needs license review ('+(entry.license || 'undeclared')+')');
    }
    if (!entry.inBundle && (!entry.integrity || !entry.resolved?.startsWith('https://registry.npmjs.org/'))) {
      problems.push('Review package source for '+folder);
    }
    const manifest=folder+'/package.json';
    if (!fs.existsSync(manifest)) {
      if (!entry.optional && !(entry.dev && process.env.npm_config_omit?.includes('dev'))) problems.push('Missing '+manifest);
      continue;
    }
    const installed=JSON.parse(fs.readFileSync(manifest,'utf8'));
    if (installed.version!==entry.version || installed.license!==entry.license || installed.name!==name) {
      problems.push('Installed package differs from lockfile at '+folder);
    }
  }
  for (const folder of distributed()) {
    if (!fs.existsSync(folder) && packages[folder].dev && process.env.npm_config_omit?.includes('dev')) continue;
    if (!fs.existsSync(folder) || !noticeFiles(folder).some(file=>/^licen/i.test(file) && fs.statSync(folder+'/'+file).size)) {
      problems.push('Missing license text in '+folder);
    }
  }
  if (problems.length) throw Error(problems.join('\n'));
  if (!quiet) console.log('Checked '+(Object.keys(packages).length-1)+' locked licenses and installed metadata.');
}
if (require.main === module) check();
module.exports={check, permitted, distributed, noticeFiles};
