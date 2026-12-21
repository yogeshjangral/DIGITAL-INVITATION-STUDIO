import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from './app.routes';
import { catalogue, Market, matches } from './features/templates/market';

describe('Marketplace',()=>{
  beforeEach(()=>{TestBed.configureTestingModule({providers:[provideRouter(routes,withComponentInputBinding())]});});

  it('supports misspellings and preserves occasion synonyms',()=>{
    const find=(q:string)=>catalogue.filter(d=>matches(d,q)).map(d=>d.id);
    expect(find('weddng standarD')).toEqual(['marigold-veranda']);
    expect(find('moonlyt regtata')).toEqual(['moonlit-regatta']);
    expect(find('nikah')).toEqual(['eight-stars-at-dusk']);
    expect(find('sending wishes')).toEqual(['greeting']);
    expect(find('missingxyz')).toEqual([]);
  });

  it('combines filters and clears empty results',async()=>{
    const harness=await RouterTestingHarness.create('/templates?package=Premium&feature=Hindi&look=Lakeside&color=Blue');
    const root=harness.routeNativeElement!;
    expect(root.querySelectorAll('.websites article')).toHaveLength(1);
    expect(root.querySelector('.websites h3')?.textContent).toContain('Moonlit Regatta');
    await harness.navigateByUrl('/templates?package=Standard&feature=Hindi');
    expect(root.textContent).toContain('No matching designs');
    await harness.navigateByUrl('/templates');
    expect(root.querySelectorAll('.collection article')).toHaveLength(23);
  });

  it('drops incompatible filters across formats and ignores stale website filters on direct links',async()=>{
    const harness=await RouterTestingHarness.create('/templates?format=website&package=Premium&feature=Hindi&color=Gold');
    const root=harness.routeNativeElement!;
    const link=(label:string)=>Array.from(root.querySelectorAll<HTMLAnchorElement>('.formats a'))
      .find(a=>a.textContent.trim()===label)!.getAttribute('href')!;
    const videos=link('Videos');
    expect(videos).toContain('color=Gold');
    expect(videos).not.toMatch(/package=|feature=/);
    await harness.navigateByUrl(videos);
    expect(root.querySelectorAll('.collection article').length).toBeGreaterThan(0);
    expect(root.querySelector('.choices')!.textContent).not.toMatch(/Package|Website feature/);
    await harness.navigateByUrl('/templates?format=card&package=Premium&feature=Hindi');
    expect(root.querySelectorAll('.collection article')).toHaveLength(catalogue.filter(d=>d.format==='card').length);
    expect(link('Websites')).not.toMatch(/package=|feature=/);
  });

  it('limits comparison and retains a shortlist across demo navigation',async()=>{
    const harness=await RouterTestingHarness.create('/templates?format=website');
    const market=TestBed.inject(Market);
    for(const d of catalogue.slice(0,4)) market.compare(d);
    expect(market.comparison()).toHaveLength(3);
    market.compare(catalogue[0]);
    market.compare(catalogue[3]);
    expect(market.comparison()).toEqual(catalogue.slice(1,4));
    await harness.navigateByUrl('/preview/moonlit-regatta');
    await harness.navigateByUrl('/templates?list=recent');
    expect(harness.routeNativeElement!.querySelectorAll('.collection article')).toHaveLength(1);
    expect(market.comparison()).toHaveLength(3);
  });

  it('keeps focus in the shortlist then returns to Compare or search when empty',async()=>{
    const h=await RouterTestingHarness.create('/templates?format=website');
    const root=h.routeNativeElement!;
    const buttons=Array.from(root.querySelectorAll<HTMLButtonElement>('[data-compare]'));
    const remove=(index:number)=>{
      const button=root.querySelectorAll<HTMLButtonElement>('[data-remove]')[index];
      button.focus();
      button.click();
      h.detectChanges();
    };
    for (const button of buttons.slice(0,3)) button.click();
    h.detectChanges();
    remove(1);
    expect(document.activeElement).toBe(root.querySelectorAll('[data-remove]')[1]);
    remove(1);
    expect(document.activeElement).toBe(root.querySelector('[data-remove]'));
    remove(0);
    expect(document.activeElement).toBe(buttons[0]);
    buttons[0].click();
    await h.navigateByUrl('/templates?format=video');
    remove(0);
    expect(document.activeElement).toBe(root.querySelector('input[type=search]'));
  });

  it('toggles guest favorites independently of search',async()=>{
    const harness=await RouterTestingHarness.create('/templates');
    const market=TestBed.inject(Market);
    market.favorite('moonlit-regatta');
    await harness.navigateByUrl('/templates?list=favorites');
    expect(harness.routeNativeElement!.querySelector('.websites h3')?.textContent).toContain('Moonlit Regatta');
    market.favorite('moonlit-regatta');
    harness.detectChanges();
    expect(harness.routeNativeElement!.textContent).toContain('No favorites yet');
  });
});
