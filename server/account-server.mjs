// Account-only by default. Site and administrator capabilities require explicit server wiring.
import {createServer} from 'node:http';
import {isIP} from 'node:net';
import {accountService} from './accounts.mjs';
import {sharedCodes,stateKeyBytes} from './shared-codes.mjs';
import {check} from './verification-codes.mjs';
import {createReadinessProbe} from './health.mjs';

export function accountConfig(env) {
  if (env.NODE_ENV!=='production' || Object.keys(env).some(key=>
    /^STUDIO_(TEST_|LOCAL_|BETA|DATA$|AUTH_DIR|DATABASE$|PG_)/.test(key) && env[key])) {
    throw Error('Account service requires an isolated environment.');
  }
  const required=name=>{
    const value=env[name];
    if (!value?.trim() || /[\r\n]/.test(value)) throw Error('Missing or invalid '+name);
    return value;
  };
  const url=name=>{
    const value=required(name);
    const parsed=new URL(value);
    if (parsed.protocol!=='https:' || parsed.username || parsed.password || parsed.search || parsed.hash)
      throw Error('Invalid '+name);
    return parsed;
  };
  const origin=url('ACCOUNT_ORIGIN');
  const relay=url('ACCOUNT_MAIL_URL');
  const port=Number(required('ACCOUNT_PORT'));
  if (origin.pathname!=='/' || !Number.isInteger(port) || port<1024 || port>65535) throw Error('Invalid account listener');
  const db={host:required('ACCOUNT_DB_HOST'),user:required('ACCOUNT_DB_USER'),password:required('ACCOUNT_DB_PASSWORD'),
    database:required('ACCOUNT_DB_NAME'),port:5432,ssl:{rejectUnauthorized:true}};
  if (!/^[a-z0-9.-]+$/i.test(db.host) || db.database==='studio_dev' || db.user==='postgres')
    throw Error('Use a dedicated database and application role.');
  const stateKey=required('ACCOUNT_STATE_KEY');
  stateKeyBytes(stateKey);
  if ([db.password,required('ACCOUNT_MAIL_TOKEN')].includes(stateKey)) throw Error('Separate account secrets required');
  return {stateKey,origin:origin.origin,relay:relay.href,secret:required('ACCOUNT_MAIL_TOKEN'),port,db};
}

export function mailDelivery({relay,secret},send=fetch) {
  return async ({to,purpose,id,code,expires},signal)=>{
    const response=await send(relay,{method:'POST',redirect:'error',signal,
      headers:{'Content-Type':'application/json',Authorization:'Bearer '+secret,'Idempotency-Key':id},
      body:JSON.stringify({to,purpose,code,expires})});
    await response.body?.cancel();
    if (response.status!==202) throw Error('Mail delivery not accepted');
  };
}

export function accountServer({store,stateKey,origin,deliver,application,administrators,rowLock=' FOR UPDATE'}) {
  const ready=createReadinessProbe({get:()=>store.get(`SELECT 1 AS ok,
    (SELECT 1 FROM users LIMIT 1) AS accounts,(SELECT 1 FROM sessions LIMIT 1) AS sessions,
    (SELECT 1 FROM account_private.buckets LIMIT 1) AS challenges
    ${administrators?',(SELECT 1 FROM account_private.factor_steps LIMIT 1) AS factors':''}`)});
  const codes=sharedCodes({store,stateKey,rowLock,deliver});
  const {identify,authenticate,sessionAction}=accountService({store,rowLock,...codes,
    cookieName:'__Host-studio-account',secure:true,
    ...(administrators??{factor:()=>false,verifyFactor:account=>check(!account.admin,'Use the administrator service.',403)})});
  const routes=new Map([['me',['GET']],['sessions',['GET','POST']],['logout',['POST']],
    ...['code','register','login','recover'].map(path=>[path,['POST']])]);
  async function handle(req,res) {
    const path=req.url.startsWith('/api/')?req.url.slice(5):'';
    if (req.method==='GET' && path==='health/live') return {status:'live'};
    if (req.method==='GET' && path==='health/ready') {
      if (await ready() && (!application || await application.ready())) return {status:'ready'};
      res.statusCode=503;
      return {status:'unavailable'};
    }
    const account=routes.has(path);
    check(account || (application && path),'Unavailable.',404);
    if (account) check(routes.get(path).includes(req.method),'Unsupported request.',405);
    check(req.headers.host===new URL(origin).host,'Invalid host.',403);
    // Only listen on loopback behind a proxy which overwrites this header.
    const ip=req.headers['x-real-ip'];
    check(typeof ip==='string' && isIP(ip),'Invalid client address.',403);
    check(!ip.includes('%'),'Invalid client address.',403);
    const client=isIP(ip)===6?new URL('http://['+ip+']/').hostname:ip;
    await codes.limit(client,account?'account':'site');
    const post=req.method==='POST';
    let data={};
    if (post) {
      check(req.headers.origin===origin && (!req.headers['sec-fetch-site'] || req.headers['sec-fetch-site']==='same-origin'),
        'Use the studio website.',403);
      check(req.headers['content-type']?.split(';')[0].trim()==='application/json','Use JSON.',415);
    }
    if (!account) return application(req,res,identify);
    if (post) {
      const chunks=[];
      let size=0;
      for await (const chunk of req) {
        size+=chunk.length;
        check(size<=8192,'Request too large.',413);
        chunks.push(chunk);
      }
      try {data=JSON.parse(Buffer.concat(chunks).toString());} catch {check(false,'Invalid data.');}
      check(data && typeof data==='object' && !Array.isArray(data),'Invalid data.');
    }
    const {user,token}=await identify(req);
    if (path==='me') return user??null;
    if (path==='sessions' || path==='logout') return sessionAction(path,user,token,res,post);
    const email=typeof data.email==='string'?data.email.trim().toLowerCase():'';
    check(email.length<=254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email),'Enter a valid email.');
    return authenticate(path,email,data,token,res);
  }
  return createServer({requestTimeout:15000,headersTimeout:10000},async(req,res)=>{
    res.setHeader('Content-Type','application/json');
    res.setHeader('Cache-Control','no-store');
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Referrer-Policy','no-referrer');
    res.setHeader('Cross-Origin-Resource-Policy','same-origin');
    try {res.end(JSON.stringify(await handle(req,res)));}
    catch (error) {
      req.resume();
      res.statusCode=error.status||500;
      res.end(JSON.stringify({error:error.status?error.message:'Unable to complete this request.'}));
    }
  });
}
