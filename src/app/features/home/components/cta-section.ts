import { ChangeDetectionStrategy, Component } from '@angular/core';
import { PageContainerComponent } from '../../../shared/ui/page-container';
import { SectionHeadingComponent } from '../../../shared/ui/section-heading';
import { RouterLink } from '@angular/router';
import { IconComponent } from '../../../shared/ui/icon';
import { PrimaryButtonComponent } from '../../../shared/ui/buttons';

@Component({
  selector: 'app-cta-section',
  imports: [PageContainerComponent, SectionHeadingComponent, RouterLink, IconComponent, PrimaryButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="studio-section" aria-labelledby="start">
      <app-page-container>
        <div data-reveal>
          <h2 appSectionHeading id="start">Have a different <em class="invitation-type">story in mind?</em></h2>
          <p class="section-intro">Tell the studio about your celebration, your traditions and the colours you love.</p>
          <a appPrimaryButton routerLink="/contact" [queryParams]="{custom: 'yes'}">Request a custom design <app-icon name="arrow" /></a>
        </div>
      </app-page-container>
    </section>
  `,
  styles: `
    section {
      position:relative; isolation:isolate; overflow:clip;
      background:radial-gradient(ellipse at 50% 140%,#a63648,#701c37 65%,#471329);
      padding-block:clamp(4rem,7vw,7rem);
    }
    section::before, section::after {
      content:''; position:absolute; z-index:-1; width:25%; height:100%; top:0;
      background:url('/assets/images/swans.webp') top left / 200% auto no-repeat;
      mask-image:linear-gradient(90deg,black,transparent),linear-gradient(black,transparent 68%);
      mask-composite:intersect;
    }
    section::before { left:0; }
    section::after { right:0; transform:rotate(180deg); }
    h2 { color:#fff9e9; }
    em { color:#ffdcac; }
    .section-intro { max-width:31rem; color:#ffeadb; }
    a { margin-top:1.8rem; border-radius:3rem; background:#fff0d3; color:#621b33; }
    @media (max-width:48rem) {
      section::before, section::after { width:40%; height:55%; }
      section::after { top:auto; bottom:0; }
    }
  `,
})
export class CtaSectionComponent {}
