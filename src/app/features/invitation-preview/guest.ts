import { Component, OnInit, input, signal } from '@angular/core';
import { Invitation } from '../../core/invitations';
import { message, request } from '../../core/studio';
import { OpeningComponent } from '../../shared/experience/opening';
import { DetailsComponent } from '../../shared/experience/details';

@Component({
  selector:'app-guest',
  imports:[OpeningComponent,DetailsComponent],
  template:`
    <main tabindex="-1" id="main">
      @if (event(); as card) {
        @if (show()) {
          <div class="cinema"><app-opening [card]="card" [musicEnabled]="card.music" [guest]="true"
            (done)="show.set(false)" /></div>
        } @else {
          <button (click)="replay()">↻ Replay opening</button>
          <app-event-details [card]="card" [guestId]="id()" />
        }
      } @else { <p>{{ status() }}</p> }
    </main>
  `,
  styles:`
    :host { background:#300b17 url('/assets/images/silk.webp') center/cover fixed; display:block; min-height:100svh; }
    main { max-width:30rem; margin:auto; text-align:center; background:#fffbf4; box-shadow:0 0 80px #36142255; }
    .cinema { width:min(100%,56.25svh); aspect-ratio:9/16; margin:auto; }
    button,p { padding:1rem; color:#722237; }
  `,
})
export default class GuestComponent implements OnInit {
  readonly id = input.required<string>();
  protected readonly event = signal<Invitation | null>(null);
  protected readonly status = signal('Loading invitation…');
  protected readonly show = signal(true);
  async ngOnInit() {
    try { this.event.set(await request<Invitation>('guest/'+encodeURIComponent(this.id()))); }
    catch (err) { this.status.set(message(err)); }
  }
  protected replay() { this.show.set(true); window.scrollTo(0,0); }
}
