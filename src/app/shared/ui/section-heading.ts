import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'h1[appSectionHeading], h2[appSectionHeading], h3[appSectionHeading]',
  host: { class: 'section-heading' },
  template: '<ng-content />',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SectionHeadingComponent {}
