import { soundtrack } from './soundtrack';
import { afterNextRender, ChangeDetectionStrategy, Component, DestroyRef, ElementRef, inject, input, output, effect, signal, viewChild } from '@angular/core';
import type { Invitation } from '../../core/invitations';
import type { makeFilm } from './film';
import { duration } from './duration';

@Component({
  selector: 'app-opening',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="stage">
      <canvas #screen aria-hidden="true"></canvas>
      @if (!available()) {
        <img [src]="'assets/images/'+card().theme+'.webp'" alt="">
        <strong [class.light]="card().theme==='jali' || card().theme==='swans'">{{ card().names }}</strong>
      }
      <button class="surface" type="button" (click)="toggle()" [attr.aria-label]="action()"></button>
      @if (musicEnabled() && available()) {
        <button type="button" class="music" (click)="toggleMusic()" [attr.aria-pressed]="audible()">
          ♫ {{ audible() ? 'Mute' : 'Sound on' }}
        </button>
      }
      <div class="transport">
        @if (available() && !teaser()) {
          <input type="range" min="0" [max]="duration" step="0.05" aria-label="Video position"
            [value]="elapsed()" (input)="seek($event)">
        }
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
    strong { position:absolute; top:43%; inset-inline:6%; text-align:center; color:#731e36;
      font:italic 500 12cqw/1.05 var(--font-invitation); overflow-wrap:anywhere; }
    strong.light { color:#fff8e3; }
    .transport { display:flex; gap:5px; justify-content:center; align-items:center; position:absolute;
      bottom:1.5%; inset-inline:0; padding:2% 5%; background:linear-gradient(transparent,#17000885); }
    .transport input { width:0; flex:1; accent-color:#ffd6a6; cursor:pointer; height:32px; }
    .music { position:absolute; top:2%; right:4%; }
    .music,.transport button { display:block; min-height:40px; padding:0 4cqw; border-radius:30px;
      border:1px solid #f6d59794; color:#fff7e6; font-size:clamp(11px,4.8cqw,14px); background:#270811b8; }
    .music:hover,.transport button:hover { background:#68122a; }
  `,
})
export class OpeningComponent {
  readonly card = input.required<Invitation>();
  readonly teaser = input(false);
  readonly editor = input(false);
  readonly musicEnabled = input(false);
  readonly audible = signal(false);
  private song?: HTMLAudioElement;
  private mutedByUser = false;
  readonly duration = duration;
  readonly autoplay = input(false);
  readonly guest = input(false);
  readonly done = output<void>();
  readonly elapsed = signal(0);
  readonly playing = signal(false);
  readonly available = signal(true);
  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('screen');
  private film?: Awaited<ReturnType<typeof makeFilm>>;
  private frameId = 0;
  private visible = true;
  private last = 0;
  private loading = false;
  private revision = 0;
  private drawn = -1;
  private readonly destroy = inject(DestroyRef);

  constructor() {
    effect(()=>{
      if (!this.musicEnabled()) {
        this.song?.pause();
        this.audible.set(false);
        this.mutedByUser=false;
      }
    });
    afterNextRender(() => {
      if (!window.matchMedia || !window.IntersectionObserver) { this.available.set(false); return; }
      const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
      const apply = () => {
        this.stop();
        this.available.set(!motion.matches || this.editor());
        if (motion.matches) this.elapsed.set(0);
        if (this.available()) {
          this.playing.set(!motion.matches && this.autoplay());
          void this.prepare();
        }
      };
      const observer = new IntersectionObserver(([entry]) => {
        this.visible = entry.isIntersecting;
        this.resume();
      });
      observer.observe(this.canvas().nativeElement);
      const visibility=()=>this.resume();
      document.addEventListener('visibilitychange',visibility);
      motion.addEventListener('change', apply);
      apply();
      this.destroy.onDestroy(() => {
        observer.disconnect();
        document.removeEventListener('visibilitychange',visibility);
        motion.removeEventListener('change', apply);
        this.stop();
        this.film?.dispose();
      });
    });
  }

  private async prepare() {
    if (this.loading) return;
    this.loading = true;
    try {
      const { makeFilm } = await import('./film');
      if (this.destroy.destroyed || !this.available()) return;
      const revision = this.revision;
      if (!this.film) {
        const surface=this.canvas().nativeElement;
        surface.width=540;
        surface.height=960;
        const film=await makeFilm(surface,{...this.card()});
        if (this.destroy.destroyed) { film.dispose(); return; }
        this.film=film;
        this.drawn=revision;
      }
      while (!this.destroy.destroyed && this.drawn !== this.revision) {
        this.drawn=this.revision;
        await this.film.update({...this.card()});
      }
      if (this.destroy.destroyed) return;
      this.film.frame(this.elapsed());
      this.resume();
    } catch {
      this.available.set(false);
      this.stop();
    } finally { this.loading = false; }
  }

  showEdit(time: number) {
    this.stop();
    this.elapsed.set(time);
    this.revision++;
    if (this.available()) void this.prepare();
  }

  replay() {
    if (!this.available()) { this.done.emit(); return; }
    this.stop();
    this.elapsed.set(0);
    if (this.musicEnabled() && !this.mutedByUser) this.audible.set(true);
    this.playing.set(true);
    this.resume();
  }

  private get end() { return this.teaser() ? 8.95 : duration; }

  protected seek(event: Event) {
    this.stop();
    this.elapsed.set((event.target as HTMLInputElement).valueAsNumber);
    this.film?.frame(this.elapsed());
  }

  protected action() {
    if (!this.available()) return 'Open invitation';
    if (this.playing()) return 'Ⅱ  Pause';
    if (this.elapsed() >= this.end) return '↻  Replay';
    return this.elapsed() ? '▶  Resume' : this.editor() ? '▶  Play' : '▶  Play invitation';
  }

  protected toggle() {
    if (!this.available()) { this.done.emit(); return; }
    if (this.playing()) { this.stop(); return; }
    if (this.elapsed() >= this.end) this.elapsed.set(0);
    if (this.musicEnabled() && !this.mutedByUser) this.audible.set(true);
    this.playing.set(true);
    this.resume();
  }

  protected toggleMusic() {
    this.mutedByUser=this.audible();
    this.audible.set(!this.mutedByUser);
    if (this.mutedByUser) this.song?.pause();
    else if (!this.playing()) this.toggle();
    else this.syncMusic();
  }

  private syncMusic() {
    if (!this.musicEnabled() || !this.audible()) return;
    const song=this.song ??= new Audio(soundtrack(this.card().template));
    song.currentTime=this.elapsed();
    void song.play().catch(error=>{
      if (error.name!=='AbortError') this.audible.set(false);
    });
  }

  private stop() {
    this.song?.pause();
    cancelAnimationFrame(this.frameId);
    this.playing.set(false);
  }

  private resume() {
    cancelAnimationFrame(this.frameId);
    if (!this.film || !this.playing() || !this.visible || document.hidden) {
      this.song?.pause();
      return;
    }
    this.syncMusic();
    this.last = performance.now();
    const step = (now: number) => {
      const t = Math.min(this.end, this.elapsed() + Math.max(0, (now - this.last) / 1000));
      this.last = now;
      this.elapsed.set(t);
      if (this.song && !this.song.paused && Math.abs(this.song.currentTime-t)>.16) this.song.currentTime=t;
      this.film?.frame(t);
      if (t >= this.end) {
        this.stop();
        if (this.guest()) this.done.emit();
      } else this.frameId = requestAnimationFrame(step);
    };
    this.frameId = requestAnimationFrame(step);
  }
}
