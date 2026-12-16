import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PageContainerComponent } from '../../../shared/ui/page-container';
import { IconComponent } from '../../../shared/ui/icon';
import { PrimaryButtonComponent } from '../../../shared/ui/buttons';
import { illustratedTemplates, artwork } from '../../../core/invitations';

@Component({
  selector: 'app-hero-section',
  imports: [PageContainerComponent, RouterLink, IconComponent, PrimaryButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section aria-labelledby="hero-title">
      <app-page-container>
        <div class="copy">
          <p class="eyebrow">The illustrated collection</p>
          <h1 id="hero-title"><span>Let the story</span> <span>begin <em>with you.</em></span></h1>
          <p class="intro">Choose a moving illustration, add the details of your day and collect guest replies with one invitation link.</p>
          <div class="actions">
            <a appPrimaryButton [routerLink]="['/editor', current().id]">Make this yours <app-icon name="arrow" /></a>
            <a routerLink="/templates" class="browse">All templates</a>
          </div>
        </div>

        <div class="gallery" role="region" aria-label="Illustrated invitation films">
          <div class="fan">
            @for (film of films; track film.id; let i = $index) {
              @if (index() === i) {
                <a class="print front" [routerLink]="['/preview', film.id]" [attr.aria-label]="'Play ' + film.name">
                  <img [src]="art(film.id)" [alt]="film.alt" width="720" height="1280" fetchpriority="high">
                  <span class="play"><svg viewBox="0 0 18 18" aria-hidden="true"><path d="M4 2L16 9L4 16Z" fill="currentColor"/></svg> Play film</span>
                </a>
              } @else {
                <button type="button" class="print" [class.left]="(index()+2)%3 === i"
                  [class.right]="(index()+1)%3 === i" (click)="index.set(i)" [attr.aria-label]="'Show ' + film.name">
                  <img [src]="art(film.id)" alt="" width="720" height="1280">
                </button>
              }
            }
          </div>
          <div class="picker">
            <button type="button" aria-label="Previous illustration" (click)="step(-1)"><app-icon name="arrow" /></button>
            <span aria-live="polite" aria-atomic="true">{{ current().name }}</span>
            <button type="button" aria-label="Next illustration" (click)="step(1)"><app-icon name="arrow" /></button>
          </div>
        </div>
      </app-page-container>
    </section>
  `,
  styleUrl: './hero-section.css',
})
export class HeroSectionComponent {
  protected readonly films = illustratedTemplates;
  protected readonly art = artwork;
  protected readonly index = signal(0);
  protected readonly current = computed(()=>this.films[this.index()]);
  protected step(direction:number) {
    this.index.update(i=>(i+direction+this.films.length)%this.films.length);
  }
}
