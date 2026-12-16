import { ChangeDetectionStrategy, Component, input } from '@angular/core';

const paths = {
  arrow: 'M2.5 13h18Q16 11 14 6m6.5 7Q16 15 14 19',
  feather: 'M3 21Q9 14 16 9M6 17Q4 5 21 3q-1 7-5 9l-4 1 2 2q-4 3-8 2Z',
  eye: 'M2 13Q12 -2 22 13Q12 25 2 13ZM12 9a3.5 3.5 0 1 0 .1 0M12 2v2M4 5l1.5 1.5M20 5l-1.5 1.5',
  design: 'M3 21V6q0-3 3-3h6v18ZM12 6l6-2 4 13-10 3M6 8h3M6 12h2M16 10l1 4',
  share: 'M3 17Q4 8 14 8V3l8 8-8 7v-5Q7 13 3 20Z',
  gem: 'M2 10l6-7h8l6 7-10 11ZM2 10l7-1 3-6 3 6 7 1M9 9l3 12 3-12Z',
  phone: 'M8 2h8q3 0 3 4v12q0 4-3 4H8q-3 0-3-4V6q0-4 3-4ZM9 2l1 2h4l1-2M11 19h2',
  download: 'M12 2v14l-5-6m5 6 5-6M3 15q0 6 4 6h10q4 0 4-6',
  replay: 'M5 8q4-8 12-3t1 14q-7 5-13-2M4 3l1 6 6-1M11 10l4 3-4 2Z',
  check: 'M3 12q4 1 6 6Q15 8 21 5',
  plus: 'M3 12h18M12 3v18',
  mail: 'M5 5h14q3 0 3 3v8q0 3-3 3H5q-3 0-3-3V8q0-3 3-3ZM3 7l9 7 9-7M3 18l5-5m8 0 5 5',
};

@Component({
  selector: 'app-icon',
  host: { 'aria-hidden': 'true' },
  template: `
    <svg viewBox="0 0 24 24" width="100%" height="100%" fill="none" stroke="currentColor"
         stroke-linecap="round" stroke-linejoin="round" stroke-width="1.55">
      <path [attr.d]="icons[name()]" />
    </svg>
  `,
  styles: ':host { display: inline-block; width: 1.25rem; aspect-ratio: 1; flex-shrink: 0; }',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class IconComponent {
  readonly name = input.required<keyof typeof paths>();
  protected readonly icons = paths;
}
