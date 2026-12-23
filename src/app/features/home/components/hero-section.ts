import { VenueComponent } from '../../../shared/experience/websites/cover';
import { tierFor } from '../../../core/template-engine';
import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PageContainerComponent } from '../../../shared/ui/page-container';
import { IconComponent } from '../../../shared/ui/icon';
import { PrimaryButtonComponent } from '../../../shared/ui/buttons';
import { websites } from '../../../core/invitations';

@Component({
  selector: 'app-hero-section',
  imports: [VenueComponent, PageContainerComponent, RouterLink, IconComponent, PrimaryButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (designs.length) {
    <section aria-labelledby="hero-title">
      <app-page-container>
        <div class="copy">
          <p class="eyebrow">Invitation websites</p>
          <h2 id="hero-title">An invitation <em>in motion</em></h2>
          <p class="intro">Choose a website, add the details of your day and collect guest replies with one invitation link.</p>
          <div class="actions">
            <a appPrimaryButton [routerLink]="['/editor', current().id]">Try the editor <app-icon name="arrow" /></a>
            <a routerLink="/templates" class="browse">All templates</a>
          </div>
        </div>

        <div class="gallery" role="region" aria-label="Invitation websites">
          <div class="fan">
            @for (design of designs; track design.id; let i = $index) {
              @if (index() === i) {
                <a class="print front" [routerLink]="['/preview', design.id]" [attr.aria-label]="'Open ' + design.name">
                  <app-venue [thumbnail]="true" [design]="design.id" [premium]="tier(design.id)==='Premium'" />
                  <span class="play">Open demo</span>
                </a>
              } @else {
                <button type="button" class="print" [class.left]="(index()+2)%3 === i"
                  [class.right]="(index()+1)%3 === i" (click)="index.set(i)" [attr.aria-label]="'Show ' + design.name">
                  <app-venue [thumbnail]="true" [design]="design.id" [premium]="tier(design.id)==='Premium'" />
                </button>
              }
            }
          </div>
          @if (designs.length>1) {
          <div class="picker">
            <button type="button" aria-label="Previous illustration" (click)="step(-1)"><app-icon name="arrow" /></button>
            <span aria-live="polite" aria-atomic="true">{{ current().name }}</span>
            <button type="button" aria-label="Next illustration" (click)="step(1)"><app-icon name="arrow" /></button>
          </div>
          }
        </div>
      </app-page-container>
    </section>
    }
  `,
  styleUrl: './hero-section.css',
})
export class HeroSectionComponent {
  protected readonly designs = websites.slice(0,3);
  protected readonly tier = tierFor;
  protected readonly index = signal(0);
  protected readonly current = computed(()=>this.designs[this.index()]);
  protected step(direction:number) {
    this.index.update(i=>(i+direction+this.designs.length)%this.designs.length);
  }
}
