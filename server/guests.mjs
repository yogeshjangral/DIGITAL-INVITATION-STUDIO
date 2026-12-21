import { randomUUID } from 'node:crypto';
import { resolveMaster } from '../src/app/core/template-engine.ts';
import { store, rowLock } from './site-store.mjs';

function check(ok,message,status=400) {
  if (!ok) throw Object.assign(Error(message),{status});
}

function nameOf(value) {
  check(typeof value==='string' && value.trim() && value.length<=100 && !/[\u0000-\u001f]/.test(value),
    'Use a guest name up to 100 characters.');
  return value.trim();
}

const premium=card=>resolveMaster(card.template,card.templateVersion)?.tier==='Premium';
const rulesFor=async(tx,id)=>(await tx.get('SELECT * FROM guest_rules WHERE event=?',id)) ??
  {deadline:null,restricted:0,photos:0,updated:0};

async function saveRules(tx,id,rules) {
  rules.updated=Math.max(Date.now(),rules.updated+1);
  await tx.run(`INSERT INTO guest_rules(event,deadline,restricted,photos,updated) VALUES(?,?,?,?,?)
    ON CONFLICT(event) DO UPDATE SET deadline=excluded.deadline,restricted=excluded.restricted,
    photos=excluded.photos,updated=excluded.updated`,id,rules.deadline,rules.restricted,rules.photos,rules.updated);
}

export async function guestAccess(tx,id,token,card,data,field) {
  const rules=await rulesFor(tx,id);
  const person=token && await tx.get('SELECT id,name FROM guest_list WHERE event=? AND token=?',id,token);
  check(person || (!token && !rules.restricted),'This invitation link is unavailable.',404);
  const now=Date.now();
  const closed=rules.deadline!==null && now>=rules.deadline;
  const photos=!!rules.photos && premium(card);
  if (!data) {
    const gallery=photos ? await tx.all(`SELECT p.image FROM guest_photos p JOIN replies r ON r.id=p.reply
      WHERE r.event=? AND p.approved IS NOT NULL ORDER BY p.approved DESC`,id) : [];
    await tx.run('UPDATE invitation_views SET total=total+1 WHERE event=? AND enabled=1',id);
    return {...card,guestInfo:{deadline:rules.deadline,closed,photos,gallery:gallery.map(row=>row.image)}};
  }
  check(card.rsvp && !closed,'RSVP collection has closed.',409);
  check(typeof data.attending==='boolean','Choose your attendance.');
  const answer=field(data.answer??'',200,false);
  const question=card.site?.question?.trim();
  check(!answer || (question && data.attending),'This invitation does not accept an extra answer.');
  const note=[field(data.note??'',500,false),answer ? question+' '+answer : ''].filter(Boolean).join('\n');
  const reply=person?.id??randomUUID();
  if (person) check(!await tx.get('SELECT id FROM replies WHERE id=?',reply),
    'This link already has a reply. Contact the host for changes.',409);
  await tx.run('INSERT INTO replies VALUES(?,?,?,?,?,?,?)',reply,id,person?.name??nameOf(data.name),
    +data.attending,+(data.attending && card.plusOne && data.plusOne===true),note,now);
  if (data.photo) {
    check(photos && data.photoRights===true && typeof data.photo==='string' && data.photo.length<=160000 &&
      /^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(data.photo),
      'Choose a smaller JPEG and confirm permission to share it.');
    const count=await tx.get('SELECT count(*) AS total FROM guest_photos p JOIN replies r ON r.id=p.reply WHERE r.event=?',id);
    check(count.total<30,'Photo submissions are full. Remove the photo and send your reply.');
    await tx.run('INSERT INTO guest_photos(reply,image,accepted) VALUES(?,?,?)',reply,data.photo,now);
  }
  await saveRules(tx,id,rules);
  return {};
}

export async function manageGuests(id,owner,data) {
  return store.transaction(async tx=>{
    const event=await tx.get('SELECT card,published FROM events WHERE id=? AND owner=?'+rowLock,id,owner);
    check(event,'Invitation not found.',404);
    const card=JSON.parse(event.card);
    const live=event.published && await tx.get('SELECT card FROM guest_cards WHERE id=?',id);
    const active=live ? JSON.parse(live.card) : card;
    const rules=await rulesFor(tx,id);
    const {action,guest}=data;
    if (action==='list') {
      const people=await tx.all('SELECT id,name,token FROM guest_list WHERE event=? ORDER BY name',id);
      const replies=await tx.all(`SELECT r.*,p.image,p.approved FROM replies r LEFT JOIN guest_photos p
        ON p.reply=r.id WHERE r.event=? ORDER BY r.created DESC`,id);
      return {names:active.names,date:active.date,premium:premium(card),published:!!live,rsvp:!!active.rsvp,
        plusOne:!!active.plusOne,rules,people,replies};
    }
    check(data.updated===rules.updated,'Guest records changed. Refresh before continuing.',409);
    if (action==='settings') {
      check(data.deadline===null || (Number.isSafeInteger(data.deadline) && data.deadline>0 &&
        Number.isFinite(+new Date(data.deadline))),'Choose a valid deadline.');
      check(typeof data.restricted==='boolean' && typeof data.photos==='boolean' &&
        (!data.photos || premium(card)),'Check access and photo options.');
      if (data.restricted) check(await tx.get('SELECT id FROM guest_list WHERE event=?',id),'Add a guest before restricting access.');
      Object.assign(rules,{deadline:data.deadline,restricted:+data.restricted,photos:+data.photos});
    } else if (action==='import' || action==='add') {
      if (action==='import') check(premium(card),'Guest import requires Premium.',403);
      const names=action==='add'?[data.name]:data.names;
      check(data.permission===true && Array.isArray(names) && names.length>0 && names.length<=500,
        'Confirm permission and provide up to 500 names.');
      const listed=await tx.all('SELECT name FROM guest_list WHERE event=?',id);
      const seen=new Set(listed.map(row=>row.name.toLowerCase()));
      for (const input of names) {
        const name=nameOf(input);
        check(!seen.has(name.toLowerCase()),'Duplicate guest. Add a distinguishing initial or label.');
        seen.add(name.toLowerCase());
        await tx.run('INSERT INTO guest_list VALUES(?,?,?,?)',randomUUID(),id,name,randomUUID());
      }
    } else {
      check(typeof guest==='string','Choose a guest.');
      const person=await tx.get('SELECT name FROM guest_list WHERE id=? AND event=?',guest,id);
      const reply=await tx.get('SELECT * FROM replies WHERE id=? AND event=?',guest,id);
      check(person || reply,'Guest not found.',404);
      if (action==='rotate' && person) {
        await tx.run('UPDATE guest_list SET token=? WHERE id=? AND event=?',randomUUID(),guest,id);
      } else if (action==='correct') {
        check(['yes','plus','no'].includes(data.response),'Choose a response.');
        check(data.response!=='plus'||active.plusOne||reply?.plusOne,'Plus-ones are disabled.');
        const attending=+(data.response!=='no'), plus=+(data.response==='plus');
        if (reply) await tx.run('UPDATE replies SET attending=?,"plusOne"=? WHERE id=? AND event=?',attending,plus,guest,id);
        else await tx.run('INSERT INTO replies VALUES(?,?,?,?,?,?,?)',guest,id,person.name,attending,plus,'',Date.now());
      } else if (action==='remove'||action==='reset') {
        if (reply) await tx.run('DELETE FROM replies WHERE id=? AND event=?',guest,id);
        if (action==='remove') await tx.run('DELETE FROM guest_list WHERE id=? AND event=?',guest,id);
      } else if ((action==='approve'||action==='reject') && reply) {
        check(!!await tx.get('SELECT reply FROM guest_photos WHERE reply=?',guest),'Photo not found.',404);
        if (action==='approve') {
          check(premium(card) && rules.photos && data.permission===true,'Enable photos and confirm rights first.');
          await tx.run('UPDATE guest_photos SET approved=? WHERE reply=?',Date.now(),guest);
        } else await tx.run('DELETE FROM guest_photos WHERE reply=?',guest);
      } else check(false,'Invalid guest action.');
    }
    await saveRules(tx,id,rules);
    return {updated:rules.updated};
  });
}
