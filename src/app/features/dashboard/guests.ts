import { Component, computed, input, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { message, request } from '../../core/studio';
import { saveFile } from '../../shared/experience/files';
import { PrimaryButtonComponent, SecondaryButtonComponent } from '../../shared/ui/buttons';
import { guestNames } from './guest-import';

interface Person { id:string; name:string; token?:string }
interface ResponseRow extends Person { attending:number; plusOne:number; note:string; image:string|null; approved:number|null }
interface Directory {
  names:string; date:string; premium:boolean; published:boolean; rsvp:boolean; plusOne:boolean;
  rules:{deadline:number|null; restricted:number; photos:number; updated:number};
  people:Person[];
  replies:ResponseRow[];
}

export function directoryRows(data:Pick<Directory,'people'|'replies'>) {
  const people=new Map(data.people.map(p=>[p.id,p]));
  const replies=new Map(data.replies.map(r=>[r.id,r]));
  for (const r of data.replies) if (!people.has(r.id)) people.set(r.id,{id:r.id,name:r.name});
  return Array.from(people.values(),person=>{
    const reply=replies.get(person.id);
    const status=!reply?'Pending':reply.attending?'Attending':'Declined';
    return {...person,reply,status};
  });
}

@Component({
  selector:'app-guests',
  imports:[DatePipe,FormsModule,RouterLink,PrimaryButtonComponent,SecondaryButtonComponent],
  templateUrl:'./guests.html',
  styleUrl:'./guests.css'
})
export default class GuestsComponent {
  readonly id=input.required<string>();
  protected readonly data=signal<Directory|null>(null);
  protected readonly busy=signal(false);
  protected readonly status=signal('');
  protected readonly error=signal('');
  protected readonly search=signal('');
  protected readonly filter=signal('All');
  protected readonly imports=signal<string[]>([]);
  protected readonly zone=Intl.DateTimeFormat().resolvedOptions().timeZone;
  protected readonly rows=computed(()=>directoryRows(this.data()??{people:[],replies:[]}));
  protected readonly visible=computed(()=>this.rows().filter(row=>
    row.name.toLowerCase().includes(this.search().trim().toLowerCase()) &&
    (this.filter()==='All'||row.status===this.filter()||
      (this.filter()==='Review photos'&&row.reply?.image&&!row.reply.approved))));
  protected readonly counts=computed(()=>{
    const rows=this.rows();
    const yes=rows.filter(row=>row.status==='Attending');
    const extra=yes.reduce((sum,row)=>sum+(row.reply?.plusOne??0),0);
    return {yes:yes.length,extra,total:yes.length+extra,
      no:rows.filter(row=>row.status==='Declined').length,
      pending:rows.filter(row=>!row.reply).length,
      photos:rows.filter(row=>row.reply?.image&&!row.reply.approved).length};
  });
  protected deadline='';
  protected restricted=false;
  protected photos=false;
  protected permission=false;
  protected name='';
  private revision=0;

  ngOnChanges() {
    this.data.set(null);
    this.imports.set([]);
    this.permission=false;
    this.name='';
    this.filter.set('All');
    this.search.set('');
    void this.load();
  }

  protected async load(notice='') {
    const revision=++this.revision;
    this.busy.set(true);
    this.error.set('');
    this.status.set(notice);
    try {
      const data=await request<Directory>('guests',{id:this.id(),action:'list'});
      if (revision!==this.revision) return;
      const by=data.rules.deadline;
      this.deadline=by?new Date(by-new Date(by).getTimezoneOffset()*60000).toISOString().slice(0,16):'';
      this.restricted=!!data.rules.restricted;
      this.photos=!!data.rules.photos;
      this.data.set(data);
    } catch(err) {
      if (revision===this.revision) this.error.set(message(err));
    } finally { if (revision===this.revision) this.busy.set(false); }
  }

  protected async change(action:string,params:object={},prompt='') {
    const data=this.data(),revision=this.revision;
    if (!data||this.busy()||(prompt && !window.confirm(prompt))) return;
    this.busy.set(true);
    this.error.set('');
    this.status.set('');
    try {
      await request('guests',{action,id:this.id(),updated:data.rules.updated,...params});
      if (revision!==this.revision) return;
      if (action==='add'||action==='import') {
        this.permission=false;
        this.name='';
        this.imports.set([]);
      }
      await this.load('Guest records updated.');
    } catch (err) {
      if (revision===this.revision) this.error.set(message(err));
    } finally { if (revision===this.revision) this.busy.set(false); }
  }

  protected closed(deadline:number) { return deadline<=Date.now(); }

  protected saveSettings() {
    const deadline=this.deadline?+new Date(this.deadline):null;
    if (deadline!==null && (!Number.isFinite(deadline) ||
        new Date(deadline-new Date(deadline).getTimezoneOffset()*60000).toISOString().slice(0,16)!==this.deadline)) {
      this.error.set('Choose a valid time in your time zone.');
      return;
    }
    void this.change('settings',{deadline,restricted:this.restricted,photos:this.photos});
  }

  protected async read(input:HTMLInputElement) {
    const file=input.files?.[0], revision=this.revision;
    input.value='';
    if (!file) return;
    this.busy.set(true);
    this.error.set('');
    this.imports.set([]);
    try {
      const names=await guestNames(file);
      if (revision===this.revision) this.imports.set(names);
    } catch (err) {
      if (revision===this.revision) this.error.set(err instanceof RangeError?'Check the spreadsheet format.':message(err));
    } finally { if (revision===this.revision) this.busy.set(false); }
  }

  protected async copy(token:string) {
    const url=location.origin+'/i/'+this.id()+'/'+token;
    try {
      await navigator.clipboard.writeText(url);
      this.status.set('Personal link copied. Share only with this guest.');
    } catch { window.prompt('Copy this private guest link',url); }
  }

  protected download() {
    const cell=(value:string)=>'"'+(/^[=+@\-\s]/.test(value)?"'":'')+value.replaceAll('"','""')+'"';
    const rows=this.visible().map(row=>[cell(row.name),row.status,row.reply?.plusOne??0,cell(row.reply?.note??'')].join(','));
    saveFile(new Blob(['\uFEFFName,Response,Plus one,Message\r\n'+rows.join('\r\n')],{type:'text/csv'}),'attendance.csv');
  }
}
