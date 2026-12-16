import { RouterLink } from '@angular/router';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { PageContainerComponent } from '../../../shared/ui/page-container';
import { SectionHeadingComponent } from '../../../shared/ui/section-heading';
import { ReusableCardComponent } from '../../../shared/ui/reusable-card';
import { IconComponent } from '../../../shared/ui/icon';

@Component({
  selector: 'app-pricing-section',
  imports: [RouterLink, PageContainerComponent, SectionHeadingComponent, ReusableCardComponent, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="studio-section" aria-labelledby="plans">
      <app-page-container>
        <div data-reveal>
          <p class="eyebrow">Pricing</p>
          <h2 appSectionHeading id="plans">Choose the <em class="invitation-type">Perfect Plan</em></h2>
          <p class="section-intro">Design and share locally at no charge. Custom work starts with a brief.</p>
        </div>
        <div class="three-up">
          @for (plan of plans; track plan.name) {
            <article data-reveal>
              <app-card [class.premium]="plan.name === 'Invitation website'">
                <h3>{{ plan.name }}</h3>
                <p class="price">{{ plan.price }}</p>
                <ul>
                  @for (feature of plan.features; track feature) {
                    <li><app-icon name="check" />{{ feature }}</li>
                  }
                </ul>
                <a class="studio-link" [routerLink]="plan.link"
                   [queryParams]="plan.link === '/contact' ? {custom:'yes'} : {}">{{ plan.action }} ↗</a>
              </app-card>
            </article>
          }
        </div>
      </app-page-container>
    </section>
  `,
  styles: `
    app-card { text-align: left; height: 100%; }
    .price { font: italic 500 clamp(2rem, 3vw, 3rem) var(--font-invitation); color: var(--color-gold-ink); margin-block: 0.8rem 1.5rem; }
    .premium { background: var(--color-charcoal); color: white; border-color: var(--color-champagne); }
    .premium a,.premium .price, .premium app-icon { color: #e3c58b; }
    ul { padding-top: 1.5rem; border-top: 1px solid #b996584f; }
    li { display: flex; gap: 0.7rem; font-size: 0.92rem; margin-bottom: 0.8rem; }
    app-icon { color: var(--color-gold-ink); }
  `,
})
export class PricingSectionComponent {
  protected readonly plans = [
    { name:'Digital card', price:'Free', link:'/templates', action:'Choose a design', features:['Illustrated stationery', 'Personal message', 'PNG download'] },
    { name:'Invitation website', price:'Free', link:'/editor', action:'Create an invitation', features:['Animated opening and guest page','Schedule, map and music','RSVP and plus-one tracking'] },
    { name:'Custom', price:'By request', link:'/contact', action:'Send a brief', features:['Personal design brief', 'Studio conversation', 'Request tracking'] },
  ];
}
