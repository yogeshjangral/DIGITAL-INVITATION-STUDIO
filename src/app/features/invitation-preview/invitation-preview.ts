import { estimate, hostedPlans, extraMonths } from '../../core/package-guide';
import { Market } from '../templates/market';
import { HostedComponent } from '../../shared/experience/websites/hosted';
import { tierFor } from '../../core/template-engine';
import { VideoDownloadComponent } from '../../shared/experience/video-download';
import { Component, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { artwork, designId, isVideoTemplate, library, sample, videoSource } from '../../core/invitations';
import { PrimaryButtonComponent, SecondaryButtonComponent } from '../../shared/ui/buttons';
import { OpeningComponent } from '../../shared/experience/opening';
import { DetailsComponent } from '../../shared/experience/details';
import { requestedMaster } from '../../core/template-engine';

@Component({
  selector:'app-invitation-preview',
  imports:[HostedComponent,VideoDownloadComponent,RouterLink,PrimaryButtonComponent,SecondaryButtonComponent,OpeningComponent,DetailsComponent],
  template: `
    <section class="studio-page preview">
      @if (design(); as item) {
        <div class="intro">
          <p class="eyebrow">{{ item.category }} · {{ tier(id()) || (video() ? 'Video invitation' : title()) }}</p>
          <h1>{{ item.name }}</h1>
          @if (!card().site && !video()) {
            <a appPrimaryButton class="customize" [routerLink]="['/editor',item.id]" [queryParams]="{version:version()}">Customize {{ item.name }}</a>
          }
        </div>
        <div class="actions">
          @if (card().site) {
            <p>Personalized seal, illustrated cover, photo gallery, directions and RSVP.</p>
            @if (tier(id())==='Standard') {
              <p>Fixed design with a simple seal opening. No music or 3D. A teaser is an optional extra.</p>
            } @else {
              <p>Includes a {{ item.id==='moonlit-regatta'?'folding 3D boat':'turning 3D ornament' }}, two palettes, a Hindi message, custom RSVP question and teaser. Add your own cleared MP3.</p>
            }
            @if (tier(id()); as plan) {
              <p><strong>{{ estimate(plan,months()) }}</strong> · {{ plans[plan].months + months() }} months of hosting · {{ plans[plan].months }} months to edit</p>
            }
            <a appPrimaryButton [routerLink]="['/checkout',item.id]" [queryParams]="{version:card().templateVersion,extra:months() || null}">Simulate checkout</a>
            <a appSecondaryButton [routerLink]="['/editor',item.id]" [queryParams]="{version:version()}">Try {{ tier(id()) }}</a>
          } @else {
          @if (!video()) {
            <img class="source" [src]="art(item.id)" [alt]="item.alt">
          } @else {
            <img class="ornament" src="assets/icons/studio.svg" alt="" width="38" height="38">
          }
          @if (video()) {
            <p>Make this film yours with your names, date, time and venue.</p>
            <div class="options">
              <a appPrimaryButton [routerLink]="['/editor',item.id]" [queryParams]="{version:version()}">Edit video details</a>
              <a appSecondaryButton [href]="source(item.id)" [download]="item.id+'.mp4'">Download video</a>
            </div>
            <p class="meta">Sample MP4 · 18 seconds · Portrait · Music included</p>
          } @else {
            <p>Watch the sample or make it yours with your names, date and venue.</p>
            <app-video-download [card]="card()" />
          }
          }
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
          @if (item.site) {
            <app-hosted [card]="item" context="demo" />
          } @else {
          <div class="screen">
            @if (show()) {
              @if (video() && !failed()) {
                <video #samplePlayer [src]="source(id())" [poster]="art(id())" [attr.aria-label]="design()?.name + ' video preview'"
                  controls playsinline [muted]="true" [autoplay]="autoplay" (volumechange)="muted.set(samplePlayer.muted || !samplePlayer.volume)"
                  (error)="failed.set(true)"></video>
                <button class="sound" type="button" (click)="sound(samplePlayer)" [attr.aria-pressed]="!muted()">
                  ♫ {{ muted() ? 'Sound on' : 'Mute' }}
                </button>
              } @else {
                <app-opening [card]="card()" [musicEnabled]="card().music" [guest]="true" (done)="show.set(false)" [autoplay]="autoplay" />
              }
            } @else { <app-event-details [card]="card()" context="demo" /> }
          </div>
          <button appSecondaryButton (click)="show.set(!show()); muted.set(true)">{{ show() ? 'View invitation' : video() ? 'Replay video' : 'Replay opening' }}</button>
          }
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
    video { display:block; width:100%; height:100%; object-fit:contain; background:#150917; }
    .screen:has(video) { overflow:hidden; position:relative; }
    .sound { position:absolute; right:4%; top:2%; color:white; font-size:.8rem; background:#220918a6;
      padding:.46rem .85rem; border-radius:2rem; border:1px solid #ffe2b082; }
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
  readonly id = input('royal-wedding', {transform: designId});
  readonly extra=input('');
  protected readonly months=computed(()=>extraMonths(this.extra()));
  protected readonly estimate=estimate;
  protected readonly plans=hostedPlans;
  readonly version = input<string>();
  readonly title = input('Invitation Preview');
  protected readonly video = computed(()=>isVideoTemplate(this.id()));
  protected readonly source = videoSource;
  protected readonly muted = signal(true);
  protected sound(player: HTMLVideoElement) {
    player.muted=!player.muted && player.volume>0;
    this.muted.set(player.muted);
    if (!player.muted) {
      if (!player.volume) player.volume=1;
      void player.play().catch(()=>{ player.muted=true; });
    }
  }
  protected readonly failed = signal(false);
  protected readonly autoplay = !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  protected readonly art = artwork;
  protected readonly show = signal(this.autoplay);
  ngOnChanges() {
    if(this.design()) this.market.visit(this.id());
    this.show.set(this.autoplay);
    this.failed.set(false);
    this.muted.set(true);
  }
  private readonly master = computed(()=>requestedMaster(this.id(),this.version()));
  protected readonly design = computed(()=>library.find(item=>item.id===this.master()?.id));
  protected readonly card = computed(()=>sample(this.id(),this.master()?.version));
}
