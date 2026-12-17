import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { vi } from 'vitest';
import { sample } from './core/invitations';
import { csvNames } from './features/dashboard/guest-import';
import { directoryRows } from './features/dashboard/guests';
import { routes } from './app.routes';

describe('Guests',()=>{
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
