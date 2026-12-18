export const checkoutTerms = {
  version:'review-1',
  scope:'I understand this simulation covers one celebration. No payment is collected and no hosting is activated.',
  hosting:'Hosting would begin at first full publication. Extra hosting would not extend editing. Durations and prices are pending.',
  refund:'I have reviewed the proposed refund policy. Standard and Premium would exclude change-of-mind refunds after full payment, subject to applicable rights and final review.'
} as const;

export const packages = {
  Standard:'Personalized seal, fixed garden design, three photos, directions and RSVP.',
  Premium:'Personalized seal, animated boat, layout and color choices, six photos, directions, custom RSVP, Hindi message, music upload and teaser.'
};

// Keep the original v1 package descriptions stable for replayed checkout attempts.
export function includedFor(id:string,tier:keyof typeof packages) {
  if (id==='marigold-veranda' || id==='moonlit-regatta') return packages[tier];
  return tier==='Premium'
    ? 'Personalized seal, turning 3D ornament, layout and color choices, six photos, directions, custom RSVP, Hindi message, music upload and teaser.'
    : 'Personalized seal, fixed illustration and layout, three photos, directions and RSVP.';
}

export type Outcome = 'success'|'declined'|'cancelled';
export interface Receipt {
  outcome: Outcome;
  orderId: string|null;
  eventId: string|null;
}

export const orderActions = {
  extend:'Extra hosting months',
  lifetime:'Lifetime hosting',
  premium:'Premium upgrade review',
  exclusive:'Exclusive quote',
  support:'Order support'
} as const;

export type OrderAction = keyof typeof orderActions;
export interface OrderUpdate {
  revision:number;
  kind:OrderAction;
  months:number;
  created:number;
  ticket:string|null;
  status:string|null;
}

export interface Order {
  activity:OrderUpdate[];
  hosting:{months:number;lifetime:boolean};
  orderId:string;
  eventId:string;
  created:number;
  selection:{
    template:string;
    version:number;
    tier:keyof typeof packages;
    months:number;
    lifetime:boolean;
    included:string;
  };
}
