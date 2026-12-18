import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { vi } from 'vitest';
import { routes } from './app.routes';
import { sample } from './core/invitations';
import { Order } from './core/checkout';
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
