import {accountServer} from './account-server.mjs';
import {adminFactors} from './authenticator.mjs';
import {siteRoutes,startPublicationClock} from './site-routes.mjs';
import {withSiteStore} from './site-store.mjs';

// Composition only. The caller owns the pools, listener, credentials and delivery.
export function siteServer({accounts,site,origin,stateKey,deliver,roster=[]}) {
  if (!accounts || !site || accounts===site) throw Error('Separate account and site pools required');
  if (typeof deliver!=='function') throw Error('Missing service adapters');
  const url=new URL(origin);
  if (url.protocol!=='https:' || origin!==url.origin) throw Error('Exact HTTPS origin required');
  const server=accountServer({store:accounts,origin,stateKey,deliver,
    application:siteRoutes(site),administrators:adminFactors(roster)});
  let stop;
  server.on('listening',()=>{
    stop=withSiteStore(site,()=>startPublicationClock(5000,accounts));
  });
  server.on('close',()=>stop?.());
  return server;
}
