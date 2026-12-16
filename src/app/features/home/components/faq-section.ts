import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { PageContainerComponent } from '../../../shared/ui/page-container';
import { SectionHeadingComponent } from '../../../shared/ui/section-heading';
import { IconComponent } from '../../../shared/ui/icon';

@Component({
  selector: 'app-faq-section',
  imports: [PageContainerComponent, SectionHeadingComponent, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="studio-section" aria-labelledby="questions">
      <app-page-container>
        <h2 data-reveal appSectionHeading id="questions">Frequently Asked <em class="invitation-type">Questions</em></h2>
        <div class="list" data-reveal>
          @for (faq of questions; track faq.title) {
            <article>
              <h3>
                <button type="button" [id]="'question-' + $index" [attr.aria-expanded]="open() === $index"
                        [attr.aria-controls]="'answer-' + $index" (click)="toggle($index)">
                  {{ faq.title }}<app-icon name="plus" />
                </button>
              </h3>
              <div class="answer" [class.expanded]="open() === $index" [id]="'answer-' + $index"
                   [attr.aria-hidden]="open() !== $index" [attr.aria-labelledby]="'question-' + $index" role="region">
                <div><p>{{ faq.answer }}</p></div>
              </div>
            </article>
          }
        </div>
      </app-page-container>
    </section>
  `,
  styles: `
    .list { margin: 2.5rem auto 0; max-width: 53rem; text-align: left; }
    article { border-bottom: 1px solid var(--color-beige); }
    button { display: flex; justify-content: space-between; align-items: center; gap: 1rem;
      text-align: left; width: 100%; padding-block: 1.45rem; font: 500 clamp(1.05rem, 1.55vw, 1.35rem) var(--font-heading); }
    button:hover, app-icon { color: var(--color-gold-ink); }
    app-icon { transition: transform 250ms; }
    button[aria-expanded=true] app-icon { transform: rotate(45deg); }
    .answer { display: grid; grid-template-rows: 0fr; transition: grid-template-rows 300ms ease; }
    .answer.expanded { grid-template-rows: 1fr; }
    .answer > div { overflow: hidden; }
    p { padding: 0 2rem 1.5rem 0; }
  `,
})
export class FaqSectionComponent {
  protected readonly open = signal<number | null>(null);
  protected readonly questions = [
    { title: 'What is DIGITAL INVITATION STUDIO?', answer: 'Digital Invitation Studio lets you make digital invitations with an animated opening, event details and guest replies.' },
    { title: 'How do I create an invitation?', answer: 'Choose a template, try Preview and use Customize to open the editor.' },
    { title: 'Can I customize my invitation?', answer: 'Yes. Choose the names, paper, opening, schedule and venue. You can also add a personal message, music and a photo.' },
    { title: 'Can I preview before downloading?', answer: 'Your editor shows a live preview. Play the animated opening or scroll down to try the RSVP form.' },
    { title: 'Which download formats are available?', answer: 'Download a PNG from your editor or dashboard. Guests can save an ICS calendar file and hosts can export replies as CSV.' },
    { title: 'Can I share invitations through WhatsApp?', answer: 'Share a hosted invitation from My Studio. Local preview links work only on the computer running the studio.' },
    { title: 'Can I edit my invitation later?', answer: 'Log in to My Studio and select Edit. Publishing an update keeps your guest link and existing replies.' },
  ];
  
  protected toggle(index: number): void {
    this.open.update(current => current === index ? null : index);
  }
}
