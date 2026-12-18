import pg from 'pg';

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
  const pool=new pg.Pool({
    host:'127.0.0.1',port,user:'studio_app',database:'studio_dev',password,
    options:'-c search_path=studio,pg_catalog',connectionTimeoutMillis:5000,
    types:{getTypeParser:(oid:number)=>oid===20 ? (s:string)=>{
      const value=Number(s);
      if(!Number.isSafeInteger(value)) throw Error('Unsafe database integer');
      return value;
    }:pg.types.getTypeParser(oid)}
  });
  try {
    const version=await pool.query('SELECT version FROM studio.schema_version');
    if(version.rows.length!==1||version.rows[0].version!==1) throw Error('Unsupported studio schema');
  } catch(error) {
    await pool.end();
    throw error;
  }
  return {
    ...statements((text,args)=>pool.query(text,args)),
    async transaction<T>(fn:(tx:ReturnType<typeof statements>)=>Promise<T>) {
      const client=await pool.connect();
      try {
        await client.query('BEGIN');
        const result=await fn(statements((text,args)=>client.query(text,args)));
        await client.query('COMMIT');
        return result;
      } catch(error) {
        await client.query('ROLLBACK');
        throw error;
      } finally {client.release()}
    },
    close:()=>pool.end()
  };
}
