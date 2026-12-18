import { NgTemplateOutlet } from '@angular/common';
import { Market, catalogue, matches } from './market';
import { VenueComponent } from '../../shared/experience/websites/cover';
import { ComparisonComponent } from './comparison';
import { Component, computed, DestroyRef, inject, input, signal } from '@angular/core';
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

  readonly format = input('');
  protected readonly formats = [
    {value:'',label:'All designs'}, {value:'website',label:'Websites'}, {value:'video',label:'Videos'}, {value:'card',label:'Cards'},
  ];
  protected readonly duration = duration;
  protected readonly source = videoSource;
  readonly category = input('');
  private categories(format: string) {
    const items=catalogue.filter(d=>!format || format===d.format);
    return ['All', ...new Set(items.map(item=>item.category))];
  }
  protected readonly filters = computed(()=>this.categories(this.format()));
  protected keepCategory(format: string) {
    return this.categories(format).some(name=>this.slug(name)===this.category()) ? this.category() : null;
  }
  protected readonly art = artwork;
  protected readonly market=inject(Market);
  protected readonly term=this.market.term;
  readonly list=input('');
  readonly tierFilter=input('',{alias:'package'});
  readonly look=input('');
  readonly color=input('');
  readonly feature=input('');
  private readonly router=inject(Router);
  private readonly route=inject(ActivatedRoute);
  protected readonly groups=[
    {key:'package',title:'Package',value:this.tierFilter,options:['Standard','Premium']},
    {key:'look',title:'Style',value:this.look,options:[...new Set(catalogue.map(d=>d.style))].sort()},
    {key:'color',title:'Color',value:this.color,options:[...new Set(catalogue.map(d=>d.color))].sort()},
    {key:'feature',title:'Website feature',value:this.feature,options:[...new Set(catalogue.flatMap(d=>d.features))].sort()}
  ];
  protected readonly active=computed(()=>this.groups.filter(g=>g.value()).length);
  protected choose(key:string,value:string){
    void this.router.navigate([], {relativeTo:this.route,queryParamsHandling:'merge',queryParams:{[key]:value||null}});
  }
  ngOnDestroy(){
    const keys=['format','category','list',...this.groups.map(g=>g.key)];
    this.market.returnParams=Object.fromEntries(Object.entries(this.route.snapshot.queryParams)
      .filter(([key,value])=>keys.includes(key) && typeof value==='string'));
  }
  protected slug(label:string) { return label === 'Other Celebrations' ? 'other' : label.toLowerCase().replaceAll(' ','-'); }
  protected readonly sites = computed(()=>this.results().filter(d=>d.format==='website'));
  protected readonly videos = computed(()=>this.results().filter(d=>d.format==='video'));
  protected readonly cards = computed(()=>this.results().filter(d=>d.format==='card'));
  protected readonly results = computed(()=>{
    const source=this.list()==='recent'?this.market.recent():catalogue;
    return source.filter(d=>
      (!this.format() || this.format()===d.format) &&
      (!this.category() || this.category()===this.slug(d.category)) &&
      (!this.tierFilter() || this.tierFilter()===d.tier) &&
      (!this.look() || this.look()===d.style) &&
      (!this.color() || this.color()===d.color) &&
      (!this.feature() || d.features.includes(this.feature())) &&
      (this.list()!=='favorites' || this.market.favorites().includes(d.id)) &&
      matches(d,this.term()));
  });
}
