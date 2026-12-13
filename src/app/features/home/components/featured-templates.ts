import { ChangeDetectionStrategy, Component } from '@angular/core';
import { PageContainerComponent } from '../../../shared/ui/page-container';
import { SectionHeadingComponent } from '../../../shared/ui/section-heading';
import { RouterLink } from '@angular/router';
import { ReusableCardComponent } from '../../../shared/ui/reusable-card';
import { IconComponent } from '../../../shared/ui/icon';
import { PrimaryButtonComponent, SecondaryButtonComponent } from '../../../shared/ui/buttons';
import { invitations } from '../../../core/invitations';

@Component({
  selector: 'app-featured-templates',
  imports: [PageContainerComponent, SectionHeadingComponent, RouterLink, ReusableCardComponent, IconComponent, PrimaryButtonComponent, SecondaryButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="studio-section" aria-labelledby="templates-heading">
      <app-page-container>
        <div data-reveal>
          <p class="eyebrow">Featured templates</p>
          <h2 appSectionHeading id="templates-heading">Designed for Your <em class="invitation-type">Special Moments</em></h2>
          <p class="section-intro">Discover beautifully crafted invitations for every celebration.</p>
        </div>
        <div class="three-up">
          @for (item of designs; track item.id) {
            <article data-reveal>
              <app-card>
                <a class="photo" [routerLink]="['/preview', item.id]" [attr.aria-label]="'View ' + item.name">
                  <img [src]="'assets/images/' + item.id + '.webp'" width="718" height="718"
                       [alt]="item.alt" loading="lazy">
                </a>
                <div class="info">
                  <div class="details"><span>{{ item.category }}</span><span>Free</span></div>
                  <h3>{{ item.name }}</h3>
                  <div class="links">
                    <a appSecondaryButton [routerLink]="['/preview', item.id]" [attr.aria-label]="'Preview ' + item.name">
                      <app-icon name="eye" /> Preview
                    </a>
                    <a appPrimaryButton [routerLink]="['/editor', item.id]" [attr.aria-label]="'Customize ' + item.name">
                      Customize <app-icon name="arrow" />
                    </a>
                  </div>
                </div>
              </app-card>
            </article>
          }
        </div>
      </app-page-container>
    </section>
  `,
  styles: `
    .studio-section { padding-top: clamp(3rem, 4.5vw, 5rem); }
    app-card.card {
      padding: 0;
      text-align: left;
      overflow: hidden;
      transition: transform 350ms ease, box-shadow 350ms ease, border-color 350ms ease;
    }
    .photo { display: block; overflow: hidden; }
    .photo:focus-visible { outline-offset: -5px; }
    img { width: 100%; transition: transform 700ms ease; }
    app-card:is(:hover,:focus-within) {
      transform: translateY(-5px);
      border-color: var(--color-champagne);
      box-shadow: 0 14px 32px #65431a22;
    }
    app-card:is(:hover,:focus-within) img { transform: scale(1.045); }
    .info { padding: clamp(1rem, 1.8vw, 1.65rem); }
    .details, .links { display: flex; align-items: center; justify-content: space-between; }
    .details { font-size: 0.78rem; color: var(--color-muted); margin-bottom: 0.4rem; }
    .details span:first-child { color: var(--color-gold-ink); font-weight: 550; }
    .links { margin-top: 1.4rem; gap: 0.6rem; }
    .button { padding-inline: 0.5rem; flex: 1; font-size: 0.8125rem; gap: 0.45rem; }
    @media (min-width: 48rem) and (max-width: 65rem), (max-width: 24rem) {
      .button app-icon { display: none; }
      .button { font-size: 0.75rem; }
    }
  `,
})
export class FeaturedTemplatesComponent {
  protected readonly designs = invitations;
}
