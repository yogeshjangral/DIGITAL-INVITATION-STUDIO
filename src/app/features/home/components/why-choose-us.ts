import { ChangeDetectionStrategy, Component } from '@angular/core';
import { PageContainerComponent } from '../../../shared/ui/page-container';
import { SectionHeadingComponent } from '../../../shared/ui/section-heading';
import { IconComponent } from '../../../shared/ui/icon';

@Component({
  selector: 'app-why-choose-us',
  imports: [PageContainerComponent, SectionHeadingComponent, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="studio-section" aria-labelledby="benefits">
      <app-page-container>
        <div data-reveal>
          <p class="eyebrow">Why choose us</p>
          <h2 appSectionHeading id="benefits">Everything You Need for a <em class="invitation-type">Perfect Invitation</em></h2>
        </div>
        <ul>
          @for (benefit of benefits; track benefit.title) {
            <li data-reveal>
              <app-icon [name]="benefit.icon" />
              <div><h3>{{ benefit.title }}</h3><p>{{ benefit.note }}</p></div>
            </li>
          }
        </ul>
      </app-page-container>
    </section>
  `,
  styles: `
    ul { margin-top: 3rem; text-align: left; display: grid; grid-template-columns: repeat(3,1fr);
      gap: 2.5rem 4vw; }
    li { display: flex; gap: 1rem; }
    app-icon { width: 2rem; align-self: flex-start; color: var(--color-gold-ink); }
    h3 { font-size: 1.35rem; }
    p { margin-top: 0.5rem; font-size: 0.9rem; }
    @media (max-width: 64rem) { ul { grid-template-columns: 1fr 1fr; } }
    @media (max-width: 42rem) { ul { grid-template-columns: 1fr; gap: 1.6rem; } }
  `,
})
export class WhyChooseUsComponent {
  protected readonly benefits = [
    { icon: 'gem', title: 'Premium Designs', note: 'Illustrated florals, intricate borders and refined typography.' },
    { icon: 'feather', title: 'Easy Customization', note: 'Bring your own words and favourite photos to the design.' },
    { icon: 'eye', title: 'Real-Time Preview', note: 'See how each detail fits as you make changes.' },
    { icon: 'download', title: 'High-Quality Downloads', note: 'Keep a crisp copy of your finished invitation.' },
    { icon: 'phone', title: 'Mobile-Friendly Invitations', note: 'Give guests a beautiful view on their phones.' },
    { icon: 'share', title: 'Easy Digital Sharing', note: 'Reach loved ones wherever they live.' },
  ] as const;
}
