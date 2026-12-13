import { afterNextRender, ChangeDetectionStrategy, Component, DestroyRef, ElementRef, inject, input, output, signal, viewChild } from '@angular/core';
import type { makeTheatre } from './theatre';

@Component({
  selector: 'app-opening',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="stage">
      <canvas #screen aria-hidden="true"></canvas>
      @if (!available()) {
        <img src="assets/images/garden.webp" alt="">
        <strong>{{ names() }}</strong>
      }
      @if (available() && elapsed() < 1.2) {
        <div class="inscription"><span>✦</span> You’re invited</div>
      }
      @if (elapsed() > 5) { <div class="signature">{{ names() }}</div> }
      <button class="surface" type="button" (click)="toggle()" [attr.aria-label]="action()"></button>
      <div class="transport">
        <button type="button" (click)="toggle()">{{ action() }}</button>
        @if (guest()) { <button type="button" (click)="done.emit()">Skip</button> }
      </div>
    </div>
  `,
  styles: `
    :host { display:block; width:100%; height:100%; }
    .stage { position:relative; width:100%; height:100%; background:radial-gradient(#871333,#210911); overflow:hidden;
      container-type:inline-size; isolation:isolate; color:#fff6df; }
    canvas,img,.surface { position:absolute; inset:0; width:100%; height:100%; object-fit:cover; }
    .surface:focus-visible { outline-offset:-6px; }
    .inscription,.signature,strong { position:absolute; inset-inline:6%; text-align:center;
      font:italic 500 12cqw/1.05 var(--font-invitation); overflow-wrap:anywhere; text-shadow:0 2px 9px #31060f; }
    .inscription { top:37%; }
    .inscription span { display:block; font-size:8cqw; margin-bottom:5cqw; }
    .signature { bottom:16%; padding:1cqw; border-radius:2rem; background:linear-gradient(90deg,transparent,#31060fa8,transparent); font-size:8cqw; }
    strong { top:43%; color:#731e36; text-shadow:none; }
    .transport { display:flex; gap:5px; justify-content:center; position:absolute; bottom:4%; inset-inline:0; }
    .transport button { display:block; min-height:40px; padding:0 4cqw; border-radius:30px;
      border:1px solid #f6d59794; color:#fff7e6; font-size:clamp(11px,4.8cqw,14px); background:#270811b8; }
    .transport button:hover { background:#68122a; }
  `,
})
export class OpeningComponent {
  readonly names = input.required<string>();
  readonly scene = input<'dance' | 'cake'>('dance');
  readonly autoplay = input(false);
  readonly guest = input(false);
  readonly done = output<void>();
  readonly elapsed = signal(0);
  readonly playing = signal(false);
  readonly available = signal(true);
  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('screen');
  private theatre?: ReturnType<typeof makeTheatre>;
  private frameId = 0;
  private visible = true;
  private last = 0;
  private loading = false;
  private readonly destroy = inject(DestroyRef);

  constructor() {
    afterNextRender(() => {
      if (!window.matchMedia || !window.IntersectionObserver) { this.available.set(false); return; }
      const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
      const apply = () => {
        this.stop();
        this.available.set(!motion.matches);
        if (motion.matches) {
          this.elapsed.set(0);
        } else {
          this.playing.set(this.autoplay());
          void this.prepare();
        }
      };
      const observer = new IntersectionObserver(([entry]) => {
        this.visible = entry.isIntersecting;
        this.resume();
      });
      observer.observe(this.canvas().nativeElement);
      motion.addEventListener('change', apply);
      apply();
      this.destroy.onDestroy(() => {
        observer.disconnect();
        motion.removeEventListener('change', apply);
        this.stop();
        this.theatre?.dispose();
      });
    });
  }

  private async prepare() {
    if (this.loading) return;
    this.loading = true;
    try {
      const { makeTheatre } = await import('./theatre');
      if (this.destroy.destroyed || !this.available()) return;
      this.theatre ??= makeTheatre(this.canvas().nativeElement, this.scene());
      this.theatre.frame(0);
      this.resume();
    } catch {
      this.available.set(false);
      this.stop();
    } finally { this.loading = false; }
  }

  protected action() {
    if (!this.available()) return 'Open invitation';
    if (this.playing()) return 'Ⅱ  Pause';
    if (this.elapsed() >= 9) return '↻  Replay';
    return this.elapsed() ? '▶  Resume' : '▶  Play in 3D';
  }

  protected toggle() {
    if (!this.available()) { this.done.emit(); return; }
    if (this.playing()) { this.stop(); return; }
    if (this.elapsed() >= 9) this.elapsed.set(0);
    this.playing.set(true);
    this.resume();
  }

  private stop() {
    cancelAnimationFrame(this.frameId);
    this.playing.set(false);
  }

  private resume() {
    cancelAnimationFrame(this.frameId);
    if (!this.theatre || !this.playing() || !this.visible) return;
    this.last = performance.now();
    const step = (now: number) => {
      const t = this.elapsed() + Math.min(0.25, (now - this.last) / 1000);
      this.last = now;
      this.elapsed.set(t);
      this.theatre?.frame(t);
      if (t >= 9) {
        this.stop();
        if (this.guest()) this.done.emit();
      } else this.frameId = requestAnimationFrame(step);
    };
    this.frameId = requestAnimationFrame(step);
  }
}
