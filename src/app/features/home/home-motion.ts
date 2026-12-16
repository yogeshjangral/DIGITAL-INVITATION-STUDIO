import { afterNextRender, DestroyRef, Directive, ElementRef, inject } from '@angular/core';

@Directive({ selector: '[appHomeMotion]' })
export class HomeMotionDirective {
  private readonly root = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  constructor() {
    const destroy = inject(DestroyRef);
    afterNextRender(() => {
      if (!window.matchMedia || !window.IntersectionObserver || !Element.prototype.animate) return;
      const motion = matchMedia('(prefers-reduced-motion: reduce)');
      const playing = new Set<Animation>();
      const reveal = (element:Element,delay=0) => {
        if (motion.matches) return;
        const animation = element.animate([
          {opacity:0,transform:'translateY(20px)'}, {opacity:1,transform:'translateY(0)'}
        ], {duration:800,delay,fill:'backwards',easing:'cubic-bezier(.22,1,.36,1)'});
        playing.add(animation);
        animation.onfinish = () => playing.delete(animation);
      };
      const cancel = () => {
        playing.forEach(animation=>animation.cancel());
        playing.clear();
      };
      motion.addEventListener('change',cancel);
      this.root.querySelectorAll('app-hero-section :is(.eyebrow,h1 span,.intro,.actions,.gallery)')
        .forEach((element,i)=>reveal(element,i*65));
      const observer = new IntersectionObserver(entries=>{
        for(const entry of entries) if(entry.isIntersecting) {
          observer.unobserve(entry.target);
          reveal(entry.target);
        }
      });
      this.root.querySelectorAll('[data-reveal]').forEach(element=>observer.observe(element));
      destroy.onDestroy(()=>{
        observer.disconnect();
        motion.removeEventListener('change',cancel);
        cancel();
      });
    });
  }
}
