import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { MatProgressSpinner } from '@angular/material/progress-spinner';

@Component({
  selector: 'app-loading-spinner',
  imports: [MatProgressSpinner],
  template: `
    <mat-spinner
      [diameter]="size()"
      [strokeWidth]="3"
      [attr.aria-label]="label()"
    />
  `,
  styles: `
    :host {
      display: inline-block;
      --mat-progress-spinner-active-indicator-color: var(--color-gold-ink);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoadingSpinnerComponent {
  readonly size = input(32);
  readonly label = input('Loading');
}
