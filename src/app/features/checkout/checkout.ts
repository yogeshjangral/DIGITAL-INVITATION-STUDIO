import { Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { library } from '../../core/invitations';
import { requestedMaster, currentMaster } from '../../core/template-engine';
import { checkoutTerms, includedFor, Outcome, Receipt } from '../../core/checkout';
import { Studio, request, message } from '../../core/studio';
import { VenueComponent } from '../../shared/experience/websites/cover';
import { PrimaryButtonComponent, SecondaryButtonComponent } from '../../shared/ui/buttons';

@Component({
  selector:'app-checkout',
  imports:[FormsModule,RouterLink,VenueComponent,PrimaryButtonComponent,SecondaryButtonComponent],
  templateUrl:'./checkout.html',
  styleUrl:'./checkout.css'
})
export default class CheckoutComponent {
  readonly id=input.required<string>();
  readonly version=input<string>();
  readonly extra=input<string>();
  protected readonly studio=inject(Studio);
  protected readonly terms=checkoutTerms;
  protected readonly includedFor=includedFor;
  protected readonly design=computed(()=>{
    const master=requestedMaster(this.id(),this.version());
    if (!master?.tier || master!==currentMaster(this.id()) || master.id!==this.id()) return;
    const item=library.find(row=>row.id===master.id);
    return item && {...item,tier:master.tier,version:master.version};
  });
  protected readonly ready=signal(false);
  protected readonly busy=signal(false);
  protected readonly notice=signal('');
  protected readonly receipt=signal<Receipt|null>(null);
  protected months:number|null=0;
  protected lifetime=false;
  protected accepted=false;
  protected refund=false;
  protected outcome:Outcome='success';
  private revision=0;
  private attempt='';
  private submitted='';

  constructor() {
    this.studio.ready.then(()=>this.ready.set(true));
  }

  ngOnChanges() {
    ++this.revision;
    this.busy.set(false);
    this.receipt.set(null);
    this.notice.set('');
    this.outcome='success';
    this.accepted=this.refund=false;
    this.lifetime=this.design()?.tier==='Premium' && this.extra()==='lifetime';
    const value=Number(this.extra());
    this.months=Number.isSafeInteger(value) && value>0 ? value : 0;
    this.attempt='';
  }

  protected validMonths() {
    return this.months!==null && Number.isSafeInteger(this.months) && this.months>=0;
  }

  protected revise() {
    this.accepted=this.refund=false;
    this.notice.set('');
    if (this.lifetime) this.months=0;
  }

  protected async confirm() {
    const design=this.design(), account=this.studio.user()?.id;
    if (!account || !design || this.busy() || this.receipt() || !this.validMonths() || !this.accepted || !this.refund) return;
    const revision=this.revision;
    const data={account,template:design.id,version:design.version,months:this.months,lifetime:this.lifetime,
      terms:this.terms.version,accepted:this.accepted,refund:this.refund,outcome:this.outcome};
    const key=JSON.stringify(data);
    this.busy.set(true);
    this.notice.set('');
    try {
      // Keep the same reference after a lost response. A definite decline ends this attempt.
      if (!this.attempt || this.submitted!==key) this.attempt=crypto.randomUUID();
      this.submitted=key;
      const result=await request<Receipt>('checkout/simulate',{...data,attempt:this.attempt});
      if (revision!==this.revision) return;
      this.attempt='';
      if (result.outcome==='success') {
        this.receipt.set(result);
        window.scrollTo(0,0);
      } else {
        this.notice.set('Simulation '+result.outcome+'. No order was created. Choose another result to try again.');
      }
    } catch (error) {
      if (revision===this.revision) this.notice.set(message(error)+' Check your dashboard before starting a new checkout.');
    } finally {
      if (revision===this.revision) this.busy.set(false);
    }
  }
}
