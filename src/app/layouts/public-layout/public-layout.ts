import { ViewportScroller } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, inject, viewChild } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SiteHeaderComponent } from '../../shared/components/site-header/site-header';
import { SiteFooterComponent } from '../../shared/components/site-footer/site-footer';

@Component({
  selector: 'app-public-layout',
  imports: [RouterOutlet, SiteHeaderComponent, SiteFooterComponent],
  host: { class: 'layout' },
  styles: `
    :host {
      --paper:#faf7f0; --ink:#361928; --wine:#68182b; --deep:#510f21;
      --gold:#efcd8d; --light:#fff8e9; --sand:#f0e4ca; --line:#d6c5b2;
      --gutter:clamp(18px,6vw,100px);
    }
  `,
  template: `
    <app-site-header #header />
    <main id="main" tabindex="-1"><router-outlet /></main>
    <app-site-footer />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PublicLayoutComponent {
  private readonly header = viewChild('header', { read: ElementRef<HTMLElement> });

  constructor() {
    const viewport = inject(ViewportScroller);
    viewport.setOffset(() => [0, this.header()?.nativeElement.offsetHeight ?? 0]);
    inject(DestroyRef).onDestroy(() => viewport.setOffset([0, 0]));
  }
}
