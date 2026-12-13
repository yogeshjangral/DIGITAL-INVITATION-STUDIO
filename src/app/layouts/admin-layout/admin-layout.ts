import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { BrandLogoComponent } from '../../shared/ui/brand-logo';
import { PageContainerComponent } from '../../shared/ui/page-container';

@Component({
  selector: 'app-admin-layout',
  imports: [RouterOutlet, BrandLogoComponent, PageContainerComponent],
  host: { class: 'layout' },
  template: `
    <header class="border-b border-beige bg-beige text-charcoal">
      <app-page-container class="flex flex-wrap items-center justify-between gap-3 py-5">
        <app-brand-logo />
        <span class="text-sm font-medium">Administration</span>
      </app-page-container>
    </header>
    <main id="main" tabindex="-1"><router-outlet /></main>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export default class AdminLayoutComponent {}
