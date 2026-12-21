// Fictional INR exercise. Days are integer offsets from the start of the exercise.
const percent=(paise:bigint,rate:bigint)=>(paise*rate+50n)/100n;
const day=(value:number)=>Number.isSafeInteger(value) && value>=0;
const validId=(value:string)=>typeof value==='string' && /^[A-Za-z0-9_-]{1,80}$/.test(value);

interface Movement {id:string; kind:'payment'|'refund'; amount:number}
interface Batch {id:string; due:number; ids:string[]}
interface Credit {id:string; batch:string; posted:number; amount:bigint}
interface Report {
  id:string; due:number; gross:bigint; refunds:bigint; fees:bigint; tax:bigint;
  expected:bigint; received:bigint; credits:number; lastDay:number|null; delta:bigint; status:string;
}

export function calculateSettlements(rows:Movement[],batches:Batch[],credits:Credit[],today:number) {
  if (!day(today)) throw Error('Invalid exercise day');
  const movements=new Map<string,Movement>();
  for (const row of rows) {
    if (movements.has(row.id)) throw Error('Duplicate movement');
    movements.set(row.id,row);
  }
  const remaining=new Set(movements.keys());
  const reports=new Map<string,Report>();
  for (const {id,due,ids} of batches) {
    if (!validId(id) || reports.has(id) || !day(due) || !Array.isArray(ids) || !ids.length)
      throw Error('Invalid settlement batch');
    let gross=0n,refunds=0n,fees=0n,tax=0n;
    for (const movement of ids) {
      if (!remaining.delete(movement)) throw Error('Unknown or repeated movement');
      const row=movements.get(movement)!;
      const amount=BigInt(row.amount);
      if (row.kind==='refund') refunds+=amount;
      else {
        gross+=amount;
        const fee=percent(amount,2n);
        fees+=fee;
        tax+=percent(fee,18n);
      }
    }
    reports.set(id,{id,due,gross,refunds,fees,tax,expected:gross-refunds-fees-tax,
      received:0n,credits:0,lastDay:null,delta:0n,status:''});
  }
  const seen=new Set<string>(),unmatched:Credit[]=[];
  for (const credit of credits) {
    const {id,batch,posted,amount}=credit;
    if (!validId(id) || !validId(batch) || !day(posted) || posted>today ||
        typeof amount!=='bigint' || amount<=0n) throw Error('Invalid fictional credit');
    if (seen.has(id)) throw Error('Duplicate credit ID');
    seen.add(id);
    const report=reports.get(batch);
    if (!report) { unmatched.push(credit); continue; }
    report.received+=amount;
    report.credits++;
    report.lastDay=Math.max(report.lastDay??0,posted);
  }
  for (const row of reports.values()) {
    row.delta=row.received-row.expected;
    if (row.credits>1) row.status='multiple credits';
    else if (row.credits && row.delta!==0n) row.status='amount mismatch';
    else if (row.expected<0n) row.status='negative balance';
    else if (!row.expected) row.status='no payout';
    else if (row.lastDay===null) row.status=today>row.due?'missing':'pending';
    else row.status=row.lastDay>row.due?'received late':'matched';
  }
  return {batches:[...reports.values()],unassigned:[...remaining],unmatched};
}

export function settlementDemo(today:3|4) {
  const rows:Movement[]=['A','B','C','D','E'].map(id=>({id,kind:'payment',amount:100000}));
  rows.push({id:'return-E',kind:'refund',amount:100000});
  const batches=['A','B','C','D'].map(id=>({
    id,due:id==='B'?4:2,ids:id==='A'?['A','E','return-E']:[id]
  }));
  const credits=[
    {id:'one',batch:'A',posted:2,amount:95280n},
    {id:'two',batch:'D',posted:2,amount:97540n},
    {id:'three',batch:'C',posted:4,amount:97640n}
  ];
  return calculateSettlements(rows,batches,credits.filter(c=>c.posted<=today),today).batches;
}
