import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { vi } from 'vitest';
import { routes } from './app.routes';
import { sample } from './core/invitations';
import { reference } from './features/dashboard/operations';
import { PricingComponent } from './features/dashboard/pricing';
import { TransactionsComponent } from './features/dashboard/transactions';
import { RefundsComponent } from './features/dashboard/refunds';
import { FinancialsComponent, financialCsv } from './features/dashboard/financials';

describe('Independent correction review',()=>{
  beforeEach(()=>TestBed.configureTestingModule({
    providers:[provideRouter(routes,withComponentInputBinding())]
  }));
  afterEach(()=>vi.restoreAllMocks());

  it('shows fictional settlements without fetching financial data or changing orders',async()=>{
    const fetchSpy=vi.spyOn(globalThis,'fetch').mockImplementation(async url=>{
      if (url==='/api/admin/rights') return Response.json(null);
      if (url==='/api/me') return Response.json({name:'Reviewer',admin:1});
      if (url==='/api/admin/operations') return Response.json({stats:{partners:2},recent:[],attention:[],history:[],queue:[]});
      return Response.json([]);
    });
    const h=await RouterTestingHarness.create('/admin');
    const root=h.routeNativeElement!;
    const button=(name:string)=>Array.from(root.querySelectorAll<HTMLButtonElement>('app-operations button'))
      .find(b=>b.textContent.trim().startsWith(name))!;
    await vi.waitFor(()=>{h.detectChanges();expect(button('Finance')).toBeTruthy();});
    await h.fixture.whenStable();
    fetchSpy.mockClear();
    const click=(name:string)=>{button(name).click();h.detectChanges();};
    const move=(key:string)=>{
      document.activeElement!.dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true,cancelable:true}));
      h.detectChanges();
    };
    button('Overview').focus();
    move('ArrowLeft');
    expect(document.activeElement).toBe(button('Audit'));
    move('ArrowRight');
    expect(document.activeElement).toBe(button('Overview'));
    move('End');
    expect(document.activeElement).toBe(button('Audit'));
    move('Home');
    expect(document.activeElement).toBe(button('Overview'));
    expect(button('Overview').getAttribute('aria-selected')).toBe('true');
    click('Finance');
    button('Settlements').focus();
    click('Settlements');
    expect(root.querySelector('[role=tabpanel]:not([hidden])')?.id).toBe('panel-Finance');
    expect(button('Settlements').getAttribute('aria-pressed')).toBe('true');
    expect(root.querySelectorAll('[role=tab][tabindex="0"]')).toHaveLength(1);
    const panel=root.querySelector('app-settlements')!;
    const totals=()=>Array.from(panel.querySelectorAll('.totals dd'),dd=>dd.textContent.trim());
    expect(panel.textContent).toContain('Simulation only');
    expect(totals()).toEqual(['₹3,882.00','₹1,928.20','₹976.40','₹977.40']);
    expect(panel.querySelector('details')!.textContent).toContain('₹40.00');
    click('missing');
    expect(panel.querySelectorAll('article')).toHaveLength(1);
    expect(panel.querySelector('article')!.textContent).toContain('Batch C');
    click('Day 4');
    expect(panel.querySelectorAll('article')).toHaveLength(4);
    expect(totals()).toEqual(['₹3,882.00','₹2,904.60','₹976.40','₹1.00']);
    click('received late');
    expect(panel.querySelector('details')!.textContent).toContain('missing on Day 3');
    click('amount mismatch');
    expect(panel.querySelector('article')!.textContent).toContain('Batch D');
    click('Day 3');
    expect(button('Day 3').getAttribute('aria-pressed')).toBe('true');
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('filters financials by purchase month and exports missing costs as blank fields',async()=>{
    const row={tier:'All' as const,orders:2,priced:2,covered:1,review:0,pending:0,returned:1,
      gross:'300',refunds:'200',net:'100',coveredNet:'0',cost:'45',profit:'-45'};
    const month={month:'2026-01',rows:[{...row,orders:1,priced:1,covered:0,returned:0,
      gross:'100',refunds:'0',cost:'0',profit:'0'}]};
    vi.spyOn(globalThis,'fetch').mockResolvedValue(Response.json([{month:'All',rows:[row]},month]));
    const fixture=TestBed.createComponent(FinancialsComponent);
    const root=fixture.nativeElement as HTMLElement;
    await vi.waitFor(()=>{
      fixture.detectChanges();
      expect(root.textContent).toContain('-₹0.45');
    });
    expect(root.textContent).toContain('Profit covers 1 of 2 priced orders');
    const select=root.querySelector('select')!;
    select.value=month.month;
    select.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    expect(root.textContent).toContain('Profit covers 0 of 1 priced orders');
    expect(root.textContent).not.toContain('-₹0.45');
    expect(financialCsv(month).split('\r\n')[1]).toBe('2026-01,All,1,1,0,0,0,1.00,0.00,1.00,0,,,');
    expect(financialCsv({month:'All',rows:[row]})).toContain('0.00,0.45,-0.45');
  });

  it('shows an independent refund decision only for an eligible reviewer',async()=>{
    const row={orderId:'original',tier:'Premium',amount:102,revision:2,created:1,
      issue:'Service issue',endorsement:'Checked',canReview:true};
    const writes:unknown[]=[];
    vi.spyOn(globalThis,'fetch').mockImplementation(async(url,init)=>{
      expect(url).toBe('/api/admin/refunds');
      if(init?.body) writes.push(JSON.parse(String(init.body)));
      return Response.json(writes.length?[]:[row,{...row,orderId:'own',canReview:false}]);
    });
    const fixture=TestBed.createComponent(RefundsComponent);
    const root=fixture.nativeElement as HTMLElement;
    await vi.waitFor(()=>{
      fixture.detectChanges();
      expect(root.querySelectorAll('article')).toHaveLength(2);
    });
    const buttons=Array.from(root.querySelectorAll('button')).filter(b=>b.textContent.includes('Review request'));
    expect(buttons).toHaveLength(1);
    buttons[0].click();
    fixture.detectChanges();
    await fixture.whenStable();
    const select=root.querySelector('select')!;
    select.value='refund';
    select.dispatchEvent(new Event('change'));
    const field=root.querySelector('input')!;
    field.value='Validated';
    field.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    const submit=root.querySelector<HTMLButtonElement>('fieldset button')!;
    expect(submit.disabled).toBe(true);
    root.querySelector<HTMLInputElement>('input[type=checkbox]')!.click();
    fixture.detectChanges();
    submit.click();
    await vi.waitFor(()=>{
      fixture.detectChanges();
      expect(root.textContent).toContain('No pending catalogue refunds');
    });
    expect(writes).toEqual([{orderId:'original',action:'refund',revision:2,reason:'Validated',confirmed:true}]);
  });

  it('filters simulated totals across pages without counting percentages or unpriced orders',async()=>{
    const rows=Array.from({length:21},(_,i)=>({reference:'item-'+i,created:i,kind:'success',tier:'Standard',amount:101,percent:null}));
    vi.spyOn(globalThis,'fetch').mockResolvedValue(Response.json([...rows,
      {...rows[0],reference:'pending',amount:null},
      {...rows[0],reference:'broken',amount:'review'},
      {...rows[0],kind:'refund',amount:101},
      {...rows[0],reference:'private',tier:'Exclusive',kind:'reimburse',amount:null,percent:-50}
    ]));
    const fixture=TestBed.createComponent(TransactionsComponent);
    const root=fixture.nativeElement as HTMLElement;
    await vi.waitFor(()=>{
      fixture.detectChanges();
      expect(root.textContent).toContain('₹21.21');
      expect(root.querySelector('.totals')?.textContent).toContain('₹20.20');
    });
    expect(root.querySelectorAll('li')).toHaveLength(20);
    Array.from(root.querySelectorAll('button')).find(b=>b.textContent.includes('Next'))!.click();
    fixture.detectChanges();
    expect(root.textContent).toContain('-50%');
    const search=root.querySelector('input')!;
    search.value='item-20';
    search.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(root.querySelectorAll('li')).toHaveLength(1);
    expect(root.querySelector('.totals')?.textContent).toContain('₹1.01');
    const inspect=vi.fn();
    fixture.componentInstance.inspect.subscribe(inspect);
    root.querySelector('button')!.click();
    expect(inspect).toHaveBeenCalledWith('item-20');
    search.value='SIM-CR-item-0.html';
    search.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(root.querySelectorAll('li')).toHaveLength(1);
    expect(root.querySelector('app-order-document')?.textContent).toContain('credit note');
    search.value='SIM-INV-item-0';
    search.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(root.querySelectorAll('li')).toHaveLength(1);
    expect(root.querySelector('app-order-document')?.textContent).toContain('invoice');
  });

  it('previews direct costs and sends exact paise for independent review',async()=>{
    const writes:unknown[]=[];
    vi.spyOn(globalThis,'fetch').mockImplementation(async(url,init)=>{
      expect(url).toBe('/api/admin/pricing');
      if(init?.body) writes.push(JSON.parse(String(init.body)));
      return Response.json({revision:writes.length,current:null,pending:writes.length?{plan:null}:null,canReview:false});
    });
    const fixture=TestBed.createComponent(PricingComponent);
    const root=fixture.nativeElement as HTMLElement;
    await vi.waitFor(()=>{
      fixture.detectChanges();
      expect(root.querySelectorAll('input')).toHaveLength(9);
    });
    await fixture.whenStable();
    const fields=root.querySelectorAll('input');
    const type=(i:number,value:string)=>{
      fields[i].value=value;
      fields[i].dispatchEvent(new Event('input'));
      fixture.detectChanges();
    };
    ['1.001','1.10','2','1','0.33','0','10','5','Example'].forEach((v,i)=>type(i,v));
    const submit=root.querySelector('button[appPrimaryButton]') as HTMLButtonElement;
    expect(submit.disabled).toBe(true);
    type(0,'1.01');
    expect(root.textContent).toContain('Loss ₹0.09');
    expect(root.textContent).toContain('Profit ₹0.33');
    submit.click();
    await vi.waitFor(()=>{
      fixture.detectChanges();
      expect(root.textContent).toContain('Waiting for the other administrator');
    });
    expect(writes).toEqual([{revision:0,action:'propose',reason:'Example',
      rates:{Standard:101,Premium:200,monthly:33,lifetime:1000},
      costs:{Standard:110,Premium:100,monthly:0,lifetime:500}}]);
  });

  it('keeps personal guest keys out of lookup',()=>{
    expect(reference('https://example.test/i/event-1/private?key=secret')).toBe('event-1');
    expect(reference('https://example.test/other/private')).toBe('');
    expect(reference(' order-1 ')).toBe('order-1');
  });

  it('requires permission and a reason before requesting review without publishing',async()=>{
    const writes:unknown[]=[];
    vi.spyOn(globalThis,'fetch').mockImplementation(async(url,init)=>{
      if(url!=='/api/publication') return Response.json(null);
      const body=JSON.parse(String(init?.body));
      if(body.action==='review') return Response.json({updated:9,draft:sample(),history:[],
        review:{fields:['date'],status:writes.length?'requested':'required'}});
      writes.push(body);
      return Response.json({status:'requested'});
    });
    const h=await RouterTestingHarness.create('/publish/example');
    const root=h.routeNativeElement!;
    await vi.waitFor(()=>{h.detectChanges();expect(root.textContent).toContain('Request review');});
    const submit=root.querySelector<HTMLButtonElement>('button[appPrimaryButton]')!;
    const reason=root.querySelector<HTMLInputElement>('input[maxlength]')!;
    reason.value='Date changed';
    reason.dispatchEvent(new Event('input'));
    h.detectChanges();
    expect(submit.disabled).toBe(true);
    root.querySelector<HTMLInputElement>('input[type=checkbox]')!.click();
    h.detectChanges();
    submit.click();
    await vi.waitFor(()=>{h.detectChanges();expect(root.textContent).toContain('Withdraw request');});
    expect(writes).toEqual([expect.objectContaining({action:'requestCorrection',updated:9,
      permission:true,reason:'Date changed',rightsConfirmed:false})]);
  });

  it('refreshes the queue after endorsement and prevents a second vote by the proposer',async()=>{
    const votes:unknown[]=[];
    vi.spyOn(window,'confirm').mockReturnValue(true);
    vi.spyOn(globalThis,'fetch').mockImplementation(async(url,init)=>{
      if(url==='/api/admin/rights') return Response.json(null);
      if(url==='/api/me') return Response.json({name:'Reviewer',admin:1});
      if(url==='/api/admin/operations') return Response.json({stats:{partners:2},recent:[],attention:[],history:[],
        queue:[{id:'case',kind:'correction',status:votes.length?'pending':'requested',event:'example',
          changes:[{field:'date',before:'Monday',after:'Friday'}],canReview:!votes.length}]});
      if(url==='/api/admin/decision'){
        votes.push(JSON.parse(String(init?.body)));
        return Response.json({status:'pending'});
      }
      return Response.json([]);
    });
    const h=await RouterTestingHarness.create('/admin');
    const root=h.routeNativeElement!;
    const button=(name:string)=>Array.from(root.querySelectorAll('app-operations button'))
      .find(b=>b.textContent.includes(name)) as HTMLButtonElement;
    await vi.waitFor(()=>{h.detectChanges();expect(button('Approvals')).toBeTruthy();});
    button('Approvals').click();
    h.detectChanges();
    expect(button('Endorse').disabled).toBe(true);
    const input=root.querySelector<HTMLInputElement>('app-operations input')!;
    input.value='Verified';
    input.dispatchEvent(new Event('input'));
    h.detectChanges();
    button('Endorse').click();
    await vi.waitFor(()=>{h.detectChanges();expect(root.textContent).toContain('Waiting for an independent administrator');});
    expect(votes).toEqual([{id:'case',decision:'endorse',reason:'Verified'}]);
    expect(button('Approve')).toBeUndefined();
  });
});
