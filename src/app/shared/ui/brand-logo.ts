import { ChangeDetectionStrategy, Component } from '@angular/core';
import { SunGateComponent } from './sun-gate';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-brand-logo',
  imports: [RouterLink, SunGateComponent],
  template: `
    <a routerLink="/" aria-label="Digital Invitation Studio home">
      <app-sun-gate /><span>Digital Invitation<small>Studio</small></span>
    </a>
  `,
  styles: `
    a { display:inline-flex;align-items:center;gap:10px;font:1.42rem/1.1 serif;color:#68162b; }
    small { display:block;font:600 .72rem/1.5 sans-serif;letter-spacing:.42em;text-transform:uppercase;margin-top:4px; }
    @media(max-width:48rem) {
      a { font-size:clamp(1rem,5vw,1.22rem); }
      app-sun-gate { width:38px; }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BrandLogoComponent {}
