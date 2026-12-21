import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { vi } from 'vitest';
import { sample } from './core/invitations';
import { csvNames } from './features/dashboard/guest-import';
import { directoryRows } from './features/dashboard/guests';
import { routes } from './app.routes';

describe('Guests',()=>{
  it('drops undo when another RSVP changes the directory after a correction',async()=>{
    let updated=1;
    const actions:string[]=[];
    const api=vi.spyOn(globalThis,'fetch').mockImplementation(async (url,init)=>{
      if (url!=='/api/guests') return Response.json({name:'Host'});
      const data=JSON.parse(String(init?.body));
      if (data.action==='list') return Response.json({
        names:'Celebration',date:'2027-05-12',rules:{updated},people:[{id:'a',name:'Mira',token:'personal'}],
        replies:updated===1?[]:[{id:'a',name:'Mira',attending:1,plusOne:0,note:''}]
      });
      actions.push(data.action);
      return Response.json({updated:++updated});
    });
    try {
      TestBed.configureTestingModule({providers:[provideRouter(routes,withComponentInputBinding())]});
      const h=await RouterTestingHarness.create('/guests/example');
      const root=h.routeNativeElement!;
      const button=(label:string)=>Array.from(root.querySelectorAll('button')).find(b=>b.textContent.trim()===label);
      await vi.waitFor(()=>{h.detectChanges();expect(button('Attending')).toBeTruthy();});
      button('Attending')!.click();
      await vi.waitFor(()=>{h.detectChanges();expect(button('Undo correction')?.disabled).toBe(false);});
      updated++;
      button('Refresh')!.click();
      await vi.waitFor(()=>{h.detectChanges();expect(button('Undo correction')).toBeUndefined();});
      expect(actions).toEqual(['correct']);
    } finally { api.mockRestore(); }
  });

  it('reads quoted names without importing other columns',()=>{
    expect(csvNames('Name,Notes\r\n"Guest, A","one\ntwo"\r\n"Guest ""B""",private\r\n'))
      .toEqual(['Guest, A','Guest "B"']);
    expect(()=>csvNames('Email,Name\na,b')).toThrow();
    expect(()=>csvNames('Name\nAlex\n alex ')).toThrow();
    expect(()=>csvNames('Name\n"Unclosed')).toThrow();
    expect(()=>csvNames('Name\n'+Array.from({length:501},(_,i)=>'G'+i).join('\n'))).toThrow();
  });

  it('matches personal replies by id and keeps same-name shared replies separate',()=>{
    const response={name:'A',attending:1,plusOne:1,note:'',image:null,approved:null};
    const rows=directoryRows({people:[{id:'one',name:'A'},{id:'two',name:'B'}],
      replies:[{...response,id:'one'},{...response,id:'anonymous',attending:0,plusOne:0}]});
    expect(rows.map(row=>row.status)).toEqual(['Attending','Pending','Declined']);
    expect(rows[0].reply?.plusOne).toBe(1);
  });

  it('shows the guest invitation but hides the form after the deadline',async()=>{
    TestBed.configureTestingModule({providers:[provideRouter(routes,withComponentInputBinding())]});
    vi.stubGlobal("matchMedia",()=>({matches:true}));
    const api=vi.spyOn(globalThis,'fetch').mockImplementation(async url=>Response.json(
      url==='/api/guest/example/personal'?{...sample(),guestInfo:{closed:true,deadline:1000,photos:false,gallery:[]}}:null));
    try {
      const h=await RouterTestingHarness.create('/i/example/personal');
      const root=h.routeNativeElement!;
      await vi.waitFor(()=>{h.detectChanges();expect(root.textContent).toContain('RSVP is closed');});
      expect(document.querySelector('meta[name=robots]')?.getAttribute('content')).toContain('noindex');
      expect(root.querySelector('form')).toBeNull();
    } finally { api.mockRestore(); vi.unstubAllGlobals(); }
  });
});
