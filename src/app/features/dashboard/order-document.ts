import { Component, input, signal } from '@angular/core';
import { message, request } from '../../core/studio';

@Component({
  selector:'app-order-document',
  template:`
    <button type="button" class="studio-link" [disabled]="busy()" (click)="download()">
      {{ busy()?'Preparing…':kind()==='invoice'?'Download simulated invoice':'Download simulated credit note' }} (.html)
    </button>
    @if (error()) { <p role="alert">{{ error() }}</p> }
  `,
  styles:`
    :host {display:block}
    button {min-height:2.75rem;text-align:left;white-space:normal;overflow-wrap:anywhere}
    p {color:#8c1834}
  `
})
export class OrderDocumentComponent {
  readonly orderId=input.required<string>();
  readonly kind=input.required<'invoice'|'credit'>();
  protected readonly busy=signal(false);
  protected readonly error=signal('');

  protected async download() {
    if (this.busy()) return;
    const orderId=this.orderId(),kind=this.kind();
    this.busy.set(true);
    this.error.set('');
    try {
      const result=await request<{filename:string;html:string}>('order-document',{orderId,kind});
      if (orderId!==this.orderId() || kind!==this.kind()) return;
      const link=document.createElement('a');
      link.download=result.filename;
      link.href=URL.createObjectURL(new Blob([result.html],{type:'text/html;charset=utf-8'}));
      link.click();
      setTimeout(()=>URL.revokeObjectURL(link.href),1000);
    } catch(error) {
      if (orderId===this.orderId() && kind===this.kind()) this.error.set(message(error));
    } finally { this.busy.set(false); }
  }
}
