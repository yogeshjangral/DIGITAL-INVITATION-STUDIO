import { Component, DestroyRef, inject, input, signal } from '@angular/core';
import type { Invitation } from '../../core/invitations';
import { message } from '../../core/studio';
import { SecondaryButtonComponent } from '../ui/buttons';
import { recordOpening, canRecord } from './record';
import { duration } from './duration';

@Component({
  selector: 'app-video-download',
  imports: [SecondaryButtonComponent],
  template: `
    @if (supported) {
      @if (progress() === null) {
        <button appSecondaryButton type="button" (click)="record()">Download video</button>
      } @else {
        <button appSecondaryButton type="button" (click)="cancel()">Cancel export · {{ progress() }}%</button>
      }
      <p>{{ duration }} seconds · Portrait · {{ card().music ? "Music included" : "Silent" }}</p>
      @if (progress() !== null) { <p role="status">Keep this tab visible while exporting.</p> }
      @if (error()) { <p role="alert">{{ error() }}</p> }
    } @else { <p>Video export is unavailable in this browser. Try Chrome or Edge.</p> }
  `,
  styles: `
    :host { display:block; margin-block:.7rem; text-align:center; }
    p { margin-top:.45rem; font-size:.85rem; }
  `,
})
export class VideoDownloadComponent {
  readonly card=input.required<Invitation>();
  protected readonly supported=canRecord();
  protected readonly duration=duration;
  protected readonly progress=signal<number|null>(null);
  protected readonly error=signal('');
  private recording?: AbortController;

  constructor() {
    inject(DestroyRef).onDestroy(()=>this.cancel());
  }

  protected cancel() { this.recording?.abort(); }

  protected async record() {
    const card={...this.card()};
    if (!card.date || !card.names.trim() || !card.time) {
      this.error.set('Enter names, date and time to export.');
      return;
    }
    const controller=this.recording=new AbortController();
    this.progress.set(0);
    this.error.set('');
    try {
      await recordOpening(card,controller.signal,value=>this.progress.set(value));
    } catch (err) {
      if (!controller.signal.aborted) this.error.set(message(err));
    } finally {
      this.progress.set(null);
    }
  }
}
