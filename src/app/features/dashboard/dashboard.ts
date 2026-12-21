import { ReferralsComponent } from './referrals';
import { NotificationsComponent } from './notifications';
import { OperationsComponent } from './operations';
import { FormsModule } from '@angular/forms';
import { OrderPanelComponent } from './order-panel';
import { orderActions, type Order } from '../../core/checkout';
import { VenueComponent } from '../../shared/experience/websites/cover';
import { Component, computed, DestroyRef, inject, input, OnInit, signal, viewChild } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { Invitation, library, restoreCard, sample, SavedEvent, termsVersion } from '../../core/invitations';
import { Studio, request, message } from '../../core/studio';
import { RightsPanel } from './rights-panel';
import { InboxComponent } from '../../shared/experience/inbox';
import { CardComponent } from '../../shared/experience/card';
import { PrimaryButtonComponent, SecondaryButtonComponent } from '../../shared/ui/buttons';
import { downloadCard, saveFile } from '../../shared/experience/files';

export function draftReview(card:Invitation) {
  const defaults=sample(card.template,card.templateVersion);
  const fields=['names','date','time','venue','message'] as const;
  const unchanged=fields.filter(key=>card[key]?.trim()===defaults[key].trim());
  const media=[card.photo,...(card.site?.gallery??[]),card.site?.audio];
  const bytes=media.reduce<number>((sum,src)=>{
    if (!src?.startsWith('data:')) return sum;
    const encoded=src.slice(src.indexOf(',')+1);
    return sum+Math.floor(encoded.replace(/=+$/,'').length*3/4);
  },0);
  return {unchanged,bytes};
}

export function countdown(date:string,now:Date) {
  const today=Date.UTC(now.getFullYear(),now.getMonth(),now.getDate());
  const days=(Date.parse(date+'T00:00:00Z')-today)/86400000;
  if (!Number.isFinite(days) || days<0) return '';
  return days===0?'Today':days===1?'Tomorrow':days+' days to go';
}

@Component({
  selector:'app-dashboard',
  imports:[ReferralsComponent,NotificationsComponent,OperationsComponent,OrderPanelComponent,FormsModule,VenueComponent,DatePipe,RouterLink,RightsPanel,InboxComponent,CardComponent,PrimaryButtonComponent,SecondaryButtonComponent],
  templateUrl:'./dashboard.html',
  styleUrl:'./dashboard.css',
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
  protected readonly labels=orderActions;
  protected readonly orders = signal<Order[]>([]);
  private readonly notifications=viewChild(NotificationsComponent);
  private readonly inbox=viewChild(InboxComponent);
  protected readonly search=signal('');
  protected readonly filter=signal('All');
  protected readonly loading=signal(true);
  protected readonly orderMap=computed(()=>new Map(this.orders().map(order=>[order.eventId,order])));
  protected readonly names=new Map<string,string>(library.map(design=>[design.id,design.name]));
  protected readonly visible=computed(()=>{
    const query=this.search().trim().toLowerCase();
    const filter=this.filter();
    return this.events().filter(item=>{
      const order=this.orderMap().get(item.id);
      const fields=[item.card.names,item.card.date,this.names.get(item.card.template),order?.selection.tier,order?.orderId];
      if (query && !fields.join(' ').toLowerCase().includes(query)) return false;
      switch (filter) {
        case 'Live': return this.isLive(item);
        case 'Private': return !this.isLive(item);
        case 'Scheduled': return !!item.schedule && !item.schedule.failed;
        case 'Needs attention': return !!(item.blocked||item.unavailable||item.schedule?.failed||item.hasDraft||this.accessIssue(item));
        case 'With orders': return !!order;
        default: return true;
      }
    });
  });
  protected accessIssue(item:SavedEvent) {
    const order=this.orderMap().get(item.id);
    if (item.requiresOrder && !order?.integrated) return 'Order required';
    switch (order?.hosting.state) {
      case 'revoked': return 'Hosting revoked';
      case 'preparationExpired': return 'Preparation expired';
      case 'expired': return 'Hosting expired';
      case 'waiting': return item.published?'Hosting pending':'';
      default: return '';
    }
  }
  protected isLive(item:SavedEvent) {
    return !!item.published && !item.blocked && !item.unavailable && !this.accessIssue(item);
  }
  protected canEdit(order?:Order) {
    return !order?.hosting.editingClosed && !['revoked','preparationExpired'].includes(order?.hosting.state??'');
  }
  protected readonly live=computed(()=>this.events().filter(row=>this.isLive(row)).length);
  protected readonly planned=computed(()=>this.events().filter(row=>row.schedule&&!row.schedule.failed).length);
  protected readonly now=signal(new Date());
  protected readonly countdown=countdown;
  private readonly destroy=inject(DestroyRef);
  protected readonly upcoming=computed(()=>this.events().filter(item=>!item.unavailable &&
    +new Date(item.card.date+'T'+item.card.time)>=this.now().getTime()).sort((a,b)=>
      (a.card.date+a.card.time).localeCompare(b.card.date+b.card.time))[0]);
  protected declined(item:SavedEvent) {
    return item.replies.filter(row=>!row.attending).length;
  }
  protected next(item:SavedEvent) {
    if (item.blocked) return 'Contact the studio about this restriction.';
    const order=this.orderMap().get(item.id);
    const hosting=order?.hosting;
    if (item.requiresOrder && !order) return 'Save your draft privately until an order is confirmed.';
    if (order?.integrated && this.accessIssue(item)) return 'Contact the studio with your order reference.';
    if (order?.integrated && hosting?.expiring) return 'Contact the studio to review renewal.';
    if (hosting?.state==='expired') return 'Simulated hosting expired. Open Hosting and support to review renewal.';
    if (hosting?.expiring) return 'Simulated hosting expires soon. Review your options under Hosting and support.';
    if (item.schedule?.failed) return 'Review the paused publication.';
    if (item.schedule) return 'Check the scheduled copy before it goes live.';
    if (item.hasDraft) return 'Compare your changes with the live invitation.';
    if (item.published) return 'Check replies and manage guest access.';
    return 'Check the event details and preview before publishing.';
  }
  protected async refreshOrders() {
    try {
      this.orders.set(await request<Order[]>('orders'));
      await this.inbox()?.refresh();
    } catch (err) { this.orders.set([]); this.notice.set(message(err)); }
  }
  protected async showTicket(id:string) {
    const inbox=this.inbox();
    await inbox?.refresh();
    inbox?.show(id);
  }
  protected hasInvitation(id:string) {
    return this.events().some(row=>row.id===id);
  }
  protected readonly events = signal<(SavedEvent & {confirmed?:boolean})[]>([]);
  protected readonly reviews=computed(()=>new Map(this.events().filter(row=>!row.unavailable)
    .map(row=>[row.id,draftReview(row.card)])));
  protected readonly suggestions=computed(()=>{
    const saved=new Set(this.events().filter(row=>!row.unavailable).map(row=>row.card.template));
    const occasions=new Set(library.filter(design=>saved.has(design.id)).map(design=>design.category));
    return library.filter(design=>occasions.has(design.category) && !saved.has(design.id)).slice(0,3);
  });
  protected readonly subscriptions = signal<{email:string}[]>([]);
  protected readonly notice = signal('');
  protected readonly busy = signal(false);
  protected readonly sessions = signal<{current:boolean,expires:number}[]>([]);
  protected readonly sessionStatus = signal('');
  protected readonly sessionBusy = signal(false);

  protected async showSessions(revoke = false) {
    if (this.sessionBusy()) return;
    this.sessionBusy.set(true);
    this.sessionStatus.set('');
    try {
      this.sessions.set(await request<{current:boolean,expires:number}[]>('sessions',revoke ? {} : undefined));
      if (revoke) this.sessionStatus.set('Signed out all other sessions.');
    } catch (err) { this.sessionStatus.set(message(err)); }
    finally { this.sessionBusy.set(false); }
  }
  protected readonly download = downloadCard;
  protected readonly local = ['localhost','127.0.0.1'].includes(location.hostname);

  private async loadEvents() {
    const rows = await request<SavedEvent[]>('events');
    this.events.set(rows.map(row=>{
      try { return {...row,card:restoreCard(row.card)}; }
      catch { return {...row,unavailable:true}; }
    }));
  }

  async ngOnInit() {
    const timer=setInterval(()=>this.now.set(new Date()),60000);
    this.destroy.onDestroy(()=>clearInterval(timer));
    await this.load(false);
  }

  protected async toggleViews(item:SavedEvent) {
    if (this.busy()) return;
    this.busy.set(true);
    try {
      const views=await request<NonNullable<SavedEvent['views']>>('analytics',{id:item.id,enabled:!item.views?.enabled});
      this.events.update(items=>items.map(row=>row.id===item.id?{...row,views}:row));
      this.notice.set(views.enabled?'Guest page counting enabled.':'Counting paused. The previous total is saved.');
    } catch (err) { this.notice.set(message(err)); }
    finally { this.busy.set(false); }
  }
  protected async load(refreshInbox=true) {
    if (refreshInbox) void this.notifications()?.refresh();
    await this.studio.ready;
    if (!this.studio.user()) return;
    this.notice.set('');
    try {
      if (this.admin() && this.studio.user()?.admin) this.subscriptions.set(await request('subscriptions'));
      else if (!this.admin()) {
        await this.loadEvents();
        if (refreshInbox) await this.refreshOrders();
        else this.orders.set(await request<Order[]>('orders'));
      }
    } catch (err) { this.notice.set(message(err)); }
    finally { this.loading.set(false); }
  }

  protected link(item:SavedEvent) { return location.origin+'/i/'+item.id; }
  protected whatsapp(item:SavedEvent) { return 'https://wa.me/?text='+encodeURIComponent(item.card.names+' '+this.link(item)); }
  protected async copy(item:SavedEvent) {
    try { await navigator.clipboard.writeText(this.link(item)); this.notice.set('Guest link copied.'); }
    catch { this.notice.set('Select the displayed link and copy it manually.'); }
  }
  protected async change(item:SavedEvent, remove=false, rightsConfirmed=false) {
    if (remove && !confirm('Delete this invitation and all its replies?')) return;
    this.busy.set(true);
    try {
      await request('events',{id:item.id,updated:item.updated,card:item.card,remove,published:!remove && !item.published,rightsConfirmed,terms:termsVersion});
      await this.loadEvents();
      if (item.requiresOrder) this.orders.set(await request<Order[]>('orders'));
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
