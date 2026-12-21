import { createHash, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
import {totp} from './authenticator.mjs';
export {totp};
import { check, verificationCodes } from './verification-codes.mjs';
export { check };
import { mkdirSync, readFileSync, writeFileSync, rmSync, renameSync } from 'node:fs';
import { join } from 'node:path';
import { homedir } from 'node:os';

// Private development simulator. Never mounted under the web root.
const root = join(process.env.STUDIO_AUTH_DIR || join(process.env.LOCALAPPDATA || homedir(), 'InvitationStudio'), 'private-auth');
const pathFor = id => join(root, createHash('sha256').update(id).digest('hex'));

function save(path, value) {
  mkdirSync(root, { recursive:true, mode:0o700 });
  const temp = path + '.' + randomUUID();
  writeFileSync(temp, JSON.stringify(value), { mode:0o600, flag:'wx' });
  renameSync(temp, path);
}
function read(path) {
  try { return JSON.parse(readFileSync(path,'utf8')); }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
}
const codes = verificationCodes({
  deliver({id,code,expires,purpose}) {
    save(pathFor(id), {code,expires,purpose});
  },
  revoke(id) { rmSync(pathFor(id), { force:true }); }
});
export const {consume,cancelCodes} = codes;
export async function issue(address, purpose, now) {
  check(process.env.STUDIO_LOCAL_CODES === '1' && process.env.NODE_ENV !== 'production',
    'Local verification is disabled.', 503);
  return codes.issue(address,purpose,now);
}
export function localMessage(id) {
  const item = read(pathFor(id));
  check(item?.code && item.expires > Date.now());
  return { purpose:item.purpose, code:item.code };
}

// RFC 6238, SHA-1, 30-second periods, six digits. Only the local operator provisions keys.
const factorPath = id => pathFor('factor:' + id);
export function provision(id) {
  const file = factorPath(id);
  check(!read(file), 'Authenticator already configured.');
  const key = randomBytes(20);
  const bits = [...key].map(n=>n.toString(2).padStart(8,'0')).join('');
  const secret = bits.match(/.{5}/g).map(s=>'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'[parseInt(s,2)]).join('');
  mkdirSync(root,{recursive:true,mode:0o700});
  writeFileSync(file, JSON.stringify({key:key.toString('hex'),last:-1}), {flag:'wx',mode:0o600});
  return secret;
}
export function factor(user) {
  return read(factorPath(user.id));
}
export function verifyFactor(user, value, now) {
  const state = factor(user);
  if (!state && !user.admin) return;
  const error = 'A current authenticator code is required. Request a new verification code to retry.';
  check(state && typeof value === 'string' && /^\d{6}$/.test(value),error,401);
  const step = Math.floor(now/30000);
  const match = [step,step-1,step+1].find(i => i > state.last &&
    timingSafeEqual(Buffer.from(totp(Buffer.from(state.key,'hex'),i)),Buffer.from(value)));
  check(match !== undefined,error,401);
  save(factorPath(user.id), {...state,last:match});
}
