import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

// Report names only. Do not echo paths, connection details, evidence or tokens.
export function localSettings(env) {
  const names=['STUDIO_TEST_RATES','STUDIO_TEST_BASE_MONTHS','STUDIO_TEST_EDIT_DAYS','STUDIO_TEST_REMINDER_DAYS',
    'STUDIO_TEST_CLOCK','STUDIO_TEST_ACCOUNT_PASSWORD','STUDIO_TEST_SITE_PASSWORD','STUDIO_TEST_FULFILLMENT_PASSWORD','STUDIO_TEST_CLUSTER','STUDIO_BETA','STUDIO_LOCAL_CODES',
    'STUDIO_AUTH_DIR','STUDIO_DATA','STUDIO_DATABASE','STUDIO_PG_PORT','STUDIO_PG_PASSWORD'];
  const present=new Set(Object.keys(env).filter(key=>env[key]).map(key=>key.toUpperCase()));
  return names.filter(name=>present.has(name));
}

// Do not pass deployment configuration to local test, build or audit children.
export function offlineEnvironment(source) {
  const env={...source};
  const local=new Set(localSettings(source));
  for (const name of Object.keys(env)) {
    if (local.has(name.toUpperCase()) || /^(ACCOUNT_|BACKUP_|RESTORE_|PG|DATABASE_URL$|RAZORPAY_|SMTP_|MAIL_|AWS_|AZURE_|GOOGLE_CLOUD_|STUDIO_TEST_)/i.test(name))
      delete env[name];
  }
  env.npm_config_offline='true';
  env.NG_CLI_ANALYTICS='false';
  return env;
}

function passes(args) {
  const result=spawnSync(process.execPath,args,{
    cwd:new URL('../',import.meta.url),env:offlineEnvironment(process.env),stdio:'ignore',windowsHide:true,timeout:60000
  });
  return result.status===0;
}

function scanRights() {
  const result=spawnSync(process.execPath,['tools/rights-report.cjs'],{
    cwd:new URL('../',import.meta.url),env:offlineEnvironment(process.env),encoding:'utf8',windowsHide:true,timeout:30000,maxBuffer:4*1024*1024
  });
  if (result.status!==0) throw Error('Rights scan unavailable');
  return JSON.parse(result.stdout);
}

// Only fixed labels and counts may enter a shared readiness report.
function counts(rows) {
  const totals={approved:0,unverified:0,blocked:0};
  for (const row of rows) {
    if (!Object.hasOwn(totals,row.status)) throw Error('Unknown review state');
    totals[row.status]++;
  }
  return totals;
}

function rightsSummary(env,scan) {
  try {
    const {assets,reviews,evidenceUnreadable,ready}=scan();
    const groups={media:[],names:[],images:[],studio:[]};
    for (const row of reviews) {
      const group=row.key.startsWith('assets/')?'media':row.key.startsWith('ip-india/')?'names':
        row.key.startsWith('image-search/')?'images':'studio';
      groups[group].push(row);
    }
    return {
      evidence:!env.STUDIO_EVIDENCE_DIR?'unconfigured':evidenceUnreadable?'unreadable':'readable',
      ready:ready===true,assets:counts(assets),reviews:counts(reviews),
      groups:Object.fromEntries(Object.entries(groups).map(([key,rows])=>[key,counts(rows)]))
    };
  } catch { return {evidence:'scan failed',ready:false}; }
}

export function readiness(env,check=passes,scan=scanRights) {
  const settings=localSettings(env);
  const guards=check(['--test','server/runtime.test.mjs','server/verification-codes.test.mjs']);
  const commercial=check(['tools/check-commercial.cjs']);
  const rights=rightsSummary(env,scan);
  return {
    runtimeChecks:guards?'passed':'failed',
    commercialChecks:commercial?'passed':'blocked',
    rights,
    localSettings:settings,
    // The separate account service does not serve invitations or checkout.
    runtime:'local-only',
    blockers:[
      ...(!guards?['Runtime checks failed. Run npm.cmd run test:runtime.']:[]),
      ...(!commercial?['Commercial checks blocked. Run npm.cmd run check:commercial.']:[]),
      ...(!rights.ready?['Review outstanding permissions with npm.cmd run rights:status and rights/README.md.']:[]),
      ...(settings.length?['Separate local settings from the deployment environment.']:[]),
      'The full production API is incomplete. The isolated account service still needs deployment and mail verification.'
    ]
  };
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href===import.meta.url) {
  const result=readiness(process.env);
  console.log(JSON.stringify(result,null,2));
  if (result.blockers.length) process.exitCode=1;
}
