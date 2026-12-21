import {readFileSync} from 'node:fs';
import {policyIssues} from '../server/hosting-policy.mjs';

const [path,option,...rest]=process.argv.slice(2);
if (rest.length || (option!==undefined && option!=='--preview') || path==='--preview') {
  console.error('Usage: check-policy.mjs [policy.json [--preview]]');
  process.exitCode=1;
} else try {
  const file=path??new URL('../docs/hosting-policy.example.json',import.meta.url);
  const policy=JSON.parse(readFileSync(file,'utf8'));
  const issues=policyIssues(policy);
  if (issues.length) {
    console.error('Missing or invalid policy fields\n'+issues.join('\n'));
    process.exitCode=1;
  } else {
    try {
      const {previewPrices}=await import('./policy-preview.mjs');
      const prices=previewPrices(policy);
      console.log('Policy structure and sample calculations passed. Approval and activation remain separate.');
      if (option==='--preview') console.log(JSON.stringify(prices,null,2));
    } catch {
      console.error('Cannot calculate sample totals. Check amounts and calculation limits.');
      process.exitCode=1;
    }
  }
} catch {
  console.error('Cannot read hosting policy JSON.');
  process.exitCode=1;
}
