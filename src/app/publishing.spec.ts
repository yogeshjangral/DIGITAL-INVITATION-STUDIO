import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { vi } from 'vitest';
import { routes } from './app.routes';
import { sample, termsVersion } from './core/invitations';
import { instant } from './features/dashboard/publishing';

describe('Publishing',()=>{
  beforeEach(()=>TestBed.configureTestingModule({
    providers:[provideRouter(routes,withComponentInputBinding())],
  }));
  afterEach(()=>vi.restoreAllMocks());

  it('resolves UTC and device wall times without normalizing invalid dates',()=>{
    expect(instant('2031-07-01T09:15','UTC')).toBe(Date.UTC(2031,6,1,9,15));
    const zone=Intl.DateTimeFormat().resolvedOptions().timeZone;
    expect(instant('2031-07-01T09:15',zone)).toBe(+new Date(2031,6,1,9,15));
    expect(instant('2031-02-31T09:15','UTC')).toBeNaN();
    expect(instant('',zone)).toBeNaN();
  });

  it('resets consent on time changes and schedules the server draft by revision',async()=>{
    const row={updated:9,published:false,draft:sample(),history:[],schedule:null};
    const writes:unknown[]=[];
    vi.spyOn(globalThis,'fetch').mockImplementation(async(url,init)=>{
      if (url!=='/api/publication') return Response.json(null);
      const data=JSON.parse(String(init?.body));
      if (data.action==='review') return Response.json(row);
      writes.push(data);
      return Response.json({updated:10});
    });
    const h=await RouterTestingHarness.create('/publish/test-event');
    const root=h.routeNativeElement!;
    await vi.waitFor(()=>{h.detectChanges();expect(root.querySelector('[name=rights]')).toBeTruthy();});
    const consent=root.querySelector<HTMLInputElement>('[name=rights]')!;
    consent.click();
    h.detectChanges();
    const date=root.querySelector<HTMLInputElement>('[name=due]')!;
    date.value='2032-04-01T17:00';
    date.dispatchEvent(new Event('input',{bubbles:true}));
    h.detectChanges();
    await h.fixture.whenStable();
    const submit=root.querySelector<HTMLButtonElement>('.actions button')!;
    expect(submit.textContent).toContain('Schedule draft');
    expect(submit.disabled).toBe(true);
    expect(consent.checked).toBe(false);
    consent.click();
    h.detectChanges();
    submit.click();
    expect(writes).toEqual([{id:'test-event',action:'schedule',updated:9,terms:termsVersion,
      rightsConfirmed:true,due:+new Date(2032,3,1,17),zone:Intl.DateTimeFormat().resolvedOptions().timeZone}]);
  });
});
