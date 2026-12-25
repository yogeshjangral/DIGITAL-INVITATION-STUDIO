import { VenueComponent } from '../../../shared/experience/websites/cover';
import { products } from '../../../core/product-release.mjs';
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { estimate, exclusiveRange, hostedPlans, monthlyExtension } from '../../../core/package-guide';

@Component({
  selector:'app-packages',
  imports:[RouterLink,VenueComponent],
  templateUrl:'./packages.html',
  styleUrl:'./packages.css',
  changeDetection:ChangeDetectionStrategy.OnPush
})
export class PackagesComponent {
  protected readonly extra=signal(0);
  protected readonly estimate=estimate;
  protected readonly plans=hostedPlans;
  protected readonly monthly=monthlyExtension;
  protected readonly exclusive=exclusiveRange;
  protected readonly offers=[
    {tier:'Standard', intro:'A ready-made design with your details.', demo:products.find(p=>p.listed && p.tier==='Standard')?.id,
      features:['Personalised opening seal','Gallery for up to 3 photos','Venue map, schedule and RSVPs']},
    {tier:'Premium', intro:'More ways to tell your story.', demo:products.find(p=>p.listed && p.tier==='Premium')?.id,
      features:['Animated 3D opening and teaser','6 photos, two palettes and two layouts','Hindi greeting, music and custom RSVP']}
  ] as const;
  protected readonly rows=[
    ['Layout','Fixed design','Two layouts','Made to brief'],
    ['Gallery','3 photos','6 photos','By arrangement'],
    ['Guest replies','RSVP','RSVP with custom question','By arrangement'],
    ['Opening','Personal seal','Seal and 3D animation','Bespoke'],
    ['Music','Not included','Your licensed audio','By arrangement'],
    ['Design support','Self-service','Self-service','Studio-led']
  ];
}
