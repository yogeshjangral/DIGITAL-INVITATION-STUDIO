import { Component, OnInit, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { message, request } from '../../core/studio';
import { testAmount } from '../../core/checkout';
import { PrimaryButtonComponent } from '../../shared/ui/buttons';

interface Review {
  orderId:string;
  issue:string;
  tier:string;
  revision:number;
  created:number;
  amount:number|null|'review';
  endorsement:string|null;
  canReview:boolean;
}

@Component({
  selector:'app-refunds',
  imports:[FormsModule,DatePipe,PrimaryButtonComponent],
  template:`
    <h3>Catalogue refund requests</h3>
    <p>Full checkout simulation only. No payment or invitation access changes. Review Exclusive refunds in studio messages.</p>
    <p role="status">{{ busy() ? 'Checking requests…' : notice() }}</p>
    @if (error()) { <p role="alert">{{ error() }}</p> }
    @for (row of rows(); track row.orderId) {
      <article class="panel">
        <h4>{{ row.tier }} · {{ row.issue }}</h4>
        <p>{{ row.created | date:'medium' }} ·
          @if (row.amount==='review') { Check the original checkout }
          @else if (row.amount===null) { Original price pending }
          @else { Full simulated return {{ amount(row.amount) }} }
        </p>
        <button class="studio-link" [disabled]="busy()" (click)="inspect.emit(row.orderId)">View order {{ row.orderId }}</button>
        @if (row.endorsement) { <p>First review · {{ row.endorsement }}</p> }
        @if (!row.canReview) { <p>Waiting for a different administrator.</p> }
        @else if (row.amount!=='review') {
          @if (selected===row) {
            <fieldset class="studio-form" [disabled]="busy()">
              <label>Decision
                <select [(ngModel)]="action" (ngModelChange)="confirmed=false">
                  <option value="">Choose a decision</option>
                  @if (row.endorsement) { <option value="refund">Confirm full simulated refund</option> }
                  @else { <option value="endorse">Endorse for independent approval</option> }
                  <option value="reject">Decline request</option>
                </select>
              </label>
              <label>Internal reason<input maxlength="500" [(ngModel)]="reason" (ngModelChange)="confirmed=false"></label>
              <label><input type="checkbox" [(ngModel)]="confirmed"> I checked the order and confirm this decision.</label>
              <button appPrimaryButton [disabled]="!action || !reason.trim() || !confirmed" (click)="decide(row)">Record decision</button>
            </fieldset>
          } @else {
            <button class="studio-link" [disabled]="busy()" (click)="select(row)">Review request</button>
          }
        }
      </article>
    } @empty { @if (!busy() && !error()) { <p>No pending catalogue refunds.</p> } }
  `,
  styles:`
    :host {display:block;margin-block:1rem;overflow-wrap:anywhere}
    article,p {margin-block:.75rem}
    button {display:block;min-height:2.75rem;max-width:100%;white-space:normal;overflow-wrap:anywhere}
    fieldset {border:0;padding:0;min-width:0}
    select {max-width:100%}
    [role=alert] {color:#8c1834}
  `
})
export class RefundsComponent implements OnInit {
  readonly changed=output<void>();
  readonly inspect=output<string>();
  protected readonly amount=testAmount;
  protected readonly rows=signal<Review[]>([]);
  protected readonly busy=signal(false);
  protected readonly error=signal('');
  protected readonly notice=signal('');
  protected selected?:Review;
  protected action='';
  protected reason='';
  protected confirmed=false;
  ngOnInit() { void this.decide(); }

  protected select(row:Review) {
    this.action=this.reason='';
    this.confirmed=false;
    this.selected=row;
  }

  protected async decide(row?:Review) {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    this.notice.set('');
    try {
      if (row) {
        await request('admin/refunds',{orderId:row.orderId,revision:row.revision,
          action:this.action,reason:this.reason.trim(),confirmed:this.confirmed});
        this.rows.set([]);
        this.selected=undefined;
        this.notice.set('Decision recorded.');
        this.changed.emit();
      }
      this.rows.set(await request<Review[]>('admin/refunds'));
    } catch(error) { this.error.set(message(error)); }
    finally { this.busy.set(false); }
  }
}
