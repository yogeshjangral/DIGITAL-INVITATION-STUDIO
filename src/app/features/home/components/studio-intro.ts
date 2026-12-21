import { ChangeDetectionStrategy, Component, output } from '@angular/core';
import { SunGateComponent } from '../../../shared/ui/sun-gate';

@Component({
  selector: 'app-studio-intro',
  imports: [SunGateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(window:keydown)': 'finished.emit()',
    '(window:wheel)': 'finished.emit()',
    '(window:touchmove)': 'finished.emit()',
    '(document:focusin)': 'finished.emit()',
  },
  template: `
    <button type="button" tabindex="-1" aria-label="Skip introduction"
      (click)="finished.emit()" (animationend)="onEnd($event)">
      <span class="identity" aria-hidden="true">
        <app-sun-gate />
        <span class="name">
          @for (letter of name; track $index) {
            <span class="letter" [style.--index]="$index">{{ letter }}</span>
          }
        </span>
        <span class="studio">Studio</span>
      </span>
    </button>
  `,
  styles: `
    :host { position:fixed; inset:0; z-index:40; }
    button {
      width:100%; height:100%; border:0; padding:0; display:grid; place-items:center;
      background:var(--paper); color:var(--wine); cursor:pointer;
      animation:lift 900ms 1.75s cubic-bezier(.68,0,.18,1) forwards;
    }
    .identity { display:grid; justify-items:center; font:clamp(1rem,9vw,4rem)/1.15 Georgia,serif; }
    app-sun-gate { width:1.4em; margin-bottom:.42em; }
    .name { white-space:pre; }
    .letter {
      position:relative;
      --at:calc(200ms + var(--index) * 55ms);
      animation:ink 1ms var(--at) step-end backwards;
    }
    .letter::after {
      content:''; position:absolute; top:.1em; right:-.045em; width:.045em; height:1em;
      background:var(--color-champagne); opacity:0;
      animation:pen 55ms var(--at) step-end;
    }
    .letter:last-child::after { animation:blink 520ms var(--at) step-end; }
    .studio {
      font:600 .36em/1.4 sans-serif; text-transform:uppercase; letter-spacing:.46em;
      padding-left:.46em; margin-top:.65em; animation:ink 250ms 1.1s backwards;
    }
    @keyframes ink { from {opacity:0} to {opacity:1} }
    @keyframes pen { from {opacity:1} to {opacity:0} }
    @keyframes blink { 0%,68% {opacity:1} 34%,100% {opacity:0} }
    @keyframes lift { to {transform:translateY(-100%); visibility:hidden} }
    @media (prefers-reduced-motion:reduce), print { :host {display:none} }
  `,
})
export class StudioIntroComponent {
  protected readonly name = 'Digital Invitation';
  readonly finished = output<void>();

  protected onEnd(event: AnimationEvent) {
    if (event.target === event.currentTarget) this.finished.emit();
  }
}
