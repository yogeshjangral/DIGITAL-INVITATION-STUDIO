import { Component, ElementRef, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { artwork } from '../../core/invitations';
import { VenueComponent } from '../../shared/experience/websites/cover';
import { PrimaryButtonComponent } from '../../shared/ui/buttons';
import type { Design } from './market';

@Component({
  selector:'app-comparison',
  imports:[VenueComponent,RouterLink,PrimaryButtonComponent],
  template:`
  <dialog #panel aria-labelledby="panel-title" (close)="displayed.set([])">
    <header><h2 id="panel-title">{{displayed().length===1?'Quick view':'Compare designs'}}</h2>
      <button autofocus (click)="panel.close()">Close ×</button>
    </header>
    <div class="summary">
      @for (d of displayed(); track d.id) {
        <article>
          @if(d.tier) { <app-venue [design]="d.id" [premium]="d.tier==='Premium'" /> }
          @else { <img [src]="art(d.id)" [alt]="d.alt"> }
          <h3>{{d.name}}</h3>
          <p>{{d.category}} · {{d.tier || 'Legacy '+d.format+' sample'}}</p>
          <dl>
            <dt>Look</dt><dd>{{d.style}} · {{d.color}}</dd>
            @if (d.tier) {
              <dt>Personalization</dt><dd>{{d.tier==='Premium'?'Two palettes, two layouts, six photos':'Fixed layout, three photos'}}</dd>
              <dt>Opening</dt><dd>{{d.tier==='Premium'?(d.id==='moonlit-regatta'?'Seal and folding 3D boat':'Seal and turning 3D ornament'):'Personalized seal'}}</dd>
              <dt>Music</dt><dd>{{d.tier==='Premium'?'Your own cleared MP3':'None included'}}</dd>
              <dt>Language</dt><dd>{{d.tier==='Premium'?'English with optional Hindi message':'English'}}</dd>
              <dt>RSVP</dt><dd>{{d.tier==='Premium'?'Includes one custom question':'Standard reply'}}</dd>
              <dt>Teaser</dt><dd>{{d.tier==='Premium'?'Six seconds, silent':'Not included'}}</dd>
            } @else {
              <dt>Sample</dt><dd>{{d.format==='video'?'18-second video with music':'Illustrated invitation card'}}</dd>
              <dt>Personalization</dt><dd>Names, date and venue</dd>
              <dt>Package</dt><dd>Unassigned · preview only</dd>
            }
          </dl>
          <a appPrimaryButton [routerLink]="['/preview',d.id]">Live demo</a>
          <a class="studio-link" [routerLink]="['/editor',d.id]">Try your details</a>
        </article>
      }
    </div>
  </dialog>
  `,
  styles:`
    .summary,header {display:flex;flex-wrap:wrap;align-items:center;gap:1rem;justify-content:center}
    button {min-height:44px;cursor:pointer}
    :focus-visible {outline:3px solid #a76519}
    dialog {margin:auto;max-width:94vw;max-height:88dvh;border-radius:14px;color:#441522;background:#fffaf0;padding:0 1.2rem 1.3rem;overscroll-behavior:contain}
    dialog::backdrop {background:#260916a8}
    dialog header {position:sticky;top:0;z-index:2;background:#fffaf0;justify-content:space-between;padding-block:8px}
    dialog h2 {margin:0;gap:0;font-size:1.4rem}
    .summary {align-items:stretch;gap:1rem}
    .summary article {width:min(19rem,78vw);display:flex;flex-direction:column;gap:.45rem}
    .summary img,.summary app-venue {height:9rem;margin:0;width:100%;object-fit:contain;background:#f5edde;overflow:hidden;border-radius:8px}
    .summary dl {text-align:left;font-size:.9rem;flex:1}
    dt {font-weight:bold;border-top:1px solid #eadac6;padding-top:6px;margin-top:6px}
    dd {margin:0}
    @media(max-width:48rem){.summary{flex-direction:column}dialog h2{font-size:1.1rem}header{gap:0}}
  `
})
export class ComparisonComponent {
  protected readonly art=artwork;
  protected readonly displayed=signal<Design[]>([]);
  private readonly panel=viewChild.required<ElementRef<HTMLDialogElement>>('panel');
  open(items:Design[]){
    this.displayed.set(items);
    const dialog=this.panel().nativeElement;
    dialog.showModal();
    dialog.scrollTop=0;
  }
}
