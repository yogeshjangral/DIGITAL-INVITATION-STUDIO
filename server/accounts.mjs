import { notifyOwner } from './notifications.mjs';
import { createHash, randomBytes, randomUUID, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { check } from './verification-codes.mjs';

const hash = promisify(scrypt);
export function accountService({store,rowLock,cookieName,secure=false,issue,consume,cancelCodes,factor,verifyFactor,adminLabel='admin'}) {
  const pattern = new RegExp('(?:^|; *)'+cookieName+'=([a-f0-9]{64})(?:;|$)');
  const digest = value => createHash('sha256').update(secure?'account:'+value:value).digest('hex');
  const duration = 604800000;
  const cookie = (res, value) => res.setHeader('Set-Cookie',
    cookieName+'='+value+'; HttpOnly; SameSite=Lax; Path=/; '+(secure?'Secure; ':'')+'Max-Age='+(value ? duration/1000 : 0));
  const publicUser = ({id,email,name,admin}) => ({id,email,name,admin,...(secure?{integrated:true}:{})});
  const authLevel = user => user.admin ? adminLabel : factor(user) ? 'totp' : 'customer';

  async function identify(req) {
    const raw = req.headers.cookie?.match(pattern)?.[1];
    if (!raw) return {};
    const id = digest(raw);
    const row = await store.get(
      'SELECT id,email,name,admin,token FROM users JOIN sessions ON owner=id WHERE token IN (?,?,?) AND expires>?',
      'customer:'+id,adminLabel+':'+id,'totp:'+id,Date.now());
    if (!row || row.token !== authLevel(row)+':'+id || (row.admin && !factor(row))) return {};
    return { user:publicUser(row), token:row.token };
  }

  async function authenticate(path, address, data, token, res) {
    if (path === 'code') return issue(address,data.purpose,Date.now());
    check(typeof data.password === 'string' && data.password.length >= 8 && data.password.length <= 128,
      'Use a password of 8 to 128 characters.');
    if (path === 'register') check(typeof data.name === 'string' && data.name.trim() && data.name.length <= 100,
      'Enter your name.');
    await consume(address,path,data,Date.now());
    const existing = await store.get('SELECT * FROM users WHERE email=?',address);
    const salt = path === 'login' && existing ? existing.salt : randomBytes(16).toString('hex');
    const password = await hash(data.password,salt,64);
    const denied = 'Check your details and request a new verification code.';
    if (path === 'login') {
      check(existing && existing.hash.length === 128 &&
        timingSafeEqual(password,Buffer.from(existing.hash,'hex')),denied,401);
    }
    const raw = randomBytes(32).toString('hex');
    const result = await store.transaction(async tx => {
      if (path === 'register') {
        const inserted = await tx.run('INSERT INTO users(id,email,name,salt,hash) VALUES(?,?,?,?,?) ON CONFLICT DO NOTHING',
          randomUUID(),address,data.name.trim(),salt,password.toString('hex'));
        check(inserted.changes,'Use login or password recovery for an existing account.');
        await cancelCodes(address,tx);
      }
      const account = await tx.get('SELECT * FROM users WHERE email=?'+rowLock,address);
      if (path !== 'register') {
        check(existing && account && existing.id === account.id && existing.hash === account.hash,denied,401);
        await verifyFactor(account,data.authenticator,Date.now(),tx);
      }
      if (path === 'recover') {
        await tx.run('UPDATE users SET salt=?,hash=? WHERE id=?',salt,password.toString('hex'),account.id);
        await tx.run('DELETE FROM sessions WHERE owner=?',account.id);
        await cancelCodes(address,tx);
        await notifyOwner(tx,account.id,'reset');
        return { reset:true };
      }
      await tx.run('DELETE FROM sessions WHERE token=? OR expires<=?',token ?? '',Date.now());
      await tx.run('INSERT INTO sessions VALUES(?,?,?)',authLevel(account)+':'+digest(raw),account.id,Date.now()+duration);
      return publicUser(account);
    });
    if (path !== 'recover') cookie(res,raw);
    return result;
  }

  async function sessionAction(path, user, token, res, post) {
    if (post && path === 'logout') {
      await store.run('DELETE FROM sessions WHERE token=?',token ?? '');
      cookie(res,'');
      return {};
    }
    check(user,'Your session ended. Log in again.',401);
    if (post) {
      await store.run('DELETE FROM sessions WHERE owner=? AND token<>?',user.id,token);
    }
    const sessions = await store.all('SELECT token,expires FROM sessions WHERE owner=? AND expires>? ORDER BY expires DESC',
      user.id,Date.now());
    return sessions.map(row=>({current:row.token===token,expires:row.expires}));
  }
  return {identify,authenticate,sessionAction};
}
