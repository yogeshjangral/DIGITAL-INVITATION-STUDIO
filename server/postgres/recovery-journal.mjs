// Two fixed fictional operations in the local PostgreSQL recovery rehearsal.
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const hash=data=>createHash('sha256').update(data).digest('hex');
const validHash=value=>typeof value==='string' && /^[0-9a-f]{64}$/.test(value);
const ids=['draft','cancelled'];

function validate(rows) {
  if (!Array.isArray(rows) || rows.length!==ids.length) throw Error('Incomplete recovery batch');
  return rows.map(({position,entry},index)=>{
    if (position!==index+1 || entry?.id!==ids[index]) throw Error('Unexpected recovery sequence');
    const fields=index===0?'after,before,id':'after,before,id,time';
    if (Object.keys(entry).sort().join(',')!==fields || !validHash(entry.before) ||
        !validHash(entry.after) || entry.before===entry.after ||
        (index===1 && (!Number.isSafeInteger(entry.time) || entry.time<=0))) {
      throw Error('Invalid recovery entry');
    }
    return entry;
  });
}

// These tables live outside the restored studio schema. The caller writes them
// in the same transaction as the deletion and cancellation, after the dump.
export async function recordBatch(source,backup,changes) {
  const rows=changes.map((entry,index)=>({position:index+1,entry}));
  validate(rows);
  await source.query(`CREATE TABLE public.fixture_journal(position integer PRIMARY KEY, entry text NOT NULL);
    CREATE TABLE public.fixture_checkpoint(backup text PRIMARY KEY, total integer NOT NULL, checksum text NOT NULL)`);
  for (const {position,entry} of rows) {
    await source.query('INSERT INTO public.fixture_journal VALUES ($1,$2)',[position,JSON.stringify(entry)]);
  }
  await source.query('INSERT INTO public.fixture_checkpoint VALUES ($1,$2,$3)',
    [backup,rows.length,hash(JSON.stringify(rows))]);
}

function verify(backup,checkpoint,data) {
  if (checkpoint?.backup!==backup || !validHash(backup)) throw Error('Wrong recovery backup');
  if (checkpoint.total!==ids.length || checkpoint.checksum!==hash(data)) throw Error('Recovery journal mismatch');
  return validate(JSON.parse(data));
}

export async function exportBatch(source,folder,backup) {
  const {rows}=await source.query('SELECT position,entry FROM public.fixture_journal ORDER BY position');
  const data=JSON.stringify(rows.map(({position,entry})=>({position,entry:JSON.parse(entry)})));
  const result=await source.query('SELECT * FROM public.fixture_checkpoint WHERE backup=$1',[backup]);
  const checkpoint=result.rows[0];
  verify(backup,checkpoint,data);
  // Publish the checkpoint last. An interrupted or stale export cannot be reused.
  const options={flag:'wx',mode:0o600,flush:true};
  writeFileSync(join(folder,'changes.json'),data,options);
  writeFileSync(join(folder,'checkpoint.json'),JSON.stringify(checkpoint),options);
}

export function readBatch(folder,dump) {
  const checkpoint=JSON.parse(readFileSync(join(folder,'checkpoint.json'),'utf8'));
  return verify(hash(readFileSync(dump)),checkpoint,readFileSync(join(folder,'changes.json')));
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href===import.meta.url) {
  process.stdout.write(JSON.stringify(readBatch(process.argv[2],process.argv[3])));
}
