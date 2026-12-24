import { ChangeDetectionStrategy, Component, computed, inject, Injectable, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { HostedComponent } from '../../../shared/experience/websites/hosted';
import { sample } from '../../../core/invitations';

const samples = {
  wedding: {
    en: ['Asha and Dev', 'Together with their families', '12 December · Garden Hall'],
    hi: ['आशा और देव', 'परिवार सहित सादर आमंत्रण', '१२ दिसंबर · गार्डन हॉल'],
  },
  birthday: {
    en: ['Mira', 'A birthday celebration for', '8 June · Lake Pavilion'],
    hi: ['मीरा', 'जन्मदिन का उत्सव', '८ जून · लेक पैविलियन'],
  },
} as const;

// Keep the selection on return from the catalogue, but discard personal text on navigation.
@Injectable({ providedIn: 'root' })
class SampleSelection {
  readonly occasion = signal<keyof typeof samples>('wedding');
  readonly language = signal<'en' | 'hi'>('en');
}

@Component({
  selector: 'app-sample',
  imports: [RouterLink, HostedComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section aria-labelledby="sample-heading">
      <div>
        <h2 id="sample-heading">Make it yours</h2>
        <div class="options" role="group" aria-label="Sample occasion">
          <button [attr.aria-pressed]="occasion() === 'wedding'" (click)="occasion.set('wedding')">Wedding</button>
          <button [attr.aria-pressed]="occasion() === 'birthday'" (click)="occasion.set('birthday')">Birthday</button>
        </div>
        <div class="options" role="group" aria-label="Sample name and heading language">
          <button [attr.aria-pressed]="language() === 'en'" (click)="language.set('en')">English</button>
          <button lang="hi" [attr.aria-pressed]="language() === 'hi'" (click)="language.set('hi')">हिन्दी</button>
        </div>
        <label for="names">{{ occasion() === 'wedding' ? 'Couple’s names' : 'Birthday name' }}</label>
        <input id="names" maxlength="120" autocomplete="off" #names [value]="custom()"
          [placeholder]="copy()[0]" (input)="edit(names.value)" aria-describedby="privacy">
        <strong class="instant" aria-live="polite" dir="auto" [lang]="language()">{{custom().trim() || copy()[0]}}</strong>
        <label for="trial-date">{{language()==='hi'?'आयोजन की तारीख':'Event date'}}</label>
        <input type="date" id="trial-date" [value]="card().date" (input)="setDate($any($event.target).value)">
        <p id="privacy">Your details stay on this page until you choose to continue. No account needed to try.</p>
        <button type="button" class="continue" (click)="continue()">{{language()==='hi'?'आगे बढ़ें':'Continue customizing'}} →</button>
        <div class="options">
          <a routerLink="/templates" [queryParams]="{ category: occasion() }">Browse {{ occasion() }} designs →</a>
          <button class="reset" (click)="edit('')">Reset name</button>
        </div>
      </div>
      <div class="sample" [attr.data-event]="occasion()">
        @for(id of [design()]; track id) {
          <app-hosted [card]="card()" [demoHeading]="copy()[1]" context="demo" />
        }
      </div>
    </section>
  `,
  styles: `
    :host { background:var(--sand) }
    section { margin:auto; max-width:1580px; display:grid; grid-template-columns:1fr 1fr; gap:6vw;
      align-items:center; padding:clamp(40px,5vw,84px) var(--gutter) }
    section > div { min-width:0 }
    h2 { font:clamp(2rem,3.5vw,4rem)/1.12 serif; letter-spacing:-.025em; margin-bottom:24px }
    .options { display:flex; align-items:center; flex-wrap:wrap; gap:10px; margin-top:12px }
    button,a { min-height:46px; padding:10px 16px; border-radius:4px; border:1px solid #876c63 }
    [aria-pressed=true] { background:var(--wine); color:var(--light); border-color:var(--wine) }
    label { display:block; margin:20px 0 6px; font-weight:bold }
    input { display:block; width:100%; min-height:48px; border:1px solid #876c63; background:var(--paper); padding:10px }
    #privacy { font-size:.875rem; margin-top:8px; color:var(--ink) }
    a,.reset { border:none; padding-inline:0; color:var(--wine); text-decoration:underline; text-underline-offset:4px }
    a { font-weight:bold; margin-right:14px }
    .continue {background:var(--wine);color:var(--paper);margin-top:14px}
    .instant{display:block;font:italic 1.6rem serif;color:var(--wine);margin-top:8px;overflow-wrap:anywhere}
    .sample{width:min(100%,420px);max-height:590px;overflow:auto;justify-self:center;box-shadow:0 16px 38px #48142024;border-radius:18px}
    .sample:has(.seal){max-height:none}
    @media(max-width:800px) { section { grid-template-columns:100%; gap:32px } }
  `,
})
export class SampleComponent {
  private readonly selection = inject(SampleSelection);
  protected readonly occasion = this.selection.occasion;
  protected readonly language = this.selection.language;
  protected readonly copy = computed(() => samples[this.occasion()][this.language()]);
  private readonly names = signal<Record<string, string>>({});
  private readonly key = computed(() => this.occasion() + '-' + this.language());
  protected readonly custom = computed(() => this.names()[this.key()] ?? '');

  private readonly router=inject(Router);
  private readonly dates=signal<Record<string,string>>({});
  protected readonly design=computed(()=>this.occasion()==='wedding'?'marigold-veranda':'moonlit-regatta');
  protected readonly card=computed(()=>{
    const item=sample(this.design());
    item.names=this.custom().trim() || this.copy()[0];
    item.date=this.dates()[this.occasion()] || item.date;
    return item;
  });
  protected setDate(date:string){ this.dates.update(current=>({...current,[this.occasion()]:date})); }
  protected continue(){
    const {template,names,date}=this.card();
    void this.router.navigate(['/editor',template],{info:{trial:{template,names,date}}});
  }
  protected edit(value: string) {
    this.names.update(names => ({ ...names, [this.key()]: value }));
  }
}
