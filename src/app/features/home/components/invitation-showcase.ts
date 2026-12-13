import { ChangeDetectionStrategy, Component, afterNextRender, DestroyRef, ElementRef, inject, signal, viewChild } from '@angular/core';
import { PageContainerComponent } from '../../../shared/ui/page-container';
import { SectionHeadingComponent } from '../../../shared/ui/section-heading';
import { IconComponent } from '../../../shared/ui/icon';
import { SecondaryButtonComponent } from '../../../shared/ui/buttons';
import { gsap } from 'gsap';

@Component({
  selector: 'app-invitation-showcase',
  imports: [PageContainerComponent, SectionHeadingComponent, IconComponent, SecondaryButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="studio-section" aria-labelledby="showcase-title">
      <app-page-container>
        <div data-reveal>
          <p class="eyebrow">The opening experience</p>
          <h2 appSectionHeading id="showcase-title">An Invitation <em class="invitation-type">Worth Opening</em></h2>
          <p class="section-intro">Break the seal for a glimpse of Aarav and Meera’s wedding invitation.</p>
          <button appSecondaryButton type="button" (click)="play()" [disabled]="playing()"
                  aria-controls="envelope">
            <app-icon [name]="opened() ? 'replay' : 'mail'" />
            {{ playing() ? 'Opening…' : staticOpen() ? 'Close invitation' : opened() ? 'Replay' : 'Open invitation' }}
          </button>
        </div>
        <div class="stage" #stage id="envelope" [class.still]="staticOpen()">
          <div class="envelope">
            <div class="letter" [attr.aria-hidden]="!opened()">
              <img src="assets/images/art-bouquet.webp" width="320" height="315" loading="lazy" alt="">
              <small>Together with their families</small>
              <strong class="invitation-type">Aarav &amp; Meera</strong>
              <span>invite you to celebrate their wedding</span>
              <small>12 December 2027 · Udaipur</small>
            </div>
            <div class="pocket"></div>
            <div class="flap"><div class="seal"><app-icon name="feather" /></div></div>
          </div>
        </div>
      </app-page-container>
    </section>
  `,
  styles: `
    section { background: radial-gradient(ellipse at 75% 40%, #fff9ee 5%, #f2e1d6 75%); }
    app-page-container { display: grid; align-items: center; grid-template-columns: 1fr 1fr; gap: 2rem; }
    h2 { max-width: 12em; margin: auto; }
    em { display: block; }
    .section-intro { max-width: 23rem; }
    button { margin-top: 1.8rem; background: #fffbf5; min-width: 12rem; }
    .stage {
      container-type: inline-size;
      position: relative;
      margin: 0 auto;
      width: min(90%, 29rem);
      aspect-ratio: 1.1;
    }
    .envelope, .letter, .flap, .pocket, .seal { position: absolute; }
    .envelope {
      top: 17%;
      width: 100%;
      height: 69%;
      background: linear-gradient(15deg,#b57967,#d49a8a);
      box-shadow: 0 5cqw 8cqw -3cqw #5b2c2352, 0 1cqw 1cqw #5b2c2321;
      border-radius: 1cqw;
    }
    .pocket {
      z-index: 3;
      inset: 0;
      background: linear-gradient(30deg,#ecc3b4,#d99e90);
      clip-path: polygon(0 0,50% 55%,100% 0,100% 100%,0 100%);
    }
    .pocket::after, .flap::before {
      content: '';
      position: absolute;
      inset: 0;
      clip-path: polygon(0 100%,50% 38%,100% 100%);
      background: linear-gradient(170deg,#cf9585,#ecc1b5);
    }
    .flap {
      z-index: 4;
      inset: 0 0 37%;
      transform-origin: top;
      filter: drop-shadow(0 0.7cqw 0.6cqw #6133203d);
    }
    .flap::before {
      clip-path: polygon(0 0,100% 0,52% 98%,50% 100%,48% 98%);
      background: linear-gradient(175deg,#f5cec2,#da9e91);
    }
    .seal {
      left: 42%;
      top: 73%;
      width: 16%;
      aspect-ratio: 1;
      border-radius: 45% 54% 48% 51%;
      background: linear-gradient(38deg,#a77131,#f5cd85 50%,#a9722a);
      box-shadow: inset 0 0 1cqw #704a16, inset 0 0.6cqw 0.5cqw #ffedb3, 0 1cqw 1cqw #704a1645;
      display: grid;
      place-items: center;
    }
    .seal app-icon {
      width: 80%;
      padding: 2cqw;
      border-radius: 100%;
      box-shadow: inset 0 0 1cqw #704a16, 0 0.3cqw 0.2cqw #ffdc8d;
      color: #93601c;
    }
    .letter {
      inset: 4% 5%;
      z-index: 2;
      display: grid;
      place-items: center;
      align-content: center;
      gap: 1.7cqw;
      background: #fffcf3;
      outline: 1px solid var(--color-champagne);
      outline-offset: -2.5cqw;
      box-shadow: var(--shadow-card);
      font: 3.6cqw var(--font-heading);
    }
    .letter img { width: 14cqw; mix-blend-mode: multiply; }
    strong { font-size: 9cqw; line-height: 1; }
    small { font: 500 2.3cqw var(--font-sans); letter-spacing: 0.14em; text-transform: uppercase; }
    small:last-child { color: var(--color-gold-ink); margin-top: 2cqw; }
    .still .envelope { transform: translateY(24%); }
    .still .flap { transform: rotateX(180deg); z-index: 1; }
    .still .seal { display: none; }
    .still .letter { transform: translateY(-56%); z-index: 5; }
    @media (max-width: 48rem) {
      app-page-container { grid-template-columns: minmax(0, 1fr); gap: 3rem; }
      .stage { width: min(100%, 24rem); }
    }
  `,
})
export class InvitationShowcaseComponent {
  protected readonly playing = signal(false);
  protected readonly opened = signal(false);
  protected readonly staticOpen = signal(false);
  private readonly stage = viewChild.required<ElementRef<HTMLElement>>('stage');
  private timeline?: gsap.core.Timeline;
  
  constructor() {
    const destroy = inject(DestroyRef);
    afterNextRender(() => {
      if (!window.matchMedia || !window.IntersectionObserver) return;
      const media = gsap.matchMedia();
      media.add('(prefers-reduced-motion: no-preference)', () => {
        const stage = this.stage().nativeElement;
        const select = gsap.utils.selector(stage);
        const timeline = gsap.timeline({
          paused: true,
          defaults: { ease: 'power2.inOut' },
          onStart: () => {
              this.opened.set(false);
              this.playing.set(true);
            },
          onComplete: () => {
            this.opened.set(true);
            this.playing.set(false);
          },
        });
        timeline
          .to(select('.seal'), { scale: 1.1, duration: 0.26 })
          .to(select('.seal'), { opacity: 0, y: 10, duration: 0.3 })
          .to(select('.envelope'), { yPercent: 24, duration: 1.05 }, '<')
          .to(select('.flap'), { rotationX: 180, duration: 1.1 }, '<')
          .set(select('.flap'), { zIndex: 1 }, '<0.55')
          .to(select('.letter'), { yPercent: -101, duration: 1.15 }, 1.37)
          .set(select('.letter'), { zIndex: 5 })
          .to(select('.letter'), { yPercent: -56, scale: 1.065, duration: 0.9, ease: 'power3.out' });
        this.staticOpen.set(false);
        this.timeline = timeline;
        if (this.opened()) timeline.progress(1);
        const observer = new IntersectionObserver(entries => {
          if (entries[0].isIntersecting) {
            observer.disconnect();
            if (!this.playing() && !this.opened()) timeline.play();
          }
        }, { threshold: 0.55 });
        observer.observe(stage);
        return () => {
          observer.disconnect();
          this.timeline = undefined;
          this.playing.set(false);
          this.staticOpen.set(this.opened());
        };
      });
      destroy.onDestroy(() => media.revert());
    });
  }
  
  protected play(): void {
    if (this.timeline) {
      this.timeline.restart();
    } else {
      this.staticOpen.update(value => !value);
      this.opened.set(this.staticOpen());
    }
  }
}
