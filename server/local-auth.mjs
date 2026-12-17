import { createHash, createHmac, randomBytes, randomInt, randomUUID, timingSafeEqual } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync, rmSync, renameSync } from 'node:fs';
import { join } from 'node:path';
import { homedir } from 'node:os';

// Private development simulator. Never mounted under the web root.
const root = join(process.env.STUDIO_AUTH_DIR || join(process.env.LOCALAPPDATA || homedir(), 'InvitationStudio'), 'private-auth');
const pathFor = id => join(root, createHash('sha256').update(id).digest('hex'));
const challenges = new Map();
const limits = new Map();
const ttl = 10 * 60_000;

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
export function check(ok, message = 'Invalid or expired code. Request a new code.', status = 400) {
  if (!ok) throw Object.assign(new Error(message), { status });
}
function discard(key) {
  const item = challenges.get(key);
  if (!item) return;
  challenges.delete(key);
  clearTimeout(item.timer);
  rmSync(pathFor(item.id), { force:true });
}
export function cancelCodes(address) {
  for (const purpose of ['register','login','recover']) discard(purpose + ':' + address);
}
export function issue(address, purpose, now) {
  check(process.env.STUDIO_LOCAL_CODES === '1' && process.env.NODE_ENV !== 'production',
    'Local verification is disabled.', 503);
  check(['login','register','recover'].includes(purpose), 'Select an account action.');
  for (const [key,item] of limits) if (item.end <= now) limits.delete(key);
  const limit = limits.get(address) ?? { count:0, end:now+ttl };
  check(limit.count < 6 && limits.size < 200, 'Too many requests. Try again in ten minutes.', 429);
  limit.count++;
  limits.set(address,limit);
  const key = purpose + ':' + address;
  const last = challenges.get(key);
  check(!last || last.sent + 30_000 <= now, 'Wait 30 seconds before requesting another code.', 429);
  discard(key);
  const id = randomUUID();
  const code = String(randomInt(100000000)).padStart(8,'0');
  save(pathFor(id), {code, expires:now+ttl, purpose});
  const timer = setTimeout(() => discard(key),ttl);
  timer.unref();
  challenges.set(key, {id,code,sent:now,attempts:0,timer});
  return { challenge:id };
}
export function localMessage(id) {
  const item = read(pathFor(id));
  check(item?.code && item.expires > Date.now());
  return { purpose:item.purpose, code:item.code };
}
export function consume(address, purpose, data, now) {
  const key = purpose + ':' + address;
  const item = challenges.get(key);
  check(item && item.id === data.challenge && item.sent + ttl > now);
  const ok = typeof data.code === 'string' && /^[0-9]{8}$/.test(data.code)
    && timingSafeEqual(Buffer.from(data.code), Buffer.from(item.code));
  if (++item.attempts >= 5 || ok) discard(key);
  check(ok);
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
export function totp(key, step) {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(step));
  const hmac = createHmac('sha1',key).update(counter).digest();
  return String((hmac.readUInt32BE(hmac[19] & 15) & 0x7fffffff) % 1000000).padStart(6,'0');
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
