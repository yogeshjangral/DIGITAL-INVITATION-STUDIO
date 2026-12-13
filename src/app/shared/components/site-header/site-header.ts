import { Studio } from '../../../core/studio';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  signal, inject,
  viewChild,
} from '@angular/core';
import { IsActiveMatchOptions, RouterLink, RouterLinkActive } from '@angular/router';
import { navigation } from '../../../core/navigation';
import { BrandLogoComponent } from '../../ui/brand-logo';
import { PrimaryButtonComponent } from '../../ui/buttons';
import { PageContainerComponent } from '../../ui/page-container';

@Component({
  selector: 'app-site-header',
  imports: [
    RouterLink, RouterLinkActive, BrandLogoComponent,
    PrimaryButtonComponent, PageContainerComponent,
  ],
  templateUrl: './site-header.html',
  styleUrl: './site-header.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SiteHeaderComponent {
  protected readonly studio = inject(Studio);
  protected readonly links = navigation;
  protected readonly pageMatch: IsActiveMatchOptions = {
    paths: 'exact', queryParams: 'ignored', matrixParams: 'ignored', fragment: 'exact',
  };
  protected readonly sectionMatch: IsActiveMatchOptions = { ...this.pageMatch, paths: 'subset' };
  protected readonly menuOpen = signal(false);
  private readonly menuButton = viewChild.required<ElementRef<HTMLButtonElement>>('toggle');

  protected onFocusOut(event: FocusEvent): void {
    if (event.relatedTarget instanceof Node && event.currentTarget instanceof HTMLElement
        && !event.currentTarget.contains(event.relatedTarget)) {
      this.closeMenu();
    }
  }

  protected toggleMenu(): void {
    this.menuOpen.update(open => !open);
  }

  protected closeMenu(restoreFocus = false): void {
    if (!this.menuOpen()) return;
    this.menuOpen.set(false);
    if (restoreFocus) this.menuButton().nativeElement.focus();
  }
}
