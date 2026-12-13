import { ChangeDetectionStrategy, Component } from '@angular/core';
import { PageContainerComponent } from '../../../shared/ui/page-container';
import { RouterLink } from '@angular/router';
import { IconComponent } from '../../../shared/ui/icon';
import { PrimaryButtonComponent, SecondaryButtonComponent } from '../../../shared/ui/buttons';

import { OpeningComponent } from '../../../shared/experience/opening';
import { DetailsComponent } from '../../../shared/experience/details';
import { sample } from '../../../core/invitations';

@Component({
  selector: 'app-hero-section',
  imports: [OpeningComponent, DetailsComponent, PageContainerComponent, RouterLink, IconComponent, PrimaryButtonComponent, SecondaryButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section aria-labelledby="hero-title">
      <picture><img src="assets/images/silk.webp" alt="" fetchpriority="high"></picture>
      <app-page-container>
        <div class="copy">
          <p class="eyebrow">3D digital invitations</p>
          <h1 id="hero-title"><span>Every Invitation</span> <span>Tells <em class="invitation-type">a Story.</em></span></h1>
          <p class="intro">Create beautiful, personalized invitations with a cinematic opening, event details and guest replies in one link.</p>
          <div class="actions">
            <a appPrimaryButton routerLink="/templates">Explore Templates <app-icon name="arrow" /></a>
            <a appSecondaryButton routerLink="/editor"><app-icon name="feather" /> Create Your Invitation</a>
          </div>
          <a class="custom" routerLink="/contact" [queryParams]="{custom: 'yes'}">Request a custom design ↗</a>
        </div>
        <div class="demo">
          <figure>
            <div class="phone">
              <app-opening [autoplay]="true" [card]="demo" [teaser]="true" (done)="details.scrollIntoView({block:'center'})" />
            </div>
            <figcaption>01 · The 3D opening</figcaption>
          </figure>
          <figure #details>
            <div class="phone">
              <div class="scroll" tabindex="0" aria-label="Sample invitation. Scroll for details and RSVP">
                <app-event-details [card]="demo" />
              </div>
            </div>
            <figcaption>02 · Scroll the invite ↓</figcaption>
          </figure>
          <a class="full" routerLink="/preview/ruby-hour">Open full experience ↗</a>
        </div>
      </app-page-container>
      <div class="glints" aria-hidden="true"><i></i><i></i><i></i></div>
    </section>
  `,
  styles: `
    section { overflow:clip; position:relative; isolation:isolate; background:#fcf6ec; }
    picture, .glints { position:absolute; inset:0; z-index:-1; pointer-events:none; }
    picture img { width:100%; height:100%; object-fit:cover; }
    app-page-container { display:grid; grid-template-columns: 46% 54%; align-items:center; padding-block:clamp(3.25rem,5vw,5rem); }
    .copy { padding-right:1rem; }
    .eyebrow { justify-content:flex-start; margin-bottom:1.4rem; }
    .eyebrow::after { display:none; }
    h1 { font-size:clamp(3rem,5.08vw,4.85rem); font-weight:450; line-height:1.08; letter-spacing:-0.045em; }
    h1 span { display:block; }
    em { font-size:1.18em; color:#8a243b; letter-spacing:-0.03em; }
    .intro { max-width:30rem; margin-block:1.5rem 2rem; font-size:clamp(1rem,1.22vw,1.16rem); color:#524b43; }
    .actions { display:flex; flex-wrap:wrap; gap:0.8rem; }
    .button { min-height:3.3rem; }
    .button-secondary { color:var(--color-charcoal); background:#fffaf2ce; }
    .button-secondary:hover { background:white; }
    .demo { display:grid; justify-content:center; grid-template-columns:repeat(2,min(42%,15.25rem)); gap:1.15rem 6%; }
    .phone { position:relative; width:100%; aspect-ratio:0.53; padding:6px; background:linear-gradient(120deg,#dac3ab,#665950,#efe1ce,#9c826a);
      border-radius:16% / 8.5%; box-shadow:0 20px 36px #47231340, 0 2px 5px #2914094d, inset 0 0 1px 1px #705545; }
    .phone::before { content:''; position:absolute; z-index:2; top:4%; left:35%; width:30%; height:3.4%;
      border-radius:40px; background:#211c1b; pointer-events:none; }
    .scroll, app-opening { display:block; border:4px solid #241e1c; border-radius:14% / 7%; width:100%; height:100%; overflow:hidden; }
    .scroll { position:absolute; inset:6px; width:auto; height:auto; overflow-y:auto; scrollbar-width:none;
      background:#fff7ea; font-size:0.8rem; padding-top:15%; }
    app-opening { position:absolute; inset:6px; width:auto; height:auto; }
    figcaption { padding:0.42rem 0.5rem; border-radius:2rem; background:#fffaf1e0; text-align:center; margin-top:0.9rem; font-size:0.76rem; letter-spacing:0.02em; font-weight:550; }
    .full,.custom { color:#791b32; font-size:0.875rem; font-weight:550; text-decoration:underline;
      text-underline-offset:5px; display:inline-block; padding-block:0.8rem; }
    .full { grid-column:1/-1; justify-self:center; background:#fffbf1f2; padding-inline:1.25rem; border-radius:2rem; }
    .custom { margin-top:0.75rem; }
    i { position:absolute; width:1.5rem; aspect-ratio:1; background:#ba8b46;
      clip-path: polygon(50% 0,60% 40%,100% 50%,60% 60%,50% 100%,40% 60%,0 50%,40% 40%); }
    i:first-child { top:18%; left:46%; }
    i:nth-child(2) { top:84%; left:55%; width:1rem; }
    i:last-child { top:28%; left:93%; background:#fff7df; }
    @media (max-width:70rem) {
      .button { padding-inline:0.9rem; font-size:0.81rem; min-height:3rem; }
      .actions { gap:0.5rem; }
      .copy { padding:0; }
    }
    @media (max-width:58rem) {
      picture { top:auto; height:63%; mask-image:linear-gradient(transparent, black 30%); }
      picture img { object-position:82% center; }
      app-page-container { grid-template-columns:100%; text-align:center; gap:1.6rem; padding-block:2.6rem; }
      .eyebrow,.actions { justify-content:center; }
      h1 { font-size:clamp(2.45rem,10vw,4rem); }
      .intro { margin:1.1rem auto 1.5rem; font-size:0.96rem; }
      .demo { grid-template-columns:repeat(2,min(48%,13rem)); column-gap:4%; }
      figcaption { font-size:0.71rem; margin-top:0.7rem; padding:0.45rem 0.2rem; background:#fffaf1db; border-radius:1rem; }
      .phone { padding:4px; }
      .scroll,app-opening { border-width:2px; inset:4px; }
      .glints { display:none; }
    }
    @media (max-width:30rem) {
      .button { padding-inline:0.55rem; font-size:0.76rem; }
      .button app-icon { display:none; }
      .custom { margin:0.3rem 0 0; }
      app-page-container { gap:0.75rem; }
      figcaption { font-size:0.65rem; }
    }
  `,
})
export class HeroSectionComponent {
  protected readonly demo = sample('ruby-hour');
}
