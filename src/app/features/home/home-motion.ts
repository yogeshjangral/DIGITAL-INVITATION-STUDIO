import { afterNextRender, DestroyRef, Directive, ElementRef, inject } from '@angular/core';
import { gsap } from 'gsap';

@Directive({ selector: '[appHomeMotion]' })
export class HomeMotionDirective {
  private readonly root = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  constructor() {
    const destroy = inject(DestroyRef);
    afterNextRender(() => {
      if (!window.matchMedia || !window.IntersectionObserver) return;
      const media = gsap.matchMedia();
      media.add('(prefers-reduced-motion: no-preference)', () => {
        const hero = gsap.utils.selector(this.root.querySelector('app-hero-section')!);
        gsap.timeline({ defaults: { ease: 'power3.out', duration: 0.85, clearProps: 'transform,opacity' } })
          .from(hero('picture'), { y: 18, opacity: 0.25, duration: 1.15 })
          .from(hero('.eyebrow'), { y: 10, opacity: 0 }, 0)
          .from(hero('h1 span'), { y: 30, opacity: 0, stagger: 0.12 }, 0.08)
          .from(hero('.intro'), { y: 16, opacity: 0 }, 0.26)
          .from(hero('.actions'), { y: 14, opacity: 0 }, 0.38);
        const shimmer = gsap.to(hero('.glints i'), {
          y: -12, opacity: 0.15, duration: 2.8, stagger: 0.7, ease: 'sine.inOut', repeat: -1, yoyo: true,
        });

        // Create every tween in the media context so a route or preference change reverts them.
        const reveals = new Map<Element, gsap.core.Tween>();
        const observer = new IntersectionObserver(entries => {
          for (const entry of entries) {
            if (entry.target.localName === 'app-hero-section') {
              shimmer.paused(!entry.isIntersecting);
            } else if (entry.isIntersecting) {
              reveals.get(entry.target)?.play();
              observer.unobserve(entry.target);
            }
          }
        });
        observer.observe(this.root.querySelector('app-hero-section')!);
        for (const element of this.root.querySelectorAll('[data-reveal]')) {
          reveals.set(element, gsap.from(element, {
            y: 22, opacity: 0.32, duration: 0.72, ease: 'power2.out',
            paused: true, clearProps: 'opacity,transform',
          }));
          observer.observe(element);
        }
        return () => observer.disconnect();
      });
      destroy.onDestroy(() => media.revert());
    });
  }
}
