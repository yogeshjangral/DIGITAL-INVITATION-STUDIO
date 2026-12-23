import pg from 'pg';
import {setTimeout as wait} from 'node:timers/promises';

type Value = string | number | null;
type Query = (sql:string, values:Value[]) => Promise<{rows:Record<string,unknown>[],rowCount:number|null}>;

// API statements use ? for values only. No user input is interpolated into SQL.
function statements(query:Query) {
  function execute(sql:string, values:Value[]) {
    let i=0;
    const text=sql.replaceAll('?',()=>'$'+(++i));
    if(i!==values.length) throw Error('Unexpected SQL parameter count');
    return query(text,values);
  }
  return {
    get:async(sql:string,...args:Value[])=>(await execute(sql,args)).rows[0],
    all:async(sql:string,...args:Value[])=>(await execute(sql,args)).rows,
    run:async(sql:string,...args:Value[])=>({changes:(await execute(sql,args)).rowCount})
  };
}

export async function connect() {
  const port=Number(process.env.STUDIO_PG_PORT);
  const password=process.env.STUDIO_PG_PASSWORD;
  if(!Number.isInteger(port)||port<1024||port>65535||!password) throw Error('Missing local PostgreSQL settings');
  return openPool({host:'127.0.0.1',port,user:'studio_app',database:'studio_dev',password});
}

export async function openPool(settings: {host:string, port:number, user:string, database:string, password:string, ssl?:{rejectUnauthorized:true}}) {
  const pool=new pg.Pool({
    ...settings,
    options:'-c search_path=studio,pg_catalog',connectionTimeoutMillis:5000,
    types:{getTypeParser:(oid:number)=>oid===20 ? (s:string)=>{
      const value=Number(s);
      if(!Number.isSafeInteger(value)) throw Error('Unsafe database integer');
      return value;
    }:pg.types.getTypeParser(oid)}
  });
  // pg removes disconnected idle clients before emitting this event.
  // Keep the worker alive so the next tick can obtain a new connection.
  pool.on('error',()=>console.warn('Idle PostgreSQL connection lost. The next request will reconnect.'));
  try {
    // Only the read-only startup probe can retry. A write may already have committed.
    for (let attempt=0;;attempt++) {
      try {
        const version=await pool.query('SELECT version FROM studio.schema_version');
        if(version.rows.length!==1||version.rows[0].version!==1) throw Error('Unsupported studio schema');
        break;
      } catch (error) {
        const code=(error as {code?:string}).code;
        if (attempt>=4 || !code || !['ECONNREFUSED','ECONNRESET','ETIMEDOUT','57P03'].includes(code)) throw error;
        console.warn('PostgreSQL unavailable at startup. Retrying the schema check.');
        await wait(250*2**attempt);
      }
    }
  } catch(error) {
    await pool.end();
    throw error;
  }
  return {
    ...statements((text,args)=>pool.query(text,args)),
    async transaction<T>(fn:(tx:ReturnType<typeof statements>)=>Promise<T>) {
      const client=await pool.connect();
      // The pool's idle error listener is detached while a client is checked out.
      let broken=false,committing=false;
      const disconnected=()=>{broken=true;};
      client.on('error',disconnected);
      try {
        await client.query('BEGIN');
        const result=await fn(statements((text,args)=>client.query(text,args)));
        committing=true;
        await client.query('COMMIT');
        return result;
      } catch(error) {
        if (committing) broken=true;
        if (!broken) {
          try {await client.query('ROLLBACK');}
          catch {broken=true;}
        }
        throw error;
      } finally {
        client.removeListener('error',disconnected);
        client.release(broken);
      }
    },
    close:()=>pool.end()
  };
}
