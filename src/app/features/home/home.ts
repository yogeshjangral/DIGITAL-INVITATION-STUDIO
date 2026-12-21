import { PackagesComponent } from './components/packages';
import { FaqSectionComponent } from './components/faq-section';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { StudioIntroComponent } from './components/studio-intro';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { occasions } from '../../core/invitations';
import { HeroSectionComponent } from './components/hero-section';
import { NewsletterSectionComponent } from './components/newsletter-section';
import { PalaceComponent } from './components/palace';
import { SampleComponent } from './components/sample';

@Component({
  selector: 'app-home',
  imports: [PackagesComponent, StudioIntroComponent, FaqSectionComponent, RouterLink, PalaceComponent, HeroSectionComponent, SampleComponent, NewsletterSectionComponent],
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
  protected readonly occasions = occasions;
}
