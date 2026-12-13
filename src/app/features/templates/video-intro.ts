import { afterNextRender, DestroyRef, Directive, effect, ElementRef, inject, input, signal } from '@angular/core';

@Directive({
  selector: 'video[appVideoIntro]',
  host: {
    '(playing)': 'ready.set(true)',
    '(error)': 'ready.set(false)',
    '[class.ready]': 'ready()',
  },
})
export class VideoIntroDirective {
  readonly appVideoIntro = input.required<boolean>();
  protected readonly ready = signal(false);
  private readonly visible = signal(false);

  constructor() {
    const video = inject<ElementRef<HTMLVideoElement>>(ElementRef).nativeElement;
    const destroy = inject(DestroyRef);
    afterNextRender(()=>{
      if (!window.IntersectionObserver) return;
      const observer = new IntersectionObserver(([entry])=>{
        this.visible.set(entry.isIntersecting);
      });
      observer.observe(video);
      destroy.onDestroy(()=>observer.disconnect());
    });

    effect(()=>{
      // Keep the still visible until playback actually starts, including on low-power devices.
      if (this.visible() && this.appVideoIntro()) {
        video.muted = true;
        void video.play().catch(()=>{ /* Autoplay may be blocked. The poster still opens the film. */ });
      } else if (!video.paused) {
        video.pause();
      }
    });
  }
}
