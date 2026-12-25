import { PackagesComponent } from './components/packages';
import { FaqSectionComponent } from './components/faq-section';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { StudioIntroComponent } from './components/studio-intro';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { VenueComponent } from '../../shared/experience/websites/cover';
import { tierFor } from '../../core/template-engine';
import { estimate } from '../../core/package-guide';
import { occasions, websites } from '../../core/invitations';
import { HeroSectionComponent } from './components/hero-section';


import { SampleComponent } from './components/sample';

@Component({
  selector: 'app-home',
  imports: [VenueComponent, PackagesComponent, StudioIntroComponent, FaqSectionComponent, RouterLink, HeroSectionComponent, SampleComponent],
  templateUrl: './home.html',
  styleUrl: './home.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export default class HomeComponent {
  // A lazy outlet can instantiate this page after NavigationEnd.
  private readonly router = inject(Router);
  protected readonly showIntro = signal(
    (this.router.currentNavigation() ?? this.router.lastSuccessfulNavigation())?.id === 1 && !inject(ActivatedRoute).snapshot.fragment &&
    window.matchMedia?.('(prefers-reduced-motion: no-preference)').matches === true
  );
  protected readonly featured=websites.filter(x=>['amber-stepwell','kite-picnic','orbit-of-roses'].includes(x.id));
  protected readonly tier=tierFor;
  protected readonly estimate=estimate;
  protected readonly occasions = occasions;
}
