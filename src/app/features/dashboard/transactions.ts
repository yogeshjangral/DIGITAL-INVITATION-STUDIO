import { DatePipe } from '@angular/common';
import { Component, computed, OnInit, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { message, request } from '../../core/studio';
import { testAmount } from '../../core/checkout';
import { OrderDocumentComponent } from './order-document';

const labels={
  success:'Successful checkout',declined:'Declined',cancelled:'Cancelled',
  refund:'Catalogue refund',deposit:'Exclusive deposit',balance:'Exclusive balance',reimburse:'Exclusive refund'
};
interface Entry {
  created:number;
  reference:string;
  kind:keyof typeof labels;
  tier:string;
  percent:number|null;
  amount:number|null|'review';
}

@Component({
  selector:'app-transactions',
  imports:[FormsModule,DatePipe,OrderDocumentComponent],
  templateUrl:'./transactions.html',
  styles:`
    :host {display:block;margin-block:1rem;overflow-wrap:anywhere}
    .filters,.totals {display:flex;flex-wrap:wrap;gap:1rem;margin-block:1rem}
    label {flex:1 1 12rem;min-width:0}
    input,select {width:100%;min-width:0}
    .totals {background:#f9f2e6;border-radius:.75rem;padding:1rem;justify-content:space-between}
    strong {display:block;color:#50172a}
    li {display:grid;grid-template-columns:1fr 1.5fr 1fr;gap:.75rem;padding:1rem 0;border-bottom:1px solid #d6bc89}
    button {min-height:2.75rem}
    [role=alert] {color:#8c1834}
    @media(max-width:700px) {li {grid-template-columns:1fr;gap:.25rem}}
  `
})
export class TransactionsComponent implements OnInit {
  readonly inspect=output<string>();
  protected readonly labels=labels;
  protected readonly kinds=Object.keys(labels) as Entry['kind'][];
  protected readonly amount=testAmount;
  protected readonly rows=signal<Entry[]>([]);
  protected readonly busy=signal(true);
  protected readonly error=signal('');
  protected readonly term=signal('');
  protected readonly kind=signal('');
  protected readonly offset=signal(0);
  protected readonly limit=20;
  protected readonly filtered=computed(()=>{
    const term=this.term().trim().toLowerCase().replace(/\.html$/,''),kind=this.kind();
    return this.rows().filter(row=>(!kind || (kind==='review'?row.amount==='review':row.kind===kind)) &&
      (row.reference.toLowerCase().includes(term) || row.tier.toLowerCase().includes(term) ||
        (typeof row.amount==='number' && ((row.kind==='success'?'sim-inv-':'sim-cr-')+row.reference).startsWith(term))));
  });
  protected readonly totals=computed(()=>{
    let total=0n,returns=0n,priced=0,refunded=0,pending=0,review=0;
    for (const row of this.filtered()) {
      if (row.amount==='review') review++;
      else if (row.kind==='success' || row.kind==='refund') {
        if (row.amount===null) pending++;
        else if (row.kind==='refund') { returns+=BigInt(row.amount); refunded++; }
        else { total+=BigInt(row.amount); priced++; }
      }
    }
    const format=(n:bigint)=>'₹'+String(n/100n)+'.'+String(n%100n).padStart(2,'0');
    return {priced,pending,review,refunded,sum:format(total),returns:format(returns),
      net:returns>total?'−'+format(returns-total):format(total-returns)};
  });
  async ngOnInit() {
    try { this.rows.set(await request<Entry[]>('admin/transactions')); }
    catch(error) { this.error.set(message(error)); }
    finally { this.busy.set(false); }
  }
}
