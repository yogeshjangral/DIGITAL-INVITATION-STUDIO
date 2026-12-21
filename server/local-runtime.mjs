// Import before any API dependency that can open or initialize a store.
// Browser packaging is independent of this development-only server.
const mode=(process.env.NODE_ENV??'').trim().toLowerCase();
if (!['','development','test','local'].includes(mode)) {
  throw Error('Local Studio runtime only. This server cannot run as a deployed service.');
}
