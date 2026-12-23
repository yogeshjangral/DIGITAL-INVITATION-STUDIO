import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'button[appPrimaryButton], a[appPrimaryButton]',
  host: { class: 'button button-primary' },
  template: '<ng-content />',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PrimaryButtonComponent {}

@Component({
  selector: 'button[appSecondaryButton], a[appSecondaryButton]',
  host: { class: 'button button-secondary' },
  template: '<ng-content />',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SecondaryButtonComponent {}
