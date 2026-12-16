import { ChangeDetectionStrategy, Component, afterNextRender, DestroyRef, ElementRef, inject, signal, viewChild } from '@angular/core';
import { PageContainerComponent } from '../../../shared/ui/page-container';
import { SectionHeadingComponent } from '../../../shared/ui/section-heading';
import { IconComponent } from '../../../shared/ui/icon';
import { SecondaryButtonComponent } from '../../../shared/ui/buttons';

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
            {{ playing() ? 'Opening…' : opened() ? (animated() ? 'Replay' : 'Close invitation') : 'Open invitation' }}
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
  protected readonly animated = signal(false);
  private motion?: MediaQueryList;

  constructor() {
    const destroy = inject(DestroyRef);
    afterNextRender(() => {
      if (!window.matchMedia || !window.IntersectionObserver || !Element.prototype.animate) return;
      this.motion = matchMedia('(prefers-reduced-motion: reduce)');
      const stage = this.stage().nativeElement;
      this.animated.set(!this.motion.matches);
      const stop = () => {
        this.animated.set(!this.motion?.matches);
        stage.getAnimations({subtree:true}).forEach(a=>a.cancel());
        this.playing.set(false);
        this.staticOpen.set(this.opened());
      };
      const observer = new IntersectionObserver(entries=>{
        if(entries[0].isIntersecting) {
          observer.disconnect();
          if (!this.opened() && !this.playing() && !this.motion?.matches) this.play();
        }
      },{threshold:.55});
      observer.observe(stage);
      this.motion.addEventListener('change',stop);
      destroy.onDestroy(()=>{
        observer.disconnect();
        this.motion?.removeEventListener('change',stop);
        stop();
      });
    });
  }

  protected play() {
    if (!this.motion || this.motion.matches) {
      this.staticOpen.update(open=>!open);
      this.opened.set(this.staticOpen());
      return;
    }
    if (this.playing()) return;
    this.opened.set(false);
    this.playing.set(true);
    this.staticOpen.set(false);
    const stage=this.stage().nativeElement;
    const move=(part:string,frames:Keyframe[],duration:number,delay:number)=>
      stage.querySelector(part)!.animate(frames,{duration,delay,fill:'both',easing:'ease-in-out'});
    const seal=move('.seal',[{scale:1,opacity:1},{scale:1.1,opacity:1},{scale:1,opacity:0}],560,0);
    const envelope=move('.envelope',[{transform:'none'},{transform:'translateY(24%)'}],1050,260);
    const flap=move('.flap',[{transform:'rotateX(0)',zIndex:4},{transform:'rotateX(180deg)',zIndex:1}],1100,260);
    const letter=move('.letter',[
      {transform:'translateY(0)',zIndex:2},
      {transform:'translateY(-101%)',offset:.55,zIndex:2},
      {transform:'translateY(-101%)',offset:.56,zIndex:5},
      {transform:'translateY(-56%)',zIndex:5}
    ],2050,1370);
    letter.onfinish=()=>{
      this.opened.set(true);
      this.staticOpen.set(true);
      this.playing.set(false);
      for(const animation of [seal,envelope,flap,letter]) animation.cancel();
    };
  }
}
