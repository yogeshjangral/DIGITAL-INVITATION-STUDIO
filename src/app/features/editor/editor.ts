import { recordOpening, recordingType } from '../../shared/experience/record';
import { DestroyRef, Component, ChangeDetectorRef, OnInit, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Invitation, SavedEvent, library, sample } from '../../core/invitations';
import { request, message, Studio } from '../../core/studio';
import { DetailsComponent } from '../../shared/experience/details';
import { OpeningComponent } from '../../shared/experience/opening';
import { downloadCard } from '../../shared/experience/files';
import { PrimaryButtonComponent, SecondaryButtonComponent } from '../../shared/ui/buttons';

@Component({
  selector: 'app-editor',
  imports: [FormsModule, RouterLink, DetailsComponent, OpeningComponent, PrimaryButtonComponent, SecondaryButtonComponent],
  templateUrl: './editor.html',
  styles: `
    .studio-page { display:grid; grid-template-columns:minmax(0,1.25fr) minmax(0,1fr); gap:3rem; align-items:start; }
    .preview { position:sticky; top:1rem; text-align:center; }
    .screen { width:min(100%,19rem,39vh); margin:1rem auto; }
    .panel { margin-top:1rem; }
    summary { cursor:pointer; font:500 1.25rem var(--font-heading); padding-block:0.65rem; }
    .pair { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:1rem; }
    .studio-form label { display:block; }
    @media (max-width:48rem) {
      .studio-page { grid-template-columns:100%; gap:1.5rem; }
      .preview { position:static; }
      .pair { grid-template-columns:100%; }
    }
  `,
})
export default class EditorComponent implements OnInit {
  readonly id = input('royal-wedding');
  readonly edit = input('');
  protected readonly library = library;
  protected readonly studio = inject(Studio);
  private readonly view = inject(ChangeDetectorRef);
  private readonly router = inject(Router);
  protected card = sample();
  protected readonly showing = signal(false);
  protected readonly ready = signal(false);
  protected readonly notice = signal('');
  protected readonly busy = signal(false);
  protected published = false;
  protected fileError = signal('');

  async ngOnInit() {
    if (this.edit()) {
      try {
        const item = (await request<SavedEvent[]>('events')).find(row=>row.id === this.edit());
        if (!item) throw Error('Invitation not found in your studio.');
        this.card = item.card;
        this.published = !!item.published;
      } catch (err) { this.notice.set(message(err)); return; }
    } else {
      const pending = this.studio.pending;
      this.card = pending && pending.template === this.id() ? pending : sample(this.id());
      this.studio.pending = undefined;
    }
    this.ready.set(true);
  }

  protected choose(id: string) {
    const defaults = sample(this.card.template);
    const next = sample(id);
    // Keep personal entries, but swap out example text when the occasion changes.
    for (const key of ['names','date','time','venue','address','schedule','message','dress'] as const) {
      if (this.card[key] !== defaults[key]) next[key] = this.card[key];
    }
    this.card = {...this.card, ...next, photo:this.card.photo, music:this.card.music,
      wishlist:this.card.wishlist, faq:this.card.faq};
    this.showing.set(false);
  }

  protected async photo(input: HTMLInputElement) {
    const file = input.files?.[0];
    if (!file) return;
    this.fileError.set('');
    try {
      if (file.size > 12000000 || !['image/jpeg','image/png','image/webp'].includes(file.type)) throw Error();
      const bitmap = await createImageBitmap(file);
      const scale = Math.min(1, 960 / Math.max(bitmap.width,bitmap.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(bitmap.width*scale);
      canvas.height = Math.round(bitmap.height*scale);
      canvas.getContext('2d')!.drawImage(bitmap,0,0,canvas.width,canvas.height);
      bitmap.close();
      this.card = {...this.card, photo:canvas.toDataURL('image/jpeg',0.78)};
      this.view.markForCheck();
    } catch { this.fileError.set('Choose a JPG, PNG or WebP image under 12 MB.'); }
    input.value='';
  }

  protected remember() { this.studio.pending = this.card; }
  protected async save() {
    if (!this.studio.user()) {
      this.remember();
      await this.router.navigate(['/register'],{queryParams:{resume:this.card.template}});
      return;
    }
    this.busy.set(true);
    try {
      await request('events',{id:this.edit(), card:this.card, published:this.published});
      await this.router.navigate(['/dashboard']);
    } catch (err) { this.notice.set(message(err)); }
    finally { this.busy.set(false); }
  }
  protected readonly canRecord=!!recordingType();
  protected readonly progress=signal<number|null>(null);
  private recording?: AbortController;

  constructor() {
    inject(DestroyRef).onDestroy(()=>this.cancel());
  }
  protected cancel() { this.recording?.abort(); }
  protected async record() {
    if (!this.card.date || !this.card.names.trim() || !this.card.time) {
      this.notice.set('Enter names, date and time to record.');
      return;
    }
    this.recording=new AbortController();
    this.progress.set(0);
    this.notice.set('');
    try {
      await recordOpening({...this.card},this.recording.signal,value=>this.progress.set(value));
    } catch (err) { this.notice.set(message(err)); }
    finally { this.progress.set(null); }
  }

  protected async download() {
    if (!this.card.date || !this.card.names.trim() || !this.card.time) {
      this.notice.set('Enter names, date and time to export.');
      return;
    }
    try { await downloadCard(this.card); }
    catch { this.notice.set('Unable to render this card. Please try again.'); }
  }
}
