import { ChangeDetectionStrategy, Component } from '@angular/core';
import { PageContainerComponent } from '../../../shared/ui/page-container';
import { SectionHeadingComponent } from '../../../shared/ui/section-heading';
import { RouterLink } from '@angular/router';
import { IconComponent } from '../../../shared/ui/icon';
import { occasions } from '../../../core/invitations';

@Component({
  selector: 'app-category-section',
  imports: [PageContainerComponent, SectionHeadingComponent, RouterLink, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="studio-section" aria-labelledby="occasions">
      <app-page-container>
        <div data-reveal>
          <p class="eyebrow">Browse by occasion</p>
          <h2 appSectionHeading id="occasions">Find the <em class="invitation-type">Perfect Invitation</em></h2>
        </div>
        <div class="categories">
          @for (occasion of categories; track occasion.id) {
            <article data-reveal>
              <a routerLink="/templates" [queryParams]="{ category: occasion.id }">
                <img [src]="'assets/images/art-' + occasion.id + '.webp'" alt="" loading="lazy" width="320" height="315">
                <h3>{{ occasion.name }}</h3>
                <p>{{ occasion.description }}</p>
                <span>Explore <app-icon name="arrow" /></span>
              </a>
            </article>
          }
        </div>
      </app-page-container>
    </section>
  `,
  styles: `
    .categories { display: flex; flex-wrap: wrap; justify-content: center; row-gap: 2rem; margin-top: 3rem; }
    article { width: calc(100% / 7); background: var(--color-ivory); }
    a { display: flex; flex-direction: column; align-items: center; height: 100%; }
    img { width: 70%; mix-blend-mode: multiply; transition: transform 400ms ease; }
    h3 { margin-top: 1rem; font-size: clamp(1.1rem, 1.4vw, 1.45rem); }
    p { font-size: 0.8125rem; margin: 0.4rem 0 0.15rem; }
    span { margin-top: auto; min-height: 44px; display: flex; align-items: center; gap: 0.35rem;
      font-size: 0.8125rem; font-weight: 550; color: var(--color-gold-ink); }
    app-icon { width: 1rem; }
    a:is(:hover,:focus-visible) img { transform: scale(1.06) rotate(-3deg); }
    a:is(:hover,:focus-visible) span { text-decoration: underline; }
    @media (max-width: 77rem) { article { width: 25%; } img { max-width: 9rem; } }
    @media (max-width: 45rem) { article { width: 50%; } .categories { row-gap: 1.25rem; } }
  `,
})
export class CategorySectionComponent {
  protected readonly categories = occasions;
}
