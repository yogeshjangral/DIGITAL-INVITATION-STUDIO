import { Component, OnInit, output, signal, input, computed } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { message, request } from '../../core/studio';
import { orderActions, OrderUpdate } from '../../core/checkout';
import { PricingComponent } from './pricing';
import { TransactionsComponent } from './transactions';
import { RefundsComponent } from './refunds';
import { FinancialsComponent } from './financials';
import { ReconciliationComponent } from './reconciliation';
import { SettlementsComponent } from './settlements';
import { PrimaryButtonComponent, SecondaryButtonComponent } from '../../shared/ui/buttons';

interface Reference {order_id:string;created:number}
interface ReviewCase {
  note?:string;
  id:string;event:string;kind:'correction'|'lift';status:'requested'|'pending';
  reason:string;created:number;partner:string|null;canReview:boolean;endorsement:string|null;
  changes:{field:string;before:string;after:string}[];
}
interface Overview {
  stats:{pending_referrals:number;confirmed_referrals:number;orders:number;live:number;restricted:number;failed:number;scheduled:number;tickets:number;partners:number};
  recent:Reference[];
  attention:{id:string;failed:number;retry_at:number|null;restricted:string|null}[];
  queue:ReviewCase[];
  history:{id:string;actor:string;target:string;action:string;name:string;result:string;reason:string;created:number;request_id:string|null}[];
}
interface Summary {
  id:string;orderId?:string;created?:number;template?:string;tier?:string;
  months:number;lifetime:boolean;removed:boolean;published:boolean;blocked:boolean;pending:boolean;
  activity:OrderUpdate[];related:Reference[];releases:{total:number;latest:number|null};
  schedule?:{due:number;failed:number;zone:string};
}

// Accept an invitation URL without passing a personal access token to order lookup.
export function reference(value:string) {
  const path=value.trim().split(/[?#]/)[0];
  const id=path.match(/\/i\/([\w-]+)(?:\/|$)/)?.[1]??path;
  return /^[\w-]+$/.test(id)?id:'';
}

@Component({
  selector:'app-operations',
  imports:[FormsModule,DatePipe,PrimaryButtonComponent,SecondaryButtonComponent,PricingComponent,TransactionsComponent,RefundsComponent,FinancialsComponent,ReconciliationComponent,SettlementsComponent],
  templateUrl:'./operations.html',
  styleUrl:'./operations.css'
})
export class OperationsComponent implements OnInit {
  readonly ticket=output<string>();
  protected readonly tabs=['Overview','Orders','Finance','Approvals','Audit'] as const;
  protected readonly reports=['Transactions','Refunds','Pricing','Financials','Reconcile','Settlements'] as const;
  protected readonly report=signal<typeof this.reports[number]|null>(null);
  readonly integrated=input(false);
  protected readonly availableTabs=computed(()=>this.integrated()
    ? this.tabs.filter(name=>name!=='Finance') : this.tabs);
  protected readonly tab=signal<typeof this.tabs[number]>('Overview');
  protected readonly focusedTab=signal<typeof this.tabs[number]|null>(null);

  protected navigateTabs(event:KeyboardEvent,index:number) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || this.busy()) return;
    const count=this.availableTabs().length;
    let target:number;
    switch (event.key) {
      case 'ArrowRight': target=(index+1)%count; break;
      case 'ArrowLeft': target=(index+count-1)%count; break;
      case 'Home': target=0; break;
      case 'End': target=count-1; break;
      default: return;
    }
    event.preventDefault();
    // Keep the current form intact until Enter or Space activates a tab.
    const list=(event.currentTarget as HTMLButtonElement).parentElement;
    list?.querySelectorAll<HTMLButtonElement>('[role=tab]')[target]?.focus();
  }
  protected readonly data=signal<Overview|null>(null);
  protected readonly summary=signal<Summary|null>(null);
  protected readonly busy=signal(false);
  protected readonly error=signal('');
  protected readonly notice=signal('');
  protected readonly labels={...orderActions,prepare:'Preparation extended',revoke:'Hosting revoked'};
  protected query='';
  protected reason='';
  protected filter='';

  ngOnInit() { void this.refresh(); }

  protected matches(text:string) {
    return text.toLowerCase().includes(this.filter.trim().toLowerCase());
  }

  private async read() {
    const data=await request<Overview>('admin/operations');
    if (!data.stats) throw Error('Operations unavailable.');
    this.data.set(data);
  }

  private async run(work:()=>Promise<void>) {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    this.notice.set('');
    try { await work(); }
    catch (error) { this.error.set(message(error)); }
    finally { this.busy.set(false); }
  }

  protected refresh(keepPanel=false) {
    return this.run(async()=>{
      this.summary.set(null);
      if (!keepPanel) this.data.set(null);
      this.reason='';
      await this.read();
    });
  }

  protected lookup(value:string) {
    return this.run(async()=>{
      this.tab.set('Orders');
      this.query=reference(value);
      this.reason='';
      this.summary.set(null);
      if (!this.query) throw Error('Enter an order ID, invitation ID or guest link.');
      this.summary.set(await request<Summary>('admin/lookup',{reference:this.query}));
      await this.read();
    });
  }

  protected moderate(item:Summary) {
    if (!this.reason.trim() || !window.confirm(item.blocked ?
        'Ask the other administrator to lift this restriction? The invitation will stay private.' :
        'Disable this guest link and cancel any scheduled release immediately?')) return;
    return this.run(async()=>{
      await request('moderation',{id:item.id,blocked:!item.blocked,reason:this.reason});
      this.reason='';
      this.summary.set(null);
      this.data.set(null);
      this.notice.set(item.blocked?'Partner approval requested.':'Guest access disabled. Any schedule was cancelled.');
      this.tab.set(item.blocked?'Approvals':'Overview');
      await this.read();
    });
  }

  protected decide(item:ReviewCase,decision:'endorse'|'reject'|'approve',reason:string) {
    if (!item.canReview || !reason.trim()) return;
    const prompt=decision==='reject'?'Reject this request?':decision==='endorse'?
      'Send this correction to the other administrator for independent approval?':
      item.kind==='lift'?'Lift the restriction and keep this invitation private?':
      'Approve only this draft? The owner must still confirm publication.';
    if (!window.confirm(prompt)) return;
    return this.run(async()=>{
      const result=await request<{status:string}>('admin/decision',{id:item.id,decision,reason});
      this.data.set(null);
      this.notice.set(result.status==='pending'?'Waiting for the other administrator.':'Request '+result.status+'.');
      this.summary.set(null);
      await this.read();
    });
  }
}
