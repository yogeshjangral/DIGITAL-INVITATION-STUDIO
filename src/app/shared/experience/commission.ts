import { Component, input, output, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { message, request } from '../../core/studio';
import { PrimaryButtonComponent, SecondaryButtonComponent } from '../ui/buttons';

const steps={
  brief:['Brief received','Review the brief together in this conversation.'],
  quote:['Share proposal','Describe the scope, consultation plan, timeline, milestones and included revisions.'],
  clarify:['Request a change','Explain what needs to change in the proposal.'],
  deposit:['Simulate 50% advance','I agree to the latest scope and want to create this simulated order.'],
  preview:['Share private preview','Enter the invitation wording, layout and design notes for this version.'],
  revise:['Request revision','Describe the changes you want in the next preview.'],
  accept:['Accept preview','I accept the latest private preview. The remaining 50% will be due next.'],
  balance:['Simulate 50% balance','I confirm the second simulated installment on this order.'],
  authorize:['Authorize release','I authorize the studio to simulate release of the accepted version.'],
  release:['Simulate assisted release','Close the refund window and mark the rehearsal complete. No guest page will go live.'],
  refund:['Request full refund','Give a reason. Release will pause while two administrators review this request.'],
  endorse:['Endorse refund','Record your review for the second administrator.'],
  reimburse:['Simulate full refund','Record your independent approval to return all simulated installments.']
} as const;
type Action=keyof typeof steps;
const status:Record<Action,string>={
  brief:'Awaiting proposal',quote:'Proposal ready',clarify:'Proposal changes requested',
  deposit:'Advance recorded',preview:'Preview ready',revise:'Revision requested',
  accept:'Preview accepted',balance:'Balance recorded',authorize:'Ready for assisted release',
  release:'Release simulated',refund:'Refund requested',endorse:'Awaiting independent approval',
  reimburse:'Fully refunded'
};
export interface Commission {
  stage:Action; revision:number; order:string|null; actions:Action[]; paid:number; refunded:number;
  history:{action:Action;note:string;created:number;revision:number}[];
}

@Component({
  selector:'app-commission',
  imports:[DatePipe,FormsModule,PrimaryButtonComponent,SecondaryButtonComponent],
  templateUrl:'./commission.html',
  styles:`
    :host {display:block;margin-block:1rem;overflow-wrap:anywhere}
    header {background:#123d32;color:#fff9ef;border-radius:var(--radius-card);padding:1rem}
    header h3 {color:inherit;margin:.25rem 0}
    li {padding:.8rem 0;border-bottom:1px solid #d6c9b4}
    time {display:block;font-size:.85rem}
    .copy {white-space:pre-wrap}
    .proof {background:#faf6ec;color:#123d32;padding:1.2rem;text-align:center;font:1.4rem/1.5 var(--font-heading)}
    .studio-actions,form {margin-top:1rem}
    button {max-width:100%;white-space:normal}
  `
})
export class CommissionComponent {
  readonly ticket=input.required<string>();
  readonly project=input.required<Commission>();
  readonly saved=output<void>();
  protected readonly steps=steps;
  protected readonly status=status;
  protected readonly selected=signal<Action|null>(null);
  protected readonly busy=signal(false);
  protected readonly error=signal('');
  protected note='';
  protected revision=0;
  protected needsNote(action:Action) {
    return ['quote','clarify','preview','revise','refund','endorse','reimburse'].includes(action);
  }
  protected choose(action:Action|null) {
    this.note='';
    this.error.set('');
    this.revision=this.project().revision;
    this.selected.set(action);
  }
  protected async confirm(action:Action) {
    if (this.busy() || this.revision!==this.project().revision) return;
    this.busy.set(true);
    this.error.set('');
    try {
      await request('exclusive',{id:this.ticket(),revision:this.revision,action,note:this.note,confirmed:true});
      this.choose(null);
      this.saved.emit();
    } catch(err) { this.error.set(message(err)); }
    finally { this.busy.set(false); }
  }
}
