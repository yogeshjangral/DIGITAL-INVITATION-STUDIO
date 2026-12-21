import {execFileSync} from 'node:child_process';
import {createCipheriv,createDecipheriv,randomBytes,randomUUID} from 'node:crypto';
import {linkSync,readFileSync,realpathSync,statSync,unlinkSync,writeFileSync} from 'node:fs';
import {isAbsolute,join,relative,resolve,sep} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';

// Small database tool. Authenticate the complete archive before emitting any restore bytes.
const limit=128*1024*1024;
const header=Buffer.from('STUDIO-PG-1\n');
function archive(data,key) {
  const nonce=randomBytes(12);
  const cipher=createCipheriv('aes-256-gcm',key,nonce);
  cipher.setAAD(header);
  return Buffer.concat([header,nonce,cipher.update(data),cipher.final(),cipher.getAuthTag()]);
}

export function openBackup(file,key) {
  const size=statSync(file).size;
  if (size>limit+header.length+28 || size<header.length+33) throw Error('Invalid archive size');
  const bytes=readFileSync(file);
  if (!bytes.subarray(0,header.length).equals(header)) throw Error('Invalid archive header');
  const start=header.length+12;
  const decipher=createDecipheriv('aes-256-gcm',key,bytes.subarray(header.length,start));
  decipher.setAAD(header);
  decipher.setAuthTag(bytes.subarray(-16));
  const dump=Buffer.concat([decipher.update(bytes.subarray(start,-16)),decipher.final()]);
  if (dump.subarray(0,5).toString()!=='PGDMP') throw Error('Expected PostgreSQL custom dump');
  return dump;
}

function exclusiveWrite(file,bytes) {
  const temp=file+'.'+randomUUID()+'.partial';
  writeFileSync(temp,bytes,{flag:'wx',mode:0o600,flush:true});
  try {linkSync(temp,file);}
  finally {unlinkSync(temp);}
}

export function createBackup(folder,key,connection) {
  const file=join(folder,'studio-'+Date.now()+'-'+randomUUID()+'.pgenc');
  const dump=execFileSync('pg_dump',['--no-password','-Fc','--schema=studio','--exclude-table-data=studio.sessions'],{
    env:connection,stdio:['ignore','pipe','pipe'],windowsHide:true,timeout:120000,maxBuffer:limit
  });
  if (dump.subarray(0,5).toString()!=='PGDMP') throw Error('Invalid dump');
  exclusiveWrite(file,archive(dump,key));
  if (!openBackup(file,key).equals(dump)) throw Error('Backup verification failed');
  return file;
}

function external(folder) {
  if (!folder || !isAbsolute(folder)) throw Error('External folder required');
  const dir=realpathSync(folder);
  const rel=relative(realpathSync(fileURLToPath(new URL('../../',import.meta.url))),dir);
  if (!isAbsolute(rel) && rel!=='..' && !rel.startsWith('..'+sep)) throw Error('Choose a folder outside the checkout');
  return dir;
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href===import.meta.url) {
  try {
    const {BACKUP_KEY_HEX,BACKUP_DIRECTORY,PGHOST,PGUSER,PGDATABASE,PGPASSFILE,PGSSLROOTCERT}=process.env;
    if (!/^[0-9a-f]{64}$/i.test(BACKUP_KEY_HEX??'')) throw Error('Invalid backup key');
    const key=Buffer.from(BACKUP_KEY_HEX,'hex');
    const folder=external(BACKUP_DIRECTORY);
    const [action,name,...extra]=process.argv.slice(2);
    if (action==='create' && !name) {
      if (!PGHOST || !PGUSER || !PGDATABASE || !PGPASSFILE || !PGSSLROOTCERT ||
          !/^[a-z0-9.-]+$/i.test(PGHOST) || !/^[a-z0-9_-]+$/i.test(PGDATABASE)) throw Error('Invalid backup configuration');
      const env={PGHOST,PGUSER,PGDATABASE,PGPASSFILE,PGSSLROOTCERT,PGSSLMODE:'verify-full',PGCONNECT_TIMEOUT:'5'};
      for (const key of ['PATH','SystemRoot','TEMP','TMP','HOME','APPDATA']) if (process.env[key]) env[key]=process.env[key];
      createBackup(folder,key,env);
      console.log('Encrypted PostgreSQL archive created and verified.');
    } else if (['verify','extract'].includes(action) && !extra.length && /^studio-\d+-[a-f0-9-]+\.pgenc$/.test(name??'')) {
      const dump=openBackup(join(folder,name),key);
      if (action==='extract') exclusiveWrite(join(external(process.env.RESTORE_DIRECTORY),name+'.dump'),dump);
      console.log(action==='extract'?'Verified archive extracted for offline recovery.':'Archive verified.');
    } else throw Error('Unsupported backup operation');
  } catch {
    console.error('Backup operation failed. Check protected configuration, file integrity, available space and database access.');
    process.exitCode=1;
  }
}
