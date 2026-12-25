import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { sample, websites } from '../../../core/invitations';
import { tierFor } from '../../../core/template-engine';
import { estimate } from '../../../core/package-guide';
import { HostedComponent } from '../../../shared/experience/websites/hosted';
import { PalaceComponent } from './palace';

@Component({
  selector:'app-hero-section',
  imports:[RouterLink,PalaceComponent,HostedComponent],
  changeDetection:ChangeDetectionStrategy.OnPush,
  templateUrl:'./hero-section.html',
  styleUrl:'./hero-section.css'
})
export class HeroSectionComponent {
  protected readonly designs=websites.slice(0,3);
  protected readonly index=signal(0);
  protected readonly current=computed(()=>this.designs[this.index()]);
  protected readonly card=computed(()=>sample(this.current().id));
  protected readonly price=computed(()=>estimate(tierFor(this.current().id)!,0));
  protected readonly paused=signal(!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  protected readonly start=estimate('Standard',0);
  constructor(){
    const timer=setInterval(()=>{
      if(!document.hidden && !this.paused() && window.scrollY<100 && this.designs.length>1) this.change(1);
    },10000);
    inject(DestroyRef).onDestroy(()=>clearInterval(timer));
  }
  protected pauseForLink(event:FocusEvent){if(event.target instanceof HTMLAnchorElement) this.paused.set(true);}
  protected change(direction:number){
    this.index.update(i=>(i+direction+this.designs.length)%this.designs.length);
  }
}
