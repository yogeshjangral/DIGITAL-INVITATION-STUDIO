import {accountConfig,accountServer,mailDelivery} from './account-server.mjs';
import {openPool} from './postgres/store.mts';
import {once} from 'node:events';

let store;
try {
  const config=accountConfig(process.env);
  store=await openPool(config.db);
  const server=accountServer({store,stateKey:config.stateKey,origin:config.origin,deliver:mailDelivery(config)});
  server.listen(config.port,'127.0.0.1');
  await once(server,'listening');
  const stop=()=>server.close(()=>store.close());
  process.once('SIGINT',stop);
  process.once('SIGTERM',stop);
  console.log('Customer account service listening on loopback.');
} catch {
  await store?.close();
  console.error('Account service startup failed. Check configuration, database access and listener availability.');
  process.exitCode=1;
}
