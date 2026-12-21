import { soundtrack } from './soundtrack';
import { afterNextRender, Component, computed, DestroyRef, ElementRef, inject, Injector, input, signal, viewChild } from '@angular/core';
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
    @if (!event.site) { <app-card-face [card]="event" /> }
    <div class="inside" [class.hosted]="!!event.site">
      @if (event.site?.audio && event.site?.audioRights) {
        <audio controls loop preload="none" [src]="event.site?.audio" aria-label="Host’s music"></audio>
      }
      @if (event.music) {
        <button type="button" class="music" (click)="music()">♫ {{ sounding() ? 'Stop music' : 'Play music' }}</button>
      }
      @if (event.site?.hindi) {
        <button type="button" class="language" (click)="hindi.set(!hindi())">{{ hindi()?'English':'हिन्दी' }}</button>
      }
      <p class="note" [lang]="hindi() && event.site?.hindi ? 'hi':'en'">{{ hindi() && event.site?.hindi ? event.site?.hindi : event.message }}</p>
      @if (event.site; as site) {
        @if (site.extraTitle && site.extraText) { <h2>{{ site.extraTitle }}</h2><p>{{ site.extraText }}</p> }
        @if (site.gallery.length) {
          <div class="gallery" #gallery tabindex="0" role="region" aria-label="Photo gallery">
            @for (image of site.gallery; track $index) {
              <img [src]="image" [alt]="'Host photo '+($index+1)" loading="lazy">
            }
          </div>
          @if (site.palette && site.gallery.length>1) {
            <div class="actions">
              <button type="button" class="language" (click)="gallery.scrollBy(-gallery.clientWidth,0)">Previous photo</button>
              <button type="button" class="language" (click)="gallery.scrollBy(gallery.clientWidth,0)">Next photo</button>
            </div>
          }
        }
      }
      @if (event.photo) { <img [src]="event.photo" alt="Photo from the host"> }
      @if (event.occasion !== 'Greeting Card') {
        <h2>{{ hindi() ? 'समय और स्थान' : 'When & where' }}</h2>
        @if (event.date && event.time) {
          <p>{{ event.date + 'T' + event.time | date:'EEEE, d MMMM yyyy · h:mm a' }}</p>
        }
        <p>{{ event.venue }}<br>{{ event.address }}</p>
        <div class="actions">
          <a appSecondaryButton target="_blank" rel="noopener noreferrer"
             [href]="maps(event)">{{ hindi() ? 'नक्शा देखें' : 'View map ↗' }}</a>
          <button appSecondaryButton type="button" (click)="calendar()" [disabled]="!event.date || !event.time">{{ hindi() ? 'कैलेंडर में जोड़ें' : 'Add to calendar' }}</button>
        </div>
      }
      @for (item of [['Schedule',event.schedule], ['Dress code',event.dress], ['Good to know',event.faq], ['Wishlist',event.wishlist]]; track item[0]) {
        @if (item[1]) { <h2>{{ item[0] }}</h2><p>{{ item[1] }}</p> }
      }
      @if (event.guestInfo?.gallery?.length) {
        <h2>Guest photos</h2>
        <div class="gallery" tabindex="0" role="region" aria-label="Approved guest photos">
          @for (image of event.guestInfo!.gallery; track $index) {
            <img [src]="image" loading="lazy" [alt]="'Guest photo '+($index+1)">
          }
        </div>
      }
      @if (event.rsvp) {
        <h2>RSVP</h2>
        @if (event.guestInfo?.deadline; as by) {
          <p>Reply by {{ by | date:'medium' }} (your local time)</p>
        }
        @if (event.guestInfo?.closed) {
          <p role="status">RSVP is closed. Please contact the host for changes.</p>
        } @else if (sent()) {
          <p #confirmation tabindex="-1" role="status">{{ guestId() ? 'Thank you. Your reply has been sent to the host.' : 'Preview complete. No reply was sent.' }}</p>
        } @else {
          <form (ngSubmit)="reply()" ngNativeValidate>
            @if (!guestId()) { <p>{{ context()==='demo' ? 'Demo only' : 'Private preview' }} · Replies stay in this preview.</p> }
            @if (event.guestInfo?.key) {
              <p>This reply is for the guest assigned to this link. Contact the host for corrections.</p>
            } @else {
              <label>Your name<input name="name" [(ngModel)]="name" required maxlength="100"></label>
            }
            <label>Will you attend?
              <select name="attend" [(ngModel)]="attending">
                <option [ngValue]="true">Yes, I’ll be there</option>
                <option [ngValue]="false">Sorry, I can’t attend</option>
              </select>
            </label>
            @if (event.plusOne && attending) {
              <label><input type="checkbox" name="plus" [(ngModel)]="plusOne"> I’m bringing a guest</label>
            }
            @if (event.site?.question?.trim() && attending) {
              <label>{{ event.site?.question }}<input name="extraAnswer" [(ngModel)]="answer" maxlength="200"></label>
            }
            <label>Message or dietary needs<textarea name="note" [(ngModel)]="note" maxlength="500"></textarea></label>
            @if (event.guestInfo?.photos && guestId()) {
              <label><input type="checkbox" name="permission" [(ngModel)]="permission" (ngModelChange)="clearPhoto()"> I have permission to share a photo on this invitation. The host can show it to anyone with access after review.</label>
              @if (permission) {
                <label>Optional photo<input type="file" accept="image/jpeg,image/png,image/webp" #file (change)="prepare(file)" [disabled]="preparing() || busy()"></label>
                @if (photo()) {
                  <img [src]="photo()" alt="Photo to send for review">
                  <button type="button" class="studio-link" (click)="clearPhoto()">Remove photo</button>
                }
                @if (preparing()) { <p role="status">Preparing photo...</p> }
              }
            }
            <button appPrimaryButton [disabled]="busy() || preparing()">{{ busy() ? 'Sending…' : guestId() ? 'Send RSVP' : 'Try RSVP' }}</button>
            <p role="alert">{{ error() }}</p>
          </form>
        }
      }
    </div>
  `,
  styles: `
    :host { display:block; background:#fffaf1; color:#5b2432; text-align:center; overflow-wrap:anywhere; }
    app-card-face { margin:auto; max-width:27rem; }
    .hosted { background:var(--paper);color:var(--text);font-family:sans-serif }
    .hosted p,.hosted label {color:var(--text)}
    .hosted h2 {font:1.6rem serif;color:var(--accent)}
    .hosted .note {font:italic 1.4rem/1.42 serif}
    .hosted .button,.language {background:var(--accent);color:var(--paper);min-height:44px;border-radius:6px;padding:10px 15px}
    .hosted :is(input,textarea,select) {color:#222;background:white}
    .hosted :focus-visible {outline:3px solid var(--accent);outline-offset:3px}
    .hosted [role=alert] {color:var(--accent)}
    .hosted audio {width:100%; margin-bottom:20px}
    .gallery {display:flex; gap:8px; overflow-x:auto;scroll-snap-type:x mandatory}
    .gallery img {flex:0 0 90%;object-fit:contain;scroll-snap-align:center;max-height:380px}
    .inside { padding:1.3rem 7% 2rem; }
    .music { color:var(--color-gold-ink); padding:0.6rem; }
    .note { font:italic 500 1.45em/1.2 var(--font-invitation); color:inherit; }
    p { margin:0.6em auto; white-space:pre-line; font-size:0.93em; }
    img { margin:1.5em auto; width:100%; border-radius:8px; }
    h2 { margin-top:1.55em; font-size:1.5em; }
    .actions { display:flex; justify-content:center; flex-wrap:wrap; gap:0.6rem; margin-top:1.1rem; }
    .button { padding:0.7rem 0.85rem; font-size:0.85rem; }
    form { text-align:left; display:grid; gap:1rem; }
    input:not([type]),select,textarea { font-size:1rem; margin-top:0.4rem; }
  `,
})
export class DetailsComponent {
  readonly card = input.required<Invitation>();
  readonly context = input.required<'demo'|'preview'|{guestId:string}>();
  protected readonly guestId = computed(()=>{
    const context = this.context();
    return typeof context === 'object' ? context.guestId : '';
  });
  protected name = '';
  protected answer = '';
  protected readonly hindi = signal(false);
  protected attending = true;
  protected plusOne = false;
  protected note = '';
  protected readonly sent = signal(false);
  private readonly confirmation=viewChild<ElementRef<HTMLElement>>('confirmation');
  private readonly injector=inject(Injector);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly sounding = signal(false);
  private audio?: HTMLAudioElement;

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

  protected permission=false;
  protected readonly photo=signal('');
  protected readonly preparing=signal(false);
  private photoRevision=0;

  protected clearPhoto() {
    ++this.photoRevision;
    this.photo.set('');
    this.preparing.set(false);
    this.error.set('');
  }

  protected async prepare(input:HTMLInputElement) {
    const file=input.files?.[0];
    input.value='';
    if (!file || !this.permission) return;
    this.clearPhoto();
    const revision=this.photoRevision;
    this.preparing.set(true);
    try {
      if (file.size>12000000 || !['image/jpeg','image/png','image/webp'].includes(file.type)) throw Error();
      const bitmap=await createImageBitmap(file);
      try {
        if (revision!==this.photoRevision) return;
        const canvas=document.createElement('canvas');
        const scale=Math.min(1,480/Math.max(bitmap.width,bitmap.height));
        canvas.width=Math.max(1,Math.round(bitmap.width*scale));
        canvas.height=Math.max(1,Math.round(bitmap.height*scale));
        canvas.getContext('2d')!.drawImage(bitmap,0,0,canvas.width,canvas.height);
        const src=canvas.toDataURL('image/jpeg',0.72);
        if (src.length>160000) throw Error();
        this.photo.set(src);
      } finally { bitmap.close(); }
    } catch {
      if (revision===this.photoRevision) this.error.set('Choose a smaller JPG, PNG or WebP photo under 12 MB.');
    } finally { if (revision===this.photoRevision) this.preparing.set(false); }
  }

  protected async reply() {
    if (this.busy() || this.sent() || this.preparing()) return;
    this.error.set('');
    this.busy.set(true);
    try {
      const key=this.card().guestInfo?.key;
      if (!key && !this.name.trim()) throw Error('Please enter your name.');
      if (this.guestId()) await request('guest/' + encodeURIComponent(this.guestId())+(key?'/'+encodeURIComponent(key):''), {
        photo:this.photo(),photoRights:this.permission,
        answer:this.attending && this.card().site?.question?.trim() ? this.answer : '', name:this.name, attending:this.attending, plusOne:this.plusOne, note:this.note,
      });
      this.sent.set(true);
      afterNextRender(()=>{
        // A delayed reply must not interrupt someone who has moved on.
        if (document.activeElement===document.body) this.confirmation()?.nativeElement.focus();
      },{injector:this.injector});
    } catch (err) { this.error.set(message(err)); }
    finally { this.busy.set(false); }
  }

  protected music() {
    if (this.sounding()) return this.stopMusic();
    const song=this.audio=new Audio(soundtrack(this.card().template));
    song.loop=true;
    this.sounding.set(true);
    void song.play().catch(()=>this.stopMusic());
  }

  private stopMusic() {
    this.audio?.pause();
    this.audio=undefined;
    this.sounding.set(false);
  }
}
