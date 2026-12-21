import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { LedgerEntry, practiceStatement, reconcile, statementHeader, statementLimit } from '../../core/reconciliation';
import { message, request } from '../../core/studio';
import { PrimaryButtonComponent, SecondaryButtonComponent } from '../../shared/ui/buttons';

@Component({
  selector:'app-reconciliation',
  imports:[FormsModule,PrimaryButtonComponent,SecondaryButtonComponent],
  templateUrl:'./reconciliation.html',
  styles:`
    :host {display:block;margin-block:1rem;overflow-wrap:anywhere}
    fieldset {border:0;padding:0;min-width:0}
    textarea {display:block;width:100%;min-height:9rem;font: .9rem/1.55 monospace}
    input {max-width:100%}
    code {white-space:normal}
    p,li {margin:.65rem 0}
    dl {display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,10rem),1fr));gap:1rem;
      padding:1rem;border-radius:var(--radius-card);background:#50172a;color:#fff9ef}
    dd {margin:0;color:#f6d99d;font-size:1.22rem;font-variant-numeric:tabular-nums}
    li {border-bottom:1px solid #d6bc89;padding-bottom:.65rem}
    [role=alert] {color:#8c1834}
    button {min-height:2.75rem}
  `
})
export class ReconciliationComponent {
  protected readonly header=statementHeader;
  protected readonly text=signal('');
  protected readonly busy=signal(false);
  protected readonly error=signal('');
  protected readonly result=signal<ReturnType<typeof reconcile>|null>(null);
  protected readonly shown=signal(20);

  protected edit(value:string) {
    this.result.set(null);
    this.error.set('');
    this.text.set(value);
    this.shown.set(20);
  }

  protected async read(input:HTMLInputElement) {
    const file=input.files?.[0];
    if (!file || this.busy()) return;
    input.value='';
    this.busy.set(true);
    this.edit('');
    try {
      if (file.size>statementLimit) throw Error('Choose a fictional statement up to 500 KB.');
      this.edit(await file.text());
    } catch(error) { this.error.set(message(error)); }
    finally { this.busy.set(false); }
  }

  protected async run(generate=false) {
    if (this.busy()) return;
    this.busy.set(true);
    this.edit(this.text());
    try {
      // The only network call reads current studio activity. The statement stays here.
      const entries=await request<LedgerEntry[]>('admin/transactions');
      if (generate) this.edit(practiceStatement(entries));
      else this.result.set(reconcile(entries,this.text()));
    } catch(error) { this.error.set(message(error)); }
    finally { this.busy.set(false); }
  }

  protected money(value:number|bigint) {
    const n=BigInt(value),absolute=n<0n?-n:n;
    return (n<0n?'−':'')+'₹'+String(absolute/100n)+'.'+String(absolute%100n).padStart(2,'0');
  }
}
