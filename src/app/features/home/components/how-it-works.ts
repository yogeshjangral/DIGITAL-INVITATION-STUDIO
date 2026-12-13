import { ChangeDetectionStrategy, Component } from '@angular/core';
import { PageContainerComponent } from '../../../shared/ui/page-container';
import { SectionHeadingComponent } from '../../../shared/ui/section-heading';
import { ReusableCardComponent } from '../../../shared/ui/reusable-card';
import { IconComponent } from '../../../shared/ui/icon';

@Component({
  selector: 'app-how-it-works',
  imports: [PageContainerComponent, SectionHeadingComponent, ReusableCardComponent, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="studio-section" aria-labelledby="steps">
      <app-page-container>
        <h2 data-reveal appSectionHeading id="steps">Create Your Invitation in <em class="invitation-type">Three Simple Steps</em></h2>
        <ol class="three-up">
          @for (step of steps; track step.name) {
            <li data-reveal>
              <app-card>
                <span>0{{ $index + 1 }}</span>
                <app-icon [name]="step.icon" />
                <h3>{{ step.name }}</h3>
                <p>{{ step.text }}</p>
              </app-card>
            </li>
          }
        </ol>
      </app-page-container>
    </section>
  `,
  styles: `
    ol { position: relative; }
    li { position: relative; }
    app-card { height: 100%; }
    span { position: absolute; top: 1rem; left: 1.35rem;
      color: var(--color-gold-ink); font: italic 500 1.55rem var(--font-invitation); }
    app-icon { width: 2.4rem; margin: 1.25rem auto; color: var(--color-gold-ink); }
    p { max-width: 19rem; margin: 0.9rem auto; font-size: 0.9375rem; }
    @media (min-width: 48rem) {
      ol::before { content: ''; position: absolute; top: 50%; inset-inline: 5%;
        border-top: 1px solid var(--color-champagne); }
    }
  `,
})
export class HowItWorksComponent {
  protected readonly steps = [
    { name: 'Choose Your Design', icon: 'design', text: 'Browse our premium invitation templates and select your favourite design.' },
    { name: 'Make It Yours', icon: 'feather', text: 'Add your names, event details, photos, and personalized message.' },
    { name: 'Download and Share', icon: 'share', text: 'Download your invitation in high quality and share it with your guests.' },
  ] as const;
}
