// Read local snapshots only. Never execute code or check out files from another branch.
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {readdirSync} from 'node:fs';

const cwd = fileURLToPath(new URL('../', import.meta.url));
function git(...args) {
  return execFileSync('git', ['--no-optional-locks', ...args], {cwd, encoding:'utf8', windowsHide:true}).trimEnd();
}
const notes = names => names.filter(s => /^docs\/team\/\d{4}-\d\d-\d\d-[A-Za-z0-9_-]+\.md$/.test(s)).sort().reverse();
const refs = git('for-each-ref', '--format=%(refname)', 'refs/remotes/origin').split('\n')
  .filter(r => r && r !== 'refs/remotes/origin/HEAD');
console.log('Local checkout and unpublished changes');
console.log(git('status','--short','--branch','--untracked-files=all'));
console.log('Local notes', notes(readdirSync(new URL('../docs/team/',import.meta.url)).map(n=>'docs/team/'+n)));
console.log('Cached remote branches. Fetch origin before claiming freshness.');
const main = 'refs/remotes/origin/main';
for (const ref of refs) {
  const behind = refs.includes(main) ? git('rev-list','--count',main+'..'+ref) : null;
  console.log('\n'+ref, git('log','-1','--format=%h %cs %s',ref));
  if (behind !== null) console.log(behind, 'commits outside origin/main');
  const files = git('ls-tree','-r','--name-only',ref,'--','docs/team','docs/review').split('\n');
  const entries = notes(files);
  console.log('Preview committed here:',files.includes('docs/review/storefront-review.html'));
  for (const path of entries) console.log('git show '+git('rev-parse','--short',ref)+':'+path);
  if (!entries.length) console.log('No dated handoff on this branch.');
}
