import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Ticket } from '../../core/invitations';
import { Studio, message, request } from '../../core/studio';
import { SecondaryButtonComponent } from '../ui/buttons';

@Component({
  selector:'app-inbox',
  imports:[FormsModule,SecondaryButtonComponent],
  template:`
    <h2 class="mt-10 mb-4">Design requests &amp; messages</h2>
    @for (item of items(); track item.id) {
      <details class="panel mb-4">
        <summary>{{ item.subject }} · {{ item.status }}</summary>
        <p>{{ item.email }}</p>
        @if (item.subject==='Copyright complaint') { <p>Case reference {{ item.id }}</p> }
        <p class="my-3 whitespace-pre-line">{{ item.message }}</p>
        @for (reply of item.messages; track $index) {
          <p class="py-2 border-t border-beige"><strong>{{ reply.author }}</strong> · {{ reply.message }}</p>
        }
        @if (item.owner) {
          <form class="studio-form" (ngSubmit)="save(item,replyText)" ngNativeValidate>
            <label>Reply<textarea maxlength="3000" #replyText [required]="!studio.user()?.admin"></textarea></label>
            @if (studio.user()?.admin) {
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
    } @empty { <p>No requests yet.</p> }
    <p role="alert">{{ error() }}</p>
  `,
})
export class InboxComponent implements OnInit {
  protected readonly studio = inject(Studio);
  protected readonly items = signal<(Ticket & {owner:string|null})[]>([]);
  protected readonly statuses = ['Received','In design','For review','Complete'];
  protected readonly error = signal('');
  protected readonly busy = signal(false);
  async ngOnInit() { await this.refresh(); }
  private async refresh() {
    try { this.items.set(await request('inbox')); }
    catch (err) { this.error.set(message(err)); }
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
