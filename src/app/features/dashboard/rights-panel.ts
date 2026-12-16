import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { request } from '../../core/studio';

type Status = 'approved' | 'unverified' | 'blocked';
interface Decision { status:Status; reason:string; expires:string|null }
interface Report {
  checkedAt:string;
  ready:boolean;
  dependencies:number|null;
  issues:string[];
  assets:(Decision & {file:string;group:string})[];
  reviews:(Decision & {key:string})[];
  alerts:{key:string;expires:string;days:number}[];
}

@Component({
  selector:'app-rights-panel',
  imports:[DatePipe],
  templateUrl:'./rights-panel.html',
  styleUrl:'./rights-panel.css',
})
export class RightsPanel {
  protected readonly report=signal<Report|null>(null);
  protected readonly states=['blocked','unverified','approved'] as const;
  protected readonly filter=signal<Status|null>(null);
  protected readonly search=signal('');
  protected readonly busy=signal(false);
  protected readonly failed=signal(false);
  protected readonly counts=computed(()=>{
    const totals={approved:0,unverified:0,blocked:0};
    for(const row of this.report()?.assets ?? []) totals[row.status]++;
    return totals;
  });
  protected readonly rows=computed(()=>{
    const query=this.search().trim().toLowerCase();
    return (this.report()?.assets ?? []).filter(row=>
      (!this.filter() || row.status===this.filter()) &&
      (row.file+' '+row.group).toLowerCase().includes(query));
  });
  protected readonly pending=computed(()=>this.report()?.reviews.filter(r=>r.status!=='approved').length ?? 0);

  constructor() {
    void this.refresh();
    const timer=setInterval(()=>{if(!document.hidden) void this.refresh();},30000);
    inject(DestroyRef).onDestroy(()=>clearInterval(timer));
  }

  protected async refresh() {
    if(this.busy()) return;
    this.busy.set(true);
    try {
      this.report.set(await request<Report>('admin/rights'));
      this.failed.set(false);
    } catch {
      this.failed.set(true);
      this.report.set(null);
    } finally { this.busy.set(false); }
  }
}
