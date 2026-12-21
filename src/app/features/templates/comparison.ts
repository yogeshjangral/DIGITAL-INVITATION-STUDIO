import { estimate, hostedPlans } from '../../core/package-guide';
import { Component, ElementRef, input, signal, viewChild } from '@angular/core';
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
        <article [class.highlight]="d.tier==='Premium'">
          @if(d.tier) { <app-venue [design]="d.id" [premium]="d.tier==='Premium'" /> }
          @else { <img [src]="art(d.id)" [alt]="d.alt"> }
          <h3>{{d.name}}</h3>
          <p>{{d.category}} · {{d.tier || 'Legacy '+d.format+' sample'}}</p>
          @if (d.tier; as tier) {
            <strong>{{ estimate(tier,extra()) }}</strong>
            <p>{{ plans[tier].months+extra() }} months of hosting · {{ plans[tier].months }} months to edit</p>
          } @else { <strong>Preview only</strong> }
          <dl>
            <dt>Look</dt><dd>{{d.style}} · {{d.color}}</dd>
            @if (d.tier) {
              <dt>Details</dt><dd>{{d.tier==='Premium'?'2 palettes, 2 layouts, 6 photos':'Fixed layout, 3 photos'}}</dd>
              <dt>Opening</dt><dd>{{d.tier==='Premium'?(d.id==='moonlit-regatta'?'Folding 3D boat':'3D ornament'):'Personalized seal'}}</dd>
              <dt>Music</dt><dd>{{d.tier==='Premium'?'Licensed MP3':'None included'}}</dd>
              <dt>Language</dt><dd>{{d.tier==='Premium'?'English + Hindi note':'English'}}</dd>
              <dt>RSVP</dt><dd>{{d.tier==='Premium'?'Custom question':'Standard reply'}}</dd>
              <dt>Teaser</dt><dd>{{d.tier==='Premium'?'6 seconds, silent':'Not included'}}</dd>
            } @else {
              <dt>Sample</dt><dd>{{d.format==='video'?'18-second video with music':'Illustrated invitation card'}}</dd>
              <dt>Details</dt><dd>Names, date and venue</dd>
              <dt>Package</dt><dd>Unassigned · preview only</dd>
            }
          </dl>
          <a appPrimaryButton [routerLink]="['/preview',d.id]" [queryParams]="{extra:d.tier && extra() || null}">Live demo</a>
          @if (d.tier) {
            <a class="checkout" [routerLink]="['/checkout',d.id]" [queryParams]="{extra:extra() || null}">Review at checkout</a>
          }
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
    .summary article {width:min(22rem,78vw);display:flex;flex-direction:column;gap:.45rem}
    .summary img,.summary app-venue {height:7rem;margin:0;width:100%;object-fit:contain;background:#f5edde;overflow:hidden;border-radius:8px}
    .summary dl {text-align:left;font-size:.9rem;flex:1}
    dt {font-weight:bold;border-top:1px solid #eadac6;padding-top:6px;margin-top:6px}
    dd {margin:0}
    dialog {padding:0 1rem 1rem;max-height:91dvh;background:#f8f3eb}
    dialog header {background:#f8f3eb;padding:.8rem .25rem}
    dialog h2,h3,strong {font:400 1.7rem/1.15 Georgia,serif;color:#581329}
    .summary article {border:1px solid #d8c8ae;background:#fffdf8;border-radius:1rem;padding:1rem;max-width:100%;overflow-wrap:anywhere}
    .summary article.highlight {border-color:#68182b;box-shadow:0 0 0 3px #ead6a0}
    .summary h3 {font-size:1.45rem;margin-top:.35rem}
    .summary p {font-size:.85rem}
    .summary a {display:flex;min-height:44px;justify-content:center;align-items:center}
    .checkout {border:1px solid #68182b;color:#68182b;border-radius:.55rem}
    .summary dl {display:grid;grid-template-columns:36% 1fr;align-content:start}
    dt,dd {border-top:1px solid #eadac6;padding:.45rem .15rem;margin:0}
    dt {color:#68182b;font-size:.82rem}
    @media(min-width:48rem) {
      .summary article {gap:.35rem}
      .summary dt,.summary dd {min-height:2.3rem}
      .summary dd:nth-of-type(2) {min-height:3.7rem}
    }
    @media(max-width:48rem){.summary{flex-direction:column}dialog h2{font-size:1.1rem}header{gap:0}}
  `
})
export class ComparisonComponent {
  readonly extra=input(0);
  protected readonly estimate=estimate;
  protected readonly plans=hostedPlans;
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
