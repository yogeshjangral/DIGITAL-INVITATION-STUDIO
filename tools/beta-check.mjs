import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { backup, DatabaseSync } from 'node:sqlite';
import { join } from 'node:path';
import { db } from '../server/database.mjs';
import { localMessage } from '../server/local-auth.mjs';
import publication from '../src/app/core/publication.json' with { type: 'json' };

function client(origin, cookie = '') {
  async function request(path, data, expected = 200) {
    const response = await fetch(origin + '/api/' + path, {
      method: data ? 'POST' : 'GET', body: JSON.stringify(data),
      headers: { origin, cookie, 'Content-Type':'application/json', 'Sec-Fetch-Site':'same-origin' }
    });
    const result = await response.json();
    assert.equal(response.status, expected, path + ' returned ' + response.status);
    const session = response.headers.get('set-cookie');
    if (session) {
      assert.ok(session.startsWith('studio_beta='));
      cookie = session.split(';')[0];
    }
    return result;
  }
  request.cookie = () => cookie;
  return request;
}

async function signIn(request, purpose, fields) {
  const { challenge } = await request('code', { email:fields.email, purpose });
  return request(purpose, { ...fields, challenge, code:localMessage(challenge).code });
}

async function purchase(request, name) {
  const fields = { name, email:name + '@example.test', password:randomUUID() };
  const { id } = await signIn(request, 'register', fields);
  const selection = { account:id, template:'marigold-veranda', version:1, attempt:randomUUID(),
    terms:'review-1', accepted:true, refund:true, months:2, lifetime:false, outcome:'success' };
  for (const outcome of ['declined', 'cancelled']) {
    const attempt = { ...selection, attempt:randomUUID(), outcome };
    const result = await request('checkout/simulate', attempt);
    assert.deepEqual(result, { outcome, orderId:null, eventId:null });
    assert.deepEqual(await request('checkout/simulate', attempt), result);
    await request('checkout/simulate', { ...attempt, outcome:'success' }, 409);
    assert.deepEqual(await request('orders'), []);
    assert.deepEqual(await request('events'), []);
  }
  const receipt = await request('checkout/simulate', selection);
  assert.deepEqual(await request('checkout/simulate', selection), receipt);
  return { fields, ...receipt };
}

async function checkAccounts(host, other, guest, first, second) {
  for (const [request, receipt] of [[host, first], [other, second]]) {
    assert.deepEqual((await request('orders')).map(row => row.orderId), [receipt.orderId]);
    assert.deepEqual((await request('events')).map(row => row.id), [receipt.eventId]);
  }
  const [event] = await host('events');
  assert.equal(event.card.venue, 'Private edit');
  assert.equal(event.hasDraft, true);
  assert.deepEqual(event.replies.map(row => row.name), ['Guest']);
  await other('events/draft', { id:event.id, updated:event.updated, card:event.card }, 404);
  await guest('guest/' + second.eventId, undefined, 404);
  assert.equal((await guest('guest/' + first.eventId)).venue, 'Garden');
  return event;
}

export async function rehearse(origin, { mode, restore, fixture }) {
  const host = client(origin), other = client(origin), guest = client(origin);
  if (mode === 'verify') {
    const { first, second, cookie } = fixture;
    await client(origin, cookie)('orders', undefined, 401);
    await signIn(host, 'login', first.fields);
    await signIn(other, 'login', second.fields);
    await checkAccounts(host, other, guest, first, second);
    return true;
  }
  const page = await fetch(origin + '/templates');
  assert.equal(page.headers.get('cache-control'), 'no-store');
  const html = await page.text();
  assert.match(html, /<app-root/);
  const scripts = [...html.matchAll(/<script[^>]+src="([^"]+)"/g)];
  assert.ok(scripts.length);
  for (const [, src] of scripts) {
    const url = new URL(src, origin);
    assert.equal(url.origin, origin);
    const response = await fetch(url, { redirect:'error' });
    assert.equal(response.status, 200);
    assert.match(response.headers.get('content-type'), /javascript/);
    assert.ok((await response.text()).length);
  }
  for (const file of ['studio.sqlite','server/api.mjs','missing.js']) {
    assert.equal((await fetch(origin + '/' + file)).status, 404);
  }
  const first = await purchase(host, 'one');
  const second = await purchase(other, 'two');
  assert.notEqual(first.eventId, second.eventId);
  const [draft] = await host('events');
  const id = first.eventId;
  await guest('guest/' + id, undefined, 404);
  const card = { ...draft.card, venue:'Garden', names:'Test gathering', rsvp:true };
  const live = await host('events', { id, updated:draft.updated, card, published:true,
    rightsConfirmed:true, terms:publication.version });
  await host('events/draft', { ...live, card:{ ...card, venue:'Private edit' } });
  await guest('guest/' + id, { name:'Guest', attending:true, note:'' });
  const event = await checkAccounts(host, other, guest, first, second);

  const dest = join(restore, 'studio.sqlite');
  await backup(db, dest);
  const copy = new DatabaseSync(dest);
  try {
    assert.equal(copy.prepare('PRAGMA integrity_check').get().integrity_check, 'ok');
    assert.deepEqual(copy.prepare('PRAGMA foreign_key_check').all(), []);
    assert.ok(copy.prepare('DELETE FROM sessions').run().changes >= 2);
  } finally {
    copy.close();
  }
  await host('events/draft', { id, updated:event.updated, card:{ ...card, venue:'After backup' } });
  assert.equal((await host('events'))[0].card.venue, 'After backup');
  return { first, second, cookie:host.cookie() };
}
