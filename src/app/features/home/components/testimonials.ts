import { ChangeDetectionStrategy, Component } from '@angular/core';
import { PageContainerComponent } from '../../../shared/ui/page-container';
import { SectionHeadingComponent } from '../../../shared/ui/section-heading';
import { ReusableCardComponent } from '../../../shared/ui/reusable-card';

@Component({
  selector: 'app-testimonials',
  imports: [PageContainerComponent, SectionHeadingComponent, ReusableCardComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="studio-section" aria-labelledby="reviews">
      <app-page-container>
        <div data-reveal>
          <p class="eyebrow">Demo testimonials</p>
          <h2 appSectionHeading id="reviews">Moments Made <em class="invitation-type">More Special</em></h2>
        </div>
        <div class="three-up">
          @for (quote of quotes; track quote.name) {
            <figure data-reveal>
              <app-card>
                <span aria-hidden="true">“</span>
                <blockquote>{{ quote.text }}</blockquote>
                <figcaption>{{ quote.name }} <p>{{ quote.event }}</p></figcaption>
              </app-card>
            </figure>
          }
        </div>
      </app-page-container>
    </section>
  `,
  styles: `
    app-card { height: 100%; display: flex; flex-direction: column; align-items: center; }
    span { font: 4.5rem/1 var(--font-heading); color: var(--color-champagne); height: 3rem; }
    blockquote { font: italic 500 1.55rem/1.3 var(--font-invitation); margin-bottom: 1.5rem; }
    figcaption { margin-top: auto; font-size: 0.9rem; font-weight: 550; }
    p { font-size: 0.8125rem; font-weight: 400; }
  `,
})
export class TestimonialsComponent {
  protected readonly quotes = [
    { name: 'Anika & Dev', event: 'Royal Wedding', text: 'The little palace on our invitation reminded us of the courtyard where we first met.' },
    { name: 'Maya R.', event: 'Modern Minimal', text: 'We wanted just our names, a date and a little room to breathe. The design felt like us.' },
    { name: 'Riya S.', event: 'Luxury Floral', text: 'My mum noticed right away that the roses matched the ones in her wedding bouquet.' },
  ];
}
