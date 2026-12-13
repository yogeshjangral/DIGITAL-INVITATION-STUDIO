import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet, RouterLink } from '@angular/router';
import { BrandLogoComponent } from '../../shared/ui/brand-logo';
import { PageContainerComponent } from '../../shared/ui/page-container';

@Component({
  selector: 'app-customer-layout',
  imports: [RouterOutlet, RouterLink, BrandLogoComponent, PageContainerComponent],
  host: { class: 'layout' },
  template: `
    <header class="border-b border-beige bg-white">
      <app-page-container class="flex flex-wrap items-center justify-between gap-3 py-5">
        <app-brand-logo />
        <a class="studio-link" routerLink="/dashboard">My Studio</a>
      </app-page-container>
    </header>
    <main id="main" tabindex="-1"><router-outlet /></main>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export default class CustomerLayoutComponent {}
