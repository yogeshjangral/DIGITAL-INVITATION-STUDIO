import { Component, computed, input, output, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Order, OrderAction, orderActions } from '../../core/checkout';
import { message, request } from '../../core/studio';
import { PrimaryButtonComponent } from '../../shared/ui/buttons';

@Component({
  selector:'app-order-panel',
  imports:[FormsModule,DatePipe,PrimaryButtonComponent],
  templateUrl:'./order-panel.html',
  styles:`
    :host {display:block;border-block:1px solid #e1cfb3;margin-top:1rem}
    p,li {font-size:.94rem;margin:.45rem 0}
    ol {border-left:2px solid #dec8a5;padding-left:1rem;margin:1rem 0}
    fieldset {border:0;padding:0;min-width:0;margin:0}
    .review {background:#f9f2e6;padding:1rem;margin-bottom:1rem;border-radius:.65rem}
    .review p {margin:0 0 .65rem}
    button {min-height:2.75rem}
    summary {color:#68182b}
    [role=alert] {color:#8c1834}
  `
})
export class OrderPanelComponent {
  readonly order=input.required<Order>();
  readonly blocked=input(false);
  readonly saved=output<void>();
  readonly showTicket=output<string>();
  protected readonly labels=orderActions;
  protected readonly busy=signal(false);
  protected readonly notice=signal('');
  protected readonly error=signal('');
  protected readonly kind=signal<OrderAction>('support');
  protected readonly months=signal<number|null>(1);
  protected readonly text=signal('');
  protected readonly reviewing=signal(false);
  protected readonly hosting=computed(()=>this.kind()==='extend'||this.kind()==='lifetime');
  protected readonly options=computed(()=>{
    const order=this.order();
    const actions:OrderAction[]=['support'];
    if (!this.blocked()) {
      if (!order.hosting.lifetime) {
        actions.push('extend');
        if (order.selection.tier==='Premium') actions.push('lifetime');
      }
      if (order.selection.tier==='Standard') actions.push('premium');
      actions.push('exclusive');
    }
    return actions;
  });
  protected readonly pending=computed(()=>this.order().activity.find(row=>
    row.kind===this.kind() && (row.kind==='premium'||row.kind==='exclusive') && row.status!=='Complete'));
  protected readonly valid=computed(()=>{
    if (!this.options().includes(this.kind()) || this.pending()) return false;
    const n=this.months();
    if (this.kind()==='extend') return n!==null && n>0 && Number.isSafeInteger(n+this.order().hosting.months);
    return this.hosting() || !!this.text().trim();
  });

  ngOnChanges() {
    this.reviewing.set(false);
    if (!this.options().includes(this.kind())) this.kind.set('support');
  }

  protected choose(action:OrderAction) {
    this.kind.set(action);
    this.notice.set('');
    this.error.set('');
    this.reviewing.set(false);
  }

  protected async confirm() {
    if (!this.reviewing() || !this.valid() || this.busy()) return;
    const order=this.order();
    this.busy.set(true);
    this.error.set('');
    try {
      const result=await request<{ticket:string|null}>('orders',{
        orderId:order.orderId,revision:order.activity.length,kind:this.kind(),confirmed:true,
        months:this.kind()==='extend'?this.months():0,
        message:this.hosting()?undefined:this.text().trim()
      });
      this.notice.set(result.ticket?'Request saved in studio messages.':'Hosting simulation updated. No payment was taken.');
      this.reviewing.set(false);
      this.text.set('');
      this.saved.emit();
    } catch(err) { this.error.set(message(err)); }
    finally { this.busy.set(false); }
  }
}
