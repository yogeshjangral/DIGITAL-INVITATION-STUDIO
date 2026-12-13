import { Component, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Studio, request, message } from '../../core/studio';
import { PrimaryButtonComponent } from '../../shared/ui/buttons';

@Component({
  selector:'app-info',
  imports:[RouterLink, FormsModule, PrimaryButtonComponent],
  template:`
    <article class="studio-page narrow">
      <div class="panel">
        <h1>{{ heading() }}</h1>
        @switch (heading()) {
          @case ('Contact') {
            <h2>{{ custom() ? 'Custom design brief' : 'Write to the studio' }}</h2>
            @if (studio.user()) {
              <p>Track the conversation in <a routerLink="/dashboard" class="studio-link">My Studio</a>.</p>
            } @else {
              <p><a class="studio-link" routerLink="/login">Log in</a> first to track replies in your studio. Guest requests go to the local studio inbox.</p>
            }
            @if (!sent()) {
              <form class="studio-form" ngNativeValidate (ngSubmit)="submit()">
                @if (!studio.user()) {
                  <label>Email<input type="email" name="email" required [(ngModel)]="email"></label>
                }
                <label>Subject<input type="text" name="subject" maxlength="100" required [(ngModel)]="subject"></label>
                <label>{{ custom() ? 'Event, date, traditions, colours and design ideas' : 'Message' }}
                  <textarea name="note" maxlength="3000" required [(ngModel)]="note"></textarea>
                </label>
                <button appPrimaryButton [disabled]="busy()">Send request</button>
              </form>
            }
            <p role="status">{{ feedback() }}</p>
          }
          @case ('About Us') {
            <p>Digital Invitation Studio brings the ritual of opening a printed invitation to the screen. Pick a design, write a personal message and set the stage for your celebration.</p>
            <img src="assets/images/hero.webp" alt="Illustrated wedding invitation with a wax seal" class="rounded-card my-6">
            <a appPrimaryButton routerLink="/templates">Browse the collection</a>
            <a routerLink="/guide" class="studio-link ml-4">Studio guide</a>
          }
          @case ('Privacy Policy') {
            <p>This local edition stores accounts, saved designs, guest responses, contact requests and newsletter addresses in the studio database on the computer running the server. A session cookie keeps you signed in for up to seven days.</p>
            <p>Anyone with a published invitation link can view its content. Only the signed-in host sees replies in the dashboard. Studio administrators can read requests and newsletter addresses.</p>
            <p>Unpublish to disable a guest link. Deleting a design removes its replies. For other removal requests, use the studio inbox. Maps and sharing links open third-party websites when you select them.</p>
          }
          @case ('Terms and Conditions') {
            <p>This is a local studio edition. Use images and text you have permission to share. Check event details before publishing and share guest links only with the intended audience.</p>
            <p>Custom design requests do not create paid orders. This edition does not take payments or deliver email.</p>
          }
          @default {
            <h2>Choose a design</h2>
            <p>Filter the <a routerLink="/templates">collection</a> by occasion. Choose Preview to play the curtain opening and try the guest page.</p>
            <h2>Personalize the details</h2>
            <p>Choose Customize. Change the paper, scene and names. Open the photo and music settings for a photo, a melody and RSVP options. Download a PNG for a static card or use a supported browser to record a silent 12-second video of the opening.</p>
            <h2>Invite your guests</h2>
            <p>Save the design to your account. Choose Publish guest link in My Studio. Local links work on the host computer. A public server is required for guests on other devices.</p>
            <h2>Manage replies</h2>
            <p>Open the RSVP count in My Studio to see guest notes, totals and plus-ones. Download the list as a CSV for planning.</p>
          }
        }
        @if (heading() !== 'Contact') { <div><a routerLink="/contact" class="studio-link">Contact the studio</a></div> }
      </div>
    </article>
  `,
  styles:`h2 { font-size:1.6rem; margin-top:1.5rem; } p { margin-block:1.2rem; } p a { text-decoration:underline; }`,
})
export default class InfoComponent {
  readonly heading = input.required<string>();
  readonly custom = input('');
  protected readonly studio = inject(Studio);
  protected email = '';
  protected subject = '';
  protected note = '';
  protected readonly sent = signal(false);
  protected readonly feedback = signal('');
  protected readonly busy = signal(false);

  protected async submit() {
    this.busy.set(true);
    try {
      await request('contact',{email:this.email,subject:this.subject,message:this.note});
      this.sent.set(true);
      this.feedback.set('Your request is in the studio inbox.');
    } catch (err) { this.feedback.set(message(err)); }
    finally { this.busy.set(false); }
  }
}
