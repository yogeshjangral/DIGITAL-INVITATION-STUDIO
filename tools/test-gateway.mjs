// Fictional event format for local tests only. No listener, provider SDK or real keys.
import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { statementHeader } from '../src/app/core/reconciliation.ts';

const outcomes={captured:'success',declined:'declined',cancelled:'cancelled'};
const digest=(key,body)=>createHmac('sha256',key).update(body).digest();

export function testEvent(key,intent,state,changes={}) {
  const body=JSON.stringify({eventId:randomUUID(),...intent,state,...changes});
  return {body,signature:digest(key,body).toString('hex')};
}

export function openTestGateway(file,key) {
  if (process.env.NODE_ENV==='production') throw Error('Local rehearsal only');
  const db=new DatabaseSync(file);
  db.exec(`
    CREATE TABLE IF NOT EXISTS intents (
      attempt TEXT PRIMARY KEY, payment TEXT NOT NULL UNIQUE, account TEXT NOT NULL,
      amount INTEGER NOT NULL, selection TEXT NOT NULL, state TEXT NOT NULL, receipt TEXT
    );
    CREATE TABLE IF NOT EXISTS deliveries (
      id TEXT PRIMARY KEY, body TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS refunds (
      payment TEXT PRIMARY KEY REFERENCES intents(payment), movement TEXT UNIQUE NOT NULL
    );
  `);
  const get=attempt=>db.prepare('SELECT * FROM intents WHERE attempt=?').get(attempt);

  function start(selection) {
    const {account,attempt,reviewedQuote}=selection;
    const quote=JSON.parse(reviewedQuote);
    if (!account || !attempt || 'outcome' in selection || quote.currency!=='INR' ||
        !Number.isSafeInteger(quote.total) || quote.total<=0 || quote.base+quote.hosting!==quote.total)
      throw Error('Expected a priced test selection without a result');
    const encoded=JSON.stringify(selection);
    db.prepare(`INSERT INTO intents(attempt,payment,account,amount,selection,state)
      VALUES(?,?,?,?,?,'pending') ON CONFLICT(attempt) DO NOTHING`)
      .run(attempt,randomUUID(),account,quote.total,encoded);
    const row=get(attempt);
    if (row.selection!==encoded) throw Error('Attempt already reserved');
    return {attempt,payment:row.payment,account,amount:row.amount,currency:'INR'};
  }

  function accept({body,signature}) {
    if (typeof body!=='string' || typeof signature!=='string' || !/^[a-f0-9]{64}$/.test(signature) ||
        !timingSafeEqual(digest(key,body),Buffer.from(signature,'hex'))) throw Error('Invalid test signature');
    const event=JSON.parse(body);
    const {attempt,eventId,state}=event;
    if (typeof eventId!=='string' || !eventId || typeof attempt!=='string' ||
        !['authorized','captured','declined','cancelled','refunded'].includes(state)) throw Error('Invalid test event');
    db.exec('BEGIN IMMEDIATE');
    try {
      const prior=db.prepare('SELECT body FROM deliveries WHERE id=?').get(eventId);
      if (prior && prior.body!==body) throw Error('Conflicting event ID');
      const row=get(attempt);
      if (!row || row.payment!==event.payment || row.account!==event.account ||
          event.currency!=='INR' || row.amount!==event.amount) throw Error('Payment details do not match');
      let result='duplicate';
      if (!prior) {
        // Keep the capture and its receipt intact for checkout retries.
        if (state==='refunded') {
          if (row.state!=='captured' || !row.receipt || JSON.parse(row.receipt).orderId!==event.orderId)
            throw Error('Refund requires the matching captured order');
          const added=db.prepare('INSERT INTO refunds VALUES(?,?) ON CONFLICT(payment) DO NOTHING')
            .run(row.payment,'refund-'+row.payment);
          if (added.changes) result=state;
        } else if (Object.hasOwn(outcomes,row.state)) {
          if (state!=='authorized' && state!==row.state) throw Error('Conflicting final result');
          result=state==='authorized'?'late':'duplicate';
        } else if (state!==row.state) {
          db.prepare('UPDATE intents SET state=? WHERE attempt=?').run(state,attempt);
          result=state;
        }
        db.prepare('INSERT INTO deliveries VALUES(?,?)').run(eventId,body);
      }
      db.exec('COMMIT');
      return result;
    } catch(error) {
      db.exec('ROLLBACK');
      throw error;
    }
  }

  async function deliver(attempt,account,submit) {
    const row=get(attempt);
    if (!row || account!==row.account) throw Error('Wrong test account');
    if (row.receipt) return JSON.parse(row.receipt);
    const outcome=outcomes[row.state];
    if (!outcome) return null;
    // No open database transaction during HTTP. Retry the original checkout
    // attempt after a crash or lost response, even if prices have since changed.
    const receipt=await submit({...JSON.parse(row.selection),outcome});
    if (receipt?.outcome!==outcome || (outcome==='success'
        ? !receipt.orderId || !receipt.eventId : receipt.orderId!==null || receipt.eventId!==null))
      throw Error('Unexpected checkout result');
    db.prepare('UPDATE intents SET receipt=? WHERE attempt=? AND receipt IS NULL')
      .run(JSON.stringify(receipt),attempt);
    const saved=JSON.parse(get(attempt).receipt);
    if (saved.orderId!==receipt.orderId || saved.eventId!==receipt.eventId) throw Error('Conflicting checkout result');
    return saved;
  }

  function statement() {
    const rows=db.prepare(`SELECT payment,amount,receipt,movement FROM intents
      LEFT JOIN refunds USING(payment) WHERE state='captured' ORDER BY payment`).all();
    return [statementHeader,...rows.flatMap(row=>{
      if (!row.receipt) throw Error('Captured payment still needs an order');
      const order=JSON.parse(row.receipt).orderId;
      const lines=[[row.payment,order,'payment','INR',row.amount].join(',')];
      if (row.movement) lines.push([row.movement,order,'refund','INR',row.amount].join(','));
      return lines;
    })].join('\n');
  }
  return {start,accept,deliver,statement,close:()=>db.close()};
}
