import { Component, computed, signal } from '@angular/core';
import { settlementDemo } from '../../core/settlements';

@Component({
  selector:'app-settlements',
  templateUrl:'./settlements.html',
  styleUrl:'./settlements.css'
})
export class SettlementsComponent {
  protected readonly days=[3,4] as const;
  protected readonly day=signal<3|4>(3);
  protected readonly filter=signal('All');
  protected readonly batches=computed(()=>settlementDemo(this.day()));
  protected readonly filters=computed(()=>{
    const counts=new Map([['All',this.batches().length]]);
    for (const {status} of this.batches()) counts.set(status,(counts.get(status)??0)+1);
    return Array.from(counts,([label,count])=>({label,count}));
  });
  protected readonly visible=computed(()=>this.batches().filter(row=>
    this.filter()==='All' || row.status===this.filter()));
  protected readonly totals=computed(()=>this.batches().reduce((sum,row)=>({
    expected:sum.expected+row.expected,received:sum.received+row.received,
    pending:sum.pending+(row.status==='pending' ? row.expected : 0n),
    overdue:sum.overdue+(row.status!=='pending' && row.delta<0n ? -row.delta : 0n)
  }),{expected:0n,received:0n,pending:0n,overdue:0n}));

  protected selectDay(day:3|4) {
    if (day===this.day()) return;
    this.day.set(day);
    this.filter.set('All');
  }

  protected money(paise:bigint) {
    const value=paise<0n?-paise:paise;
    return '₹'+(value/100n).toLocaleString('en-IN')+'.'+String(value%100n).padStart(2,'0');
  }
}
