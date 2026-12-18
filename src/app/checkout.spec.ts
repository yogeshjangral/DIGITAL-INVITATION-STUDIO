import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { vi } from 'vitest';
import { routes } from './app.routes';

describe('Simulated checkout',()=>{
  beforeEach(()=>{
    TestBed.configureTestingModule({providers:[provideRouter(routes,withComponentInputBinding())]});
  });
  afterEach(()=>vi.restoreAllMocks());

  it('limits checkout to current hosted designs and carries extras through login',async()=>{
    vi.spyOn(globalThis,'fetch').mockImplementation(async()=>Response.json(null));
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
    expect(h.routeNativeElement!.textContent).toContain('To be confirmed');
  });

  it('requires new acknowledgments after changes and retries a lost response with the same reference',async()=>{
    const attempts:string[]=[];
    vi.spyOn(globalThis,'fetch').mockImplementation(async(url,init)=>{
      if (url==='/api/me') return Response.json({id:'host',email:'host@example.test',name:'Host'});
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
    submit.click();
    await vi.waitFor(()=>{h.detectChanges();expect(root.textContent).toContain('Lost response');});
    submit.click();
    await vi.waitFor(()=>{h.detectChanges();expect(root.textContent).toContain('Private invitation ready');});
    expect(attempts).toHaveLength(2);
    expect(attempts[1]).toBe(attempts[0]);
    expect(root.querySelector('app-checkout a')?.getAttribute('href')).toContain('edit=private');
  });
});
