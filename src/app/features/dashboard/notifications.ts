import { DatePipe } from '@angular/common';
import { Component, computed, DestroyRef, inject, OnInit, output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { message, request } from '../../core/studio';

const labels={
  referralPending:'A referral simulation is pending.',
  referralConfirmed:'Referral confirmed in simulation. No credit issued.',
  scheduled:'Publication scheduled',
  cancelled:'Schedule cancelled',
  delayed:'Release delayed. The studio will retry automatically.',
  failed:'Publication paused. Check the draft and confirm a new schedule.',
  published:'Scheduled invitation published',
  order:'Simulated order created',
  refund:'Refund review updated. Check the order panel.',
  reset:'Account password reset',
  commission:'Your Exclusive project has an update',
  reply:'The studio updated your conversation'
};
interface Notice {
  id:string;kind:keyof typeof labels;target:string|null;event:string|null;created:number;seen:number;
}

@Component({
  selector:'app-notifications',
  imports:[DatePipe,RouterLink],
  template:`
    <details class="panel">
      <summary>Notifications <span aria-live="polite">{{ unread().length }}{{ unread().length===50?'+':'' }} unread</span></summary>
      <div class="studio-actions">
        <button class="studio-link" [disabled]="busy()" (click)="refresh()">Refresh notifications</button>
        @if (unread().length) {
          <button class="studio-link" [disabled]="busy()" (click)="refresh(unread())">Mark displayed updates as read</button>
        }
      </div>
      @if (error()) { <p role="alert">{{ error() }}</p> }
      @if (rows().length===50) { <p>Showing 50 updates, unread first.</p> }
      <ul>
        @for (row of rows(); track row.id) {
          <li>
            <div>
              @if (!row.seen) { <strong>New · </strong> }
              {{ labels[row.kind] }}
              <small>{{ row.created | date:'medium' }} @if (row.target) { · {{ row.target }} }</small>
            </div>
            @if (row.event) {
              <a class="studio-link" [routerLink]="['/publish',row.event]">Review publication</a>
            } @else if (row.target && (row.kind==='reply' || row.kind==='commission')) {
              <button class="studio-link" (click)="ticket.emit(row.target)">Open conversation</button>
            }
          </li>
        } @empty { @if (!busy() && !error()) { <li>No updates yet.</li> } }
      </ul>
    </details>
  `,
  styles:`
    summary span {margin-inline-start:.5rem;font-size:.87rem;color:#50172a}
    ul {max-height:25rem;overflow:auto}
    li {display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:.5rem;
      padding:.85rem 0;border-bottom:1px solid #d6c9b4;overflow-wrap:anywhere}
    small {display:block;margin-top:.25rem}
    .studio-actions {margin-block:1rem}
  `
})
export class NotificationsComponent implements OnInit {
  readonly ticket=output<string>();
  protected readonly labels=labels;
  protected readonly rows=signal<Notice[]>([]);
  protected readonly unread=computed(()=>this.rows().filter(n=>!n.seen).map(n=>n.id));
  protected readonly error=signal('');
  protected readonly busy=signal(false);
  private readonly destroy=inject(DestroyRef);

  ngOnInit() {
    void this.refresh();
    const timer=setInterval(()=>{if (!document.hidden) void this.refresh();},30000);
    this.destroy.onDestroy(()=>clearInterval(timer));
  }

  async refresh(ids?:string[]) {
    if (this.busy()) return;
    this.busy.set(true);
    try {
      const rows=await request<Notice[]>('notifications',ids?{ids}:undefined);
      if (!Array.isArray(rows)) throw Error('Notifications unavailable.');
      this.rows.set(rows);
      this.error.set('');
    } catch (err) { this.error.set(message(err)); }
    finally { this.busy.set(false); }
  }
}
