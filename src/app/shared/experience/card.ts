import { Component, input } from '@angular/core';
import { petalSeal } from './ornament';
import { DatePipe } from '@angular/common';
import type { Invitation } from '../../core/invitations';

@Component({
  selector: 'app-card-face',
  imports: [DatePipe],

  template: `
    <article [class]="card().theme">
      <small>{{ card().occasion }}</small>
      <h2 [style.font-size]="card().names.length > 26 ? '7.5cqw' : card().names.length > 17 ? '9cqw' : null">{{ card().names }}</h2>
      <svg class="ornament" width="1em" height="1em" viewBox="-24 -24 48 48" fill="currentColor" aria-hidden="true"><path [attr.d]="seal"/></svg>
      <p>{{ card().date | date:'d MMMM yyyy' }}</p>
      <p [style.font-size]="card().venue.length > 32 ? '3.4cqw' : null">{{ card().venue }}</p>
    </article>
  `,
  styles: `
    :host { display:block; container-type:inline-size; }
    article { display:flex; flex-direction:column; align-items:center; justify-content:center;
      background-size:100% 100%; aspect-ratio:2/3; text-align:center; padding:15% 13% 16%;
      color:#622535; overflow-wrap:anywhere; }
    .swans, .coast, .jali { padding:28% 15% 47%; color:#fff8e3; }
    .swans { background-image:url('/assets/images/swans.webp'); }
    .coast { background-image:url('/assets/images/coast.webp'); color:#153f52; }
    .jali { background-image:url('/assets/images/jali.webp'); }
    :is(.swans,.jali,.coast) h2 { font-size:11cqw; }
    :is(.swans,.jali) .ornament { color:#ffda99; }
    .garden { background-image:url('/assets/images/garden.webp'); }
    .linen { background-image:url('/assets/images/linen.webp'); color:#413c33; }
    .palace { background-image:url('/assets/images/palace.webp'); padding:15% 13% 39%; color:#784820; }
    small { font:550 3cqw/1.5 var(--font-sans); letter-spacing:0.22em; text-transform:uppercase; }
    h2 { margin-top:4cqw; font:italic 550 13cqw/0.98 var(--font-invitation); max-width:100%; }
    .linen h2 { font:450 10cqw/1.15 var(--font-heading); }
    .ornament { font-size:5cqw; color:#be914d; margin:2cqw auto; }
    p { color:inherit; font:500 4.5cqw/1.55 var(--font-heading); max-width:100%; }
  `,
})
export class CardComponent {
  protected readonly seal = petalSeal;
  readonly card = input.required<Invitation>();
}
