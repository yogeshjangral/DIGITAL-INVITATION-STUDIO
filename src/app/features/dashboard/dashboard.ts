import { Component, inject, input, OnInit, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { restoreCard, SavedEvent, termsVersion } from '../../core/invitations';
import { Studio, request, message } from '../../core/studio';
import { RightsPanel } from './rights-panel';
import { InboxComponent } from '../../shared/experience/inbox';
import { CardComponent } from '../../shared/experience/card';
import { PrimaryButtonComponent, SecondaryButtonComponent } from '../../shared/ui/buttons';
import { downloadCard, saveFile } from '../../shared/experience/files';

@Component({
  selector:'app-dashboard',
  imports:[RouterLink,RightsPanel,InboxComponent,CardComponent,PrimaryButtonComponent,SecondaryButtonComponent],
  templateUrl:'./dashboard.html',
  styles:`
    .event { display:grid; grid-template-columns:10rem minmax(0,1fr); gap:2rem; margin-top:1.5rem; }
    .studio-actions { margin:1rem 0; }
    h2 { font-size:1.9rem; }
    .guest-link { display:block; text-decoration:underline; font-size:0.9rem; }
    @media(max-width:42rem){ .event { grid-template-columns:100%; } app-card-face { width:9rem; } }
  `,
})
export default class DashboardComponent implements OnInit {
  readonly admin = input(false);
  protected readonly studio = inject(Studio);
  private readonly router = inject(Router);
  protected readonly events = signal<(SavedEvent & {confirmed?:boolean})[]>([]);
  protected readonly subscriptions = signal<{email:string}[]>([]);
  protected readonly notice = signal('');
  protected readonly busy = signal(false);
  protected readonly download = downloadCard;
  protected readonly local = ['localhost','127.0.0.1'].includes(location.hostname);

  private async loadEvents() {
    const rows = await request<SavedEvent[]>('events');
    this.events.set(rows.map(row=>({...row,card:restoreCard(row.card)})));
  }

  async ngOnInit() { await this.load(); }
  protected async load() {
    await this.studio.ready;
    if (!this.studio.user()) return;
    try {
      if (this.admin() && this.studio.user()?.admin) this.subscriptions.set(await request('subscriptions'));
      else if (!this.admin()) await this.loadEvents();
    } catch (err) { this.notice.set(message(err)); }
  }

  protected link(item:SavedEvent) { return location.origin+'/i/'+item.id; }
  protected whatsapp(item:SavedEvent) { return 'https://wa.me/?text='+encodeURIComponent(item.card.names+' '+this.link(item)); }
  protected async copy(item:SavedEvent) {
    try { await navigator.clipboard.writeText(this.link(item)); this.notice.set('Guest link copied.'); }
    catch { this.notice.set('Select the displayed link and copy it manually.'); }
  }
  protected async moderate(link:string, reason:string, blocked:boolean) {
    const id = link.trim().split(/[?#]/)[0].split('/').filter(Boolean).pop();
    if (!id || !/^[a-f0-9-]{36}$/i.test(id) || !reason.trim()) {
      this.notice.set('Enter the guest link or invitation ID and a reason.');
      return;
    }
    this.busy.set(true);
    try {
      await request('moderation',{id,reason,blocked});
      this.notice.set(blocked?'Guest access and publication disabled.':'Restriction lifted. The invitation remains private.');
    } catch (err) { this.notice.set(message(err)); }
    finally { this.busy.set(false); }
  }
  protected async change(item:SavedEvent, remove=false, rightsConfirmed=false) {
    if (remove && !confirm('Delete this invitation and all its replies?')) return;
    this.busy.set(true);
    try {
      await request('events',{id:item.id,card:item.card,remove,published:!remove && !item.published,rightsConfirmed,terms:termsVersion});
      await this.loadEvents();
      this.notice.set(remove?'Invitation deleted.':item.published?'Guest link disabled.':'Guest link created.');
    } catch (err) { this.notice.set(message(err)); }
    finally { this.busy.set(false); }
  }
  protected count(item:SavedEvent) {
    return item.replies.reduce((sum,r)=>sum+r.attending+r.plusOne,0);
  }
  protected export(item:SavedEvent) {
    const escape = (value:string) => '"' + (/^[=+@\-\s]/.test(value)?"'":"") + value.replaceAll('"','""') + '"';
    const data = ['Name,Attending,Plus one,Message', ...item.replies.map(r=>
      [escape(r.name), r.attending?'Yes':'No',r.plusOne?'Yes':'No',escape(r.note)].join(','))];
    saveFile(new Blob([data.join('\r\n')],{type:'text/csv'}),'replies.csv');
  }
  protected async logout() {
    try { await this.studio.signOut(); await this.router.navigate(['/']); }
    catch (err) { this.notice.set(message(err)); }
  }
}
