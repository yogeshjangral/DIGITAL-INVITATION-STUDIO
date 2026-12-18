import { randomUUID } from 'node:crypto';

// Write inside the transaction that caused the update. Keep customer text out of the feed.
export async function notifyOwner(tx,owner,kind,target=null) {
  await tx.run('INSERT INTO notifications(id,owner,kind,target,created) VALUES(?,?,?,?,?)',
    randomUUID(),owner,kind,target,Date.now());
}

export async function notifications(store,owner,data) {
  if (data) {
    const ids=data.ids;
    if (!Array.isArray(ids) || !ids.length || ids.length>50 ||
        !ids.every(id=>typeof id==='string' && id.length<=64)) {
      throw Object.assign(Error('Choose the updates to mark as read.'),{status:400});
    }
    await store.run('UPDATE notifications SET seen=1 WHERE owner=? AND id IN ('+
      ids.map(()=>'?').join(',')+')',owner,...ids);
  }
  return store.all(`SELECT n.id,n.kind,n.target,n.created,n.seen,e.id AS event
    FROM notifications n LEFT JOIN events e ON n.target=e.id AND e.owner=n.owner
    WHERE n.owner=? ORDER BY n.seen,n.created DESC,n.id LIMIT 50`,owner);
}
