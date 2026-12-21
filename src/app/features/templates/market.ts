import { computed, effect, inject, Injectable, signal } from '@angular/core';
import { library, isVideoTemplate } from '../../core/invitations';
import { tierFor } from '../../core/template-engine';
import { Studio, request, message } from '../../core/studio';

const traits: Record<typeof library[number]['id'], [string,string]> = {
  'marigold-veranda':['Garden','Gold'], 'moonlit-regatta':['Lakeside','Blue'],
  'amber-stepwell':['Architectural','Amber'],
  'kite-picnic':['Playful','Coral'],
  'citrus-arcade':['Botanical','Orange'],
  'jazz-atrium':['Art Deco','Gold'],
  'orbit-of-roses':['Floral','Rose'],
  'cloud-cradle':['Dreamscape','Blue'],
  'evening-lamps':['Lotus','Amber'],
  'summit-lines':['Geometric','Blue'],
  'harvest-table':['Botanical','Sage'],
  'royal-wedding':['Palace','Gold'], 'modern-minimal':['Minimal','Ivory'],
  'luxury-floral':['Floral','Blush'], 'petals-on-pichola':['Floral','Blush'],
  'lemon-tide':['Coastal','Ivory'], 'eight-stars-at-dusk':['Geometric','Teal'],
  'midnight-vows':['Celestial','Gold'], birthday:['Playful','Coral'],
  anniversary:['Minimal','Gold'], 'baby-shower':['Playful','Blush'],
  other:['Playful','Gold'], greeting:['Floral','Blush']
};

export const catalogue = library.map(item=>{
  const tier=tierFor(item.id);
  const format=tier?'website':isVideoTemplate(item.id)?'video':'card';
  const [style,color]=traits[item.id];
  const features=tier ? ['Gallery','Seal',...(tier==='Premium'?['3D','Hindi','Teaser','Host music']:[])] : [];
  const keywords=[item.name,item.category,item.alt,style,color,tier,format+'s',...features,
    item.category==='Greeting Card'?'sending wishes':'',
    item.id==='eight-stars-at-dusk'?'nikah niqah walima':''].join(' ').toLowerCase();
  return {...item,tier,format,style,color,features,keywords};
});
export type Design = typeof catalogue[number];

// Accept a single insertion, omission, substitution or transposition in longer words.
function near(a:string,b:string) {
  if(a.length<4 || Math.abs(a.length-b.length)>1) return false;
  let i=0;
  while(i<a.length && a[i]===b[i]) i++;
  if(a.length!==b.length) return a.slice(i+Number(a.length>b.length))===b.slice(i+Number(b.length>a.length));
  return a.slice(i+1)===b.slice(i+1) ||
    (a[i]===b[i+1] && a[i+1]===b[i] && a.slice(i+2)===b.slice(i+2));
}
export function matches(item:Design,query:string){
  return query.trim().toLowerCase().split(/\s+/).every(word=>
    item.keywords.includes(word) || item.keywords.split(/\s+/).some(key=>near(word,key)));
}

const guestKey='studio.guest.favorites';
function guestIds():string[]{
  try {
    const ids:unknown=JSON.parse(sessionStorage.getItem(guestKey) || '[]');
    if(Array.isArray(ids)) return catalogue.filter(d=>ids.includes(d.id)).map(d=>d.id);
  } catch { /* Private browsing can disable storage. */ }
  return [];
}

@Injectable({providedIn:'root'})
export class Market {
  readonly studio=inject(Studio);
  readonly term=signal('');
  readonly recent=signal<Design[]>([]);
  readonly comparison=signal<Design[]>([]);
  readonly notice=signal('');
  readonly busy=signal(false);
  private readonly guest=signal(guestIds());
  private readonly account=signal<string[]>([]);
  readonly favorites=computed(()=>this.studio.user()?this.account():this.guest());
  returnParams: Record<string,string>={};

  constructor(){
    effect(()=>{
      const user=this.studio.user();
      this.account.set([]);
      this.notice.set('');
      this.busy.set(!!user);
      if(user) void this.sync();
    });
  }

  private async sync(change?:{id:string,saved:boolean}){
    const user=this.studio.user();
    this.busy.set(true);
    try {
      const ids=await request<string[]>('favorites',change);
      if(user===this.studio.user()){
        this.account.set(ids);
        if(change) this.notice.set(change.saved?'Saved to your favorites.':'Removed from favorites.');
      }
    } catch(error) {
      if(user===this.studio.user()) this.notice.set(message(error));
    } finally {
      if(user===this.studio.user()) this.busy.set(false);
    }
  }

  favorite(id:string){
    if(this.busy()) return;
    const saved=!this.favorites().includes(id);
    if(this.studio.user()) return void this.sync({id,saved});
    this.guest.update(ids=>saved?[...ids,id]:ids.filter(x=>x!==id));
    this.notice.set(saved?'Saved in this tab.':'Removed from favorites.');
    try { sessionStorage.setItem(guestKey,JSON.stringify(this.guest())); }
    catch { this.notice.set('Storage unavailable. Changes last until refresh.'); }
  }

  compare(item:Design){
    const list=this.comparison();
    if(list.includes(item)) this.comparison.set(list.filter(d=>d!==item));
    else if(list.length<3) this.comparison.set([...list,item]);
    this.notice.set(this.comparison().length+' of 3 selected for comparison.');
  }
  visit(id:string){
    const item=catalogue.find(d=>d.id===id);
    if(item) this.recent.update(list=>[item,...list.filter(d=>d!==item)].slice(0,6));
  }
}
