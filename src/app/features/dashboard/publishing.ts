import { Component, computed, input, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Invitation, restoreCard, termsVersion } from '../../core/invitations';
import { request, message } from '../../core/studio';
import { HostedComponent } from '../../shared/experience/websites/hosted';
import { DetailsComponent } from '../../shared/experience/details';
import { OpeningComponent } from '../../shared/experience/opening';
import { PrimaryButtonComponent, SecondaryButtonComponent } from '../../shared/ui/buttons';

interface Review {
  review?:{fields:string[];status:'required'|'requested'|'pending'|'approved'}|null;
  updated:number;
  published:boolean;
  restricted:boolean;
  draft:Invitation;
  selected:Invitation|null;
  history:{revision:number;confirmed:number}[];
  schedule:{attempts?:number;retryAt?:number;card:Invitation;due:number;zone:string;failed:boolean}|null;
}

type Source = 'draft'|'scheduled'|number;
type Action = 'requestCorrection'|'withdraw'|'cancel'|'discard'|'publish'|'schedule'|'reschedule'|'early'|'rollback';

export function instant(value:string,zone:string) {
  if (!value) return NaN;
  const date=new Date(zone==='UTC'?value+'Z':value);
  if (!Number.isFinite(+date)) return NaN;
  // A nonexistent local time during a daylight-saving change must not silently move.
  const wall=zone==='UTC'?date:new Date(+date-date.getTimezoneOffset()*60000);
  return wall.toISOString().slice(0,16)===value ? +date : NaN;
}

@Component({
  selector:'app-publishing',
  imports:[DatePipe,FormsModule,RouterLink,PrimaryButtonComponent,SecondaryButtonComponent,
    HostedComponent,DetailsComponent,OpeningComponent],
  templateUrl:'./publishing.html',
  styles:`
    .columns {display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1fr); gap:2rem; margin-top:1.25rem; align-items:start}
    .panel {line-height:1.55}
    .screen {margin:auto}
    h2 {font:600 1.65rem var(--font-heading);color:#68182b;margin:.75rem 0}
    .actions {display:flex;gap:.8rem;flex-wrap:wrap;align-items:center;margin-top:1rem}
    .plan {border-block:1px solid #d6bc89;padding:1rem 0;margin:1rem 0}
    .preview {text-align:center;position:sticky;top:1rem}
    app-hosted {max-height:78svh;overflow:auto}
    input {max-width:100%}
    @media(max-width:48rem){.columns{grid-template-columns:100%}.preview{position:static}}
  `
})
export default class PublishingComponent {
  readonly id=input.required<string>();
  protected readonly review=signal<Review|null>(null);
  protected readonly source=signal<Source>('draft');
  protected readonly busy=signal(false);
  protected readonly notice=signal('');
  protected readonly problem=signal('');
  protected readonly opening=signal(false);
  protected readonly guest=computed(()=>location.origin+'/i/'+this.id());
  protected readonly preview=computed(()=>{
    const row=this.review();
    if (!row) return null;
    return this.source()==='draft'?row.draft:this.source()==='scheduled'?row.schedule?.card:row.selected;
  });
  protected readonly differences=computed(()=>{
    const draft=this.review()?.draft, other=this.preview();
    if (!draft || !other) return '';
    return (Object.keys(draft) as (keyof Invitation)[]).filter(k=>
      JSON.stringify(draft[k])!==JSON.stringify(other[k])
    ).map(k=>k==='site'?'website settings or media':k==='plusOne'?'plus-one':k).join(', ');
  });
  protected readonly localZone=Intl.DateTimeFormat().resolvedOptions().timeZone;
  protected zone=this.localZone;
  protected date='';
  protected confirmed=false;
  protected permission=false;
  protected correctionReason='';
  private sequence=0;

  ngOnChanges() {
    this.review.set(null);
    this.notice.set('');
    void this.load();
  }

  protected due() { return instant(this.date,this.zone); }

  protected display(time:number,zone:string) {
    return new Intl.DateTimeFormat('en-IN',{dateStyle:'medium',timeStyle:'long',timeZone:zone}).format(time);
  }

  protected async load(source:Source='draft') {
    const seq=++this.sequence;
    this.busy.set(true);
    this.problem.set('');
    this.confirmed=false;
    this.permission=false;
    this.correctionReason='';
    this.date='';
    this.opening.set(false);
    try {
      const row=await request<Review>('publication',{id:this.id(),action:'review',
        revision:typeof source==='number'?source:undefined});
      if (seq!==this.sequence) return;
      row.draft=restoreCard(row.draft);
      if (row.selected) row.selected=restoreCard(row.selected);
      if (row.schedule) row.schedule.card=restoreCard(row.schedule.card);
      this.review.set(row);
      this.source.set(source==='scheduled' && !row.schedule?'draft':source);
    } catch (err) {
      if (seq===this.sequence) {
        this.review.set(null);
        this.problem.set(message(err));
      }
    } finally { if (seq===this.sequence) this.busy.set(false); }
  }

  protected async act(action:Action,reason?:string) {
    const row=this.review(), source=this.source();
    if (!row || this.busy()) return;
    const prompts:Partial<Record<Action,string>>={
      withdraw:'Withdraw this correction request?',
      discard:'Replace your draft with the most recent release? This discards private changes and keeps any schedule.',
      cancel:'Cancel this schedule? The current guest view will stay unchanged.',
      rollback:'Publish this version again at the same link? Your draft and replies will stay intact.',
    };
    const prompt=prompts[action];
    if (prompt && !window.confirm(prompt)) return;
    const seq=++this.sequence;
    this.busy.set(true);
    this.problem.set('');
    this.notice.set('');
    try {
      await request('publication',{id:this.id(),updated:row.updated,action,
        ...(action==='requestCorrection'?{permission:this.permission,reason}:{}),
        revision:action==='rollback'?source:undefined,rightsConfirmed:this.confirmed,
        terms:termsVersion,due:this.due(),zone:this.zone});
      if (seq!==this.sequence) return;
      this.notice.set(action==='requestCorrection'?'Correction submitted.':action==='withdraw'?'Request withdrawn.':
        action==='cancel'?'Schedule cancelled.':action==='discard'?'Draft restored.':
        action==='schedule'||action==='reschedule'?'Publication scheduled.':'Guest link updated.');
      await this.load();
    } catch(err) {
      if (seq===this.sequence) this.problem.set(message(err));
    } finally { if (seq===this.sequence) this.busy.set(false); }
  }
}
