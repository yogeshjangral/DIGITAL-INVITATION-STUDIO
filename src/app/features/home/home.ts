import { ViewportScroller } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { afterNextRender, ChangeDetectionStrategy, Component, DestroyRef, inject } from '@angular/core';
import { HeroSectionComponent } from './components/hero-section';
import { FeaturedTemplatesComponent } from './components/featured-templates';
import { CategorySectionComponent } from './components/category-section';
import { HowItWorksComponent } from './components/how-it-works';
import { WhyChooseUsComponent } from './components/why-choose-us';
import { InvitationShowcaseComponent } from './components/invitation-showcase';
import { TestimonialsComponent } from './components/testimonials';
import { PricingSectionComponent } from './components/pricing-section';
import { FaqSectionComponent } from './components/faq-section';
import { CtaSectionComponent } from './components/cta-section';
import { NewsletterSectionComponent } from './components/newsletter-section';
import { HomeMotionDirective } from './home-motion';

@Component({
  selector: 'app-home',
  imports: [
    HeroSectionComponent,
    FeaturedTemplatesComponent,
    CategorySectionComponent,
    HowItWorksComponent,
    WhyChooseUsComponent,
    InvitationShowcaseComponent,
    TestimonialsComponent,
    PricingSectionComponent,
    FaqSectionComponent,
    CtaSectionComponent,
    NewsletterSectionComponent,
  ],
  hostDirectives: [HomeMotionDirective],
  templateUrl: './home.html',
  styleUrl: './home.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export default class HomeComponent {
  constructor() {
    const route = inject(ActivatedRoute);
    const viewport = inject(ViewportScroller);
    const destroy = inject(DestroyRef);

    // On a direct section link the local fonts can change line wrapping after the router scrolls.
    afterNextRender(async () => {
      const anchor = route.snapshot.fragment;
      if (!anchor || !document.fonts) return;
      await document.fonts.ready;
      if (!destroy.destroyed && route.snapshot.fragment === anchor) {
        viewport.scrollToAnchor(anchor);
      }
    });
  }
}
