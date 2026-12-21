import {randomBytes,randomUUID,scryptSync} from 'node:crypto';
import {installHostingFixture} from './hosting-fixture.mjs';
import {adminFactors} from '../server/authenticator.mjs';
import {accountServer} from '../server/account-server.mjs';
import {siteRoutes} from '../server/api.mjs';

// Browser test only. No mail relay, forwarded credentials or simulator fallback.
export async function accountJourney(store,origin,port,staff) {
  if (process.env.STUDIO_DATABASE!=='sqlite' || !/^http:\/\/127\.0\.0\.1:\d+$/.test(origin))
    throw Error('Expected a disposable local journey');
  await installHostingFixture(store);
  await store.run("ATTACH DATABASE ':memory:' AS account_private");
  await store.run('CREATE TABLE account_private.buckets(id text PRIMARY KEY,kind text,state text,expires integer)');

  await store.run('CREATE TABLE account_private.factor_steps(owner text PRIMARY KEY,last_step integer)');
  const id=randomUUID(),salt=randomBytes(16).toString('hex');
  await store.run('INSERT INTO users(id,email,name,salt,hash,admin) VALUES(?,?,?,?,?,1)',
    id,'staff@example.test','Reviewer',salt,scryptSync(staff.password,salt,64).toString('hex'));
  const administrators=adminFactors([[id,Buffer.from(staff.seed)]]);
  const accounts=accountServer({store,origin,application:siteRoutes(store),administrators,rowLock:'',stateKey:randomBytes(32).toString('hex'),
    deliver:({code})=>port.postMessage({code})});
  return (req,res)=>{
    req.headers['x-real-ip']=req.socket.remoteAddress;
    accounts.emit('request',req,res);
  };
}
