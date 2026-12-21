import { checkEditing, hostingExpired, hostingOrders } from './hosting.mjs';
import { createReadinessProbe } from './health.mjs';
import { referrals } from './referrals.mjs';
import { notifications, notifyOwner } from './notifications.mjs';
import { advance, commission, isExclusive } from './exclusive.mjs';
import { audit, decide, lookup, moderate, operations } from './operations.mjs';
import { guestAccess, manageGuests } from './guests.mjs';
import { activateDue, mayPublish, publicationAction, release } from './publishing.mjs';
import { resolveMaster, resolveStyle, unavailable, websiteOptions } from '../src/app/core/template-engine.ts';
import { createHash, randomUUID } from 'node:crypto';
import {store,rowLock,snapshots,withSiteStore} from './site-store.mjs';
import publication from '../src/app/core/publication.json' with { type: 'json' };
const terms = publication.version;
// A failed activation rolls back. Keep the prior page readable and retry on the next tick.
async function publishDue(id) {
  try { await activateDue(invitation,id); }
  catch { console.warn('Publication check failed. Retrying on the next tick.'); }
}

export function startPublicationClock(interval=5000,sessionDb) {
  let running=false,cleanupAt=0;
  const tick=async()=>{
    if (running) return;
    running=true;
    try {
      await publishDue();
      const now=Date.now();
      if (sessionDb && now>=cleanupAt) {
        await sessionDb.run('DELETE FROM sessions WHERE expires<=?',now);
        cleanupAt=now+60000;
      }
    } catch { console.warn('Expired session cleanup will retry.'); }
    finally { running=false; }
  };
  void tick();
  const timer=setInterval(tick,interval);
  return ()=>clearInterval(timer);
}
const {get,all,run,transaction}=store;
const ready=createReadinessProbe(store);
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
  const definition = resolveMaster(data?.template,data?.templateVersion);
  requireValue(definition,unavailable,422);
  const card = {template:field(data.template),templateVersion:definition.version};
  for (const key of [...definition.profile.required,'theme','scene']) card[key] = field(data[key],160);
  for (const key of definition.profile.optional) card[key] = field(data[key] ?? '',1000,false);
  try { resolveStyle(card); } catch { requireValue(false,unavailable,422); }
  requireValue(/^\d{4}-\d{2}-\d{2}$/.test(card.date) && /^\d{2}:\d{2}$/.test(card.time)
    && Number.isFinite(Date.parse(card.date + 'T' + card.time + 'Z'))
    && new Date(card.date + 'T' + card.time + 'Z').toISOString().slice(0,16) === card.date + 'T' + card.time, 'Choose a valid date and time.');
  card.photo = field(data.photo ?? '', definition.profile.photoLimit, false);
  requireValue(!card.photo || /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(card.photo), 'Use a smaller photo.');
  for (const key of ['music','rsvp','plusOne']) card[key] = data[key] === true;
  requireValue(data.tier===undefined && data.package===undefined,'The design determines its package.');
  if (definition.tier) requireValue(card.occasion===definition.occasion,
    'Choose a design for this occasion.',422);
  try {
    const site=websiteOptions(card.template,card.templateVersion,data.site,card.music,card.photo);
    if (site) card.site=site;
  } catch (err) { requireValue(false,err.message,422); }
  return card;
}

// Only these methods may reach the application from the isolated account listener.
// Keep simulated pricing, transactions, settlement and payment actions out of this list.
const siteReads=new Set(['copyright','events','notifications','favorites','orders','inbox','referrals']);
const siteWrites=new Set(['events','events/draft','publication','guests','notifications','favorites',
  'inbox','referrals','analytics','contact','subscribe']);
const staffReads=new Set(['admin/operations','subscriptions']);
const staffWrites=new Set(['admin/lookup','admin/decision','moderation']);
async function dispatch(req,res,readSession) {
  const path=req.url.slice(5);
  if (path==='checkout/rates' && req.method==='GET') return {available:false,rates:null};
  const guest=/^guest\/[a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_-]+)?$/.test(path);
  const post=req.method==='POST';
  const staff=(post?staffWrites:staffReads).has(path);
  requireValue(req.url.startsWith('/api/') && (post || req.method==='GET') &&
    (staff || guest || (post?siteWrites:siteReads).has(path)), 'Unavailable.',404);
  if (path==='orders') {
    const {user}=await readSession(req);
    requireValue(user,'Please log in to continue.',401);
    return hostingOrders(store,user.id);
  }
  if (staff) {
    const session=await readSession(req);
    requireValue(session.user,'Please log in to continue.',401);
    requireValue(session.user.admin,'Administrator access required.',403);
    return handle(req,res,()=>session);
  }
  return handle(req,res,readSession);
}

export function siteRoutes(db) {
  if (!db || db===store) throw Error('A dedicated site database is required');
  const routes=(req,res,identify)=>withSiteStore(db,()=>dispatch(req,res,identify));
  routes.ready=createReadinessProbe({get:()=>db.get(`SELECT 1 AS ok,
    (SELECT 1 FROM events LIMIT 1) AS event_check,
    (SELECT 1 FROM hosting_orders LIMIT 1) AS orders_check,
    (SELECT 1 FROM hosting_changes LIMIT 1) AS changes_check,
    (SELECT 1 FROM publication_queue LIMIT 1) AS queue_check,
    (SELECT 1 FROM guest_cards LIMIT 1) AS guest_check`)});
  return routes;
}

export async function handle(req,res,readSession,local={}) {
  const {authenticate,sessionAction,simulationRates,simulate,orders,updateOrder,orderDocument,refundStep,refundQueue,financials,transactions,pricing,rightsStatus}=local;
  const now = Date.now();
  const path = new URL(req.url, 'http://localhost').pathname.slice(5);
  if (path==='health/live' || path==='health/ready') {
    if (req.method!=='GET') {
      req.resume();
      res.setHeader('Allow','GET');
      res.statusCode=405;
      return {error:'Use GET.'};
    }
    if (path==='health/live') return {status:'live'};
    if (await ready()) return {status:'ready'};
    res.statusCode=503;
    return {status:'unavailable'};
  }
  const post = req.method === 'POST';
  requireValue(post || req.method === 'GET', 'Unsupported request.', 405);
  let data = {};
  if (post) {
    const site=req.headers['sec-fetch-site'];
    const origin=req.headers.origin;
    requireValue(!site || site==='same-origin','Use the studio website.',403);
    // A browser can suppress Origin under the invitation's no-referrer policy.
    if (origin && !(origin==='null' && site==='same-origin')) {
      requireValue(origin==='http://'+req.headers.host || origin==='https://'+req.headers.host,
        'Use the studio website.',403);
    }
    requireValue(req.headers['content-type']?.split(';')[0].trim().toLowerCase()==='application/json', 'Use JSON.', 415);
    const maxBody = ['events','events/draft'].includes(path) ? 4_500_000 : 1_100_000;
    let body = '',bytes=0;
    req.setEncoding('utf8');
    for await (const chunk of req) {
      bytes+=Buffer.byteLength(chunk);
      requireValue(bytes <= maxBody, 'The upload is too large.', 413);
      body += chunk;
    }
    try { data = JSON.parse(body); } catch { requireValue(false, 'Invalid data.'); }
    requireValue(data && typeof data === 'object' && !Array.isArray(data));
  }
  if (path === 'copyright' && !post) return {email:process.env.STUDIO_COPYRIGHT_EMAIL ? email(process.env.STUDIO_COPYRIGHT_EMAIL) : ''};
  const {user,token} = await readSession(req);
  if (path === 'me') return user ?? null;
  if (path==='checkout/rates' && !post) return {rates:await simulationRates(store)};
  if (post && ['code','login','register','recover'].includes(path)) {
    return authenticate(path,email(data.email),data,token,res);
  }
  if (path === 'sessions' || (path === 'logout' && post)) {
    return sessionAction(path,user,token,res,post);
  }
  if (post && path === 'subscribe') {
    await run('INSERT INTO subscriptions VALUES(?,?) ON CONFLICT DO NOTHING', email(data.email), now);
    return {};
  }
  if (post && path === 'contact') {
    const id = randomUUID();
    const subject=data.exclusive===true?'Exclusive quote / '+field(data.subject,80):field(data.subject);
    await transaction(async tx=>{
      await tx.run('INSERT INTO inbox VALUES(?,?,?,?,?,?,?)',id,user?.id??null,user?.email??email(data.email),
        subject,field(data.message,3000),'Received',now);
      if (data.exclusive===true && user) {
        await tx.run('INSERT INTO exclusive_steps VALUES(?,?,?,?,?,?,?)',id,1,user.id,'brief','',null,now);
      }
    });
    return { id };
  }
  if (path.startsWith('guest/')) {
    const parts=path.slice(6).split('/');
    requireValue(parts.length===1 || (parts.length===2 && parts[1]),'Invalid guest address.',404);
    const id=field(parts[0]);
    await publishDue(id);
    const readGuest=async tx=>{
      const {get}=tx;
      if (rowLock) await get('SELECT id FROM events WHERE id=?'+rowLock,id);
      const event = await get('SELECT * FROM guest_cards WHERE id=?',id);
      requireValue(event && (snapshots || event.accepted_hash === createHash('sha256').update(event.card).digest('hex'))
        && !await hostingExpired(tx,id,undefined,event.card),
        'This invitation is private or no longer available.',404);
      return guestAccess(tx,id,parts[1],invitation(JSON.parse(event.card)),post?data:null,field);
    };
    return transaction(readGuest);
  }

  requireValue(user, 'Please log in to continue.', 401);
  if (path==='referrals') return referrals(store,user.id,post?data:null);
  if (path==='analytics' && post) {
    const id=field(data.id);
    requireValue(typeof data.enabled==='boolean');
    return transaction(async tx=>{
      requireValue(await tx.get('SELECT id FROM events WHERE owner=? AND id=?'+rowLock,user.id,id),
        'Invitation unavailable.',404);
      await tx.run('INSERT INTO invitation_views(event,enabled) VALUES(?,?) ON CONFLICT(event) DO UPDATE SET enabled=excluded.enabled',id,+data.enabled);
      return tx.get('SELECT enabled,total FROM invitation_views WHERE event=?',id);
    });
  }
  if (path==='notifications') return notifications(store,user.id,post?data:null);
  if (path==='guests' && post) return manageGuests(field(data.id),user.id,data);
  if (path==='publication' && post) {
    const id=field(data.id);
    requireValue(data.revision===undefined || Number.isSafeInteger(data.revision));
    if (data.action==='review') await publishDue(id);
    return publicationAction(id,user.id,data,invitation);
  }
  if (path==='exclusive' && post) return advance(user,data);
  if (path==='orders') return post ? updateOrder(store,user,data,rowLock) : orders(store,user.id);
  if (path==='orders/preview' && post) return updateOrder(store,user,data,rowLock,true);
  if (path==='checkout/simulate' && post) return simulate(store,user.id,data,invitation);
  if (path === 'favorites') {
    if (post) {
      const id = field(data.id);
      requireValue(resolveMaster(id)?.id === id && typeof data.saved === 'boolean', 'Choose a catalogue design.');
      if (data.saved) await run('INSERT INTO favorites(owner,design) VALUES(?,?) ON CONFLICT DO NOTHING',user.id,id);
      else await run('DELETE FROM favorites WHERE owner=? AND design=?',user.id,id);
    }
    return (await all('SELECT design FROM favorites WHERE owner=? ORDER BY design',user.id)).map(row=>row.design);
  }
  if (path==='order-document' && post) return orderDocument(store,user,data);
  if (path==='refunds' && post) return refundStep(user,data,false);
  if (path==='admin/refunds') {
    requireValue(user.admin,'Administrator access required.',403);
    return post ? refundStep(user,data,true) : refundQueue(user.id);
  }
  if (path==='admin/financials' && !post) {
    requireValue(user.admin,'Administrator access required.',403);
    return financials(store);
  }
  if (path==='admin/transactions' && !post) {
    requireValue(user.admin,'Administrator access required.',403);
    return transactions(store);
  }
  if (path==='admin/pricing') {
    requireValue(user.admin,'Administrator access required.',403);
    return pricing(user.id,post?data:null);
  }
  if (path === 'admin/rights' && !post) {
    requireValue(user.admin, 'Administrator access required.', 403);
    return rightsStatus();
  }
  if (path==='moderation'||path==='admin/operations'||path==='admin/lookup'||path==='admin/decision') {
    requireValue(user.admin,'Administrator access required.',403);
    if (!post && path==='admin/operations') return operations(user.id);
    requireValue(post,'Use a supported action.',405);
    if (path==='admin/lookup') return lookup(user.id,field(data.reference));
    if (path==='admin/decision') return decide(user.id,data);
    if (path==='moderation') return moderate(user.id,data);
    requireValue(false,'Unsupported action.',405);
  }
  if (path === 'events' && !post) {
    await publishDue();
    const rows=await all('SELECT id,card,published,updated,COALESCE((SELECT restricted FROM guest_rules WHERE event=events.id),0) AS restricted,CASE WHEN published=1 AND card<>(SELECT g.card FROM guest_cards g WHERE g.id=events.id) THEN 1 ELSE 0 END AS pending,CASE WHEN id IN (SELECT event FROM blocked_events) THEN 1 ELSE 0 END AS blocked FROM events WHERE owner=? ORDER BY updated DESC',user.id);
    for (const row of rows) {
      if (!local.simulate) row.requiresOrder=true;
      row.updated=Number(row.updated);
      row.views=await get('SELECT enabled,total FROM invitation_views WHERE event=?',row.id);
      row.schedule=await get('SELECT due,zone,failed FROM publication_queue WHERE event=?',row.id);
      row.hasDraft=!!row.pending;
      delete row.pending;
      row.card=JSON.parse(row.card);
      row.awaiting=(await get('SELECT COUNT(*) AS total FROM guest_list g WHERE g.event=? AND NOT EXISTS (SELECT 1 FROM replies r WHERE r.event=g.event AND r.id=g.id)',row.id)).total;
      row.replies=await all('SELECT * FROM replies WHERE event=? ORDER BY created DESC', row.id);
    }
    return rows;
  }
  if ((path === 'events' || path === 'events/draft') && post) {
    if ('copyFor' in data) requireValue(data.copyFor===user.email && !data.id && !data.published,
      'Sign back into the original account before saving a copy.',403);
    const draftOnly = path === 'events/draft';
    requireValue(!draftOnly || (data.id && !data.remove && data.published !== true));
    const id = data.id ? field(data.id) : randomUUID();
    requireValue(!data.remove || data.id);
    const validated = data.remove ? null : invitation(data.card);
    const card = JSON.stringify(validated);
    const live = !data.remove && data.published === true;
    if (live) requireValue(data.rightsConfirmed === true && data.terms === terms,
      'Confirm your content rights and accept the current terms before publishing.');
    return transaction(async tx=>{
      const {get,run}=tx;
      let updated=now;
      if (data.id) {
        const saved = await get('SELECT card,published,updated FROM events WHERE id=? AND owner=?'+rowLock,id,user.id);
        requireValue(saved,'Invitation not found.',404);
        // Compare under the same lock as the write, including dashboard actions.
        requireValue(data.updated === Number(saved.updated),'This invitation changed. Reload the latest version before saving.',409);
        updated=Math.max(now,data.updated+1);
        if (data.remove) {
          await run('DELETE FROM events WHERE id=? AND owner=?',id,user.id);
          return {};
        }
        const previous = JSON.parse(saved.card);
        if (saved.card!==card) await checkEditing(tx,id);
        requireValue(resolveMaster(previous.template,previous.templateVersion) === resolveMaster(validated.template,validated.templateVersion),
          'A saved invitation keeps its original template version.',409);
        if (live) requireValue(!await get('SELECT event FROM publication_queue WHERE event=?',id),
          'Use publishing settings to replace a scheduled release.',422);
        if (saved.published && !draftOnly && !live) await run('DELETE FROM publication_queue WHERE event=?',id);
        if (draftOnly) {
          if (saved.published && !snapshots) {
            // A pre-versioning card can become a snapshot only with matching publication evidence.
            const prior = await get('SELECT * FROM guest_cards WHERE id=?',id);
            requireValue(prior && prior.accepted_hash === createHash('sha256').update(prior.card).digest('hex'),
              'Confirm the live invitation before saving a private copy.',409);
            await run('INSERT INTO live_cards(event,card) VALUES(?,?) ON CONFLICT DO NOTHING',id,prior.card);
          }
          await run('UPDATE events SET card=?,updated=? WHERE id=? AND owner=?',card,updated,id,user.id);
          return {id,updated};
        }
      }
      if (live) await mayPublish(tx,id,card);
      const saved=await run(`INSERT INTO events VALUES(?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET
        card=excluded.card,published=excluded.published,updated=excluded.updated WHERE events.owner=excluded.owner`,
        id,user.id,card,+live,updated);
      requireValue(saved.changes,'Invitation not found.',404);
      if (live) await release(tx,id,user.id,card,now);
      if (!snapshots && !live) await run('DELETE FROM live_cards WHERE event=?',id);
      return {id,updated};
    });
  }
  if (path === 'inbox' && !post) {
    const rows = user.admin ? await all('SELECT * FROM inbox ORDER BY updated DESC') :
      await all('SELECT * FROM inbox WHERE owner=? ORDER BY updated DESC', user.id);
    for (const row of rows) {
      row.messages=await all('SELECT * FROM messages WHERE ticket=? ORDER BY created',row.id);
      if (await isExclusive(store,row)) row.commission=await commission(store,row,user);
    }
    return rows;
  }
  if (path === 'inbox' && post) {
    return transaction(async tx=>{
      const ticket=await tx.get('SELECT * FROM inbox WHERE id=?'+rowLock,field(data.id));
      requireValue(ticket && (user.admin || ticket.owner===user.id),'Request not found.',404);
      const status=user.admin && !await isExclusive(tx,ticket) && ['Received','In design','For review','Complete'].includes(data.status) ? data.status : ticket.status;
      if (data.message) await tx.run('INSERT INTO messages VALUES(?,?,?,?)',ticket.id,user.admin?'Studio':user.name,field(data.message,3000),now);
      await tx.run('UPDATE inbox SET status=?,updated=? WHERE id=?',status,now,ticket.id);
      if (user.admin && ticket.owner && ticket.owner!==user.id) await notifyOwner(tx,ticket.owner,'reply',ticket.id);
      if (user.admin) await audit(tx,user.id,ticket.id,'support',status,data.message?'Studio reply posted':'Status update');
      return {};
    });
  }
  if (path === 'subscriptions' && user.admin && !post) return await all('SELECT email FROM subscriptions ORDER BY created DESC');
  requireValue(false, 'Unavailable.', 404);
}
