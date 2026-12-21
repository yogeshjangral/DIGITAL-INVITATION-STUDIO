import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { vi } from 'vitest';
import { routes } from './app.routes';
import { sample } from './core/invitations';
import { Order, simulationReceipt } from './core/checkout';
import { OrderPanelComponent } from './features/dashboard/order-panel';
import { countdown, draftReview } from './features/dashboard/dashboard';
import { ReferralsComponent } from './features/dashboard/referrals';

function order(eventId:string): Order {
  return {eventId,orderId:'order-'+eventId,created:1000,selection:{
    template:'marigold-veranda',version:1,tier:'Standard',included:'RSVP',months:2,lifetime:false
  },hosting:{months:2,lifetime:false},activity:[]};
}

describe('Customer dashboard',()=>{
  afterEach(()=>vi.restoreAllMocks());

  it('offers an invoice for a priced order and a credit note only after a full return',async()=>{
    const row=order('documents');
    const fixture=TestBed.createComponent(OrderPanelComponent);
    const root=fixture.nativeElement as HTMLElement;
    const show=(value:Order)=>{
      fixture.componentRef.setInput('order',value);
      fixture.detectChanges();
      return root.querySelectorAll<HTMLButtonElement>('app-order-document button');
    };
    expect(show(row)).toHaveLength(0);
    const priced={...row,selection:{...row.selection,total:120,
      quote:{currency:'INR' as const,base:100,hosting:20,total:120}}};
    expect(show({...priced,refund:{action:'endorse',revision:2}})).toHaveLength(1);
    const buttons=show({...priced,refund:{action:'refund',revision:3}});
    expect(buttons).toHaveLength(2);
    const api=vi.spyOn(globalThis,'fetch').mockResolvedValue(Response.json({error:'Order unavailable.'},{status:404}));
    buttons[1].click();
    expect(api.mock.calls[0][0]).toBe('/api/order-document');
    expect(JSON.parse(String(api.mock.calls[0][1]?.body))).toEqual({kind:'credit',orderId:row.orderId});
    await vi.waitFor(()=>{fixture.detectChanges();expect(root.textContent).toContain('Order unavailable.');});
    expect(show({...priced,selection:{...priced.selection,total:500}})).toHaveLength(0);
  });

  it('requires a specific issue and explicit confirmation before requesting a refund',async()=>{
    const api=vi.spyOn(globalThis,'fetch').mockResolvedValue(Response.json({revision:1}));
    const fixture=TestBed.createComponent(OrderPanelComponent);
    fixture.componentRef.setInput('order',order('review'));
    fixture.detectChanges();
    await fixture.whenStable();
    const form=fixture.nativeElement.querySelector('details details') as HTMLElement;
    const submit=form.querySelector('button')!;
    const select=form.querySelector('select')!;
    select.value='Duplicate order';
    select.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    await fixture.whenStable();
    expect(select.value).toBe('Duplicate order');
    expect(form.querySelector('input')!.disabled).toBe(false);
    expect(submit.disabled).toBe(true);
    form.querySelector('input')!.click();
    fixture.detectChanges();
    expect(submit.disabled).toBe(false);
    submit.click();
    expect(api.mock.calls[0][0]).toBe('/api/refunds');
    expect(JSON.parse(String(api.mock.calls[0][1]?.body))).toEqual({
      orderId:'order-review',revision:0,reason:'Duplicate order',confirmed:true,action:'request'
    });
  });

  it('keeps original hosting on the simulated receipt and blocks inconsistent totals',()=>{
    const row=order('receipt');
    expect(simulationReceipt(row)).toContain('Test price pending');
    row.selection.quote={currency:'INR',base:10001,hosting:666,total:10667};
    row.selection.total=10667;
    row.hosting.months=10;
    const text=simulationReceipt(row);
    expect(text).toContain('No payment collected');
    expect(text).toContain('2 extra hosting months');
    expect(text).toContain('₹106.67');
    expect(text).not.toContain('10 extra');
    row.selection.total=10500;
    expect(()=>simulationReceipt(row)).toThrow();
  });

  it('checks the versioned sample and counts only embedded draft media',()=>{
    const card=sample('moonlit-regatta');
    card.names='Changed';
    card.site!.gallery=['data:image/jpeg;base64,YQ=='];
    card.site!.audio='data:audio/mpeg;base64,YWI=';
    expect(draftReview(card)).toEqual({unchanged:['date','time','venue','message'],bytes:3});
  });

  it('counts local calendar days over midnight and leap day',()=>{
    const evening=new Date(2028,1,28,23,59);
    expect(countdown('2028-02-28',evening)).toBe('Today');
    expect(countdown('2028-02-29',evening)).toBe('Tomorrow');
    expect(countdown('2028-03-01',evening)).toBe('2 days to go');
    expect(countdown('2028-02-27',evening)).toBe('');
  });

  it('requires consent to apply a referral and shows its pending state',async()=>{
    const writes:unknown[]=[];
    vi.spyOn(globalThis,'fetch').mockImplementation(async(url,init)=>{
      if (init?.body) writes.push(JSON.parse(String(init.body)));
      return Response.json({code:null,history:writes.length?[{direction:'received',created:1,confirmed:null}]:[]});
    });
    const fixture=TestBed.createComponent(ReferralsComponent);
    const root:HTMLElement=fixture.nativeElement;
    fixture.detectChanges();
    root.querySelector('summary')!.click();
    await vi.waitFor(()=>{fixture.detectChanges();expect(root.querySelector('form')).toBeTruthy();});
    const code=root.querySelector<HTMLInputElement>('input[name=referral]')!;
    code.value='0123456789ABCDEF';
    code.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    const apply=root.querySelector<HTMLButtonElement>('form button')!;
    expect(apply.disabled).toBe(true);
    root.querySelector<HTMLInputElement>('input[type=checkbox]')!.click();
    fixture.detectChanges();
    apply.click();
    await vi.waitFor(()=>{fixture.detectChanges();expect(root.textContent).toContain('Pending checkout');});
    expect(root.querySelector('form')).toBeNull();
    expect(writes).toEqual([{action:'apply',code:'0123456789ABCDEF',confirmed:true}]);
  });

  it('keeps inactive integrated orders out of live links and simulation controls',async()=>{
    const states=['active','revoked','preparationExpired','expired'] as const;
    vi.spyOn(globalThis,'fetch').mockImplementation(async url=>{
      if (url==='/api/me') return Response.json({name:'Host'});
      if (url==='/api/events') return Response.json([...states,'unpaid'].map(id=>({
        id,updated:1,card:sample(),published:id==='unpaid'?0:1,replies:[],requiresOrder:true
      })));
      if (url==='/api/orders') return Response.json(states.map(state=>({
        ...order(state),integrated:true,hosting:{state,months:2,lifetime:false}
      })));
      return Response.json([]);
    });
    TestBed.configureTestingModule({providers:[provideRouter(routes,withComponentInputBinding())]});
    const h=await RouterTestingHarness.create('/dashboard');
    const root=h.routeNativeElement!;
    await vi.waitFor(()=>{h.detectChanges();expect(root.textContent).toContain('Hosting revoked');});
    expect(root.querySelectorAll('.guest-link')).toHaveLength(1);
    expect(root.querySelector('.guest-link')?.getAttribute('href')).toBe('/i/active');
    expect(root.querySelector('app-order-panel')).toBeNull();
    expect(root.textContent).not.toContain('Simulated orders');
    expect(root.textContent).not.toContain('Publish guest link');
    expect(root.textContent).toContain('Order required');
    expect(root.textContent).toContain('Preparation expired');
    expect(root.querySelector('.overview dd:nth-of-type(1)')).toBeTruthy();
    const filter=root.querySelector('select[name=filter]') as HTMLSelectElement;
    filter.value='Live';
    filter.dispatchEvent(new Event('change'));
    h.detectChanges();
    expect(root.querySelectorAll('.event')).toHaveLength(1);
  });

  it.each([false,true])('confirms guest impact before unpublishing (scheduled %s)',async scheduled=>{
    const writes:unknown[]=[];
    const row={id:'garden',updated:17,card:{...sample(),names:'Garden celebration'},published:1,replies:[],
      schedule:scheduled?{due:Date.now()+86400000,zone:'Asia/Calcutta'}:undefined};
    vi.spyOn(globalThis,'fetch').mockImplementation(async(url,init)=>{
      if (url==='/api/me') return Response.json({name:'Host'});
      if (url==='/api/events' && init?.method==='POST') {
        writes.push(JSON.parse(String(init.body)));
        return Response.json({});
      }
      return Response.json(url==='/api/events'?[row]:[]);
    });
    TestBed.configureTestingModule({providers:[provideRouter(routes,withComponentInputBinding())]});
    const h=await RouterTestingHarness.create('/dashboard');
    const root=h.routeNativeElement!;
    await vi.waitFor(()=>{h.detectChanges();expect(root.querySelector('.event dialog')).toBeTruthy();});
    const dialog=root.querySelector<HTMLDialogElement>('.event dialog')!;
    dialog.showModal=()=>dialog.open=true;
    dialog.close=()=>dialog.open=false;
    const trigger=Array.from(root.querySelectorAll('button')).find(b=>b.textContent.trim()==='Unpublish')!;
    trigger.click();
    expect(dialog.open).toBe(true);
    expect(dialog.textContent).toContain('Garden celebration');
    expect(dialog.textContent?.includes('cancels the scheduled release')).toBe(scheduled);
    dialog.querySelector<HTMLButtonElement>('button[autofocus]')!.click();
    expect(dialog.open).toBe(false);
    expect(writes).toEqual([]);
    trigger.click();
    dialog.querySelector<HTMLButtonElement>('button.studio-link')!.click();
    await vi.waitFor(()=>expect(writes).toEqual([expect.objectContaining({id:'garden',updated:17,published:false,remove:false})]));
    await h.fixture.whenStable();
  });

  it('enables aggregate loads on the selected invitation only',async()=>{
    const writes:unknown[]=[];
    vi.spyOn(globalThis,'fetch').mockImplementation(async(url,init)=>{
      if(url==='/api/me') return Response.json({name:'Host'});
      if(url==='/api/events') return Response.json(['one','two'].map(id=>({id,updated:1,card:sample(),
        published:1,replies:[{attending:1,plusOne:1},{attending:0,plusOne:0}]})));
      if(url==='/api/analytics') {
        writes.push(JSON.parse(String(init?.body)));
        return Response.json({enabled:1,total:0});
      }
      return Response.json([]);
    });
    TestBed.configureTestingModule({providers:[provideRouter(routes,withComponentInputBinding())]});
    const h=await RouterTestingHarness.create('/dashboard');
    const root=h.routeNativeElement!;
    await vi.waitFor(()=>{h.detectChanges();expect(root.querySelectorAll('.analytics')).toHaveLength(2);});
    expect(root.textContent).toContain('Draft checklist and media');
    expect(root.querySelector('a[href="/templates/marigold-veranda"]')).toBeTruthy();
    const panels=root.querySelectorAll('.analytics');
    expect(Array.from(panels[1].querySelectorAll('dd'),n=>n.textContent)).toEqual(['0','2','1','1']);
    panels[1].querySelector('button')!.click();
    await vi.waitFor(()=>{h.detectChanges();expect(panels[1].textContent).toContain('Pause counting');});
    expect(panels[0].textContent).toContain('Enable page counting');
    expect(writes).toEqual([{id:'two',enabled:true}]);
  });

  it('acknowledges only displayed unread notices and keeps new arrivals unread',async()=>{
    const writes:unknown[]=[];
    const row={id:'one',kind:'delayed',target:'celebration',event:'celebration',created:10,seen:0};
    vi.spyOn(globalThis,'fetch').mockImplementation(async(url,init)=>{
      if (url==='/api/me') return Response.json({name:'Host'});
      if (url==='/api/notifications') {
        if (init?.body) writes.push(JSON.parse(String(init.body)));
        return Response.json(writes.length
          ? [{...row,id:'new',kind:'published'},{...row,seen:1}]
          : [row,{...row,id:'old',kind:'scheduled',seen:1,event:null}]);
      }
      return Response.json([]);
    });
    TestBed.configureTestingModule({providers:[provideRouter(routes,withComponentInputBinding())]});
    const h=await RouterTestingHarness.create('/dashboard');
    await vi.waitFor(()=>{h.detectChanges();expect(h.routeNativeElement!.textContent).toContain('Release delayed');});
    const panel=h.routeNativeElement!.querySelector('app-notifications')!;
    panel.querySelector('summary')!.click();
    expect(panel.querySelectorAll('a')).toHaveLength(1);
    expect(panel.querySelector('a')!.getAttribute('href')).toBe('/publish/celebration');
    Array.from(panel.querySelectorAll('button')).find(b=>b.textContent.includes('Mark displayed'))!.click();
    await vi.waitFor(()=>{h.detectChanges();expect(panel.textContent).toContain('Scheduled invitation published');});
    expect(writes).toEqual([{ids:['one']}]);
    expect(panel.textContent).toContain('1 unread');
  });

  it('finds a single order even when two drafts share the same template and names',async()=>{
    const rows=['one','two'].map(id=>({id,card:sample('marigold-veranda'),published:0,updated:12,replies:[],awaiting:2}));
    const responses:Record<string,unknown>={
      '/api/me':{name:'Host',email:'host@example.test'},
      '/api/events':rows,'/api/orders':[order('one'),order('two')],'/api/inbox':[]
    };
    vi.spyOn(globalThis,'fetch').mockImplementation(async url=>Response.json(responses[String(url)]??[]));
    TestBed.configureTestingModule({providers:[provideRouter(routes,withComponentInputBinding())]});
    const h=await RouterTestingHarness.create('/dashboard');
    const root=h.routeNativeElement!;
    await vi.waitFor(()=>{h.detectChanges();expect(root.querySelectorAll('app-order-panel')).toHaveLength(2);});
    const search=root.querySelector<HTMLInputElement>('[name=find]')!;
    search.value='ORDER-TWO';
    search.dispatchEvent(new Event('input'));
    h.detectChanges();
    expect(root.querySelectorAll('.event')).toHaveLength(1);
    const card=root.querySelector('.event')!;
    expect(card.textContent).toContain('2 awaiting reply');
    expect(card.textContent).toContain('order-two');
    expect(card.textContent).not.toContain('order-one');
    expect(card.querySelector('a[href*="edit=two"]')).toBeTruthy();
  });

  it('separates editing and hosting dates and previews a simulated extension without ordering',async()=>{
    const api=vi.spyOn(globalThis,'fetch').mockResolvedValue(Response.json({expiresAt:Date.UTC(2027,4,1)}));
    const fixture=TestBed.createComponent(OrderPanelComponent);
    const row=order('time');
    Object.assign(row.hosting,{state:'active',expiring:true,editingClosed:true,
      editUntil:Date.UTC(2027,2,1),expiresAt:Date.UTC(2027,3,1)});
    fixture.componentRef.setInput('order',row);
    fixture.detectChanges();
    await fixture.whenStable();
    const el:HTMLElement=fixture.nativeElement;
    expect(el.textContent).toContain('Editing closed');
    expect(el.textContent).toContain('Simulated hosting expires');
    const select=el.querySelector('select')!;
    select.value='extend';
    select.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    el.querySelector('button')!.click();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(api).toHaveBeenCalledOnce();
    expect(api.mock.calls[0][0]).toBe('/api/orders/preview');
    expect(el.textContent).toContain('May 1, 2027');
    expect(el.textContent).toContain('No payment will be taken');
  });

  it('requires review before an extension and sends only the selected order revision',async()=>{
    const api=vi.spyOn(globalThis,'fetch').mockResolvedValue(Response.json({ticket:null}));
    const fixture=TestBed.createComponent(OrderPanelComponent);
    fixture.componentRef.setInput('order',order('chosen'));
    fixture.detectChanges();
    await fixture.whenStable();
    const el:HTMLElement=fixture.nativeElement;
    const select=el.querySelector('select')!;
    expect(el.querySelector('option[value=lifetime]')).toBeNull();
    select.value='extend';
    select.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    await fixture.whenStable();
    const field=el.querySelector('input')!;
    field.value='3';
    field.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    el.querySelector('button')!.click();
    fixture.detectChanges();
    expect(el.textContent).toContain('5 extra months');
    expect(api).not.toHaveBeenCalled();
    el.querySelector<HTMLButtonElement>('.review button')!.click();
    expect(api).toHaveBeenCalledOnce();
    expect(JSON.parse(String(api.mock.calls[0][1]?.body))).toEqual({
      orderId:'order-chosen',revision:0,kind:'extend',months:3,confirmed:true
    });
  });
});
