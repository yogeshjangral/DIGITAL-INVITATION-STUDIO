import { Meta } from '@angular/platform-browser';
import { DestroyRef, inject } from '@angular/core';
import { HostedComponent } from '../../shared/experience/websites/hosted';
import { Component, OnChanges, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Invitation, restoreCard } from '../../core/invitations';
import { message, request } from '../../core/studio';
import { OpeningComponent } from '../../shared/experience/opening';
import { DetailsComponent } from '../../shared/experience/details';

@Component({
  selector:'app-guest',
  imports:[HostedComponent,OpeningComponent,DetailsComponent,RouterLink],
  template:`
    <main tabindex="-1" id="main">
      @if (event(); as card) {
        @if (card.site) {
          <app-hosted [card]="card" [context]="{guestId:loadedId}" />
        } @else if (show()) {
          <div class="cinema"><app-opening [card]="card" [musicEnabled]="card.music" [guest]="true"
            (done)="show.set(false)" /></div>
        } @else {
          <button (click)="replay()">↻ Replay opening</button>
          <app-event-details [card]="card" [context]="{guestId:loadedId}" />
        }
      } @else { <p role="status">{{ status() }}</p>
        @if (failed()) {
          <p>Check with your host for the latest invitation link. If you already have it, try again.</p>
          <button (click)="load()">Retry</button>
          <a class="studio-link" routerLink="/contact">Contact the studio</a>
        } }
      <p><a routerLink="/terms" fragment="copyright" class="studio-link">Report copyright concerns</a></p>
    </main>
  `,
  styles:`
    :host:has(app-hosted) {background:#eee8dc} main:has(app-hosted) {max-width:38rem}
    :host { background:#300b17 url('/assets/images/silk.webp') center/cover fixed; display:block; min-height:100svh; }
    main { max-width:30rem; margin:auto; text-align:center; background:#fffbf4; box-shadow:0 0 80px #36142255; }
    .cinema { width:min(100%,56.25svh); aspect-ratio:9/16; margin:auto; }
    button,p { padding:1rem; color:#722237; }
  `,
})
export default class GuestComponent implements OnChanges {
  readonly key=input<string>();
  constructor() {
    const meta=inject(Meta);
    const tag=meta.addTag({name:'robots',content:'noindex, nofollow'},true);
    inject(DestroyRef).onDestroy(()=>{
      if (tag) meta.removeTagElement(tag);
    });
  }
  readonly id = input.required<string>();
  protected readonly event = signal<Invitation | null>(null);
  protected readonly status = signal('Loading invitation…');
  protected readonly show = signal(true);
  protected loadedId = '';
  protected readonly failed = signal(false);
  private revision = 0;
  ngOnChanges() { void this.load(); }

  protected async load() {
    const revision = ++this.revision;
    const id = this.id();
    this.event.set(null);
    this.failed.set(false);
    this.status.set('Loading invitation…');
    this.show.set(!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
    try {
      if (!/^[\w-]+$/.test(id)) throw Error('This invitation link is unavailable.');
      const key=this.key();
      const card = await request<Invitation>('guest/'+encodeURIComponent(id)+(key?'/'+encodeURIComponent(key):''));
      if (card.guestInfo) card.guestInfo.key=key;
      if (revision !== this.revision) return;
      this.loadedId = id;
      this.event.set(restoreCard(card));
    } catch (err) {
      if (revision !== this.revision) return;
      this.failed.set(true);
      this.status.set(message(err));
    }
  }
  protected replay() { this.show.set(true); window.scrollTo(0,0); }
}
