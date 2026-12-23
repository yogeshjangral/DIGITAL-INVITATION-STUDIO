import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { vi } from 'vitest';
import { routes } from './app.routes';
import { library, restoreCard, sample, websites } from './core/invitations';
import { collections, masters, resolveMaster } from './core/template-engine';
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
    vi.stubGlobal('matchMedia',(query:string)=>({matches:query.includes('prefers-reduced-motion'),addEventListener:vi.fn(),removeEventListener:vi.fn()}));
  });
  afterEach(()=>{ vi.restoreAllMocks(); vi.unstubAllGlobals(); });

  it('returns focus to the newly rendered seal and then to the opened details',async()=>{
    const h=await RouterTestingHarness.create('/preview/amber-stepwell');
    const root=h.routeNativeElement!;
    const replay=root.querySelector<HTMLButtonElement>('.paper .tools button')!;
    replay.focus();
    replay.click();
    h.detectChanges();
    await h.fixture.whenStable();
    const seal=root.querySelector<HTMLButtonElement>('.seal')!;
    expect(document.activeElement).toBe(seal);
    const scroll=HTMLElement.prototype.scrollIntoView;
    try {
      HTMLElement.prototype.scrollIntoView=vi.fn();
      seal.click();
      h.detectChanges();
      await h.fixture.whenStable();
      expect(document.activeElement).toBe(root.querySelector('.paper'));
    } finally { HTMLElement.prototype.scrollIntoView=scroll; }
  });

  it.each(collections)('renders the pinned $id artwork in demo and checkout',async design=>{
    const h=await RouterTestingHarness.create('/preview/'+design.id);
    const root=h.routeNativeElement!;
    expect(root.querySelector('app-hosted .kicker')?.textContent).toBe(design.kicker);
    expect(root.querySelector('app-venue canvas')?.getAttribute('aria-label')).toBe(design.alt);
    expect(!!root.querySelector('.pendant')).toBe(design.tier==='Premium');
    expect(root.querySelector('.boat')).toBeNull();
    expect(sample(design.id).occasion).toBe(design.occasion);
    await h.navigateByUrl('/checkout/'+design.id);
    expect(h.routeNativeElement!.querySelector('app-venue canvas')?.getAttribute('aria-label')).toBe(design.alt);
    await expect(renderCard(sample(design.id))).rejects.toThrow('hosted');
  });

  it('keeps the hosted products separate from legacy card and video formats',async()=>{
    const harness=await RouterTestingHarness.create('/templates?format=website');
    const root=harness.routeNativeElement!;
    expect(root.querySelectorAll('.websites a[href^="/preview/"]')).toHaveLength(websites.length);
    expect(root.querySelectorAll('.websites a[href^="/checkout/"]')).toHaveLength(websites.length);
    expect(root.querySelector('.films,.card-grid')).toBeNull();
    await harness.navigateByUrl('/templates?format=website&category=birthday');
    expect(root.querySelectorAll('.websites a[href^="/preview/"]')).toHaveLength(2);
    expect(root.querySelectorAll('.websites a[href^="/checkout/"]')).toHaveLength(2);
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
    for (const [url,label] of [['/preview/marigold-veranda?version=1','Demo only'],['/editor/marigold-veranda','Private preview'],['/i/wedding','Send RSVP']]) {
      await harness.navigateByUrl(url);
      await vi.waitFor(()=>{
        harness.detectChanges();
        expect(harness.routeNativeElement!.querySelector('app-event-details')?.textContent).toContain(label);
      });
      const root=harness.routeNativeElement!;
      expect(root.querySelector('app-hosted h1,app-card-face h2')?.textContent).toContain(url.startsWith('/i/')?sample().names:sample('marigold-veranda').names);
      expect(root.querySelector('app-opening')).toBeNull();
      const form=root.querySelector('app-event-details form')!;
      const input=form.querySelector('input')!;
      expect(input.value).toBe('');
      input.value='Sample guest';
      input.focus();
      input.dispatchEvent(new Event('input'));
      form.dispatchEvent(new Event('submit',{cancelable:true}));
      await vi.waitFor(()=>{
        harness.detectChanges();
        expect(root.querySelector('app-event-details [role=status]')?.textContent)
          .toContain(url.startsWith('/i/')?'sent to the host':'No reply was sent');
        expect(document.activeElement).toBe(root.querySelector('app-event-details [role=status]'));
      });
      expect(api.mock.calls.filter(([,options])=>options?.method==='POST')).toHaveLength(url.startsWith('/i/')?1:0);
    }
  });

  it('keeps event details visible when switching websites with reduced motion',async()=>{
    const h=await RouterTestingHarness.create('/editor/marigold-veranda');
    const root=h.routeNativeElement!;
    const change=async (name:string,value:string)=>{
      const select=root.querySelector<HTMLSelectElement>('select[name='+name+']')!;
      select.value=value;
      select.dispatchEvent(new Event('change',{bubbles:true}));
      h.detectChanges();
      await h.fixture.whenStable();
      expect(root.querySelector('app-opening')).toBeNull();
      expect(root.querySelector('app-event-details')).toBeTruthy();
    };
    for (const design of websites) {
      await change('design',design.id);
      expect(root.querySelector('app-hosted')?.textContent).toContain(sample(design.id).names);
    }
  });

  it.each(library)('shows the personalized guest details and configured RSVP for $id',async({id})=>{
    const card={...sample(id),names:'Guest test '+id};
    vi.spyOn(globalThis,'fetch').mockImplementation(async url=>
      Response.json(url==='/api/guest/'+id?card:null));
    const h=await RouterTestingHarness.create('/i/'+id);
    const root=h.routeNativeElement!;
    await vi.waitFor(()=>{
      h.detectChanges();
      expect(root.querySelector('app-hosted h1,app-card-face h2')?.textContent).toBe(card.names);
    });
    expect(root.querySelector('app-opening,.seal')).toBeNull();
    expect(!!root.querySelector('app-event-details form')).toBe(card.rsvp);
    expect(root.textContent).not.toContain('Private preview');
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
    const harness=await RouterTestingHarness.create('/preview/marigold-veranda?version=999');
    for (const path of ['/preview/marigold-veranda?version=999','/editor/marigold-veranda?version=999']) {
      await harness.navigateByUrl(path);
      const page=harness.routeNativeElement!;
      expect(page.textContent).toContain('unavailable');
      expect(page.querySelector('app-card-face,app-opening,video')).toBeNull();
    }
  });
});
