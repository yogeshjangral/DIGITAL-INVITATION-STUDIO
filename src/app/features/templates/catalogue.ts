import { Component, computed, DestroyRef, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { library, artwork, videoSource, isVideoTemplate } from '../../core/invitations';
import { duration } from '../../shared/experience/duration';
import { PrimaryButtonComponent, SecondaryButtonComponent } from '../../shared/ui/buttons';
import { VideoIntroDirective } from './video-intro';

@Component({
  selector:'app-catalogue',
  imports:[VideoIntroDirective,RouterLink,PrimaryButtonComponent,SecondaryButtonComponent],
  template: `
    <section class="studio-page text-center">
      <p class="eyebrow">The collection</p>
      <h1>Explore Templates</h1>
      <div class="finder">
        <nav class="formats" aria-label="Template format">
          @for (tab of formats; track tab.value) {
            <a routerLink="/templates" [queryParams]="{format:tab.value || null, category:keepCategory(tab.value)}" queryParamsHandling="merge"
               [attr.aria-current]="(format() || '') === tab.value ? 'page' : null">{{ tab.label }}</a>
          }
        </nav>
        <input type="search" [value]="term()" placeholder="Search designs or occasions" aria-label="Search designs or occasions"
          (input)="term.set($any($event.target).value)">
      </div>
      <nav class="studio-actions justify-center occasions" aria-label="Filter by occasion">
        @for (filter of filters(); track filter) {
          <a routerLink="/templates" [queryParams]="{category:filter === 'All' ? null : slug(filter)}" queryParamsHandling="merge"
             [attr.aria-current]="(category() || 'all') === slug(filter) ? 'true' : null">{{ filter }}</a>
        }
      </nav>
      @if (videos().length) {
        <section class="collection" aria-label="Video templates">
          <div class="film-header">
            <h2>Video templates</h2>
            <button type="button" class="motion" (click)="toggleMotion()">
              <svg viewBox="0 0 16 16" width="12" height="12" fill="currentColor" aria-hidden="true">
                <path [attr.d]="animate() ? 'M2 1h4v14H2zM10 1h4v14h-4z' : 'M3 1 15 8 3 15Z'"/>
              </svg>
              {{ animate() ? 'Pause animations' : 'Play animations' }}
            </button>
          </div>
          <div class="films">
            @for (design of videos(); track design.id) {
              <article>
                <a class="poster" [routerLink]="['/preview',design.id]" [attr.aria-label]="'Preview video · '+design.name">
                  <img [src]="art(design.id)" [alt]="design.alt" width="360" height="640">
                  <video [appVideoIntro]="animate()" [src]="'assets/videos/'+design.id+'-intro.mp4'"
                         muted playsinline loop preload="none" aria-hidden="true" disablepictureinpicture></video>
                  <span class="length">0:{{ duration }}</span>
                  <span class="play">
                    <svg viewBox="0 0 16 16" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M3 1 15 8 3 15Z"/></svg>
                    Preview video
                  </span>
                </a>
                <div class="caption">
                  <div><p>{{ design.category }}</p><h3>{{ design.name }}</h3></div>
                  <a [href]="source(design.id)" [download]="design.id+'.mp4'" title="Download sample video"
                    [attr.aria-label]="'Download '+design.name+' sample video'">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"
                      stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/>
                    </svg>
                  </a>
                </div>
                <a appSecondaryButton class="edit" [routerLink]="['/editor',design.id]">Edit video</a>
              </article>
            }
          </div>
        </section>
      }
      @if (cards().length) {
        <section class="collection">
          <h2>Invitation cards</h2>
          <div class="card-grid">
            @for (design of cards(); track design.id) {
              <article class="panel">
                <a [routerLink]="['/templates',design.id]">
                  <img [src]="art(design.id)" [class.illustration]="art(design.id).includes('/art-')" [alt]="design.alt">
                  <h3>{{ design.name }}</h3>
                </a>
                <p>{{ design.category }}</p>
                <div class="studio-actions justify-center mt-4">
                  <a appSecondaryButton [routerLink]="['/preview',design.id]">Preview</a>
                  <a appPrimaryButton [routerLink]="['/editor',design.id]">Customize</a>
                </div>
              </article>
            }
          </div>
        </section>
      }
      @if (!videos().length && !cards().length) {
        <p class="mt-10">No matching designs. Try another occasion, format or search.</p>
      }
      <a class="studio-link mt-8" routerLink="/contact" [queryParams]="{custom:'yes'}">Request a custom design ↗</a>
    </section>
  `,
  styles:`
    .studio-page { padding-top:clamp(1.4rem,3vw,2.75rem); }
    .finder { display:flex; flex-wrap:wrap; justify-content:center; align-items:center; gap:.85rem 2rem; margin:1.4rem 0 1rem; }
    .formats { display:inline-flex; border:1px solid #eadac6; padding:4px; border-radius:30px; }
    .formats a { border-radius:30px; padding:.66rem clamp(.48rem,2vw,1.3rem); font-size:clamp(.74rem,2.8vw,.9rem); }
    .formats [aria-current] { color:white; background:#65152b; }
    .collection { margin-top:2.1rem; }
    h2 { display:flex; align-items:center; gap:1.5rem; color:#68162b; margin-bottom:1.5rem; font-size:clamp(1.55rem,4vw,2.1rem); }
    h2::before,h2::after { content:''; height:1px; background:#decab4; flex:1; }
    .film-header { display:flex; align-items:center; gap:1rem; margin-bottom:1.25rem; }
    .film-header h2 { flex:1; margin:0; gap:1rem; }
    .film-header h2::before { display:none; }
    .motion { display:inline-flex; align-items:center; gap:.45rem; min-height:40px; font-size:.82rem;
      color:#68162b; border:1px solid #decab4; padding:.42rem .8rem; border-radius:2rem; }
    .motion:hover { background:#f5e8da; }
    .films { display:flex; flex-wrap:wrap; gap:2rem 1.25rem; justify-content:center; }
    .films article { width:min(17rem,calc((100% - 5rem)/5)); text-align:left; container-type:inline-size; }
    @media (max-width:73rem) { .films article { width:min(17rem,calc((100% - 2.5rem)/3)); } }
    @media (max-width:47rem) { .films article { width:min(17rem,calc((100% - 1.25rem)/2)); } }
    @media (max-width:34rem) {
      .films article { width:min(100%,18rem); }
      .film-header { flex-wrap:wrap; gap:.6rem; justify-content:center; }
      .film-header h2 { flex:none; gap:0; font-size:1.34rem; }
      .motion { font-size:.73rem; padding:.35rem .55rem; }
    }
    .poster { display:block; position:relative; border-radius:1.25rem; overflow:hidden; isolation:isolate;
      box-shadow:0 10px 24px #3b141328; background:#28101a; }
    .poster img { aspect-ratio:9/16; height:auto; margin:0; display:block; }
    .poster video { position:absolute; inset:0; width:100%; height:100%; pointer-events:none; opacity:0; }
    .poster video.ready { opacity:1; }
    .length,.play { position:absolute; display:inline-flex; align-items:center; border-radius:2rem; }
    .length { right:.78rem; top:.7rem; background:#1407159e; padding:.22rem .65rem; font-size:.75rem; color:white; }
    .play { bottom:2%; left:50%; transform:translateX(-50%); gap:.55rem; white-space:nowrap;
      background:#fffcf5f5; color:#68162b; font-size:.88rem; font-weight:600; padding:.57rem 1.1rem; }
    .poster:hover .play { background:#ffdcab; }
    .caption { display:flex; align-items:center; justify-content:space-between; margin:1.1rem 0 .8rem; }
    .caption p { font-size:.74rem; text-transform:uppercase; letter-spacing:.13em; color:#89582c; }
    .caption h3 { font-size:clamp(1.17rem,9.8cqw,1.5rem); }
    .caption a { flex-shrink:0; display:grid; place-items:center; border:1px solid #e3c9a7; color:#68162b; border-radius:50%; width:44px; height:44px; }
    .caption a:hover { background:#f5e8da; }
    .edit { width:100%; }
    .occasions a { border:1px solid var(--color-beige); border-radius:2rem; padding:0.6rem 1rem; font-size:0.85rem; }
    .occasions a:hover,.occasions a[aria-current] { color:white; background:#702138; }
    input { width:min(24rem,100%); margin:0; border-radius:2rem; padding-inline:1.25rem; background:#fffdf8; }
    @media (max-width:48rem) {
      .occasions { flex-wrap:nowrap; overflow-x:auto; justify-content:start; padding:4px 2px; }
      .occasions a { flex-shrink:0; }
      .collection { margin-top:1.45rem; }
      h2 { margin-bottom:1rem; }
    }
    img { aspect-ratio:1; object-fit:cover; width:100%; border-radius:10px; margin-bottom:1.25rem; }
    .illustration { padding:10%; background:#f9f4ec; object-fit:contain; background-blend-mode:multiply; }
    .button { padding-inline:0.8rem; }
  `,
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
    {value:'',label:'All designs'}, {value:'video',label:'Videos'}, {value:'card',label:'Cards'},
  ];
  protected readonly duration = duration;
  protected readonly source = videoSource;
  readonly category = input('');
  private categories(format: string) {
    const items=library.filter(d=>!format || (format==='video')===isVideoTemplate(d.id));
    return ['All', ...new Set(items.map(item=>item.category))];
  }
  protected readonly filters = computed(()=>this.categories(this.format()));
  protected keepCategory(format: string) {
    return this.categories(format).some(name=>this.slug(name)===this.category()) ? this.category() : null;
  }
  protected readonly art = artwork;
  protected readonly term = signal('');
  protected slug(label:string) { return label === 'Other Celebrations' ? 'other' : label.toLowerCase().replaceAll(' ','-'); }
  protected readonly videos = computed(()=>this.format()==='card' ? [] : this.results().filter(d=>isVideoTemplate(d.id)));
  protected readonly cards = computed(()=>this.format()==='video' ? [] : this.results().filter(d=>!isVideoTemplate(d.id)));
  protected readonly results = computed(()=>library.filter(d=>
    (!this.category() || this.category() === this.slug(d.category)) &&
    this.term().trim().toLowerCase().split(/\s+/).every(word=>
      (d.name+' '+d.category+(d.id==='eight-stars-at-dusk'?' nikah niqah walima':'')+(isVideoTemplate(d.id)?' videos':' cards')).toLowerCase().includes(word))));
}
