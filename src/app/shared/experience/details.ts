import { Component, DestroyRef, inject, input, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CardComponent } from './card';
import { PrimaryButtonComponent, SecondaryButtonComponent } from '../ui/buttons';
import type { Invitation } from '../../core/invitations';
import { request, message } from '../../core/studio';
import { saveFile } from './files';

@Component({
  selector: 'app-event-details',
  imports: [CardComponent, FormsModule, DatePipe, PrimaryButtonComponent, SecondaryButtonComponent],
  template: `
    @let event = card();
    <app-card-face [card]="event" />
    <div class="inside">
      @if (event.music) {
        <button type="button" class="music" (click)="music()">♫ {{ sounding() ? 'Stop music' : 'Play music' }}</button>
      }
      <p class="note">{{ event.message }}</p>
      @if (event.photo) { <img [src]="event.photo" alt="Photo from the host"> }
      @if (event.occasion !== 'Greeting Card') {
        <h3>When &amp; where</h3>
        @if (event.date && event.time) {
          <p>{{ event.date + 'T' + event.time | date:'EEEE, d MMMM yyyy · h:mm a' }}</p>
        }
        <p>{{ event.venue }}<br>{{ event.address }}</p>
        <div class="actions">
          <a appSecondaryButton target="_blank" rel="noopener noreferrer"
             [href]="maps(event)">View map ↗</a>
          <button appSecondaryButton type="button" (click)="calendar()" [disabled]="!event.date || !event.time">Add to calendar</button>
        </div>
      }
      @for (item of [['Schedule',event.schedule], ['Dress code',event.dress], ['Good to know',event.faq], ['Wishlist',event.wishlist]]; track item[0]) {
        @if (item[1]) { <h3>{{ item[0] }}</h3><p>{{ item[1] }}</p> }
      }
      @if (event.rsvp) {
        <h3>RSVP</h3>
        @if (sent()) {
          <p role="status">{{ guestId() ? 'Thank you. Your reply has been sent to the host.' : 'Preview complete. No reply was sent.' }}</p>
        } @else {
          <form (ngSubmit)="reply()" ngNativeValidate>
            @if (!guestId()) { <p>Sample RSVP · Replies stay in this preview.</p> }
            <label>Your name<input name="name" [(ngModel)]="name" required maxlength="100"></label>
            <label>Will you attend?
              <select name="attend" [(ngModel)]="attending">
                <option [ngValue]="true">Yes, I’ll be there</option>
                <option [ngValue]="false">Sorry, I can’t attend</option>
              </select>
            </label>
            @if (event.plusOne && attending) {
              <label><input type="checkbox" name="plus" [(ngModel)]="plusOne"> I’m bringing a guest</label>
            }
            <label>Message or dietary needs<textarea name="note" [(ngModel)]="note" maxlength="500"></textarea></label>
            <button appPrimaryButton [disabled]="busy()">{{ guestId() ? 'Send RSVP' : 'Try RSVP' }}</button>
            <p role="alert">{{ error() }}</p>
          </form>
        }
      }
    </div>
  `,
  styles: `
    :host { display:block; background:#fffaf1; color:#5b2432; text-align:center; overflow-wrap:anywhere; }
    app-card-face { margin:auto; max-width:27rem; }
    .inside { padding:1.3rem 7% 2rem; }
    .music { color:var(--color-gold-ink); padding:0.6rem; }
    .note { font:italic 500 1.45em/1.2 var(--font-invitation); color:inherit; }
    p { margin:0.6em auto; white-space:pre-line; font-size:0.93em; }
    img { margin:1.5em auto; width:100%; border-radius:8px; }
    h3 { margin-top:1.55em; font-size:1.5em; }
    .actions { display:flex; justify-content:center; flex-wrap:wrap; gap:0.6rem; margin-top:1.1rem; }
    .button { padding:0.7rem 0.85rem; font-size:0.85rem; }
    form { text-align:left; display:grid; gap:1rem; }
    input:not([type]),select,textarea { font-size:1rem; margin-top:0.4rem; }
  `,
})
export class DetailsComponent {
  readonly card = input.required<Invitation>();
  readonly guestId = input('');
  protected name = '';
  protected attending = true;
  protected plusOne = false;
  protected note = '';
  protected readonly sent = signal(false);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly sounding = signal(false);
  private audio?: AudioContext;
  private timer?: number;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.stopMusic());
  }

  protected maps(event: Invitation) {
    return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(event.venue + ' ' + event.address);
  }

  protected calendar() {
    const event = this.card();
    const start = event.date.replaceAll('-', '') + 'T' + event.time.replace(':', '') + '00';
    const escape = (text: string) => text.replace(/[\\;,]/g, '\\$&').replace(/[\r\n]+/g, '\\n');
    const content = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Invitation Studio//EN','BEGIN:VEVENT',
      'UID:' + (this.guestId() || crypto.randomUUID()) + '@studio.local',
      'DTSTAMP:' + new Date().toISOString().replace(/[-:]/g,'').split('.')[0] + 'Z',
      'DTSTART:' + start, 'DURATION:PT2H','SUMMARY:' + escape(event.names),
      'LOCATION:' + escape(event.venue + ' ' + event.address), 'END:VEVENT','END:VCALENDAR',''].join('\r\n');
    saveFile(new Blob([content], {type:'text/calendar'}),'invitation.ics');
  }

  protected async reply() {
    this.busy.set(true);
    try {
      if (!this.name.trim()) throw Error('Please enter your name.');
      if (this.guestId()) await request('guest/' + this.guestId(), {
        name:this.name, attending:this.attending, plusOne:this.plusOne, note:this.note,
      });
      this.sent.set(true);
    } catch (err) { this.error.set(message(err)); }
    finally { this.busy.set(false); }
  }

  protected music() {
    if (this.sounding()) return this.stopMusic();
    const ctx = this.audio = new AudioContext();
    this.sounding.set(true);
    let i=0;
    const next = () => {
      const tone = ctx.createOscillator(), volume = ctx.createGain(), start=ctx.currentTime;
      tone.frequency.value = [392,494,587,740,659,587,494,330,392,440,523,659,587,494,440,294][i++ % 16];
      volume.gain.setValueAtTime(0,start);
      volume.gain.linearRampToValueAtTime(0.045,start+0.055);
      volume.gain.exponentialRampToValueAtTime(0.0001,start+2.2);
      tone.connect(volume).connect(ctx.destination);
      tone.start();
      tone.stop(start+2.3);
    };
    next();
    this.timer = window.setInterval(next,550);
  }

  private stopMusic() {
    clearInterval(this.timer);
    void this.audio?.close();
    this.audio=undefined;
    this.sounding.set(false);
  }
}
