import { VideoDownloadComponent } from '../../shared/experience/video-download';
import { Component, computed, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { artwork, designId, isVideoTemplate, library, sample, videoSource } from '../../core/invitations';
import { PrimaryButtonComponent, SecondaryButtonComponent } from '../../shared/ui/buttons';
import { OpeningComponent } from '../../shared/experience/opening';
import { DetailsComponent } from '../../shared/experience/details';

@Component({
  selector:'app-invitation-preview',
  imports:[VideoDownloadComponent,RouterLink,PrimaryButtonComponent,SecondaryButtonComponent,OpeningComponent,DetailsComponent],
  template: `
    <section class="studio-page preview">
      @if (design(); as item) {
        <div class="intro">
          <p class="eyebrow">{{ item.category }} · {{ video() ? 'Video invitation' : title() }}</p>
          <h1>{{ item.name }}</h1>
        </div>
        <div class="actions">
          @if (!video()) {
            <img class="source" [src]="art(item.id)" [alt]="item.alt">
          } @else {
            <img class="ornament" src="assets/icons/studio.svg" alt="" width="38" height="38">
          }
          @if (video()) {
            <p>Make this film yours with your names, date, time and venue.</p>
            <div class="options">
              <a appPrimaryButton [routerLink]="['/editor',item.id]">Edit video details</a>
              <a appSecondaryButton [href]="source(item.id)" [download]="item.id+'.mp4'">Download video</a>
            </div>
            <p class="meta">Sample MP4 · 18 seconds · Portrait · Music included</p>
          } @else {
            <p>Watch the sample or make it yours with your names, date and venue.</p>
            <a appPrimaryButton [routerLink]="['/editor',item.id]">Customize {{ item.name }}</a>
            <app-video-download [card]="card()" />
          }
          <a class="studio-link" routerLink="/templates">Browse all templates</a>
        </div>
      } @else {
        <div><h1>{{ title() }}</h1><p>We couldn’t find this design.</p>
          <a class="studio-link" routerLink="/templates">Browse all templates</a>
        </div>
      }
      @if (design()) {
        <div class="viewer">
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
                <app-opening [card]="card()" [musicEnabled]="card().music" [guest]="true" (done)="show.set(false)" [autoplay]="true" />
              }
            } @else { <app-event-details [card]="card()" /> }
          </div>
          <button appSecondaryButton (click)="show.set(!show()); muted.set(true)">{{ show() ? 'View invitation' : video() ? 'Replay video' : 'Replay opening' }}</button>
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
    .viewer { grid-column:2; grid-row:1 / 3; }
    @media(max-width:48rem){
      .preview { grid-template-columns:min(100%,20rem); padding-top:1rem; }
      .viewer { grid-area:2/1; width:min(100%,35svh); margin:1rem auto 0; }
      .source,.ornament{display:none;}
      .eyebrow { font-size:.68rem; }
    }
  `,
})
export default class InvitationPreviewComponent {
  readonly id = input('royal-wedding', {transform: designId});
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
  protected readonly show = signal(true);
  protected readonly design = computed(()=>library.find(item=>item.id===this.id()));
  protected readonly card = computed(()=>sample(this.id()));
}
