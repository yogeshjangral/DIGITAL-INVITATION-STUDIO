import { Component, OnInit, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { message, request } from '../../core/studio';
import { TestRates, testAmount } from '../../core/checkout';
import { PrimaryButtonComponent, SecondaryButtonComponent } from '../../shared/ui/buttons';

interface Plan { rates:TestRates; costs:TestRates }
interface State {
  revision:number;
  current:{rates:TestRates|null;costs:TestRates|null}|null;
  pending:{plan:Plan|null}|null;
  canReview:boolean;
  reason:string;
  action:string;
}

function paise(value:string) {
  if (!/^\d+(\.\d{1,2})?$/.test(value)) return NaN;
  const [units,fraction='']=value.split('.');
  return Number(units+fraction.padEnd(2,'0'));
}

@Component({
  selector:'app-pricing',
  imports:[FormsModule,PrimaryButtonComponent,SecondaryButtonComponent],
  templateUrl:'./pricing.html',
  styles:`
    :host {display:block;margin-top:1.25rem}
    .line {display:grid;grid-template-columns:1.3fr 1fr 1fr 1fr;align-items:center;gap:.75rem;padding:.8rem 0;border-bottom:1px solid #d6bc89}
    input,label {min-width:0;width:100%}
    .line span {display:block}
    fieldset {border:0;padding:0;min-width:0}
    h4,fieldset,p {margin-block:.85rem}
    [role=alert] {color:#8c1834}
    @media(max-width:700px) {.line {grid-template-columns:1fr 1fr}.line strong,.line output {grid-column:1/-1}}
  `
})
export class PricingComponent implements OnInit {
  readonly changed=output<void>();
  protected readonly state=signal<State|null>(null);
  protected readonly busy=signal(false);
  protected readonly error=signal('');
  protected readonly amount=testAmount;
  protected reason='';
  protected readonly rows=([
    ['Standard','Standard website'],['Premium','Premium website'],
    ['monthly','Extra month'],['lifetime','Premium lifetime upgrade']
  ] as const).map(([key,label])=>({key,label,price:'',cost:''}));

  ngOnInit() { void this.load(); }

  protected estimate(price:number,cost:number) {
    if (!Number.isSafeInteger(price) || price<=0 || !Number.isSafeInteger(cost)) return '—';
    const diff=price-cost;
    return (diff<0?'Loss ':'Profit ')+testAmount(Math.abs(diff));
  }
  protected preview(price:string,cost:string) { return this.estimate(paise(price),paise(cost)); }
  protected valid() { return this.rows.every(row=>this.preview(row.price,row.cost)!=='—'); }

  protected async load(action?:'propose'|'reset'|'approve'|'reject') {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    try {
      if (action) {
        const values=(key:'price'|'cost')=>Object.fromEntries(this.rows.map(r=>[r.key,paise(r[key])]));
        await request('admin/pricing',{action,revision:this.state()?.revision,reason:this.reason.trim(),
          ...(action==='propose'?{rates:values('price'),costs:values('cost')}:{})});
        this.state.set(null);
        this.changed.emit();
      }
      const state=await request<State>('admin/pricing');
      for (const row of this.rows) {
        const {rates,costs}=state.current??{};
        row.price=rates?testAmount(rates[row.key]).slice(1):'';
        row.cost=costs?testAmount(costs[row.key]).slice(1):'';
      }
      this.reason='';
      this.state.set(state);
    } catch(error) { this.error.set(message(error)); }
    finally { this.busy.set(false); }
  }
}
