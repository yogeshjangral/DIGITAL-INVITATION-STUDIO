import { randomBytes } from 'node:crypto';
import { notifyOwner } from './notifications.mjs';

function check(ok,message,status=400) {
  if (!ok) throw Object.assign(Error(message),{status});
}

export async function referrals(store,owner,data) {
  return store.transaction(async tx=>{
    if (data?.action==='create') {
      const code=randomBytes(8).toString('hex').toUpperCase();
      await tx.run('INSERT INTO referral_codes(owner,code) VALUES(?,?) ON CONFLICT(owner) DO NOTHING',owner,code);
    } else if (data) {
      check(data.action==='apply' && data.confirmed===true && typeof data.code==='string',
        'Confirm the referral simulation.');
      const code=data.code.trim().toUpperCase();
      check(/^[A-F0-9]{16}$/.test(code),'Use a 16-character referral code.');
      const source=await tx.get('SELECT owner FROM referral_codes WHERE code=?',code);
      check(source && source.owner!==owner,'Use a valid code from a different account.');
      const result=await tx.run(`INSERT INTO referrals(invited,referrer,created) VALUES(?,?,?)
        ON CONFLICT(invited) DO NOTHING`,owner,source.owner,Date.now());
      check(result.changes,'A referral is already linked to this account.',409);
      await notifyOwner(tx,source.owner,'referralPending');
    }
    const own=await tx.get('SELECT code FROM referral_codes WHERE owner=?',owner);
    // Neither party receives the other account's identity, order or contact details.
    const history=await tx.all(`SELECT CASE WHEN invited=? THEN 'received' ELSE 'shared' END AS direction,
      created,confirmed FROM referrals WHERE invited=? OR referrer=? ORDER BY created DESC`,owner,owner,owner);
    return {code:own?.code??null,history};
  });
}

export async function confirmReferral(tx,owner,order,now) {
  const result=await tx.run(`UPDATE referrals SET confirmed=?,order_id=?
    WHERE invited=? AND confirmed IS NULL`,now,order,owner);
  if (!result.changes) return;
  const row=await tx.get('SELECT referrer FROM referrals WHERE invited=?',owner);
  await notifyOwner(tx,row.referrer,'referralConfirmed');
  await notifyOwner(tx,owner,'referralConfirmed');
}
