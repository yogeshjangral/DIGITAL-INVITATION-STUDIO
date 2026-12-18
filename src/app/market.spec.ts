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
