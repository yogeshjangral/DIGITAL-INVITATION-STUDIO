import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { InboxComponent } from './shared/experience/inbox';

describe('Private Exclusive conversation',()=>{
  afterEach(()=>vi.restoreAllMocks());

  it('confirms the displayed proposal and refreshes the same thread with its order',async()=>{
    const writes:unknown[]=[];
    vi.spyOn(globalThis,'fetch').mockImplementation(async(url,init)=>{
      if (url==='/api/me') return Response.json({name:'Owner'});
      if (url==='/api/exclusive') {
        writes.push(JSON.parse(String(init?.body)));
        return Response.json({order:'commission-1'});
      }
      return Response.json([{id:'brief',owner:'owner',subject:'Private celebration',messages:[],
        commission:{revision:writes.length?3:2,stage:writes.length?'deposit':'quote',
          history:[{revision:2,action:'quote',note:'Two revisions',created:123}],
          actions:writes.length?['refund']:['deposit','clarify'],paid:writes.length?50:0,
          order:writes.length?'commission-1':null}}]);
    });
    const fixture=TestBed.createComponent(InboxComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    const root:HTMLElement=fixture.nativeElement;
    const click=(text:string)=>{
      const button=Array.from(root.querySelectorAll('button')).find(b=>b.textContent.trim()===text);
      expect(button).toBeTruthy();
      button!.click();
      fixture.detectChanges();
    };
    await vi.waitFor(()=>{fixture.detectChanges();expect(root.querySelector('summary')).toBeTruthy();});
    root.querySelector('summary')!.click();
    expect(root.textContent).toContain('Two revisions');
    click('Simulate 50% advance');
    click('Cancel');
    expect(writes).toHaveLength(0);
    click('Simulate 50% advance');
    click('Confirm and continue');
    await vi.waitFor(()=>{fixture.detectChanges();expect(root.textContent).toContain('commission-1');});
    expect(writes).toEqual([{id:'brief',revision:2,action:'deposit',note:'',confirmed:true}]);
    expect(root.textContent).toContain('50% paid');
    expect(root.textContent).toContain('Request full refund');
    expect(root.querySelector('details')!.open).toBe(true);
  });
});
