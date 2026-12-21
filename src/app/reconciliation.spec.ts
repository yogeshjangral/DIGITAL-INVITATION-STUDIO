import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { LedgerEntry, practiceStatement, reconcile, statementHeader } from './core/reconciliation';
import { ReconciliationComponent } from './features/dashboard/reconciliation';

describe('Local payment reconciliation',()=>{
  const entries:LedgerEntry[]=[
    {reference:'first',kind:'success',amount:10001},
    {reference:'first',kind:'refund',amount:10001},
    {reference:'second',kind:'success',amount:75},
    {reference:'pending',kind:'success',amount:null},
    {reference:'other',kind:'deposit',amount:null},
    {reference:'failed',kind:'declined',amount:null}
  ];
  const csv=practiceStatement(entries);
  afterEach(()=>vi.restoreAllMocks());

  it('matches payment and refund separately and excludes unpriced movements from totals',()=>{
    const report=reconcile(entries,'\uFEFF'+csv.replaceAll('\n','\r\n'));
    expect(report).toMatchObject({matched:3,unpriced:1,expectedNet:75n,receivedNet:75n,delta:0n,findings:[]});
    expect(reconcile(entries,statementHeader).findings).toHaveLength(3);
    expect(()=>practiceStatement([])).toThrow();
  });

  it('finds offsetting discrepancies even at zero difference',()=>{
    const report=reconcile(entries,csv.replaceAll('10001','10000'));
    expect(report.delta).toBe(0n);
    expect(report.matched).toBe(1);
    expect(report.findings.map(row=>row.reason)).toEqual(['Amount mismatch','Amount mismatch']);
  });

  it('flags both sides of repeated IDs and multiple payments for the same order',()=>{
    const report=reconcile(entries,csv.replace('test-2','test-1')+'\nextra,second,payment,INR,75');
    expect(report.matched).toBe(0);
    expect(report.duplicates.has('test-1')).toBe(true);
    expect(report.delta).toBe(75n);
    expect(report.findings[2].received.map(row=>row.line)).toEqual([4,5]);
  });

  it('reports unexpected entries, pending prices and invalid orders independently',()=>{
    const data:LedgerEntry[]=[...entries,{reference:'broken',kind:'success',amount:'review'}];
    const report=reconcile(data,csv+'\nx,failed,payment,INR,200\ny,pending,payment,INR,5');
    expect(report.invalid).toBe(1);
    expect(report.findings.map(row=>row.reference)).toEqual(['pending','broken','failed']);
  });

  it('rejects malformed headers and invalid values without echoing pasted content',()=>{
    expect(()=>reconcile(entries,'wrong')).toThrow(/header/);
    for (const value of ['0','-15','1.5','1e2','9007199254740992','25,extra']) {
      expect(()=>reconcile(entries,statementHeader+'\nid,first,payment,INR,'+value)).toThrow(/line 2/);
    }
    expect(()=>reconcile(entries,csv.replace('INR','USD'))).toThrow(/line 2/);
    expect(()=>reconcile(entries,csv.replace('payment','settled'))).toThrow(/line 2/);
    expect(()=>reconcile(entries,'x'.repeat(500001))).toThrow(/limit/);
  });

  it('compares fresh data without sending statement details and clears stale results on edits',async()=>{
    const api=vi.spyOn(globalThis,'fetch').mockImplementation(async()=>Response.json(entries));
    const fixture=TestBed.createComponent(ReconciliationComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    const root=fixture.nativeElement as HTMLElement;
    const input=root.querySelector('textarea')!;
    const set=(text:string)=>{
      input.value=text;
      input.dispatchEvent(new Event('input'));
      fixture.detectChanges();
    };
    set(csv.replace('test-1','private-test-id'));
    Array.from(root.querySelectorAll('button')).find(b=>b.textContent.includes('Compare'))!.click();
    await vi.waitFor(()=>{fixture.detectChanges();expect(root.textContent).toContain('3 matched');});
    expect(api).toHaveBeenCalledTimes(1);
    expect(api.mock.calls[0][0]).toBe('/api/admin/transactions');
    expect(api.mock.calls[0][1]?.body).toBeUndefined();
    set(statementHeader);
    expect(root.textContent).not.toContain('3 matched');
  });
});
