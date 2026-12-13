import { Component, computed, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { artwork, library, sample } from '../../core/invitations';
import { PrimaryButtonComponent, SecondaryButtonComponent } from '../../shared/ui/buttons';
import { OpeningComponent } from '../../shared/experience/opening';
import { DetailsComponent } from '../../shared/experience/details';

@Component({
  selector:'app-invitation-preview',
  imports:[RouterLink,PrimaryButtonComponent,SecondaryButtonComponent,OpeningComponent,DetailsComponent],
  template: `
    <section class="studio-page preview">
      <div>
        <h1>{{ title() }}</h1>
        @if (design(); as item) {
          <img class="source" [src]="art(item.id)" [alt]="item.alt">
          <h3>{{ item.name }}</h3>
          <p>{{ item.category }} · Includes a 3D opening and a personalized page.</p>
          <a appPrimaryButton [routerLink]="['/editor',item.id]">Customize {{ item.name }}</a>
          <p>Try the opening and scroll through the sample invitation.</p>
        } @else { <p>We couldn’t find this design.</p> }
        <a class="studio-link" routerLink="/templates">Browse all templates</a>
      </div>
      @if (design()) {
        <div class="viewer">
          <div class="screen">
            @if (show()) {
              <app-opening [names]="card().names" [scene]="card().scene" [guest]="true"
                (done)="show.set(false)" [autoplay]="true" />
            } @else { <app-event-details [card]="card()" /> }
          </div>
          <button appSecondaryButton (click)="show.set(!show())">{{ show() ? 'View invitation' : 'Replay opening' }}</button>
        </div>
      }
    </section>
  `,
  styles:`
    .preview { display:flex; gap:3rem; justify-content:center; align-items:flex-start; text-align:center; }
    .preview>div:first-child { max-width:30rem; }
    .source { width:15rem; border-radius:1rem; margin:1.4rem auto; }
    p,.button { margin-block:0.75rem; }
    .viewer { width:min(100%,20rem); }
    @media(max-width:48rem){.preview { flex-direction:column; align-items:center; } .source{width:8rem;} }
  `,
})
export default class InvitationPreviewComponent {
  readonly id = input('royal-wedding');
  readonly title = input('Invitation Preview');
  protected readonly art = artwork;
  protected readonly show = signal(true);
  protected readonly design = computed(()=>library.find(item=>item.id===this.id()));
  protected readonly card = computed(()=>sample(this.id()));
}
