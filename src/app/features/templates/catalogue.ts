import { Component, computed, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { library, artwork } from '../../core/invitations';
import { PrimaryButtonComponent, SecondaryButtonComponent } from '../../shared/ui/buttons';

@Component({
  selector:'app-catalogue',
  imports:[RouterLink,PrimaryButtonComponent,SecondaryButtonComponent],
  template: `
    <section class="studio-page text-center">
      <p class="eyebrow">The collection</p>
      <h1>Explore Templates</h1>
      <input type="search" placeholder="Search designs or occasions" aria-label="Search designs or occasions"
        (input)="term.set($any($event.target).value)">
      <nav class="studio-actions justify-center" aria-label="Filter by occasion">
        @for (filter of filters; track filter) {
          <a routerLink="/templates" [queryParams]="{category:filter === 'All' ? null : slug(filter)}"
             [attr.aria-current]="(category() || 'all') === slug(filter) ? 'true' : null">{{ filter }}</a>
        }
      </nav>
      <div class="card-grid mt-10">
        @for (design of results(); track design.id) {
          <article class="panel">
            <a [routerLink]="['/templates',design.id]">
              <img [src]="art(design.id)" [class.illustration]="art(design.id).includes('/art-')" [alt]="design.alt">
              <h3>{{ design.name }}</h3>
            </a>
            <p>{{ design.category }}</p>
            <div class="studio-actions justify-center mt-4">
              <a appSecondaryButton [routerLink]="['/preview',design.id]">Preview</a>
              <a appPrimaryButton [routerLink]="['/editor',design.id]">Customize</a>
            </div>
          </article>
        } @empty { <p>No matching designs. Try another occasion or search.</p> }
      </div>
      <a class="studio-link mt-8" routerLink="/contact" [queryParams]="{custom:'yes'}">Request a custom design ↗</a>
    </section>
  `,
  styles:`
    nav a { border:1px solid var(--color-beige); border-radius:2rem; padding:0.6rem 1rem; font-size:0.85rem; }
    nav a:hover,nav a[aria-current] { color:white; background:#702138; }
    input { max-width:30rem; margin:1.8rem auto; }
    img { aspect-ratio:1; object-fit:cover; width:100%; border-radius:10px; margin-bottom:1.25rem; }
    .illustration { padding:10%; background:#f9f4ec; object-fit:contain; background-blend-mode:multiply; }
    .button { padding-inline:0.8rem; }
  `,
})
export default class CatalogueComponent {
  readonly category = input('');
  protected readonly filters = ['All', ...new Set(library.map(d=>d.category))];
  protected readonly art = artwork;
  protected readonly term = signal('');
  protected slug(label:string) { return label === 'Other Celebrations' ? 'other' : label.toLowerCase().replaceAll(' ','-'); }
  protected readonly results = computed(()=>library.filter(d=>
    (!this.category() || this.category() === this.slug(d.category)) &&
    (d.name+' '+d.category).toLowerCase().includes(this.term().trim().toLowerCase())));
}
