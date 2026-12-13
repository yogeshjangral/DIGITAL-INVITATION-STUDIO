import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SecondaryButtonComponent } from '../ui/buttons';
import { PageContainerComponent } from '../ui/page-container';
import { ReusableCardComponent } from '../ui/reusable-card';
import { SectionHeadingComponent } from '../ui/section-heading';

@Component({
  selector: 'app-placeholder-page',
  imports: [
    RouterLink,
    PageContainerComponent,
    ReusableCardComponent,
    SectionHeadingComponent,
    SecondaryButtonComponent,
  ],
  host: { class: 'grid place-items-center py-16 text-center' },
  template: `
    <app-page-container>
      <app-card class="mx-auto max-w-2xl">
        <h1 appSectionHeading>{{ heading() }}</h1>
        <p class="mt-3 mb-6">{{ message() }}</p>
        <a appSecondaryButton routerLink="/">Back to Home</a>
      </app-card>
    </app-page-container>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export default class PlaceholderPageComponent {
  readonly heading = input.required<string>();
  readonly message = input.required<string>();
}
