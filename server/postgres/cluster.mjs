// Isolated local rehearsal. Never reuse an installed service or its credentials.
import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdtempSync, writeFileSync, unlinkSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'node:net';
import { once } from 'node:events';

export async function temporaryCluster(work) {
  const host = '127.0.0.1';
  const probe = createServer().listen(0,host);
  await once(probe,'listening');
  const {port} = probe.address();
  await new Promise(resolve=>probe.close(resolve));
  const root = mkdtempSync(join(tmpdir(),'studio-rehearsal-'));
  const data = join(root,'data');
  const secret = join(root,'init-password');
  const password = randomBytes(32).toString('hex');
  const user = 'studio_local';
  const env = Object.fromEntries(Object.entries(process.env).filter(([key])=>!/^PG/i.test(key)));
  function command(tool,args,input,db='postgres') {
    const client = !['initdb','pg_ctl'].includes(tool);
    return execFileSync(tool,args,{
      encoding:'utf8',windowsHide:true,input,stdio:tool==='pg_ctl'?'ignore':'pipe',maxBuffer:64*1024*1024,
      env:client ? {...env, PGHOST:host, PGPORT:String(port), PGUSER:user, PGPASSWORD:password,
        PGDATABASE:db, PGCLIENTENCODING:'UTF8', PGCONNECT_TIMEOUT:'5'} : env
    });
  }
  let started=false;
  function start() {
    command('pg_ctl',['-D',data,'-l',join(root,'server.log'),'-o','-h '+host+' -p '+port,'-w','start']);
    started=true;
  }
  function stop() {
    command('pg_ctl',['-D',data,'-m','fast','-w','stop']);
    started=false;
  }
  try {
    writeFileSync(secret,password+'\n',{mode:0o600});
    command('initdb',['-D',data,'-U',user,'--auth=scram-sha-256','--pwfile='+secret,'--no-locale','-E','UTF8']);
    unlinkSync(secret);
    start();
    const sql=(input,db)=>command('psql',['-X','-qAt','-v','ON_ERROR_STOP=1'],input,db).trim();
    return await work({host,port,password,user,sql,command,root,start,stop});
  } finally {
    if (started) stop();
    rmSync(root,{recursive:true,force:true,maxRetries:4,retryDelay:250});
  }
}
