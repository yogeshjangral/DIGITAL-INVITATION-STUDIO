// Only fictional INR movements are accepted. No provider-specific imports.
export const statementHeader='transaction_id,order_id,kind,currency,amount_paise';
export const statementLimit=500000;
export interface LedgerEntry {
  reference:string;
  kind:string;
  amount:number|null|'review';
}
type Movement='payment'|'refund';
interface StatementRow {
  id:string;
  reference:string;
  kind:Movement;
  amount:number;
  line:number;
}
interface Finding {
  reference:string;
  kind:Movement;
  reason:string;
  expected:number|null;
  received:StatementRow[];
}

export function parseStatement(text:string):StatementRow[] {
  if (text.length>statementLimit) throw Error('Use a smaller test statement. The limit is 500,000 characters.');
  const lines=text.trim().split(/\r?\n/);
  if (lines.shift()!==statementHeader) throw Error('Use the exact CSV header shown above.');
  const validId=/^[A-Za-z0-9][A-Za-z0-9_-]{0,79}$/;
  return lines.map((line,index)=>{
    const fields=line.split(',').map(s=>s.trim());
    const [id,reference,kind,currency,value]=fields;
    if (fields.length!==5 || !validId.test(id) || !validId.test(reference) ||
        (kind!=='payment' && kind!=='refund') || currency!=='INR' ||
        !/^[1-9]\d*$/.test(value) || !Number.isSafeInteger(Number(value))) {
      throw Error('Check line '+(index+2)+'. Use two IDs, payment or refund, INR and positive whole paise.');
    }
    return {id,reference,kind,amount:Number(value),line:index+2};
  });
}

function catalogue(entries:LedgerEntry[]) {
  return entries.filter(e=>e.kind==='success'||e.kind==='refund').map(e=>({
    reference:e.reference,kind:e.kind==='success'?'payment' as const:'refund' as const,amount:e.amount
  }));
}

export function practiceStatement(entries:LedgerEntry[]) {
  const rows=catalogue(entries).filter(e=>typeof e.amount==='number');
  if (!rows.length) throw Error('Create a priced simulated catalogue order first.');
  return [statementHeader,...rows.map((e,i)=>['test-'+(i+1),e.reference,e.kind,'INR',e.amount].join(','))].join('\n');
}

export function reconcile(entries:LedgerEntry[],text:string) {
  const rows=parseStatement(text);
  const ids=new Set<string>(),duplicates=new Set<string>();
  const groups=new Map<string,StatementRow[]>();
  let expectedNet=0n,receivedNet=0n,matched=0,unpriced=0,invalid=0;
  const findings:Finding[]=[];
  for (const row of rows) {
    if (ids.has(row.id)) duplicates.add(row.id);
    ids.add(row.id);
    const key=row.kind+':'+row.reference;
    if (!groups.has(key)) groups.set(key,[]);
    groups.get(key)!.push(row);
    receivedNet+=BigInt(row.kind==='refund'?-row.amount:row.amount);
  }
  const expected=catalogue(entries);
  for (const {reference,kind,amount} of expected) {
    const key=kind+':'+reference;
    const received=groups.get(key)??[];
    groups.delete(key);
    if (typeof amount!=='number') {
      if (amount==='review') invalid++;
      else unpriced++;
      if (received.length || amount==='review') findings.push({reference,kind,expected:null,received,
        reason:amount==='review'?'Checkout needs review':'No recorded test price'});
      continue;
    }
    expectedNet+=BigInt(kind==='refund'?-amount:amount);
    if (!received.length) findings.push({reference,kind,expected:amount,received,reason:'Missing from statement'});
    else if (received.length>1) findings.push({reference,kind,expected:amount,received,reason:'Multiple entries for one movement'});
    else if (duplicates.has(received[0].id)) findings.push({reference,kind,expected:amount,received,reason:'Repeated transaction ID'});
    else if (received[0].amount!==amount) findings.push({reference,kind,expected:amount,received,reason:'Amount mismatch'});
    else matched++;
  }
  for (const received of groups.values()) {
    const {reference,kind}=received[0];
    findings.push({reference,kind,expected:null,received,reason:'No matching studio movement'});
  }
  return {matched,findings,unpriced,invalid,duplicates,expectedNet,receivedNet,delta:receivedNet-expectedNet};
}
