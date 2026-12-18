import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { vi } from 'vitest';
import { routes } from './app.routes';
import { sample } from './core/invitations';
import { reference } from './features/dashboard/operations';

describe('Independent correction review',()=>{
  beforeEach(()=>TestBed.configureTestingModule({
    providers:[provideRouter(routes,withComponentInputBinding())]
  }));
  afterEach(()=>vi.restoreAllMocks());

  it('keeps personal guest keys out of lookup',()=>{
    expect(reference('https://example.test/i/event-1/private?key=secret')).toBe('event-1');
    expect(reference('https://example.test/other/private')).toBe('');
    expect(reference(' order-1 ')).toBe('order-1');
  });

  it('requires permission and a reason before requesting review without publishing',async()=>{
    const writes:unknown[]=[];
    vi.spyOn(globalThis,'fetch').mockImplementation(async(url,init)=>{
      if(url!=='/api/publication') return Response.json(null);
      const body=JSON.parse(String(init?.body));
      if(body.action==='review') return Response.json({updated:9,draft:sample(),history:[],
        review:{fields:['date'],status:writes.length?'requested':'required'}});
      writes.push(body);
      return Response.json({status:'requested'});
    });
    const h=await RouterTestingHarness.create('/publish/example');
    const root=h.routeNativeElement!;
    await vi.waitFor(()=>{h.detectChanges();expect(root.textContent).toContain('Request review');});
    const submit=root.querySelector<HTMLButtonElement>('button[appPrimaryButton]')!;
    const reason=root.querySelector<HTMLInputElement>('input[maxlength]')!;
    reason.value='Date changed';
    reason.dispatchEvent(new Event('input'));
    h.detectChanges();
    expect(submit.disabled).toBe(true);
    root.querySelector<HTMLInputElement>('input[type=checkbox]')!.click();
    h.detectChanges();
    submit.click();
    await vi.waitFor(()=>{h.detectChanges();expect(root.textContent).toContain('Withdraw request');});
    expect(writes).toEqual([expect.objectContaining({action:'requestCorrection',updated:9,
      permission:true,reason:'Date changed',rightsConfirmed:false})]);
  });

  it('refreshes the queue after endorsement and prevents a second vote by the proposer',async()=>{
    const votes:unknown[]=[];
    vi.spyOn(window,'confirm').mockReturnValue(true);
    vi.spyOn(globalThis,'fetch').mockImplementation(async(url,init)=>{
      if(url==='/api/admin/rights') return Response.json(null);
      if(url==='/api/me') return Response.json({name:'Reviewer',admin:1});
      if(url==='/api/admin/operations') return Response.json({stats:{partners:2},recent:[],attention:[],history:[],
        queue:[{id:'case',kind:'correction',status:votes.length?'pending':'requested',event:'example',
          changes:[{field:'date',before:'Monday',after:'Friday'}],canReview:!votes.length}]});
      if(url==='/api/admin/decision'){
        votes.push(JSON.parse(String(init?.body)));
        return Response.json({status:'pending'});
      }
      return Response.json([]);
    });
    const h=await RouterTestingHarness.create('/admin');
    const root=h.routeNativeElement!;
    const button=(name:string)=>Array.from(root.querySelectorAll('app-operations button'))
      .find(b=>b.textContent.includes(name)) as HTMLButtonElement;
    await vi.waitFor(()=>{h.detectChanges();expect(button('Approvals')).toBeTruthy();});
    button('Approvals').click();
    h.detectChanges();
    expect(button('Endorse').disabled).toBe(true);
    const input=root.querySelector<HTMLInputElement>('app-operations input')!;
    input.value='Verified';
    input.dispatchEvent(new Event('input'));
    h.detectChanges();
    button('Endorse').click();
    await vi.waitFor(()=>{h.detectChanges();expect(root.textContent).toContain('Waiting for an independent administrator');});
    expect(votes).toEqual([{id:'case',decision:'endorse',reason:'Verified'}]);
    expect(button('Approve')).toBeUndefined();
  });
});
