import { settlementDemo } from '../src/app/core/settlements.ts';

const money=n=>(n<0n?'-':'')+(n<0n?-n:n)/100n+'.'+String((n<0n?-n:n)%100n).padStart(2,'0');
function show(today) {
  console.log('Fictional INR settlement, day '+today+' (example rates only)');
  const report=settlementDemo(today);
  console.table(report.map(({id,due,gross,refunds,fees,tax,expected,received,delta,status})=>({
    id,due,gross:money(gross),refunds:money(refunds),fees:money(fees),tax:money(tax),
    expected:money(expected),received:money(received),difference:money(delta),status
  })));
}
show(3);
show(4);
