import { request } from '../../../core/studio';
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { PageContainerComponent } from '../../../shared/ui/page-container';
import { SectionHeadingComponent } from '../../../shared/ui/section-heading';
import { PrimaryButtonComponent } from '../../../shared/ui/buttons';

@Component({
  selector: 'app-newsletter-section',
  imports: [PageContainerComponent, SectionHeadingComponent, PrimaryButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section aria-labelledby="newsletter">
      <app-page-container data-reveal>
        <div>
          <h2 appSectionHeading id="newsletter">Letters from the Studio</h2>
          <p>New designs, invitation ideas and studio news.</p>
        </div>
        <form novalidate (submit)="validate($event, email)">
          <div>
            <label for="email" class="sr-only">Email address</label>
            <input type="email" id="email" placeholder="Email address" #email required autocomplete="email"
                   [attr.aria-invalid]="status() === 'invalid'" aria-describedby="status" (input)="status.set('idle')">
            <button appPrimaryButton type="submit" [disabled]="status() === 'saving'">Subscribe</button>
          </div>
          <p id="status" aria-live="polite" [class.text-error]="status() === 'invalid'">
            @switch (status()) {
              @case ('invalid') { Please enter a valid email address. }
              @case ('valid') { Your address is on the local studio list. }
              @case ('saving') { Saving… }
              @case ('error') { Couldn’t save this address. Please try again. }
              @default { Join the studio list. Email delivery is not connected yet. }
            }
          </p>
        </form>
      </app-page-container>
    </section>
  `,
  styles: `
    section { background: var(--color-ivory); padding-block: clamp(2.5rem, 4vw, 4rem); }
    app-page-container { display: flex; gap: 1.6rem; justify-content: space-between; align-items: center; }
    h2 { font-size: clamp(1.75rem, 2.45vw, 2.6rem); }
    p { margin-top: 0.65rem; }
    form { width: min(100%, 32rem); }
    form div { display: flex; gap: 0.75rem; }
    input { min-width: 0; }
    form p { font-size: 0.8125rem; }
    @media (max-width: 58rem) { app-page-container { flex-direction: column; text-align: center; } }
    @media (max-width: 30rem) { form div { flex-direction: column; } }
  `,
})
export class NewsletterSectionComponent {
  protected readonly status = signal<'idle' | 'invalid' | 'valid' | 'error' | 'saving'>('idle');
  
  protected async validate(event: Event, email: HTMLInputElement) {
    event.preventDefault();
    const valid = email.validity.valid && /\.[^@.]+$/.test(email.value);
    if (!valid) {
      this.status.set('invalid');
      email.focus();
      return;
    }
    this.status.set('saving');
    try {
      await request('subscribe',{email:email.value});
      this.status.set('valid');
      email.value='';
    } catch { this.status.set('error'); }
  }
}
