import { Component, computed, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { request, message } from '../../core/studio';
import { SecondaryButtonComponent } from '../../shared/ui/buttons';

interface Referrals {
  code:string|null;
  history:{direction:'shared'|'received';created:number;confirmed:number|null}[];
}

@Component({
  selector:'app-referrals',
  imports:[DatePipe, FormsModule, SecondaryButtonComponent],
  template:`
    <details class="panel" #section (toggle)="section.open && load()">
      <summary>Referrals · Local simulation</summary>
      <p>Try a referral between two test accounts. No credit or discount is issued.</p>
      @if (data(); as state) {
        <div class="columns">
          <section>
            <h3>Share your code</h3>
            @if (state.code) {
              <p><code>{{ state.code }}</code></p>
              <button class="studio-link" (click)="copy(state.code)">Copy code</button>
            } @else {
              <button appSecondaryButton [disabled]="busy()" (click)="load('create')">Create my code</button>
            }
          </section>
          @if (!linked()) {
            <form class="studio-form" (ngSubmit)="load('apply')" ngNativeValidate>
              <label>Code from another account
                <input name="referral" required maxlength="16" pattern="[a-fA-F0-9]{16}" autocomplete="off"
                  [(ngModel)]="code" [disabled]="busy()">
              </label>
              <label><input name="consent" type="checkbox" required [(ngModel)]="confirmed" [disabled]="busy()">
                Link this code once. Both accounts will see when I use it and when my next successful simulated checkout confirms it.</label>
              <button appSecondaryButton [disabled]="busy() || !confirmed || code.length!==16">Apply code</button>
            </form>
          }
        </div>
        <h3>Referral history</h3>
        @for (entry of state.history; track $index) {
          <p>{{ entry.direction==='shared'?'Your code was used':'You used a code' }} · {{ entry.created | date:'medium' }}
            @if (entry.confirmed) { <strong>Confirmed · {{ entry.confirmed | date:'medium' }}</strong> }
            @else { <strong>Pending checkout</strong> }
          </p>
        } @empty { <p>No referrals yet.</p> }
      }
      <button class="studio-link" [disabled]="busy()" (click)="load()">Refresh referrals</button>
      <p role="status">{{ busy()?'Checking referrals…':notice() }}</p>
    </details>
  `,
  styles:`
    .columns {display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,16rem),1fr));gap:1.25rem;margin:1rem 0}
    section {padding:1.25rem;background:#50172a;color:#fff9ef;border-radius:var(--radius-card)}
    section h3,section .studio-link {color:inherit}
    code {font-size:1.1rem;letter-spacing:.05em;overflow-wrap:anywhere;color:#f6d99d}
    p {margin-block:.65rem}
    strong {display:block}
  `
})
export class ReferralsComponent {
  protected readonly data=signal<Referrals|null>(null);
  protected readonly linked=computed(()=>this.data()?.history.some(row=>row.direction==='received'));
  protected readonly busy=signal(false);
  protected readonly notice=signal('');
  protected code='';
  protected confirmed=false;

  protected async load(action?:'create'|'apply') {
    if (this.busy()) return;
    this.busy.set(true);
    this.notice.set('');
    try {
      const body=action==='apply'?{action,code:this.code,confirmed:this.confirmed}:action?{action}:undefined;
      this.data.set(await request<Referrals>('referrals',body));
      if (action==='apply') {
        this.code='';
        this.confirmed=false;
        this.notice.set('Code linked. The referral is pending checkout.');
      }
    } catch(err) { this.notice.set(message(err)); }
    finally { this.busy.set(false); }
  }
  protected async copy(code:string) {
    try {
      await navigator.clipboard.writeText(code);
      this.notice.set('Code copied.');
    } catch { this.notice.set('Select the displayed code and copy it manually.'); }
  }
}
