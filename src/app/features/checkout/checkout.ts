import { estimate, hostedPlans, monthlyExtension } from '../../core/package-guide';
import { Component, computed, inject, input, signal, ElementRef, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { websites } from '../../core/invitations';
import { requestedMaster, currentMaster } from '../../core/template-engine';
import { checkoutTerms, includedFor, Outcome, Receipt, TestRates, testAmount, testQuote } from '../../core/checkout';
import { Studio, request, message } from '../../core/studio';
import { VenueComponent } from '../../shared/experience/websites/cover';
import { PrimaryButtonComponent, SecondaryButtonComponent } from '../../shared/ui/buttons';

interface PendingCheckout {
  account:string;
  template:string;
  version:number;
  months:number;
  lifetime:boolean;
  attempt:string;
}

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
  protected readonly plans=hostedPlans;
  protected readonly monthly=monthlyExtension;
  protected readonly estimate=estimate;
  protected readonly terms=checkoutTerms;
  protected readonly includedFor=includedFor;
  protected readonly amount=testAmount;
  private readonly rates=signal<TestRates|null>(null);
  protected quote() {
    const rates=this.rates(), item=this.design();
    if (!rates || !item || !this.validMonths()) return undefined;
    return testQuote(rates,item.tier,this.months!,this.lifetime);
  }
  protected readonly design=computed(()=>{
    const master=requestedMaster(this.id(),this.version());
    if (!master?.tier || master!==currentMaster(this.id()) || master.id!==this.id()) return;
    const item=websites.find(row=>row.id===master.id);
    return item && {...item,tier:master.tier,version:master.version};
  });
  protected readonly unavailable=signal(false);
  protected readonly ready=signal(false);
  protected readonly rateError=signal('');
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
  private pending?:PendingCheckout;
  private memoryOnly=false;

  private readonly rateFeedback=viewChild<ElementRef<HTMLElement>>('rateFeedback');

  constructor() { this.loadRates(); }

  protected loadRates() {
    const retry=!!this.rateError();
    this.rateError.set('');
    Promise.all([this.studio.ready,request<{rates:TestRates|null;available?:boolean}>('checkout/rates')])
      .then(([,result])=>{
        if (result.available===false) { this.unavailable.set(true); return; }
        this.rates.set(result.rates);
        this.restorePending();
        this.ready.set(true);
        if (retry) this.rateFeedback()?.nativeElement.focus();
      }).catch(error=>{
        this.rateError.set(message(error));
        if (retry) this.rateFeedback()?.nativeElement.focus();
      });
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
    this.pending=undefined;
    this.memoryOnly=false;
    if (this.ready()) this.restorePending();
  }

  private restorePending() {
    const pending:PendingCheckout|undefined=history.state?.studioCheckout;
    const item=this.design(), account=this.studio.user()?.id;
    if (!pending || !item || !account || pending.account!==account ||
        pending.template!==item.id || pending.version!==item.version ||
        !Number.isSafeInteger(pending.months) || pending.months<0 ||
        typeof pending.lifetime!=='boolean' || (pending.lifetime && (item.tier!=='Premium' || pending.months!==0)) ||
        typeof pending.attempt!=='string' || !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(pending.attempt)) return;
    this.pending=pending;
    this.months=pending.months;
    this.lifetime=pending.lifetime;
    this.notice.set('Confirmation interrupted. Review the same options and confirm again to retry. Check your dashboard before starting another order.');
  }

  private remember(pending?:PendingCheckout) {
    this.pending=pending;
    const state={...history.state};
    if (pending) state.studioCheckout=pending;
    else {
      if (state.studioCheckout?.attempt!==this.attempt) return;
      delete state.studioCheckout;
    }
    try {
      history.replaceState(state,'');
      this.memoryOnly=false;
    } catch {
      // Keep same-page retries available and never hide a confirmed receipt.
      this.memoryOnly=!!pending;
    }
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
    if (!this.ready() || !account || !design || this.busy() || this.receipt() || !this.validMonths() || !this.accepted || !this.refund) return;
    const quote=this.quote();
    if (quote===null) return;
    const revision=this.revision;
    const data={account,template:design.id,version:design.version,months:this.months,lifetime:this.lifetime,
      terms:this.terms.version,accepted:this.accepted,refund:this.refund,outcome:this.outcome,
      reviewedQuote:JSON.stringify(quote)};
    const key=JSON.stringify(data);
    this.busy.set(true);
    this.notice.set('');
    try {
      // A successful simulation can create an order before the browser sees its receipt.
      // Keep its reference on this history entry, never in the URL or in a new checkout.
      if (this.outcome==='success') {
        const attempt=this.pending?.account===account ? this.pending.attempt : crypto.randomUUID();
        this.attempt=attempt;
        this.remember({account,template:design.id,version:design.version,months:this.months!,lifetime:this.lifetime,attempt});
      } else if (!this.attempt || this.submitted!==key) this.attempt=crypto.randomUUID();
      this.submitted=key;
      const result=await request<Receipt>('checkout/simulate',{...data,attempt:this.attempt});
      if (revision!==this.revision) return;
      if (result.outcome==='success') {
        this.remember();
        this.receipt.set(result);
        window.scrollTo(0,0);
      } else {
        this.notice.set('Simulation '+result.outcome+'. No order was created. Choose another result to try again.');
      }
      this.attempt='';
    } catch (error) {
      if (revision===this.revision) {
        const warning=this.memoryOnly?' Keep this page open. Refreshing will lose the retry reference.':'';
        this.notice.set(message(error)+warning+' Check your dashboard before starting a new checkout.');
      }
    } finally {
      if (revision===this.revision) this.busy.set(false);
    }
  }
}
