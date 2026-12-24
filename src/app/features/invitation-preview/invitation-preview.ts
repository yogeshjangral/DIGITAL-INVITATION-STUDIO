import { estimate, hostedPlans, extraMonths } from '../../core/package-guide';
import { Market } from '../templates/market';
import { HostedComponent } from '../../shared/experience/websites/hosted';
import { tierFor } from '../../core/template-engine';
import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { designId, websites, sample } from '../../core/invitations';
import { PrimaryButtonComponent, SecondaryButtonComponent } from '../../shared/ui/buttons';
import { requestedMaster } from '../../core/template-engine';

@Component({
  selector:'app-invitation-preview',
  imports:[HostedComponent,RouterLink,PrimaryButtonComponent,SecondaryButtonComponent],
  template: `
    <section class="studio-page preview">
      @if (design(); as item) {
        <div class="intro">
          <p class="eyebrow">{{ item.category }} · {{ tier(id()) }}</p>
          <h1>{{ item.name }}</h1>
            <a appPrimaryButton class="customize" [routerLink]="['/editor',item.id]" [queryParams]="{version:version(),extra:months() || null}">Customize {{ item.name }}</a>
        </div>
        <div class="actions">
            <p>Personalized seal, illustrated cover, photo gallery, directions and RSVP.</p>
            @if (tier(id())==='Standard') {
              <p>Fixed design with a simple seal opening. No music or 3D. A teaser is an optional extra.</p>
            } @else {
              <p>Includes a {{ item.id==='moonlit-regatta'?'folding 3D boat':'turning 3D ornament' }}, two palettes, a Hindi message, custom RSVP question and teaser. Add your own cleared MP3.</p>
            }
            @if (tier(id()); as plan) {
              <p><strong>{{ estimate(plan,months()) }}</strong> · {{ plans[plan].months + months() }} months of hosting · {{ plans[plan].months }} months to edit</p>
            }
            <a appSecondaryButton [routerLink]="['/checkout',item.id]" [queryParams]="{version:card().templateVersion,extra:months() || null}">Simulate checkout</a>
          <button class="studio-link" [disabled]="market.busy()" [attr.aria-pressed]="market.favorites().includes(item.id)" (click)="market.favorite(item.id)">{{market.favorites().includes(item.id)?'Remove from favorites':'Save to favorites'}}</button>
          <p role="status">{{market.notice()}}</p>
          <a class="studio-link" routerLink="/templates" [queryParams]="market.returnParams">Back to collection</a>
        </div>
      } @else {
        <div><h1>{{ title() }}</h1><p role="status">This design or version is unavailable.</p>
          <a class="studio-link" routerLink="/contact">Contact the studio</a>
          <a class="studio-link" routerLink="/templates">Browse all templates</a>
        </div>
      }
      @for (item of design() ? [card()] : []; track item) {
        <div class="viewer">
            <app-hosted [card]="item" context="demo" />
        </div>
      }
    </section>
  `,
  styles:`
    .preview { display:grid; grid-template-columns:minmax(0,24rem) minmax(0,21rem); column-gap:6rem;
      justify-content:center; text-align:center; align-items:center; }
    .intro { align-self:end; }
    h1 { color:#68162b; }
    .ornament { margin:1.25rem auto; }
    .source { width:10rem; aspect-ratio:1; object-fit:contain; border-radius:1rem; margin:1rem auto; }
    p,.button { margin-block:.8rem; }
    .actions { align-self:start; }
    .options { display:grid; gap:.65rem; justify-content:center; margin-top:1.4rem; }
    .options .button { margin:0; }
    .meta { font-size:.82rem; }
    .preview:has(app-hosted) { grid-template-columns:minmax(0,22rem) minmax(0,30rem);gap:0 4vw;align-items:start }
    .preview:has(app-hosted) .viewer { width:100%;align-self:start;border-radius:1rem;box-shadow:0 12px 45px #340b1626 }
    .preview:has(app-hosted) .actions a {display:flex;width:fit-content;margin:12px auto 0}
    .preview:has(app-hosted) app-hosted {display:block;overflow:auto;max-height:82svh;border-radius:1rem}
    @media(max-width:48rem){.preview:has(app-hosted){grid-template-columns:100%}.preview:has(app-hosted) .viewer {grid-area:2/1;max-width:30rem}}
    .viewer { grid-column:2; grid-row:1 / 3; }
    @media(max-width:48rem){
      .preview { grid-template-columns:min(100%,20rem); padding-top:1rem; }
      .viewer { grid-area:2/1; width:min(100%,35svh); margin:1rem auto 0; }
      .source,.ornament{display:none;}

    }
  `,
})
export default class InvitationPreviewComponent {
  protected readonly market=inject(Market);
  protected readonly tier=tierFor;
  readonly id = input('marigold-veranda', {transform: designId});
  readonly extra=input('');
  protected readonly months=computed(()=>extraMonths(this.extra()));
  protected readonly estimate=estimate;
  protected readonly plans=hostedPlans;
  readonly version = input<string>();
  readonly title = input('Invitation Preview');
  ngOnChanges() {
    if(this.design()) this.market.visit(this.id());
  }
  private readonly master = computed(()=>requestedMaster(this.id(),this.version()));
  protected readonly design = computed(()=>websites.find(item=>item.id===this.master()?.id));
  protected readonly card = computed(()=>sample(this.id(),this.master()?.version));
}
