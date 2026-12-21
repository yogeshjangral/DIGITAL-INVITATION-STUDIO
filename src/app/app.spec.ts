import { restoreCard, sample } from './core/invitations';
import { vi } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from './app.routes';
import { LoadingSpinnerComponent } from './shared/ui/loading-spinner';

describe('Studio routing', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter(routes, withComponentInputBinding())],
    });
  });

  it.each([
    ['/', 'public', 'An invitation'],
    ['/templates', 'public', 'Explore Templates'],
    ['/templates/rose', 'public', 'Template Details'],
    ['/preview/rose', 'public', 'Invitation Preview'],
    ['/login', 'public', 'Login'],
    ['/register', 'public', 'Register'],
    ['/recover', 'public', 'Reset password'],
    ['/dashboard', 'customer', 'Customer Dashboard'],
    ['/editor/rose', 'customer', 'Invitation Editor'],
    ['/privacy', 'public', 'Privacy Policy'],
    ['/terms', 'public', 'Terms and Conditions'],
    ['/admin', 'admin', 'Admin Dashboard'],
    ['/unknown/path', 'public', 'Page not found'],
  ])('renders %s in the %s layout', async (url, layout, heading) => {
    const harness = await RouterTestingHarness.create(url);
    const element = harness.routeNativeElement!;
    expect(element.localName).toBe(`app-${layout}-layout`);
    expect(element.querySelector('main h1')?.textContent).toContain(heading);
    expect(!!element.querySelector('footer')).toBe(layout === 'public');
  });

  it('shows the matching artwork and editor link for a featured invitation', async () => {
    const harness = await RouterTestingHarness.create('/preview/luxury-floral');
    const preview = harness.routeNativeElement!.querySelector('main')!;
    expect(preview.querySelector('img')?.getAttribute('src')).toContain('luxury-floral.webp');
    expect(preview.querySelector('a')?.getAttribute('href')).toBe('/editor/luxury-floral');
  });

  it('filters the gallery by format and occasion and links each video to its own sample', async () => {
    const harness = await RouterTestingHarness.create('/templates?format=video');
    const gallery = harness.routeNativeElement!;
    expect(gallery.querySelectorAll('.films article')).toHaveLength(5);
    const intros = gallery.querySelectorAll<HTMLVideoElement>('.films .poster video');
    expect(intros).toHaveLength(5);
    for (const clip of intros) {
      expect(clip.loop && clip.playsInline && clip.defaultMuted).toBe(true);
      expect(clip.preload).toBe('none');
      expect(clip.getAttribute('src')).toBe('assets/videos/'+clip.closest('a')!.pathname.split('/').pop()+'-intro.mp4');
    }
    expect(gallery.querySelector('.card-grid')).toBeNull();
    await harness.navigateByUrl('/templates?format=video&category=birthday');
    expect(gallery.querySelectorAll('.films article')).toHaveLength(1);
    expect(gallery.querySelector('.poster')?.getAttribute('href')).toBe('/preview/birthday');
    expect(gallery.querySelector('.films [download]')?.getAttribute('href')).toBe('assets/videos/birthday.mp4');
    await harness.navigateByUrl('/templates?format=card');
    expect(gallery.querySelector('.films')).toBeNull();
    expect(gallery.querySelector('.card-grid')).toBeTruthy();
  });

  it.each([['midnight-vows','Midnight Vows','dance'],['birthday','Candlelight','cake'],['petals-on-pichola','Petals on Pichola','swans'],['eight-stars-at-dusk','Eight Stars at Dusk','jali'],['lemon-tide','Lemon Tide','coast']])(
    'links the %s film to its editor and offers video export in both views', async (id, name, scene) => {
    vi.stubGlobal('VideoEncoder', class {});
    try {
      const harness = await RouterTestingHarness.create('/preview/'+id);
      const preview = harness.routeNativeElement!.querySelector('main')!;
      expect(preview.querySelector('h1')?.textContent).toContain(name);
      expect(preview.querySelector('a')?.getAttribute('href')).toBe('/editor/'+id);
      const film = preview.querySelector('video')!;
      expect(film.getAttribute('src')).toBe('assets/videos/'+id+'.mp4');
      expect(film.controls).toBe(true);
      expect(preview.querySelector('.sound')?.textContent).toContain('Sound on');
      expect(film.autoplay).toBe(true);
      expect(preview.querySelector('[download]')?.getAttribute('href')).toBe(film.getAttribute('src'));
      await harness.navigateByUrl('/editor/'+id);
      await harness.fixture.whenStable();
      const editor = harness.routeNativeElement!.querySelector('app-editor')!;
      expect(editor.querySelector<HTMLSelectElement>('[name=design]')?.value).toBe(id);
      expect(editor.querySelector<HTMLSelectElement>('[name=scene]')?.value).toBe(scene);
      expect(editor.querySelector('app-opening')).toBeTruthy();
      const music = editor.querySelector<HTMLInputElement>('[name=music]')!;
      expect(music.checked).toBe(true);
      expect(editor.querySelector('app-video-download')?.textContent).toContain('Music included');
      music.click();
      harness.detectChanges();
      expect(editor.querySelector('app-video-download')?.textContent).toContain('Silent');
      expect(editor.querySelector('app-video-download button')?.textContent).toContain('Download video');
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('keeps sample names separate across occasions and languages', async () => {
    const harness = await RouterTestingHarness.create('/');
    const page = harness.routeNativeElement!;
    const sample = page.querySelector('app-sample')!;
    const input = sample.querySelector('input')!;
    const buttons = sample.querySelectorAll('button');
    const name = () => sample.querySelector('strong')!.textContent;
    expect(name()).toBe('Asha and Dev');
    input.value = 'Ali and Sam';
    input.dispatchEvent(new Event('input'));
    harness.detectChanges();
    expect(name()).toBe('Ali and Sam');
    buttons[1].click();
    harness.detectChanges();
    expect(name()).toBe('Mira');
    expect(sample.querySelector('a')!.getAttribute('href')).toBe('/templates?category=birthday');
    buttons[3].click();
    harness.detectChanges();
    expect(name()).toBe('मीरा');
    buttons[0].click();
    buttons[2].click();
    harness.detectChanges();
    expect(input.value).toBe('Ali and Sam');
    buttons[4].click();
    harness.detectChanges();
    expect(name()).toBe('Asha and Dev');
    for (const link of page.querySelectorAll<HTMLAnchorElement>('header a[href*="#"]')) {
      expect(page.querySelector(link.hash)).toBeTruthy();
    }
    buttons[1].click();
    buttons[3].click();
    harness.detectChanges();
    input.value = 'Private example';
    input.dispatchEvent(new Event('input'));
    await harness.navigateByUrl('/templates?category=birthday');
    await harness.navigateByUrl('/');
    const returned = harness.routeNativeElement!.querySelector('app-sample')!;
    expect(returned.querySelector('strong')!.textContent).toBe('मीरा');
    expect(returned.querySelector('input')!.value).toBe('');
  });

  it('keeps the featured illustration, preview and editor together when browsing', async () => {
    const harness = await RouterTestingHarness.create('/');
    const hero = harness.routeNativeElement!.querySelector('app-hero-section')!;
    for(const slug of ['petals-on-pichola','lemon-tide','eight-stars-at-dusk','petals-on-pichola']) {
      expect(hero.querySelector('.front')?.getAttribute('href')).toBe('/preview/'+slug);
      expect(hero.querySelector('.actions a')?.getAttribute('href')).toBe('/editor/'+slug);
      expect(hero.querySelector('.front img')?.getAttribute('src')).toBe('assets/videos/'+slug+'.webp');
      hero.querySelector<HTMLButtonElement>('[aria-label="Next illustration"]')!.click();
      harness.detectChanges();
    }
  });

  it.each([['swan-serenade','petals-on-pichola'],['moonlit-jali','eight-stars-at-dusk'],['ruby-hour','petals-on-pichola'],['pastel-riviera','lemon-tide'],['niqah','eight-stars-at-dusk']])(
    'resolves the legacy %s link to the replacement sample',async (oldId,id)=>{
      const harness=await RouterTestingHarness.create('/preview/'+oldId);
      expect(harness.routeNativeElement!.querySelector('video')?.getAttribute('src')).toBe('assets/videos/'+id+'.mp4');
    }
  );

  it('offers software and matching source downloads alongside all font notices', async () => {
    const harness = await RouterTestingHarness.create('/terms');
    const links = Array.from(harness.routeNativeElement!.querySelectorAll('main a[href]'), a=>a.getAttribute('href'));
    expect(links).toContain('assets/notices/software.txt');
    expect(links).toContain('assets/notices/mediabunny-source.tar.gz');
    expect(links.filter(link=>link?.startsWith('assets/licenses/'))).toHaveLength(4);
  });

  it('shows permission warnings only to administrators and filters blocked media',async ()=>{
    const api=vi.spyOn(globalThis,'fetch').mockImplementation(async url=>{
      if(url==='/api/me') return Response.json({name:'Reviewer',admin:1});
      if(url==='/api/admin/rights') return Response.json({
        checkedAt:'2026-12-01T12:00:00Z',ready:false,dependencies:5,issues:[],reviews:[],
        alerts:[{key:'assets/music',days:7,expires:'2026-12-08'}],
        assets:[{file:'track.mp3',group:'music',status:'blocked',reason:'Expired'},
          {file:'flower.svg',group:'icons',status:'unverified',reason:'Missing'}]
      });
      return Response.json([]);
    });
    try {
      const harness=await RouterTestingHarness.create('/dashboard');
      expect(harness.routeNativeElement!.querySelector('app-rights-panel')).toBeNull();
      await harness.navigateByUrl('/admin');
      await vi.waitFor(()=>{
        harness.detectChanges();
        expect(harness.routeNativeElement!.textContent).toContain('7 days left');
      });
      const panel=harness.routeNativeElement!.querySelector('app-rights-panel')!;
      expect(panel.textContent).toContain('Commercial release blocked');
      panel.querySelector<HTMLButtonElement>('button[data-state=blocked]')!.click();
      harness.detectChanges();
      expect(panel.textContent).toContain('track.mp3');
      expect(panel.textContent).not.toContain('flower.svg');
    } finally {api.mockRestore();}
  });

  it('autosaves privately, keeps edits on conflict and reloads only with permission',async()=>{
    const row={id:'draft',updated:10,card:sample(),published:1,replies:[]};
    const writes: Array<{updated:number,card:typeof row.card}>= [];
    const api=vi.spyOn(globalThis,'fetch').mockImplementation(async (url,init)=>{
      if (url==='/api/me') return Response.json({name:'Host',email:'host@example.test',admin:0});
      if (url==='/api/events/draft') {
        writes.push(JSON.parse(String(init?.body)));
        return writes.length===1 ? Response.json({updated:11}) : Response.json({error:'Changed'},{status:409});
      }
      return Response.json([row]);
    });
    const confirm=vi.spyOn(window,'confirm').mockReturnValue(false);
    try {
      const h=await RouterTestingHarness.create('/editor/royal-wedding?edit=draft');
      await h.fixture.whenStable();
      h.detectChanges();
      const el=h.routeNativeElement!;
      await vi.waitFor(()=>{h.detectChanges();expect(el.querySelector('[name=rights]')).toBeTruthy();});
      const names=el.querySelector<HTMLInputElement>('[name=names]')!;
      const type=(value:string)=>{
        names.value=value;
        names.dispatchEvent(new Event('input',{bubbles:true}));
        h.detectChanges();
      };
      type('Early');
      type('Final');
      await vi.waitFor(()=>expect(writes.length).toBe(1),{timeout:2000});
      expect(writes[0]).toMatchObject({updated:10,card:{names:'Final'}});
      expect(writes[0]).not.toHaveProperty('published');
      type('Keep me');
      await vi.waitFor(()=>{h.detectChanges();expect(el.textContent).toContain('Keep a private copy');},{timeout:2000});
      expect(writes[1].updated).toBe(11);
      row.card.names='Other tab';
      const reload=Array.from(el.querySelectorAll('button')).find(b=>b.textContent.includes('Reload latest'))!;
      reload.click();
      expect(names.value).toBe('Keep me');
      confirm.mockReturnValue(true);
      reload.click();
      await vi.waitFor(()=>{h.detectChanges();expect(names.value).toBe('Other tab');});
    } finally {confirm.mockRestore();api.mockRestore();}
  });

  it.each(['offline','committed','other tab','published'])('recovers an interrupted private write: %s',async scenario=>{
    const row={id:'draft',updated:10,card:sample(),published:0,replies:[]};
    const writes:Array<{updated:number,card:typeof row.card}>=[];
    const api=vi.spyOn(globalThis,'fetch').mockImplementation(async (url,init)=>{
      if (url==='/api/me') return Response.json({name:'Host',email:'host@example.test',admin:0});
      if (url!=='/api/events/draft') return Response.json([row]);
      const body=JSON.parse(String(init?.body));
      writes.push(body);
      if (writes.length>1) return Response.json({updated:12});
      if (scenario!=='offline') {
        row.updated=11;
        row.card=body.card;
        if (scenario==='other tab') row.card={...row.card,names:'Different edit'};
        if (scenario==='published') row.published=1;
      }
      throw new TypeError('Connection lost');
    });
    try {
      const h=await RouterTestingHarness.create('/editor/royal-wedding?edit=draft');
      const el=h.routeNativeElement!;
      const waitForText=(value:string)=>vi.waitFor(()=>{
        h.detectChanges();
        expect(el.textContent).toContain(value);
      },{timeout:3000});
      await waitForText('Private autosave on');
      const names=el.querySelector<HTMLInputElement>('[name=names]')!;
      const type=(value:string)=>{
        names.value=value;
        names.dispatchEvent(new Event('input',{bubbles:true}));
        h.detectChanges();
      };
      type('First edit');
      await waitForText('Retry private save');
      type('Latest edit');
      if (scenario==='other tab' || scenario==='published') {
        await waitForText('Keep a private copy');
        expect(writes.length).toBe(1);
      } else {
        await waitForText('Saved privately at');
        expect(writes.length).toBe(2);
        expect(writes[1]).toMatchObject({updated:scenario==='offline'?10:11,card:{names:'Latest edit'}});
      }
      expect(names.value).toBe('Latest edit');
    } finally {api.mockRestore();}
  });

  it('restores removed gallery media before saving and clears publication consent',async()=>{
    const card=sample('marigold-veranda');
    card.site!.galleryRights=true;
    card.site!.gallery=['data:image/jpeg;base64,/9j/AA=='];
    const api=vi.spyOn(globalThis,'fetch').mockImplementation(async url=>Response.json(url==='/api/me'?
      {name:'Host',email:'host@example.test',admin:0}:[{id:'site',updated:20,card,published:1,replies:[]}]));
    try {
      const h=await RouterTestingHarness.create('/editor/marigold-veranda?edit=site');
      await h.fixture.whenStable();
      h.detectChanges();
      const el=h.routeNativeElement!;
      await vi.waitFor(()=>{h.detectChanges();expect(el.querySelector('[name=rights]')).toBeTruthy();});
      const click=(label:string)=>{
        Array.from(el.querySelectorAll('button')).find(b=>b.textContent.includes(label))!.click();
        h.detectChanges();
      };
      const consent=el.querySelector<HTMLInputElement>('[name=rights]')!;
      consent.click();
      h.detectChanges();
      click('Remove photo 1');
      await h.fixture.whenStable();
      expect(consent.checked).toBe(false);
      expect(el.textContent).toContain('0 of 3');
      click('Undo removal');
      expect(el.textContent).toContain('1 of 3');
    } finally {api.mockRestore();}
  });

  it('requires fresh consent for publication and after changing a live invitation', async ()=>{
    const row={id:'edit-test',card:sample(),published:0,replies:[]};
    const api=vi.spyOn(globalThis,'fetch').mockImplementation(async (url)=>{
      if (url==='/api/me') return Response.json({name:'Host',email:'host@example.test',admin:0});
      return Response.json(url==='/api/events'?[row]:[]);
    });
    try {
      const harness=await RouterTestingHarness.create('/dashboard');
      await harness.fixture.whenStable();
      harness.detectChanges();
      const dashboard=harness.routeNativeElement!;
      await vi.waitFor(()=>{
        harness.detectChanges();
        expect(dashboard.textContent).toContain('Publish guest link');
      });
      const publish=Array.from(dashboard.querySelectorAll('button')).find(button=>button.textContent.includes('Publish guest link'))!;
      expect(publish.disabled).toBe(true);
      dashboard.querySelector<HTMLInputElement>('input[type=checkbox]')!.click();
      harness.detectChanges();
      expect(publish.disabled).toBe(false);

      row.published=1;
      await harness.navigateByUrl('/editor/royal-wedding?edit=edit-test');
      await harness.fixture.whenStable();
      harness.detectChanges();
      const editor=harness.routeNativeElement!;
      await vi.waitFor(()=>{
        harness.detectChanges();
        expect(editor.textContent).toContain('Update live invitation');
      });
      const save=Array.from(editor.querySelectorAll('button')).find(button=>button.textContent.includes('Update live invitation'))!;
      const rights=editor.querySelector<HTMLInputElement>('[name=rights]')!;
      expect(save.disabled).toBe(true);
      rights.click();
      harness.detectChanges();
      expect(save.disabled).toBe(false);
      const names=editor.querySelector<HTMLInputElement>('[name=names]')!;
      names.value='Updated invitation';
      names.dispatchEvent(new Event('input',{bubbles:true}));
      harness.detectChanges();
      await harness.fixture.whenStable();
      expect(save.disabled).toBe(true);
      expect(rights.checked).toBe(false);
      rights.click();
      harness.detectChanges();
      save.click();
      await harness.fixture.whenStable();
      const update=api.mock.calls.find(([url,init])=>url==='/api/events' && init?.method==='POST');
      expect(JSON.parse(String(update?.[1]?.body))).toMatchObject({
        id:'edit-test',published:true,rightsConfirmed:true,card:{names:'Updated invitation'}
      });
    } finally { api.mockRestore(); }
  });

  it('routes copyright reports to the studio and returns the case reference',async ()=>{
    const harness=await RouterTestingHarness.create('/terms');
    expect(harness.routeNativeElement!.querySelector('#copyright + p a')?.getAttribute('href')).toBe('/contact?complaint=yes');
    await harness.navigateByUrl('/contact?complaint=yes');
    const form=harness.routeNativeElement!.querySelector('main form')!;
    const post=vi.spyOn(globalThis,'fetch').mockResolvedValue(Response.json({id:'case-123'}));
    try {
      for(const [field,value] of [['email','reporter@example.test'],['note','Original and disputed works']]) {
        const input=form.querySelector<HTMLInputElement>('[name='+field+']')!;
        input.value=value;
        input.dispatchEvent(new Event('input'));
      }
      form.querySelector('button')!.click();
      await harness.fixture.whenStable();
      harness.detectChanges();
      expect(JSON.parse(String(post.mock.calls[0][1]?.body)).subject).toBe('Copyright complaint');
      expect(harness.routeNativeElement!.textContent).toContain('case-123');
    } finally { post.mockRestore(); }
  });

  it('opens one FAQ answer at a time and allows collapsing it', async () => {
    const harness = await RouterTestingHarness.create('/');
    const buttons = harness.routeNativeElement!.querySelectorAll<HTMLButtonElement>('app-faq-section button');
    expect(buttons).toHaveLength(7);
    buttons[0].click();
    harness.detectChanges();
    expect(buttons[0].getAttribute('aria-expanded')).toBe('true');
    buttons[1].click();
    harness.detectChanges();
    expect(buttons[0].getAttribute('aria-expanded')).toBe('false');
    expect(buttons[1].getAttribute('aria-expanded')).toBe('true');
    buttons[1].click();
    harness.detectChanges();
    expect(buttons[1].getAttribute('aria-expanded')).toBe('false');
  });

  it('validates email before adding an address to the studio list', async () => {
    const harness = await RouterTestingHarness.create('/');
    const form = harness.routeNativeElement!.querySelector('app-newsletter-section form')!;
    const input = form.querySelector('input')!;
    const button = form.querySelector('button')!;
    input.value = 'incomplete';
    button.click();
    harness.detectChanges();
    expect(input.getAttribute('aria-invalid')).toBe('true');
    const post = vi.spyOn(globalThis,'fetch').mockResolvedValue(Response.json({}));
    input.value = 'guest@example.com';
    button.click();
    harness.detectChanges();
    expect(input.getAttribute('aria-invalid')).toBe('false');
    expect(post).toHaveBeenCalledWith('/api/subscribe', expect.objectContaining({method:'POST'}));
    post.mockRestore();
  });

  it('keeps the Templates link active on a template detail page', async () => {
    const harness = await RouterTestingHarness.create('/templates/rose?color=gold');
    const active = harness.routeNativeElement!.querySelectorAll('header [aria-current="page"]');
    expect(active).toHaveLength(1);
    expect(active[0].textContent).toContain('Explore Templates');
  });

  it('closes the menu on Escape and returns focus to its trigger', async () => {
    const harness = await RouterTestingHarness.create('/');
    const header = harness.routeNativeElement!.querySelector('header')!;
    const toggle = header.querySelector('button')!;
    toggle.click();
    harness.detectChanges();
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    header.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    harness.detectChanges();
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(toggle);
  });
});

it('gives the loading indicator a configurable accessible name', () => {
  const fixture = TestBed.createComponent(LoadingSpinnerComponent);
  fixture.componentRef.setInput('label', 'Loading invitations');
  fixture.detectChanges();
  const spinner: HTMLElement = fixture.nativeElement.querySelector('[role="progressbar"]');
  expect(spinner.getAttribute('aria-label')).toBe('Loading invitations');
});

it('updates old default paper and scenes without losing personal details or custom paper', () => {
  const card = {...sample('petals-on-pichola'),template:'ruby-hour',theme:'garden',scene:'dance',names:'Anu & Suraj'} as const;
  expect(restoreCard(card)).toMatchObject({template:'petals-on-pichola',theme:'swans',scene:'swans',names:'Anu & Suraj'});
  expect(restoreCard({...card,theme:'linen'}).theme).toBe('linen');
  expect(restoreCard({...card,scene:'cake'}).scene).toBe('cake');
});
