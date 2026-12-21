import { randomInt, randomUUID, timingSafeEqual } from 'node:crypto';

const purposes = ['login','register','recover'];
const ttl = 10 * 60_000;

export function check(ok, message = 'Invalid or expired code. Request a new code.', status = 400) {
  if (!ok) throw Object.assign(new Error(message), { status });
}

// One process only. The delivery adapter is private server code, never a request field.
export function verificationCodes({deliver, revoke,timeoutMs=10000}) {
  if (!Number.isSafeInteger(timeoutMs) || timeoutMs<1 || timeoutMs>=ttl) throw Error('Invalid delivery timeout');
  const active = new Map();
  const pending = new Map();
  const limits = new Map();

  function discard(key) {
    const item = active.get(key);
    if (!item) return;
    active.delete(key);
    clearTimeout(item.timer);
    revoke(item.id);
  }

  function cancelCodes(address) {
    for (const purpose of purposes) {
      const key = purpose + ':' + address;
      const job=pending.get(key);
      pending.delete(key);
      job?.abort();
      discard(key);
    }
  }

  async function issue(address, purpose, now) {
    check(purposes.includes(purpose), 'Select an account action.');
    const key = purpose + ':' + address;
    const last = active.get(key);
    check(!pending.has(key) && (!last || last.sent + 30_000 <= now),
      'Wait 30 seconds before requesting another code.', 429);
    for (const [email,item] of limits) if (item.end <= now) limits.delete(email);
    const limit = limits.get(address) ?? { count:0, end:now+ttl };
    check(limit.count < 6 && (limits.has(address) || limits.size < 200),
      'Too many requests. Try again in ten minutes.', 429);
    limit.count++;
    limits.set(address,limit);

    const id = randomUUID();
    const code = String(randomInt(100000000)).padStart(8,'0');
    const job=new AbortController();
    pending.set(key,job);
    const timeout=setTimeout(()=>job.abort(),timeoutMs);
    try {
      const cancelled=new Promise((_,reject)=>job.signal.addEventListener('abort',()=>reject(Error('Cancelled')),{once:true}));
      await Promise.race([deliver({to:address, purpose, id, code, expires:now+ttl},job.signal),cancelled]);
      // A password reset or registration can invalidate a delivery in flight.
      check(pending.get(key)===job && !job.signal.aborted);
      discard(key);
      const timer = setTimeout(() => {
        if (active.get(key)?.id === id) discard(key);
      },ttl);
      timer.unref();
      active.set(key, {id,code,sent:now,attempts:0,timer});
      return { challenge:id };
    } catch {
      revoke(id);
      check(false, 'Unable to deliver a verification code. Please retry.', 503);
    } finally {
      clearTimeout(timeout);
      if (pending.get(key)===job) pending.delete(key);
    }
  }

  function consume(address, purpose, data, now) {
    const key = purpose + ':' + address;
    const item = active.get(key);
    check(item && item.id === data.challenge && item.sent + ttl > now);
    const ok = typeof data.code === 'string' && /^[0-9]{8}$/.test(data.code)
      && timingSafeEqual(Buffer.from(data.code), Buffer.from(item.code));
    if (++item.attempts >= 5 || ok) discard(key);
    check(ok);
  }
  return {issue,consume,cancelCodes};
}
