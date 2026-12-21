import {AsyncLocalStorage} from 'node:async_hooks';

// The simulator and the restricted listener can share a process in tests.
// A production import must never open a default database or inherit simulator access.
const context=new AsyncLocalStorage();
export const snapshots=process.env.NODE_ENV==='production' || process.env.STUDIO_DATABASE==='postgres';
export const rowLock=snapshots?' FOR UPDATE':'';

export function withSiteStore(db,fn) {
  if (!db || db===store) throw Error('A dedicated site database is required');
  return context.run({db},fn);
}

export function withSimulatorStore(db,fn) {
  if (process.env.NODE_ENV==='production') throw Error('Simulator unavailable');
  return context.run({db,simulation:true},fn);
}

export function simulated() {
  return context.getStore()?.simulation===true;
}

function current() {
  const db=context.getStore()?.db;
  if (!db) throw Error('No site database configured');
  return db;
}
export const store={
  get:(...args)=>current().get(...args),
  run:(...args)=>current().run(...args),
  all:(...args)=>current().all(...args),
  transaction:fn=>current().transaction(fn)
};
