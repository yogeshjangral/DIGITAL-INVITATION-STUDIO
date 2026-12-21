import {spawnSync} from 'node:child_process';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {offlineEnvironment,readiness} from './check-readiness.mjs';

// Each build owns its output directory. Never test an old build after a failed build.
export function localBatch(run) {
  const results={};
  function step(name,args,requires) {
    results[name]=requires && results[requires]!=='passed'?'skipped':
      run(name,args)?'passed':'failed';
  }
  const npm=script=>[process.env.npm_execpath,'run',script];
  step('Journal and batch tests',['--test','server/postgres/recovery-journal.test.mjs','tools/local-batch.test.mjs']);
  step('SQLite API and rights',npm('test:rights'));
  step('PostgreSQL and recovery',npm('test:postgres'));
  step('Angular',npm('test'));
  step('Gateway',npm('test:gateway'));
  step('Settlement',npm('test:settlement'));
  step('Review build',npm('build:review'));
  step('Beta recovery',['tools/beta.mjs'],'Review build');
  step('Beta terminal',['--test','tools/beta-terminal.test.mjs'],'Review build');
  step('Chrome journey',npm('test:journey'));
  return results;
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href===import.meta.url) {
  if (!process.env.npm_execpath) throw Error('Run npm.cmd run test:local from the project root.');
  const env=offlineEnvironment(process.env);
  const results=localBatch((name,args)=>{
    console.log('\nRunning '+name);
    const result=spawnSync(process.execPath,args,{env,stdio:'inherit',windowsHide:true});
    if (result.error) console.error(result.error.message);
    return result.status===0;
  });
  // Readiness runs the runtime suite and commercial gate once, with the original environment.
  const report=readiness(process.env);
  results['Runtime and verification']=report.runtimeChecks;
  results['Rights inventory']=report.rights.evidence==='scan failed'?'failed':'passed';
  console.table(results);
  console.log('Release readiness',JSON.stringify(report,null,2));
  if (Object.values(results).some(status=>status!=='passed')) process.exitCode=1;
}
