import { createHash, randomUUID, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { db } from './database.mjs';

import publication from '../src/app/core/publication.json' with { type: 'json' };
import monitor from '../tools/rights-monitor.cjs';

// Coalesce concurrent admin requests without loading contracts into the API response.
let rightsScan;
let scannedAt=0;
async function rightsStatus() {
  if (!rightsScan || Date.now()-scannedAt>5000) {
    scannedAt=Date.now();
    rightsScan=monitor.scan();
  }
  try { return await rightsScan; }
  catch { rightsScan=undefined; requireValue(false,'Rights check unavailable. Do not release until it passes.',503); }
}

const terms = publication.version;
const policy = JSON.stringify(publication);
function transaction(fn) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

const hash = promisify(scrypt);
const get = (sql, ...args) => db.prepare(sql).get(...args);
const all = (sql, ...args) => db.prepare(sql).all(...args);
const run = (sql, ...args) => db.prepare(sql).run(...args);
const requireValue = (value, message = 'Check the required fields.', status = 400) => {
  if (!value) throw Object.assign(new Error(message), { status });
};
function field(text, max = 100, required = true) {
  requireValue(typeof text === 'string' && text.length <= max && (!required || text.trim()));
  return text.trim();
}
function email(value) {
  const address = field(value, 254).toLowerCase();
  requireValue(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address), 'Enter a valid email.');
  return address;
}
function invitation(data) {
  const card = {};
  for (const key of ['template', 'names', 'date', 'time', 'venue', 'occasion', 'theme', 'scene']) {
    card[key] = field(data?.[key], 160);
  }
  for (const key of ['message', 'schedule', 'dress', 'faq', 'wishlist', 'address']) {
    card[key] = field(data[key] ?? '', 1000, false);
  }
  requireValue(['palace','linen','garden','riviera','swans','coast','jali'].includes(card.theme) && ['dance','cake','lanterns','riviera','swans','coast','jali'].includes(card.scene));
  requireValue(/^\d{4}-\d{2}-\d{2}$/.test(card.date) && /^\d{2}:\d{2}$/.test(card.time)
    && Number.isFinite(Date.parse(card.date + 'T' + card.time)), 'Choose a valid date and time.');
  card.photo = field(data.photo ?? '', 1000000, false);
  requireValue(!card.photo || /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(card.photo), 'Use a smaller photo.');
  for (const key of ['music','rsvp','plusOne']) card[key] = data[key] === true;
  return card;
}

async function handle(req, res) {
  const now = Date.now();
  const path = new URL(req.url, 'http://localhost').pathname.slice(5);
  const post = req.method === 'POST';
  requireValue(post || req.method === 'GET', 'Unsupported request.', 405);
  const token = req.headers.cookie?.match(/(?:^|; *)studio=([a-f0-9]{64})/)?.[1] ?? '';
  const user = get('SELECT id,email,name,admin FROM users JOIN sessions ON owner=id WHERE token=? AND expires>?', token, now);
  let data = {};
  if (post) {
    requireValue(req.headers['content-type']?.startsWith('application/json'), 'Use JSON.', 415);
    let body = '';
    req.setEncoding('utf8');
    for await (const chunk of req) {
      body += chunk;
      requireValue(body.length <= 1100000, 'The upload is too large.', 413);
    }
    try { data = JSON.parse(body); } catch { requireValue(false, 'Invalid data.'); }
    requireValue(data && typeof data === 'object');
  }
  if (path === 'copyright' && !post) return {email:process.env.STUDIO_COPYRIGHT_EMAIL ? email(process.env.STUDIO_COPYRIGHT_EMAIL) : ''};
  if (path === 'me') return user ?? null;
  if (post && (path === 'login' || path === 'register')) {
    const address = email(data.email);
    requireValue(typeof data.password === 'string' && data.password.length >= 8 && data.password.length <= 128,
      'Use a password of 8 to 128 characters.');
    const existing = get('SELECT * FROM users WHERE email=?', address);
    const salt = existing?.salt ?? randomBytes(16).toString('hex');
    const digest = await hash(data.password, salt, 64);
    if (path === 'register') {
      const inserted = run('INSERT OR IGNORE INTO users(id,email,name,salt,hash) VALUES(?,?,?,?,?)',
        randomUUID(), address, field(data.name), salt, digest.toString('hex'));
      requireValue(inserted.changes, 'An account with this email already exists.');
    } else {
      requireValue(existing && timingSafeEqual(digest, Buffer.from(existing.hash, 'hex')), 'Check your email and password.', 401);
    }
    const account = get('SELECT id,email,name,admin FROM users WHERE email=?', address);
    const session = randomBytes(32).toString('hex');
    run('DELETE FROM sessions WHERE token=? OR expires<=?', token, now);
    run('INSERT INTO sessions VALUES(?,?,?)', session, account.id, now + 604800000);
    res.setHeader('Set-Cookie', 'studio=' + session + '; HttpOnly; SameSite=Lax; Path=/; Max-Age=604800');
    return account;
  }
  if (post && path === 'logout') {
    run('DELETE FROM sessions WHERE token=?', token);
    res.setHeader('Set-Cookie', 'studio=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0');
    return {};
  }
  if (post && path === 'subscribe') {
    run('INSERT OR IGNORE INTO subscriptions VALUES(?,?)', email(data.email), now);
    return {};
  }
  if (post && path === 'contact') {
    const id = randomUUID();
    run('INSERT INTO inbox VALUES(?,?,?,?,?,?,?)', id, user?.id ?? null, user?.email ?? email(data.email),
      field(data.subject), field(data.message, 3000), 'Received', now);
    return { id };
  }
  if (path.startsWith('guest/')) {
    const id = field(path.slice(6));
    const event = get('SELECT card FROM events WHERE id=? AND published=1 AND id NOT IN (SELECT event FROM blocked_events)', id);
    requireValue(event, 'This invitation is private or no longer available.', 404);
    const card = JSON.parse(event.card);
    if (!post) return card;
    requireValue(card.rsvp && typeof data.attending === 'boolean');
    run('INSERT INTO replies VALUES(?,?,?,?,?,?,?)', randomUUID(), id, field(data.name),
      +data.attending, +(data.attending && card.plusOne && data.plusOne === true), field(data.note, 500, false), now);
    return {};
  }

  requireValue(user, 'Please log in to continue.', 401);
  if (path === 'admin/rights' && !post) {
    requireValue(user.admin, 'Administrator access required.', 403);
    return rightsStatus();
  }
  if (path === 'moderation' && post) {
    requireValue(user.admin, 'Administrator access required.', 403);
    const id = field(data.id);
    const reason = field(data.reason,500);
    requireValue(typeof data.blocked === 'boolean');
    return transaction(()=>{
      requireValue(get('SELECT id FROM events WHERE id=?',id),'Invitation not found.',404);
      const blocked = !!get('SELECT event FROM blocked_events WHERE event=?',id);
      requireValue(blocked !== data.blocked, 'This invitation is already in that state.',409);
      run('INSERT INTO moderation(event,admin,blocked,reason,created) VALUES(?,?,?,?,?)',id,user.id,+data.blocked,reason,now);
      run('UPDATE events SET published=0,updated=? WHERE id=?',now,id);
      return {blocked:data.blocked};
    });
  }
  if (path === 'events' && !post) {
    return all('SELECT id,card,published,updated,id IN (SELECT event FROM blocked_events) AS blocked FROM events WHERE owner=? ORDER BY updated DESC', user.id)
      .map(row => ({...row, card:JSON.parse(row.card), replies:all('SELECT * FROM replies WHERE event=? ORDER BY created DESC', row.id)}));
  }
  if (path === 'events' && post) {
    const id = data.id ? field(data.id) : randomUUID();
    if (data.id) requireValue(get('SELECT id FROM events WHERE id=? AND owner=?', id, user.id), 'Invitation not found.', 404);
    if (data.remove) {
      run('DELETE FROM events WHERE id=? AND owner=?', id, user.id);
      return {};
    }
    const card = JSON.stringify(invitation(data.card));
    const live = data.published === true;
    if (live) requireValue(data.rightsConfirmed === true && data.terms === terms,
      'Confirm your content rights and accept the current terms before publishing.');
    return transaction(()=>{
      if (live) {
        requireValue(!get('SELECT event FROM blocked_events WHERE event=?',id),
          'Publication has been disabled pending review. Contact the studio.',403);
        run('INSERT OR IGNORE INTO publication_terms(version,policy) VALUES(?,?)',terms,policy);
        requireValue(get('SELECT policy FROM publication_terms WHERE version=?',terms).policy===policy,
          'Terms changed. Contact the studio for a new version.',409);
      }
      run(`INSERT INTO events VALUES(?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET
        card=excluded.card,published=excluded.published,updated=excluded.updated WHERE owner=excluded.owner`,
        id,user.id,card,+live,now);
      if (live) run('INSERT INTO publication_acceptances(event,owner,terms,card_sha256,accepted) VALUES(?,?,?,?,?)',
        id,user.id,terms,createHash('sha256').update(card).digest('hex'),now);
      return {id};
    });
  }
  if (path === 'inbox' && !post) {
    const rows = user.admin ? all('SELECT * FROM inbox ORDER BY updated DESC') :
      all('SELECT * FROM inbox WHERE owner=? ORDER BY updated DESC', user.id);
    return rows.map(row => ({...row, messages:all('SELECT * FROM messages WHERE ticket=? ORDER BY created', row.id)}));
  }
  if (path === 'inbox' && post) {
    const ticket = get('SELECT * FROM inbox WHERE id=?', field(data.id));
    requireValue(ticket && (user.admin || ticket.owner === user.id), 'Request not found.', 404);
    const status = user.admin && ['Received','In design','For review','Complete'].includes(data.status) ? data.status : ticket.status;
    if (data.message) run('INSERT INTO messages VALUES(?,?,?,?)', ticket.id, user.admin ? 'Studio' : user.name, field(data.message, 3000), now);
    run('UPDATE inbox SET status=?,updated=? WHERE id=?', status, now, ticket.id);
    return {};
  }
  if (path === 'subscriptions' && user.admin && !post) return all('SELECT email FROM subscriptions ORDER BY created DESC');
  requireValue(false, 'Unavailable.', 404);
}

export async function api(req, res) {
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  try {
    res.end(JSON.stringify(await handle(req, res)));
  } catch (error) {
    res.statusCode = error.status || 500;
    res.end(JSON.stringify({ error: error.status ? error.message : 'Unable to complete this request.' }));
  }
}
