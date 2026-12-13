import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NavigationLink } from '../../../core/navigation';
import { BrandLogoComponent } from '../../ui/brand-logo';
import { PageContainerComponent } from '../../ui/page-container';

@Component({
  selector: 'app-site-footer',
  imports: [RouterLink, BrandLogoComponent, PageContainerComponent],
  templateUrl: './site-footer.html',
  styleUrl: './site-footer.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SiteFooterComponent {
  protected readonly links: readonly NavigationLink[] = [
    { label: 'Home', path: '/' },
    { label: 'Templates', path: '/templates' },
    { label: 'About Us', path: '/about' },
    { label: 'Contact', path: '/contact' },
    { label: 'Privacy Policy', path: '/privacy' },
    { label: 'Terms and Conditions', path: '/terms' },
  ];
  protected readonly year = new Date().getFullYear();
}
