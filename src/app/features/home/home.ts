import { FaqSectionComponent } from './components/faq-section';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { occasions } from '../../core/invitations';
import { HeroSectionComponent } from './components/hero-section';
import { NewsletterSectionComponent } from './components/newsletter-section';
import { PalaceComponent } from './components/palace';
import { SampleComponent } from './components/sample';

@Component({
  selector: 'app-home',
  imports: [FaqSectionComponent, RouterLink, PalaceComponent, HeroSectionComponent, SampleComponent, NewsletterSectionComponent],
  templateUrl: './home.html',
  styleUrl: './home.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export default class HomeComponent {
  protected readonly occasions = occasions;
}
