import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { vi } from 'vitest';
import { routes } from './app.routes';
import { sample } from './core/invitations';
import { Order } from './core/checkout';
import { OrderPanelComponent } from './features/dashboard/order-panel';

function order(eventId:string): Order {
  return {eventId,orderId:'order-'+eventId,created:1000,selection:{
    template:'marigold-veranda',version:1,tier:'Standard',included:'RSVP',months:2,lifetime:false
  },hosting:{months:2,lifetime:false},activity:[]};
}

describe('Customer dashboard',()=>{
  afterEach(()=>vi.restoreAllMocks());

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
