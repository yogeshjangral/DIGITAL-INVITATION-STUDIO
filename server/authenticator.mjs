import {createHmac,createHash,timingSafeEqual} from 'node:crypto';
import {check} from './verification-codes.mjs';

// RFC 6238, 30-second periods, six digits.
export function totp(key, step) {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(step));
  const hmac = createHmac('sha1',key).update(counter).digest();
  return String((hmac.readUInt32BE(hmac[19] & 15) & 0x7fffffff) % 1000000).padStart(6,'0');
}

// Provisioning is server-only. Never accept a key, user ID or role from a login request.
export function adminFactors(entries) {
  const keys=new Map();
  const fingerprints=new Set();
  for (const [id,secret] of entries) {
    if (typeof id!=='string' || !id || keys.has(id) || !Buffer.isBuffer(secret) || secret.length!==20)
      throw Error('Invalid administrator configuration');
    const fingerprint=createHash('sha256').update(secret).digest('hex');
    if (fingerprints.has(fingerprint)) throw Error('Administrators need independent authenticators');
    fingerprints.add(fingerprint);
    keys.set(id,Buffer.from(secret));
  }
  // A changed roster or key invalidates existing privileged sessions across workers.
  const version=createHash('sha256').update(JSON.stringify([...keys.keys()].sort().map(id=>
    [id,createHash('sha256').update(keys.get(id)).digest('hex')]))).digest('hex');
  return {
    adminLabel:'admin-'+version,
    factor:user=>Boolean(user.admin && keys.has(user.id)),
    async verifyFactor(user,value,now,tx) {
      if (!user.admin) return;
      const key=keys.get(user.id);
      const denied='A current administrator authenticator code is required.';
      check(key && typeof value==='string' && /^\d{6}$/.test(value),denied,401);
      const step=Math.floor(now/30000);
      const match=[step,step-1,step+1].find(i=>timingSafeEqual(Buffer.from(totp(key,i)),Buffer.from(value)));
      check(match!==undefined,denied,401);
      // Commit the high-water mark with login or password recovery, even across workers.
      const used=await tx.run(`INSERT INTO account_private.factor_steps(owner,last_step) VALUES(?,?)
        ON CONFLICT(owner) DO UPDATE SET last_step=excluded.last_step
        WHERE factor_steps.last_step<excluded.last_step`,user.id,match);
      check(used.changes===1,denied,401);
    }
  };
}
