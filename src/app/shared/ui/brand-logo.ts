import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-brand-logo',
  imports: [RouterLink],
  template: `
    <a routerLink="/" aria-label="Digital Invitation Studio home">
      <img src="assets/icons/studio.svg" width="48" height="48" alt="">
      <span>DIGITAL INVITATION <span class="studio">STUDIO</span></span>
    </a>
  `,
  styles: `
    a {
      display: inline-flex;
      align-items: center;
      gap: 0.58em;
      font: 500 clamp(0.875rem, 1.22vw, 1.125rem)/1.25 var(--font-heading);
      white-space: nowrap;
      letter-spacing: 0.045em;
      vertical-align: middle;
    }

    img { width: 2.75em; height: auto; }

    .studio {
      display: flex;
      align-items: center;
      gap: 0.8em;
      margin-top: 0.45em;
      color: var(--color-gold-ink);
      font: 550 0.64em/1.25 var(--font-sans);
      letter-spacing: 0.4em;
    }

    .studio::before, .studio::after {
      content: '';
      height: 1px;
      flex: 1;
      background: var(--color-champagne);
    }

    .studio::after { margin-left: -0.4em; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BrandLogoComponent {}
