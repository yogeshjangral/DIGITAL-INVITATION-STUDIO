import { Commission, CommissionComponent } from './commission';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Ticket } from '../../core/invitations';
import { Studio, message, request } from '../../core/studio';
import { SecondaryButtonComponent } from '../ui/buttons';

@Component({
  selector:'app-inbox',
  imports:[CommissionComponent,FormsModule,SecondaryButtonComponent],
  template:`
    <h2 class="mt-10 mb-4">Design requests &amp; messages</h2>
    <div class="studio-actions mb-4">
      <button class="studio-link" (click)="refresh()">Refresh messages</button>
      <label>Find subject or order <input type="search" [ngModel]="query()" (ngModelChange)="query.set($event)"></label>
    </div>
    @for (item of results(); track item.id) {
      <details class="panel mb-4" [id]="'ticket-'+item.id">
        <summary>{{ item.subject }} · {{ item.status }} @if (item.commission?.actions?.length) { &middot; Your turn }</summary>
        <p>{{ item.email }}</p>
        @if (item.subject==='Copyright complaint') { <p>Case reference {{ item.id }}</p> }
        <p class="my-3 whitespace-pre-line">{{ item.message }}</p>
        @if (item.commission; as project) {
          <app-commission [ticket]="item.id" [project]="project" (saved)="refresh()" />
        }
        @for (reply of item.messages; track $index) {
          <p class="py-2 border-t border-beige"><strong>{{ reply.author }}</strong> · {{ reply.message }}</p>
        }
        @if (item.owner) {
          <form class="studio-form" (ngSubmit)="save(item,replyText)" ngNativeValidate>
            <label>Reply<textarea maxlength="3000" #replyText [required]="!!item.commission || !studio.user()?.admin"></textarea></label>
            @if (studio.user()?.admin && !item.commission) {
              <label>Status<select name="status" [(ngModel)]="item.status">
                @for (status of statuses; track status) { <option>{{ status }}</option> }
              </select></label>
            }
            <button appSecondaryButton [disabled]="busy()">Post update</button>
          </form>
        } @else {
          <a class="studio-link" [href]="'mailto:'+item.email">Open email draft</a>
        }
      </details>
    } @empty { <p>{{ query()?'No matching requests.':'No requests yet.' }}</p> }
    <p role="alert">{{ error() }}</p>
  `,
})
export class InboxComponent implements OnInit {
  protected readonly studio = inject(Studio);
  protected readonly items = signal<(Ticket & {owner:string|null;commission?:Commission})[]>([]);
  protected readonly query=signal('');
  protected results() {
    const q=this.query().trim().toLowerCase();
    return this.items().filter(item=>[item.subject,item.commission?.order,item.id].join(' ').toLowerCase().includes(q));
  }
  protected readonly statuses = ['Received','In design','For review','Complete'];
  protected readonly error = signal('');
  protected readonly busy = signal(false);
  async ngOnInit() { await this.refresh(); }
  show(id:string) {
    this.query.set('');
    setTimeout(()=>this.focusThread(id));
  }
  private focusThread(id:string) {
    const thread=document.getElementById('ticket-'+id) as HTMLDetailsElement|null;
    if (!thread) return;
    thread.open=true;
    thread.querySelector('summary')?.focus();
    thread.scrollIntoView({block:'center'});
  }
  private sequence=0;
  async refresh() {
    const seq=++this.sequence;
    this.error.set('');
    try {
      const rows=await request<ReturnType<typeof this.items>>('inbox');
      if (seq===this.sequence) this.items.set(rows);
    } catch (err) { if (seq===this.sequence) this.error.set(message(err)); }
  }
  protected async save(item:Ticket, field:HTMLTextAreaElement) {
    this.busy.set(true);
    try {
      await request('inbox',{id:item.id, status:item.status, message:field.value.trim()});
      field.value='';
      await this.refresh();
    } catch (err) { this.error.set(message(err)); }
    finally { this.busy.set(false); }
  }
}
