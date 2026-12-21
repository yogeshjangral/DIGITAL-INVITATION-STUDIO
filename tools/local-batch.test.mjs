import {test} from 'node:test';
import assert from 'node:assert/strict';
import {offlineEnvironment} from './check-readiness.mjs';
import {localBatch} from './test-local.mjs';

test('failed checks keep independent work running and a failed review build blocks stale beta output',()=>{
  const ran=[];
  const results=localBatch(name=>{
    ran.push(name);
    return name!=='Review build' && name!=='PostgreSQL and recovery';
  });
  assert.equal(results['PostgreSQL and recovery'],'failed');
  assert.equal(results['Review build'],'failed');
  assert.equal(results['Beta recovery'],'skipped');
  assert.equal(results['Beta terminal'],'skipped');
  assert.equal(results['Chrome journey'],'passed');
  assert.ok(!ran.some(name=>name.startsWith('Beta')));
});

test('a successful batch runs every local stage once',()=>{
  const ran=[];
  const results=localBatch(name=>{ran.push(name);return true;});
  assert.deepEqual(ran,Object.keys(results));
  assert.ok(Object.values(results).every(status=>status==='passed'));
  assert.ok(ran.includes('Beta recovery') && ran.includes('Beta terminal'));
});

test('batch children omit inherited provider and database settings while preserving local evidence',()=>{
  const source={Path:'tools',STUDIO_EVIDENCE_DIR:'proof',ACCOUNT_MAIL_URL:'private',account_state_key:'private',
    PGSERVICE:'private',PGHOST:'private',DATABASE_URL:'private',STUDIO_TEST_CLOCK:'private',
    Studio_Data:'private',studio_auth_dir:'private',Studio_Database:'private',studio_pg_password:'private',
    STUDIO_PG_PASSWORD:'private',RAZORPAY_KEY_ID:'private',SMTP_HOST:'private',BACKUP_KEY_HEX:'private'};
  assert.deepEqual(offlineEnvironment(source),{Path:'tools',STUDIO_EVIDENCE_DIR:'proof',
    npm_config_offline:'true',NG_CLI_ANALYTICS:'false'});
  assert.equal(source.PGHOST,'private');
});
