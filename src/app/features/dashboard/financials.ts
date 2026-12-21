import { Component, computed, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { message, request } from '../../core/studio';
import { SecondaryButtonComponent } from '../../shared/ui/buttons';

interface Summary {
  tier:'All'|'Standard'|'Premium';
  orders:number; priced:number; pending:number; review:number; covered:number; returned:number;
  gross:string; refunds:string; net:string; coveredNet:string; cost:string; profit:string;
}
interface Period { month:string; rows:Summary[] }

function rupees(value:string) {
  const digits=value.replace(/^-/,'').padStart(3,'0');
  return (value.startsWith('-')?'-':'')+digits.slice(0,-2)+'.'+digits.slice(-2);
}

export function financialCsv(period:Period) {
  const header='Simulation period UTC,Package,Orders,Priced,Pending price,Needs review,Returned,Gross INR,Refunds INR,Net INR,Costed orders,Costed net INR,Direct costs INR,Estimated profit on costed orders INR';
  const lines=period.rows.map(row=>[
    period.month,row.tier,row.orders,row.priced,row.pending,row.review,row.returned,
    ...[row.gross,row.refunds,row.net].map(n=>row.priced?rupees(n):''),row.covered,
    ...[row.coveredNet,row.cost,row.profit].map(n=>row.covered?rupees(n):'')
  ].join(','));
  return [header,...lines].join('\r\n')+'\r\n';
}

@Component({
  selector:'app-financials',
  imports:[FormsModule,SecondaryButtonComponent],
  templateUrl:'./financials.html',
  styles:`
    :host {display:block;margin-block:1.25rem;overflow-wrap:anywhere}
    .toolbar,.metrics {display:flex;flex-wrap:wrap;gap:1rem;align-items:end;margin-block:1rem}
    select {display:block;min-height:2.75rem;max-width:100%}
    .metrics {background:#50172a;color:#fff9ef;padding:1.25rem;border-radius:var(--radius-card)}
    .metrics div {flex:1 1 9rem;min-width:0}
    .metrics dd {font:600 1.55rem/1.4 var(--font-heading);color:#f6d99d}
    .packages {display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,18rem),1fr));gap:1rem}
    article {padding:1rem;background:#f9f2e6;border-radius:.8rem}
    article dl div {display:flex;justify-content:space-between;gap:.6rem;border-top:1px solid #d6bc89;padding:.5rem 0}
    dd {margin:0;font-variant-numeric:tabular-nums}
    article dd {text-align:right;font-weight:600}
    p {margin:.7rem 0}
    [role=alert] {color:#8c1834}
  `
})
export class FinancialsComponent implements OnInit {
  protected readonly periods=signal<Period[]>([]);
  protected readonly month=signal('All');
  protected readonly selected=computed(()=>this.periods().find(p=>p.month===this.month()));
  protected readonly error=signal('');

  async ngOnInit() {
    try { this.periods.set(await request<Period[]>('admin/financials')); }
    catch(error) { this.error.set(message(error)); }
  }
  protected money(paise:string,count:number) {
    return count?rupees(paise).replace(/^(\-?)/,'$1₹'):'—';
  }
  protected download(period:Period) {
    const file=new Blob([financialCsv(period)],{type:'text/csv;charset=utf-8'});
    const link=document.createElement('a');
    link.download='simulated-financials-'+period.month+'.csv';
    link.href=URL.createObjectURL(file);
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),1000);
  }
}
