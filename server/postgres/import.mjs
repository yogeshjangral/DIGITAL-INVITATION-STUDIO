import { DatabaseSync } from 'node:sqlite';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const schema=readFileSync(new URL('001.sql',import.meta.url),'utf8');
const fields={
  users:'id email name salt hash admin',
  favorites:'owner design',
  simulated_checkouts:'owner attempt snapshot outcome order_id event_id created',
  events:'id owner card published updated',
  referral_codes:'owner code',
  referrals:'invited referrer created confirmed order_id',
  invitation_views:'event enabled total',
  publication_terms:'version policy',
  publication_acceptances:'id event owner terms card_sha256 accepted',
  releases:'event revision card confirmed',
  publication_queue:'event card digest due zone terms accepted failed',
  publication_retries:'event attempts retry_at',
  notifications:'id owner kind target created seen',
  moderation:'id event admin blocked reason created',
  replies:'id event name attending plusOne note created',
  guest_rules:'event deadline restricted photos updated',
  guest_list:'id event name token',
  guest_photos:'reply image accepted approved',
  inbox:'id owner email subject message status updated',
  order_activity:'order_id revision kind months ticket created',
  review_cases:'id event kind stamp status proposer reviewer reason created',
  exclusive_steps:'ticket revision actor action note order_id created',
  refund_steps:'order_id revision actor action reason created',
  pricing_history:'revision actor action active proposal reason created',
  order_pricing:'order_id revision',
  studio_audit:'id actor target request_id action result reason created',
  messages:'ticket author message created',
  subscriptions:'email created'
};
const digest=value=>createHash('sha256').update(value).digest('hex');
const columns=table=>fields[table].split(' ').map(name=>'"'+name+'"').join(',');
// Normalize the driver's bigint strings and SQLite integers for comparison.
const fingerprint=row=>digest(JSON.stringify(row.map(x=>x===null?null:String(x))));

export async function initialize(client) {
  await client.query('BEGIN');
  try {
    await client.query(schema);
    await client.query('COMMIT');
  } catch(error) {
    await client.query('ROLLBACK');
    throw error;
  }
}

// Only invoked with a disposable cluster. No migration endpoint on the HTTP server.
export async function importCopy(client,file) {
  const source=new DatabaseSync(file,{readOnly:true});
  const report={};
  try {
    source.exec('BEGIN');
    if(source.prepare('PRAGMA integrity_check').get().integrity_check!=='ok' ||
       source.prepare('PRAGMA foreign_key_check').get()) throw Error('Invalid SQLite backup');
    const unknown=source.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").all()
      .filter(({name})=>name!=='sessions'&&name!=='live_cards'&&!Object.hasOwn(fields,name));
    if(unknown.length) throw Error('Unmapped SQLite tables');
    await client.query('BEGIN');
    await client.query('SET LOCAL search_path=studio,pg_catalog');
    const tables=[...Object.keys(fields),'sessions'];
    await client.query('LOCK TABLE '+tables.join(',')+' IN ACCESS EXCLUSIVE MODE');
    for(const table of tables) {
      if((await client.query('SELECT 1 FROM '+table+' LIMIT 1')).rowCount) throw Error('Target must be empty');
    }
    for(const table of Object.keys(fields)) {
      const names=fields[table].split(' ');
      const actual=source.prepare('PRAGMA table_info('+table+')').all().map(c=>c.name);
      if(!actual.length && ['order_pricing','refund_steps','pricing_history','referral_codes','referrals','invitation_views','favorites','simulated_checkouts','releases','publication_queue','publication_retries','notifications','guest_rules','guest_list','guest_photos','order_activity','review_cases','exclusive_steps','studio_audit'].includes(table)) continue;
      // Older checkouts predate the three evidence tables. Never synthesize consent.
      if(!actual.length && ['publication_terms','publication_acceptances','moderation'].includes(table)) {
        (report.absentEvidenceTables??=[]).push(table);
        continue;
      }
      if(actual.join(' ')!==fields[table]) throw Error('Unexpected columns in '+table);
      const select='SELECT '+columns(table)+' FROM '+table;
      const insert='INSERT INTO '+table+' ('+columns(table)+') '+(table==='releases'?'OVERRIDING SYSTEM VALUE ':'')+'VALUES ('+names.map((_,i)=>'$'+(i+1)).join(',')+')';
      const expected=[];
      for(const row of source.prepare(select).iterate()) {
        const values=names.map(n=>row[n]);
        try { await client.query(insert,values); }
        catch(error) {
          // PostgreSQL errors may include the contents of the rejected record.
          throw Object.assign(Error('Rejected row in '+table+' at offset '+expected.length),{code:error.code});
        }
        expected.push(fingerprint(values));
      }
      const copied=(await client.query({text:select,rowMode:'array'})).rows.map(fingerprint);
      if(expected.sort().join()!==copied.sort().join()) throw Error('Mismatch in '+table);
      report[table]=copied.length;
    }
    for(const table of ['moderation','publication_acceptances']) {
      await client.query("SELECT setval(pg_get_serial_sequence('"+table+"','id'),COALESCE(max(id),0)+1,false) FROM "+table);
    }
    await client.query("SELECT setval(pg_get_serial_sequence('releases','revision'),COALESCE(max(revision),0)+1,false) FROM releases");
    report.invalidatedSessions=source.prepare('SELECT count(*) AS n FROM sessions').get().n;
    if(report.absentEvidenceTables && (await client.query('SELECT FROM events WHERE published=1 LIMIT 1')).rowCount) {
      throw Error('Live legacy invitations need evidence review before migration');
    }
    const hasSnapshots = source.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='live_cards'").get();
    if (hasSnapshots && source.prepare('PRAGMA table_info(live_cards)').all().map(c=>c.name).join(' ') !== 'event card') {
      throw Error('Unexpected columns in live_cards');
    }
    const snapshot = hasSnapshots && source.prepare('SELECT card FROM live_cards WHERE event=?');
    const live=await client.query(`SELECT e.id,e.card,a.card_sha256,a.accepted FROM events e
      LEFT JOIN LATERAL (SELECT card_sha256,accepted FROM publication_acceptances
        WHERE event=e.id AND owner=e.owner ORDER BY id DESC LIMIT 1) a ON true
      WHERE e.published=1 AND NOT EXISTS(SELECT FROM blocked_events WHERE event=e.id)`);
    for(const row of live.rows) {
      if (snapshot) row.card = snapshot.get(row.id)?.card ?? row.card;
      if(digest(row.card)!==row.card_sha256) throw Error('Unverified publication. Review source before retrying.');
      const previous=await client.query('SELECT card FROM releases WHERE event=$1 ORDER BY revision DESC LIMIT 1',[row.id]);
      if(previous.rowCount) {
        if(previous.rows[0].card!==row.card) throw Error('Live release mismatch');
        continue;
      }
      await client.query('INSERT INTO releases(event,card,confirmed) VALUES($1,$2,$3)',[row.id,row.card,row.accepted]);
    }
    report.visible=live.rowCount;
    await client.query('COMMIT');
    return report;
  } catch(error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {source.close()}
}
