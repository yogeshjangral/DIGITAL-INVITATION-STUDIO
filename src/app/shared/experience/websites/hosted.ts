import { afterNextRender, Component, ElementRef, inject, Injector, input, signal, viewChild } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Invitation } from '../../../core/invitations';
import { collectionFor, tierFor } from '../../../core/template-engine';
import { DetailsComponent } from '../details';
import { VenueComponent } from './cover';

@Component({
  selector:'app-hosted',
  imports:[DatePipe,DetailsComponent,VenueComponent],
  templateUrl:'./hosted.html',
  styleUrl:'./hosted.css',
})
export class HostedComponent {
  private readonly injector=inject(Injector);
  readonly embedded=input(false);
  readonly demoHeading=input<string>();
  readonly card=input.required<Invitation>();
  readonly context=input.required<'demo'|'preview'|{guestId:string}>();
  protected readonly reduced=!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  protected readonly open=signal(this.reduced);
  protected readonly moving=signal(!this.reduced);
  protected readonly info=viewChild<ElementRef>('info');
  protected readonly seal=viewChild<ElementRef<HTMLButtonElement>>('seal');
  protected get kicker(){
    return this.demoHeading() ?? collectionFor(this.card().template)?.kicker ?? (this.premium?'A birthday by the lake':'Together with our families');
  }
  protected get premium(){return tierFor(this.card().template)==='Premium'}
  protected initials() {
    const card=this.card();
    const words=card.names.trim().split(/\s*(?:&|\band\b)\s*|\s+/i).filter(Boolean);
    return card.site?.monogram?.trim() || words.slice(0,2).map(word=>Array.from(word)[0]).join(this.premium?'':'·').toUpperCase();
  }
  protected reveal(){
    this.open.set(true);
    afterNextRender(()=>{
      const panel=this.info()?.nativeElement;
      panel?.focus({preventScroll:true});
      if(this.embedded()){
        const phone=panel?.closest('.phone');
        if(phone) phone.scrollTop=panel.getBoundingClientRect().top-phone.getBoundingClientRect().top+phone.scrollTop-12;
      } else panel?.scrollIntoView({block:'start'});
    },{injector:this.injector});
  }
  protected replay(){
    this.open.set(false);
    afterNextRender(()=>{
      const seal=this.seal()?.nativeElement;
      if(this.embedded()) seal?.closest('.phone')?.scrollTo(0,0);
      seal?.focus({preventScroll:this.embedded()});
    },{injector:this.injector});
  }
}
