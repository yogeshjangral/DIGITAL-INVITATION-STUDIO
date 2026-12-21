import { estimate, hostedPlans, extraMonths } from '../../core/package-guide';
import { NgTemplateOutlet } from '@angular/common';
import { Market, catalogue, matches, type Design } from './market';
import { VenueComponent } from '../../shared/experience/websites/cover';
import { ComparisonComponent } from './comparison';
import { afterNextRender, Component, computed, DestroyRef, ElementRef, inject, Injector, input, signal } from '@angular/core';
import { RouterLink, Router, ActivatedRoute } from '@angular/router';
import { artwork, videoSource } from '../../core/invitations';
import { duration } from '../../shared/experience/duration';
import { PrimaryButtonComponent, SecondaryButtonComponent } from '../../shared/ui/buttons';
import { VideoIntroDirective } from './video-intro';

@Component({
  selector:'app-catalogue',
  imports:[ComparisonComponent,NgTemplateOutlet,VenueComponent,VideoIntroDirective,RouterLink,PrimaryButtonComponent,SecondaryButtonComponent],
  templateUrl:'./catalogue.html',
  styleUrl:'./catalogue.css',
})
export default class CatalogueComponent {
  private readonly motion = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  protected readonly animate = signal(!this.motion?.matches);

  constructor() {
    const changed = () => this.animate.set(!this.motion?.matches);
    this.motion?.addEventListener('change',changed);
    inject(DestroyRef).onDestroy(()=>this.motion?.removeEventListener('change',changed));
  }

  protected toggleMotion() { this.animate.update(enabled=>!enabled); }

  readonly extra=input('');
  protected readonly months=computed(()=>extraMonths(this.extra()));
  protected readonly estimate=estimate;
  protected readonly plans=hostedPlans;
  readonly format = input('');
  protected readonly formats = computed(()=>[
    {value:'',label:'All designs'}, {value:'website',label:'Websites'}, {value:'video',label:'Videos'}, {value:'card',label:'Cards'},
  ].map(tab=>{
    const params:Record<string,string|null>={format:tab.value || null,category:this.keepCategory(tab.value)};
    for (const group of this.groupsFor(tab.value)) {
      const value=group.value();
      params[group.key]=value && this.selected().has(group.key) && group.options.includes(value) ? value : null;
    }
    return {...tab,params};
  }));
  protected readonly duration = duration;
  protected readonly source = videoSource;
  readonly category = input('');
  private categories(format: string) {
    const items=catalogue.filter(d=>!format || format===d.format);
    return ['All', ...new Set(items.map(item=>item.category))];
  }
  protected readonly filters = computed(()=>this.categories(this.format()));
  protected readonly shortcuts=computed(()=>this.filters().filter(label=>['All','Wedding','Birthday','Anniversary'].includes(label)));
  protected occasion(label:string) { return label==='Greeting Card' ? 'Sending wishes' : label; }
  protected keepCategory(format: string) {
    return this.categories(format).some(name=>this.slug(name)===this.category()) ? this.category() : null;
  }
  protected readonly art = artwork;
  protected readonly market=inject(Market);
  private readonly host=inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector=inject(Injector);

  protected removeComparison(item:Design,index:number) {
    this.market.compare(item);
    afterNextRender(()=>{
      const root=this.host.nativeElement;
      const buttons=root.querySelectorAll<HTMLButtonElement>('.tray [data-remove]');
      const target=buttons[index] ?? buttons[index-1] ??
        Array.from(root.querySelectorAll<HTMLButtonElement>('[data-compare]'))
          .find(button=>button.dataset['compare']===item.id) ??
        root.querySelector<HTMLInputElement>('input[type=search]');
      target?.focus();
    },{injector:this.injector});
  }
  protected readonly term=this.market.term;
  readonly list=input('');
  readonly tierFilter=input('',{alias:'package'});
  readonly look=input('');
  readonly color=input('');
  readonly feature=input('');
  private readonly router=inject(Router);
  private readonly route=inject(ActivatedRoute);
  private groupsFor(format:string) {
    const items=catalogue.filter(d=>!format || d.format===format);
    return [
      {key:'package',title:'Package',value:this.tierFilter,options:['Standard','Premium'].filter(t=>items.some(d=>d.tier===t))},
      {key:'look',title:'Style',value:this.look,options:[...new Set(items.map(d=>d.style))].sort()},
      {key:'color',title:'Color',value:this.color,options:[...new Set(items.map(d=>d.color))].sort()},
      {key:'feature',title:'Website feature',value:this.feature,options:[...new Set(items.flatMap(d=>d.features))].sort()}
    ];
  }
  protected readonly groups=computed(()=>this.groupsFor(this.format()).filter(g=>g.options.length));
  private readonly selected=computed(()=>new Map(this.groups()
    .filter(g=>g.options.includes(g.value())).map(g=>[g.key,g.value()])));
  protected readonly active=computed(()=>this.selected().size);
  protected choose(key:string,value:string){
    void this.router.navigate([], {relativeTo:this.route,queryParamsHandling:'merge',queryParams:{[key]:value||null}});
  }
  ngOnDestroy(){
    const keys=['format','category','list','extra',...this.selected().keys()];
    this.market.returnParams=Object.fromEntries(Object.entries(this.route.snapshot.queryParams)
      .filter(([key,value])=>keys.includes(key) && typeof value==='string'));
  }
  protected slug(label:string) { return label === 'Other Celebrations' ? 'other' : label.toLowerCase().replaceAll(' ','-'); }
  protected readonly sites = computed(()=>this.results().filter(d=>d.format==='website'));
  protected readonly videos = computed(()=>this.results().filter(d=>d.format==='video'));
  protected readonly cards = computed(()=>this.results().filter(d=>d.format==='card'));
  protected readonly results = computed(()=>{
    const source=this.list()==='recent'?this.market.recent():catalogue;
    const selected=this.selected();
    const feature=selected.get('feature');
    return source.filter(d=>
      (!this.format() || this.format()===d.format) &&
      (!this.category() || this.category()===this.slug(d.category)) &&
      (!selected.has('package') || selected.get('package')===d.tier) &&
      (!selected.has('look') || selected.get('look')===d.style) &&
      (!selected.has('color') || selected.get('color')===d.color) &&
      (!feature || d.features.includes(feature)) &&
      (this.list()!=='favorites' || this.market.favorites().includes(d.id)) &&
      matches(d,this.term()));
  });
}
