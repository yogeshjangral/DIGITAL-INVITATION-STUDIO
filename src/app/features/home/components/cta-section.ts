import { ChangeDetectionStrategy, Component } from '@angular/core';
import { PageContainerComponent } from '../../../shared/ui/page-container';
import { SectionHeadingComponent } from '../../../shared/ui/section-heading';
import { RouterLink } from '@angular/router';
import { IconComponent } from '../../../shared/ui/icon';
import { PrimaryButtonComponent } from '../../../shared/ui/buttons';

@Component({
  selector: 'app-cta-section',
  imports: [PageContainerComponent, SectionHeadingComponent, RouterLink, IconComponent, PrimaryButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="studio-section" aria-labelledby="start">
      <app-page-container>
        <div data-reveal>
          <h2 appSectionHeading id="start">Make Your Special Moments <em class="invitation-type">Unforgettable.</em></h2>
          <p class="section-intro">Start creating a beautiful invitation for your next celebration.</p>
          <a appPrimaryButton routerLink="/editor">Create Your Invitation <app-icon name="arrow" /></a>
        </div>
      </app-page-container>
    </section>
  `,
  styles: `
    section {
      background: var(--color-ivory) url('/assets/images/stationery.webp') center / cover no-repeat;
      min-height: 29vw; display: grid; align-items: center;
    }
    h2 { max-width: 14em; margin: auto; }
    em { display: block; }
    a { margin-top: 1.8rem; }
    @media (max-width: 48rem) {
      section {
        background-image: linear-gradient(#fffaf0a3,#fffaf0a3),url('/assets/images/stationery-mobile.webp');
        padding-block: 6rem;
      }
    }
  `,
})
export class CtaSectionComponent {}
