import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { vi } from 'vitest';
import { routes } from './app.routes';

describe('Simulated checkout',()=>{
  beforeEach(()=>{
    TestBed.configureTestingModule({providers:[provideRouter(routes,withComponentInputBinding())]});
  });
  const initialState=history.state;
  afterEach(()=>{
    vi.restoreAllMocks();
    history.replaceState(initialState,'');
  });

  it('retries a rate error in place and retains the chosen hosting months',async()=>{
    let tries=0;
    vi.spyOn(globalThis,'fetch').mockImplementation(async url=>{
      if (url!=='/api/checkout/rates') return Response.json(null);
      if (++tries<3) throw new Error('Offline');
      return Response.json({rates:{Standard:10001,Premium:20002,monthly:333,lifetime:4444}});
    });
    const h=await RouterTestingHarness.create('/checkout/moonlit-regatta?extra=3');
    const root=h.routeNativeElement!;
    const retry=()=>Array.from(root.querySelectorAll('button')).find(b=>b.textContent.includes('Retry prices'));
    await vi.waitFor(()=>{h.detectChanges();expect(retry()).toBeTruthy();});
    retry()!.click();
    await vi.waitFor(()=>{h.detectChanges();expect(tries).toBe(2);expect(retry()).toBeTruthy();});
    expect(document.activeElement?.contains(retry()!)).toBe(true);
    retry()!.click();
    await vi.waitFor(()=>{h.detectChanges();expect(root.querySelector('.estimate')?.textContent).toContain('₹2,296');});
    expect(root.querySelector<HTMLInputElement>('[name=months]')?.value).toBe('3');
  });

  it('limits checkout to current hosted designs and carries extras through login',async()=>{
    vi.spyOn(globalThis,'fetch').mockImplementation(async url=>Response.json(url==='/api/checkout/rates'?{rates:null}:null));
    const h=await RouterTestingHarness.create('/checkout/royal-wedding');
    expect(h.routeNativeElement!.textContent).toContain('Checkout unavailable');
    await h.navigateByUrl('/checkout/moonlit-regatta?version=2');
    expect(h.routeNativeElement!.textContent).toContain('Checkout unavailable');
    await h.navigateByUrl('/checkout/moonlit-regatta?extra=lifetime');
    await vi.waitFor(()=>{
      h.detectChanges();
      const link=h.routeNativeElement!.querySelector('app-checkout a[href^="/login"]');
      expect(link?.getAttribute('href')).toContain('extra=lifetime');
    });
    await h.navigateByUrl('/checkout/marigold-veranda?extra=lifetime');
    h.detectChanges();
    expect(h.routeNativeElement!.querySelector('[name=lifetime]')).toBeNull();
    expect(h.routeNativeElement!.textContent).toContain('No payment will be taken');
    expect(h.routeNativeElement!.textContent).not.toContain('To be confirmed');
    expect(h.routeNativeElement!.querySelector('.estimate')?.textContent).toContain('₹999');
    expect(h.routeNativeElement!.querySelector('.summary')?.textContent).not.toContain('Simulated total');
  });

  it('removes simulation choices when checkout is disabled on the integrated listener',async()=>{
    vi.spyOn(globalThis,'fetch').mockImplementation(async url=>Response.json(url==='/api/checkout/rates'
      ? {available:false,rates:null} : {id:'owner',name:'Test'}));
    const h=await RouterTestingHarness.create('/checkout/marigold-veranda');
    await vi.waitFor(()=>{h.detectChanges();expect(h.routeNativeElement!.textContent).toContain('Checkout unavailable');});
    expect(h.routeNativeElement!.querySelector('app-checkout form')).toBeNull();
    expect(h.routeNativeElement!.textContent).not.toContain('Local simulation');
  });

  it('shows simulated package and hosting amounts in rupees and paise',async()=>{
    vi.spyOn(globalThis,'fetch').mockImplementation(async url=>Response.json(url==='/api/checkout/rates'
      ? {rates:{Standard:10001,Premium:20002,monthly:333,lifetime:4444}} : null));
    const h=await RouterTestingHarness.create('/checkout/marigold-veranda?extra=2');
    await vi.waitFor(()=>{
      h.detectChanges();
      expect(h.routeNativeElement!.textContent).toContain('₹106.67');
    });
    await h.navigateByUrl('/checkout/moonlit-regatta?extra=lifetime');
    h.detectChanges();
    expect(h.routeNativeElement!.textContent).toContain('₹244.46');
  });

  it.each(['same checkout','other buyer','other design','other version','invalid options','cleanup blocked'])('restores a pending simulation only for the same history entry: %s',async scenario=>{
    const pending={account:scenario==='other buyer'?'other':'host',
      template:scenario==='other design'?'marigold-veranda':'moonlit-regatta',
      version:scenario==='other version'?2:1,months:scenario==='invalid options'?2:0,lifetime:true,
      attempt:crypto.randomUUID()};
    history.replaceState({studioCheckout:pending,navigationId:8},'');
    const attempts:string[]=[];
    vi.spyOn(globalThis,'fetch').mockImplementation(async(url,init)=>{
      if (url==='/api/me') return Response.json({id:'host',email:'host@example.test',name:'Host'});
      if (url==='/api/checkout/rates') return Response.json({rates:null});
      if (url==='/api/checkout/simulate') {
        attempts.push(JSON.parse(String(init?.body)).attempt);
        if (scenario==='cleanup blocked') {
          vi.spyOn(history,'replaceState').mockImplementationOnce(()=>{throw new Error('History unavailable');});
        }
        return Response.json({outcome:'success',orderId:'receipt',eventId:'private'});
      }
      return Response.json([]);
    });
    vi.spyOn(window,'scrollTo').mockImplementation(()=>{});
    const h=await RouterTestingHarness.create('/checkout/moonlit-regatta');
    const root=h.routeNativeElement!;
    await vi.waitFor(()=>{h.detectChanges();expect(root.querySelector('[name=accepted]')).toBeTruthy();});
    await h.fixture.whenStable();
    const restored=scenario==='same checkout' || scenario==='cleanup blocked';
    expect(root.querySelector<HTMLInputElement>('[name=lifetime]')!.checked).toBe(restored);
    expect(root.textContent?.includes('Confirmation interrupted')).toBe(restored);
    expect(attempts).toHaveLength(0);
    for (const field of ['accepted','refund']) {
      const input=root.querySelector<HTMLInputElement>('[name='+field+']')!;
      expect(input.checked).toBe(false);
      input.click();
    }
    h.detectChanges();
    root.querySelector<HTMLButtonElement>('app-checkout button')!.click();
    await vi.waitFor(()=>{h.detectChanges();expect(root.textContent).toContain('Private invitation ready');});
    expect(attempts[0]===pending.attempt).toBe(restored);
    if (scenario==='cleanup blocked') expect(history.state.studioCheckout.attempt).toBe(pending.attempt);
    else expect(history.state.studioCheckout).toBeUndefined();
    expect(history.state.navigationId).toBe(8);
  });

  it.each([true,false])('requires fresh acknowledgments and retries a lost response with history available: %s',async available=>{
    const attempts:string[]=[];
    vi.spyOn(globalThis,'fetch').mockImplementation(async(url,init)=>{
      if (url==='/api/me') return Response.json({id:'host',email:'host@example.test',name:'Host'});
      if (url==='/api/checkout/rates') return Response.json({rates:null});
      if (url==='/api/checkout/simulate') {
        attempts.push(JSON.parse(String(init?.body)).attempt);
        if (attempts.length===1) throw Error('Lost response');
        return Response.json({outcome:'success',orderId:'receipt',eventId:'private'});
      }
      return Response.json([]);
    });
    vi.spyOn(window,'scrollTo').mockImplementation(()=>{});
    const h=await RouterTestingHarness.create('/checkout/marigold-veranda');
    const root=h.routeNativeElement!;
    await vi.waitFor(()=>{h.detectChanges();expect(root.querySelector('[name=accepted]')).toBeTruthy();});
    const submit=root.querySelector<HTMLButtonElement>('app-checkout button')!;
    const accept=()=>{
      root.querySelector<HTMLInputElement>('[name=accepted]')!.click();
      root.querySelector<HTMLInputElement>('[name=refund]')!.click();
      h.detectChanges();
    };
    expect(submit.disabled).toBe(true);
    accept();
    expect(submit.disabled).toBe(false);
    const months=root.querySelector<HTMLInputElement>('[name=months]')!;
    months.value='2';
    months.dispatchEvent(new Event('input',{bubbles:true}));
    h.detectChanges();
    await h.fixture.whenStable();
    expect(submit.disabled).toBe(true);
    accept();
    if (!available) vi.spyOn(history,'replaceState').mockImplementation(()=>{throw new Error('History unavailable');});
    submit.click();
    await vi.waitFor(()=>{h.detectChanges();expect(root.textContent).toContain('Lost response');});
    expect(root.textContent?.includes('Keep this page open')).toBe(!available);
    submit.click();
    await vi.waitFor(()=>{h.detectChanges();expect(root.textContent).toContain('Private invitation ready');});
    expect(attempts).toHaveLength(2);
    expect(attempts[1]).toBe(attempts[0]);
    expect(root.querySelector('app-checkout a')?.getAttribute('href')).toContain('edit=private');
  });
});
