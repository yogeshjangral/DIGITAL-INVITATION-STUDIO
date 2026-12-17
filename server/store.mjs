// Keep the default SQLite connection completely closed in PostgreSQL mode.
const postgres = process.env.STUDIO_DATABASE === 'postgres';
if (process.env.STUDIO_DATABASE && !postgres && process.env.STUDIO_DATABASE !== 'sqlite') {
  throw Error('Unknown STUDIO_DATABASE');
}

async function open() {
  if (postgres) {
    const { connect } = await import('./postgres/store.mts');
    return connect();
  }
  const { db } = await import('./database.mjs');
  const local = {
    get:(sql,...args)=>db.prepare(sql).get(...args),
    all:(sql,...args)=>db.prepare(sql).all(...args),
    run:(sql,...args)=>db.prepare(sql).run(...args)
  };
  // A single SQLite connection must not serve another request during an async transaction.
  let tail=Promise.resolve();
  function enqueue(fn) {
    const result=tail.then(fn);
    tail=result.catch(()=>{});
    return result;
  }
  return {
    get:(...args)=>enqueue(()=>local.get(...args)),
    all:(...args)=>enqueue(()=>local.all(...args)),
    run:(...args)=>enqueue(()=>local.run(...args)),
    transaction:fn=>enqueue(async()=>{
      db.exec('BEGIN IMMEDIATE');
      try {
        const result=await fn(local);
        db.exec('COMMIT');
        return result;
      } catch(error) {
        db.exec('ROLLBACK');
        throw error;
      }
    }),
    close:()=>db.close()
  };
}
export const store=await open();
export const rowLock=postgres?' FOR UPDATE':'';
export const snapshots=postgres;
