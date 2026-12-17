import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { vi } from 'vitest';
import { routes } from './app.routes';
import { library, restoreCard, sample } from './core/invitations';
import { masters, resolveMaster } from './core/template-engine';
import { renderCard } from './shared/experience/files';

it('resolves each catalogue sample to an independent, pinned card', () => {
  expect(new Set(masters.map(m=>m.id+'@'+m.version)).size).toBe(masters.length);
  for (const item of library) {
    const first = sample(item.id);
    const second = sample(item.id);
    expect(first.template).toBe(item.id);
    expect(Object.isFrozen(resolveMaster(first.template,first.templateVersion))).toBe(true);
    expect(restoreCard(structuredClone(first))).toEqual(second);
    first.names = 'Private';
    first.photo = 'not a demo';
    expect(sample(item.id)).toEqual(second);
    const {templateVersion,...legacy}=second;
    expect(templateVersion).toBe(1);
    expect(restoreCard(legacy).templateVersion).toBe(1);
  }
  expect(()=>sample('unknown')).toThrow();
  expect(()=>sample('birthday',2)).toThrow();
});

it('rejects unknown versions before attempting an export', async ()=>{
  await expect(renderCard({...sample(),templateVersion:404})).rejects.toThrow('unavailable');
});

describe('invitation isolation',()=>{
  beforeEach(()=>{
    TestBed.configureTestingModule({providers:[provideRouter(routes,withComponentInputBinding())]});
    vi.stubGlobal('matchMedia',()=>({matches:true,addEventListener:vi.fn(),removeEventListener:vi.fn()}));
  });
  afterEach(()=>{ vi.restoreAllMocks(); vi.unstubAllGlobals(); });

  it('keeps the two hosted products separate from legacy card and video formats',async()=>{
    const harness=await RouterTestingHarness.create('/templates?format=website');
    const root=harness.routeNativeElement!;
    expect(root.querySelectorAll('.websites a')).toHaveLength(2);
    expect(root.querySelector('.films,.card-grid')).toBeNull();
    await harness.navigateByUrl('/templates?format=website&category=birthday');
    expect(root.querySelectorAll('.websites a')).toHaveLength(1);
    expect(root.querySelector('.websites a')?.getAttribute('href')).toBe('/preview/moonlit-regatta');
    await expect(renderCard(sample('marigold-veranda'))).rejects.toThrow('hosted');
  });

  it.each(['marigold-veranda','moonlit-regatta'])('limits editor tools and guest behaviour for %s',async id=>{
    const premium=id==='moonlit-regatta';
    const harness=await RouterTestingHarness.create('/editor/'+id);
    const page=harness.routeNativeElement!;
    expect(page.querySelector('app-hosted')).toBeTruthy();
    expect(page.querySelector('[name=music],[name=theme],[name=scene],app-video-download')).toBeNull();
    for (const selector of ['[name=palette]','[name=audioRights]','[name=question]','app-teaser']) {
      expect(!!page.querySelector(selector)).toBe(premium);
    }
    expect(page.querySelector('input[type=file]')?.hasAttribute('disabled')).toBe(true);
    expect(page.querySelector('app-event-details')?.textContent).toContain('Private preview');
    await harness.navigateByUrl('/preview/'+id);
    const preview=harness.routeNativeElement!;
    expect(preview.querySelector('app-event-details')?.textContent).toContain('Demo only');
    expect(preview.querySelector('.seal')).toBeNull();
    expect(!!preview.querySelector('.boat')).toBe(premium);
  });

  it('offers the same reduced-motion card in demo, editor and guest mode with separate RSVP behaviour',async()=>{
    const api=vi.spyOn(globalThis,'fetch').mockImplementation(async (url,options)=>{
      if (url==='/api/me') return Response.json(null);
      if (url==='/api/guest/wedding') return Response.json(options?.method==='POST'?{}:sample());
      throw Error('Unexpected request');
    });
    const harness=await RouterTestingHarness.create();
    for (const [url,label] of [['/preview/royal-wedding?version=1','Demo only'],['/editor/royal-wedding','Private preview'],['/i/wedding','Send RSVP']]) {
      await harness.navigateByUrl(url);
      await vi.waitFor(()=>{
        harness.detectChanges();
        expect(harness.routeNativeElement!.querySelector('app-event-details')?.textContent).toContain(label);
      });
      const root=harness.routeNativeElement!;
      expect(root.querySelector('app-card-face h2')?.textContent).toBe(sample().names);
      expect(root.querySelector('app-opening')).toBeNull();
      const form=root.querySelector('app-event-details form')!;
      const input=form.querySelector('input')!;
      expect(input.value).toBe('');
      input.value='Sample guest';
      input.dispatchEvent(new Event('input'));
      form.dispatchEvent(new Event('submit',{cancelable:true}));
      await vi.waitFor(()=>{
        harness.detectChanges();
        expect(root.querySelector('app-event-details [role=status]')?.textContent)
          .toContain(url.startsWith('/i/')?'sent to the host':'No reply was sent');
      });
      expect(api.mock.calls.filter(([,options])=>options?.method==='POST')).toHaveLength(url.startsWith('/i/')?1:0);
    }
  });

  it('discards stale guest loads and resets RSVP data on link changes',async()=>{
    let resolve!: (response:Response)=>void;
    const slow = new Promise<Response>(done=>resolve=done);
    vi.spyOn(globalThis,'fetch').mockImplementation(async url=>
      url==='/api/guest/slow' ? slow : Response.json({...sample(),names:String(url)}));
    const harness=await RouterTestingHarness.create('/i/slow');
    await harness.navigateByUrl('/i/current');
    resolve(Response.json({...sample(),names:'Stale guest'}));
    await harness.fixture.whenStable();
    harness.detectChanges();
    const root=harness.routeNativeElement!;
    await vi.waitFor(()=>{
      harness.detectChanges();
      expect(root.querySelector('app-card-face h2')?.textContent).toBe('/api/guest/current');
    });
    const name=root.querySelector<HTMLInputElement>('app-event-details input')!;
    name.value='Private guest';
    name.dispatchEvent(new Event('input'));
    await harness.navigateByUrl('/i/last');
    await harness.fixture.whenStable();
    harness.detectChanges();
    await vi.waitFor(()=>{
      harness.detectChanges();
      expect(root.querySelector('app-card-face h2')?.textContent).toBe('/api/guest/last');
    });
    expect(root.querySelector<HTMLInputElement>('app-event-details input')?.value).toBe('');
  });

  it('never substitutes the default design on an unavailable version',async()=>{
    const harness=await RouterTestingHarness.create('/preview/birthday?version=999');
    for (const path of ['/preview/birthday?version=999','/editor/birthday?version=999']) {
      await harness.navigateByUrl(path);
      const page=harness.routeNativeElement!;
      expect(page.textContent).toContain('unavailable');
      expect(page.querySelector('app-card-face,app-opening,video')).toBeNull();
    }
  });
});
