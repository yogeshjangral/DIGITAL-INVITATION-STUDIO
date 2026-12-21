import { HostedComponent } from '../../shared/experience/websites/hosted';
import { TeaserComponent } from '../../shared/experience/websites/teaser';
import { termsVersion } from '../../core/invitations';
import { requestedMaster, unavailable, mp3Data } from '../../core/template-engine';
import { VideoDownloadComponent } from '../../shared/experience/video-download';
import { Component, ChangeDetectorRef, OnChanges, inject, input, signal, viewChild, DestroyRef, ElementRef } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Invitation, SavedEvent, designId, isVideoTemplate, library, restoreCard, sample } from '../../core/invitations';
import { request, RequestError, message, Studio } from '../../core/studio';
import { DetailsComponent } from '../../shared/experience/details';
import { OpeningComponent } from '../../shared/experience/opening';
import { downloadCard } from '../../shared/experience/files';
import { PrimaryButtonComponent, SecondaryButtonComponent } from '../../shared/ui/buttons';

@Component({
  selector: 'app-editor',
  imports: [HostedComponent, TeaserComponent, VideoDownloadComponent, FormsModule, RouterLink, DetailsComponent, OpeningComponent, PrimaryButtonComponent, SecondaryButtonComponent],
  templateUrl: './editor.html',
  host: {'(window:beforeunload)': 'beforeUnload($event)'},
  styles: `
    fieldset { min-width:0; border:0; padding:0; margin:0; }
    .draft { position:sticky; top:.5rem; z-index:2; background:#fff9ee; color:#421526; padding:.75rem 1rem; border-left:3px solid #a47934; }
    .draft button { margin:.4rem 1rem 0 0; }
    .draft button.studio-link {display:block}
    .draft-status {display:flex;align-items:center;justify-content:space-between;gap:.75rem;overflow-wrap:anywhere}
    .draft .jump {margin:0;min-height:44px;flex:none}

    .studio-page { display:grid; grid-template-columns:minmax(0,1.25fr) minmax(0,1fr); column-gap:3rem; align-items:start; }
    .preview { grid-area:1/2/4/3; position:sticky; top:1rem; text-align:center; }
    .save-help { margin:1rem 0; line-height:1.65; }
    .toggle-preview { width:100%; margin-top:1rem; }
    .toggle-preview[aria-expanded=true] { margin-bottom:1rem; }
    app-hosted {max-height:74svh;overflow:auto;box-shadow:0 12px 25px #38112226;margin:12px auto;max-width:27rem}
    .screen { width:min(100%,19rem,35vh); margin:1rem auto; }
    .controls { display:flex; flex-wrap:wrap; gap:.6rem; align-items:center; justify-content:center; }
    .controls .button { padding-inline:1rem; }
    .mobile-preview { display:none; }
    .panel { margin-top:1rem; }
    summary { cursor:pointer; font:500 1.25rem var(--font-heading); padding-block:0.65rem; }
    .pair { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:1rem; }
    .studio-form label { display:block; }
    @media (max-width:48rem) {
      .studio-page { display:block; }
      .preview { position:static; scroll-margin-top:1rem; }
      .mobile-preview { display:block; width:100%; margin-top:1rem; }
      .pair { grid-template-columns:100%; }
    }
  `,
})
export default class EditorComponent implements OnChanges {
  readonly id = input('royal-wedding', {transform: designId});
  readonly edit = input('');
  readonly version = input<string>();
  protected readonly library = library;
  protected readonly studio = inject(Studio);
  private readonly view = inject(ChangeDetectorRef);
  private readonly router = inject(Router);
  protected card = sample();
  protected readonly showing = signal(false);
  private readonly narrow = window.matchMedia?.('(max-width:48rem)');
  protected readonly compact = signal(this.narrow?.matches ?? false);
  protected readonly expanded = signal(false);
  protected readonly returning = signal(false);
  private readonly previewToggle=viewChild('previewToggle',{read:ElementRef<HTMLButtonElement>});
  private lastField?:HTMLElement;
  private returnPoint?:{field?:HTMLElement;offset:number;scroll:number};

  protected rememberField(event:FocusEvent) {
    if (event.target instanceof HTMLElement && event.target.matches('input,textarea,select')) {
      this.lastField=event.target;
    }
  }

  protected jumpToPreview() {
    const field=this.lastField;
    const offset=field?.getBoundingClientRect().top ?? 0;
    const scroll=window.scrollY-(this.viewer()?.nativeElement.offsetHeight ?? 0);
    this.returnPoint={field,offset,scroll};
    this.returning.set(true);
    this.expanded.set(true);
    this.view.detectChanges();
    const toggle=this.previewToggle()?.nativeElement;
    toggle?.focus({preventScroll:true});
    toggle?.scrollIntoView({block:'start',behavior:'instant'});
  }

  protected togglePreview() {
    this.expanded.update(open=>!open);
    if (!this.expanded()) this.showing.set(false);
    const point=this.returnPoint;
    if (!point) return;
    this.returnPoint=undefined;
    this.returning.set(false);
    this.view.detectChanges();
    const target=point.field;
    if (!target?.getClientRects().length || target.matches(':disabled')) {
      window.scrollTo({top:point.scroll,behavior:'instant'});
      this.shortcut()?.nativeElement.focus({preventScroll:true});
      return;
    }
    target.focus({preventScroll:true});
    const offset=point.offset>130 && point.offset<innerHeight-80 ? point.offset : innerHeight/2;
    window.scrollBy({top:target.getBoundingClientRect().top-offset,behavior:'instant'});
  }
  protected readonly ready = signal(false);
  protected readonly notice = signal('');
  protected readonly busy = signal(false);
  protected published = false;
  protected scheduled = false;
  protected restricted=false;
  protected confirmed = false;
  protected readonly video = isVideoTemplate;
  private readonly movie = viewChild(OpeningComponent);
  private readonly viewer = viewChild<ElementRef<HTMLElement>>('viewer');
  private readonly shortcut = viewChild<ElementRef<HTMLButtonElement>>('shortcut');
  private delay?: ReturnType<typeof setTimeout>;

  private timer?: ReturnType<typeof setTimeout>;
  private updated?: number;
  private uncertainDraft?: string;
  private changes = 0;
  private dirty = false;
  protected readonly saving = signal(false);
  protected readonly processing = signal(false);
  protected readonly status = signal('');
  protected readonly conflict = signal(false);
  protected readonly retry = signal(false);
  protected photoRights = false;
  protected undoRemoval?: () => void;

  constructor() {
    const resize=()=>this.compact.set(!!this.narrow?.matches);
    this.narrow?.addEventListener?.('change',resize);
    inject(DestroyRef).onDestroy(()=>{
      this.narrow?.removeEventListener?.('change',resize);
      ++this.revision;
      clearTimeout(this.delay);
      clearTimeout(this.timer);
    });
  }

  canLeave() {
    return !(this.dirty || this.processing() || this.busy()) ||
      window.confirm('Leave this editor? Changes that have not finished saving may be lost.');
  }

  protected beforeUnload(event: BeforeUnloadEvent) {
    if (this.dirty || this.processing() || this.busy()) event.preventDefault();
  }

  protected changed() {
    this.confirmed=false;
    if (!this.edit()) return;
    this.dirty=true;
    ++this.changes;
    this.retry.set(false);
    if (this.conflict()) return;
    this.schedule();
  }

  private schedule() {
    this.status.set('Unsaved changes');
    clearTimeout(this.timer);
    this.timer=setTimeout(()=>this.autosave(),900);
  }

  private failed(err:unknown) {
    if (err instanceof RequestError && [404,409].includes(err.status) && this.edit()) {
      this.conflict.set(true);
      this.status.set('The saved invitation changed or was removed. Your edits are still here.');
    } else {
      this.status.set('Changes not saved. '+message(err));
      this.retry.set(this.dirty && !this.conflict());
    }
  }

  // Match the API's top-level field trimming. Nested website copy is verbatim.
  private draftSnapshot(card:Invitation) {
    return JSON.stringify(Object.entries(card).sort(([a],[b])=>a.localeCompare(b)).map(([key,value])=>
      [key,typeof value==='string' ? value.trim() : value]));
  }

  // A lost response can leave the server one revision ahead. Only adopt a
  // revision that contains the exact private draft we tried to save.
  private async writeDraft(revision:number) {
    const id=this.edit();
    const card=structuredClone(this.card);
    if (this.uncertainDraft) {
      const saved=(await request<SavedEvent[]>('events')).find(row=>row.id===id);
      if (revision!==this.revision) return;
      if (!saved || saved.blocked || !!saved.published!==this.published ||
          !!saved.schedule!==this.scheduled || !!saved.restricted!==this.restricted) {
        throw new RequestError(409,'Invitation changed.');
      }
      if (saved.updated!==this.updated) {
        if (this.draftSnapshot(restoreCard(saved.card))!==this.uncertainDraft) {
          throw new RequestError(409,'Invitation changed.');
        }
        this.updated=saved.updated;
        if (this.draftSnapshot(card)===this.uncertainDraft) {
          this.uncertainDraft=undefined;
          return saved;
        }
      }
      this.uncertainDraft=undefined;
    }
    try {
      return await request<{updated:number}>('events/draft',{id,updated:this.updated,card});
    } catch (err) {
      if (revision===this.revision && (!(err instanceof RequestError) || err.status>=500)) {
        this.uncertainDraft=this.draftSnapshot(card);
      }
      throw err;
    }
  }

  protected async autosave() {
    if (!this.dirty || this.busy() || this.saving() || this.conflict() || this.processing()) return;
    const revision=this.revision, changes=this.changes;
    this.saving.set(true);
    this.retry.set(false);
    this.status.set('Saving privately...');
    try {
      const result=await this.writeDraft(revision);
      if (!result || revision!==this.revision) return;
      this.updated=result.updated;
      if (changes===this.changes) {
        this.dirty=false;
        this.status.set('Saved privately at '+new Date(result.updated).toLocaleTimeString());
      }
    } catch (err) {
      if (revision===this.revision) this.failed(err);
    } finally {
      if (revision===this.revision) {
        this.saving.set(false);
        if (changes!==this.changes && !this.conflict()) this.schedule();
      }
    }
  }

  protected async reload() {
    if (!window.confirm('Discard your edits and load the latest saved invitation?')) return;
    const revision=this.revision;
    this.busy.set(true);
    try {
      const item=(await request<SavedEvent[]>('events')).find(row=>row.id===this.edit());
      if (!item) throw Error('This invitation was removed. Your edits are still here.');
      if (revision===this.revision) this.load(item);
    } catch(err) {
      if (revision===this.revision) this.status.set(message(err));
    } finally {
      if (revision===this.revision) this.busy.set(false);
    }
  }

  private load(item:SavedEvent) {
    this.card=restoreCard(item.card);
    this.published=!!item.published;
    this.scheduled=!!item.schedule;
    this.restricted=!!item.restricted;
    this.updated=item.updated;
    this.uncertainDraft=undefined;
    this.confirmed=this.dirty=this.photoRights=false;
    this.undoRemoval=undefined;
    this.conflict.set(false);
    this.retry.set(false);
    this.status.set('Private autosave on');
    this.fileError.set('');
    this.audioError.set('');
  }

  protected removeMedia(kind:'music'|'photo',index=0) {
    const card=this.card, site=card.site;
    if (kind==='music' && site) {
      const audio=site.audio;
      site.audio='';
      this.undoRemoval=()=>{ if (site.audioRights) site.audio=audio; };
    } else if (site) {
      const [photo]=site.gallery.splice(index,1);
      this.undoRemoval=()=>{ if (site.galleryRights) site.gallery.splice(index,0,photo); };
    } else {
      const photo=card.photo;
      card.photo='';
      this.undoRemoval=()=>{ card.photo=photo; };
    }
    this.changed();
  }

  protected restoreMedia() {
    this.undoRemoval?.();
    this.undoRemoval=undefined;
    this.changed();
  }

  protected edited(event: Event) {
    const field=(event.target as HTMLInputElement).name;
    if (field==='rights' || (event.target as HTMLInputElement).type==='file') return;
    if (field.endsWith('Rights')) this.undoRemoval=undefined;
    this.changed();
    if (field==='music') return;
    if (!this.video(this.card.template)) { this.showing.set(false); return; }
    if (!['names','occasion','date','time','venue','address','theme'].includes(field)) return;
    clearTimeout(this.delay);
    this.delay=setTimeout(()=>{
      this.delay=undefined;
      if (!this.card.date || !this.card.time) return;
      const time=field==='date' ? 12.6 : ['time','address','theme'].includes(field) ? 17 : 8.95;
      this.movie()?.showEdit(time);
    },180);
  }

  protected sampleAppearance(opening:boolean) {
    if (this.compact()) this.jumpToPreview();
    if (opening && this.showing()) this.movie()?.replay();
    else this.showing.set(opening);
    if (!this.compact()) this.viewer()?.nativeElement.scrollIntoView({block:'nearest'});
  }

  protected previewVideo() {
    if (!this.card.date || !this.card.time || !this.card.names.trim()) {
      this.notice.set('Enter names, date and time to preview.');
      return;
    }
    this.notice.set('');
    if (this.delay) {
      clearTimeout(this.delay);
      this.delay=undefined;
      this.movie()?.showEdit(0);
    }
    if (this.compact() && !this.expanded()) {
      this.expanded.set(true);
      this.view.detectChanges();
    }
    this.viewer()?.nativeElement.scrollIntoView({block:'center'});
    if (!this.showing()) this.showing.set(true);
    else this.movie()?.replay();
  }

  protected audioError = signal('');
  protected async audio(input:HTMLInputElement) {
    const site=this.card.site, file=input.files?.[0];
    input.value='';
    this.audioError.set('');
    if(!site?.palette || !site.audioRights || !file)return;
    const revision=this.revision;
    this.processing.set(true);
    try {
      if(file.size>1500000 || file.type!=='audio/mpeg')throw Error();
      const reader=new FileReader();
      const uri=await new Promise<string>((resolve,reject)=>{
        reader.onload=()=>resolve(String(reader.result));
        reader.onerror=()=>reject(reader.error);
        reader.readAsDataURL(file);
      });
      if(this.card.site!==site || !site.audioRights)return;
      if(!mp3Data(uri))throw Error();
      site.audio=uri;
      this.undoRemoval=undefined;
      this.changed();
      this.view.markForCheck();
    } catch { if(revision===this.revision) this.audioError.set('Select a valid MP3 up to 1.5 MB.'); }
    finally { this.finishMedia(revision); }
  }

  protected fileError = signal('');

  protected revision = 0;
  async ngOnChanges() {
    this.returnPoint=undefined;
    this.lastField=undefined;
    this.returning.set(false);
    this.expanded.set(false);
    const revision = ++this.revision;
    clearTimeout(this.delay);
    clearTimeout(this.timer);
    this.dirty=this.photoRights=false;
    this.undoRemoval=undefined;
    this.updated=undefined;
    this.uncertainDraft=undefined;
    this.status.set('');
    this.retry.set(false);
    this.conflict.set(false);
    this.saving.set(false);
    this.processing.set(false);
    this.busy.set(false);
    this.audioError.set('');
    this.ready.set(false);
    this.showing.set(false);
    this.notice.set('');
    this.fileError.set('');
    this.confirmed = false;
    this.published = false;
    this.scheduled = false;
    this.card = sample();
    try {
      if (this.edit()) {
        const id = this.edit();
        const item = (await request<SavedEvent[]>('events')).find(row=>row.id === id);
        if (revision !== this.revision) return;
        if (!item) throw Error('Invitation not found in your studio.');
        this.load(item);
      } else {
        const master = requestedMaster(this.id(),this.version());
        if (!master) throw Error(unavailable);
        const pending = this.studio.pending;
        if (pending?.template === master.id && pending.templateVersion === master.version) {
          this.card = restoreCard(pending);
          this.studio.pending = undefined;
        } else {
          this.card = sample(master.id,master.version);
        }
      }
      this.resetPreview();
      this.ready.set(true);
    } catch (err) {
      if (revision === this.revision) this.notice.set(message(err));
    }
  }

  protected resetPreview() {
    const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    this.showing.set(this.video(this.card.template) && !reduced);
  }

  protected choose(id: string) {
    if (this.edit()) return;
    this.undoRemoval=undefined;
    const defaults = sample(this.card.template,this.card.templateVersion);
    const next = sample(id);
    // Keep personal entries, but swap out example text when the occasion changes.
    for (const key of ['names','date','time','venue','address','schedule','message','dress'] as const) {
      if (this.card[key] !== defaults[key]) next[key] = this.card[key];
    }
    const website = !!this.card.site || !!next.site;
    this.card = {...next, photo:website?'':this.card.photo, music:website || this.card.music===defaults.music?next.music:this.card.music,
      wishlist:this.card.wishlist, faq:this.card.faq};
    clearTimeout(this.delay);
    this.resetPreview();
  }

  protected async photo(input: HTMLInputElement) {
    const revision = this.revision;
    const site=this.card.site;
    const file = input.files?.[0];
    if (!file || !(site ? site.galleryRights : this.photoRights)) return;
    this.processing.set(true);
    this.fileError.set('');
    try {
      if (file.size > 12000000 || !['image/jpeg','image/png','image/webp'].includes(file.type)) throw Error();
      const bitmap = await createImageBitmap(file);
      const scale = Math.min(1, (site?640:960) / Math.max(bitmap.width,bitmap.height));
      const canvas = document.createElement('canvas');
      try {
        canvas.width = Math.max(1,Math.round(bitmap.width*scale));
        canvas.height = Math.max(1,Math.round(bitmap.height*scale));
        canvas.getContext('2d')!.drawImage(bitmap,0,0,canvas.width,canvas.height);
      } finally { bitmap.close(); }
      if (revision !== this.revision) return;
      this.confirmed=false;
      const src=canvas.toDataURL('image/jpeg',0.78);
      if(!src.startsWith('data:image/jpeg;base64,') || src.length>1000000) throw Error();
      if(site!==this.card.site || (site && !site.galleryRights))return;
      if(site) {
        if(site.gallery.length >= (site.palette?6:3) || src.length>400000){
          this.fileError.set('Gallery full or photo too large. Remove a photo or try a smaller image.');
          return;
        }
        site.gallery.push(src);
      } else this.card = {...this.card, photo:src};
      this.undoRemoval=undefined;
      this.changed();
      this.view.markForCheck();
    } catch { if(revision===this.revision) this.fileError.set('Choose a JPG, PNG or WebP image under 12 MB.'); }
    finally {
      input.value='';
      this.finishMedia(revision);
    }
  }

  private finishMedia(revision:number) {
    if (revision!==this.revision) return;
    this.processing.set(false);
    if (this.dirty && !this.retry() && !this.conflict()) this.schedule();
  }

  protected remember() { this.studio.pending = this.card; }
  protected submit(event:Event) {
    const live=(event as SubmitEvent).submitter?.getAttribute('name')==='publishChanges';
    if (live && (!this.confirmed || !this.published || this.scheduled)) return;
    return this.save(this.scheduled || (this.published && !live));
  }
  protected async save(draftOnly=false,copy=false) {
    if (this.busy() || this.saving() || this.processing() || !this.ready() || (this.conflict() && !copy)) return;
    const revision=this.revision;
    clearTimeout(this.timer);
    if (!this.studio.user()) {
      if (this.edit()) {
        this.notice.set('Log in again to save this invitation.');
        return;
      }
      this.remember();
      await this.router.navigate(['/register'],{queryParams:{resume:this.card.template}});
      return;
    }
    this.busy.set(true);
    try {
      if (!copy && (draftOnly || (this.edit() && !this.published))) await this.writeDraft(revision);
      else await request('events',{
        ...(copy ? {copyFor:this.studio.user()?.email} : {id:this.edit(),updated:this.updated}),
        card:this.card, published:this.published && !draftOnly && !copy,
        rightsConfirmed:this.confirmed, terms:termsVersion,
      });
      if (revision!==this.revision) return;
      this.busy.set(false);
      this.dirty=false;
      await this.router.navigate(['/dashboard']);
    } catch (err) {
      if (revision===this.revision) this.failed(err);
    } finally { if (revision===this.revision) this.busy.set(false); }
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
