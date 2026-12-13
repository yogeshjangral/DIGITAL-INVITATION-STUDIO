import { ChangeDetectionStrategy, Component, input } from '@angular/core';

const paths = {
  arrow: 'M3 12h17m-6-6 6 6-6 6',
  feather: 'M3 21 16 8M6 18l.8-7L15 3a4.25 4.25 0 0 1 6 6l-4 4h-4l2 2-3 3H6Z',
  eye: 'M1.5 12C5 5 9 5 12 5s7 0 10.5 7C19 19 15 19 12 19S5 19 1.5 12ZM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  design: 'M3 3h7v8H3ZM14 3h7v5h-7ZM3 15h7v6H3ZM14 12h7v9h-7Z',
  share: 'M9 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM21 5a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM21 19a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM9 10.5l6-4M9 13.5l6 4',
  gem: 'M2 9l5-6h10l5 6-10 12ZM2 9h20M12 21 8 9l4-6 4 6-4 12',
  phone: 'M7 2h10q2 0 2 2v16q0 2-2 2H7q-2 0-2-2V4q0-2 2-2ZM11 18h2M10 5h4',
  download: 'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
  replay: 'M4 10a8 8 0 1 1 1 7M4 4v6h6',
  check: 'M4 12l5 5L20 6',
  plus: 'M4 12h16M12 4v16',
  mail: 'M3 5h18v14H3ZM3 6l9 7 9-7',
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
