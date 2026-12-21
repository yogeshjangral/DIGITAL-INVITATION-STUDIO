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

// Local simulation only. All monetary values are integer paise.
export interface TestRates {
  Standard:number;
  Premium:number;
  monthly:number;
  lifetime:number;
}

export function testQuote(rates:TestRates, tier:keyof typeof packages, months:number, lifetime:boolean) {
  const base=rates[tier];
  const hosting=lifetime ? rates.lifetime : months*rates.monthly;
  if (!Number.isSafeInteger(base+hosting)) return null;
  return {currency:'INR' as const,base,hosting,total:base+hosting};
}

export function testAmount(paise:number) {
  return '₹'+Math.floor(paise/100)+'.'+String(paise%100).padStart(2,'0');
}

// Use the original breakdown, even after later hosting or rate changes.
export function checkoutAmount(selection:Order['selection']):number|null|'review' {
  const {quote,total,tier,months,lifetime}=selection;
  if (!['Standard','Premium'].includes(tier) || !Number.isSafeInteger(months) || months<0 ||
      typeof lifetime!=='boolean' || (lifetime && (months!==0 || tier!=='Premium'))) return 'review';
  if (quote===undefined && total==null) return null;
  if (!quote || quote.currency!=='INR' || !Number.isSafeInteger(quote.base) || quote.base<=0 ||
      !Number.isSafeInteger(quote.hosting) || quote.hosting<0 ||
      (quote.hosting>0)!==(lifetime || months>0) || (months>0 && quote.hosting%months!==0) ||
      !Number.isSafeInteger(quote.total) || quote.base+quote.hosting!==quote.total || total!==quote.total) return 'review';
  return quote.total;
}

export function simulationReceipt(order:Order) {
  const s=order.selection;
  const amount=checkoutAmount(s);
  if (amount==='review') throw Error('Check this order with the studio before downloading a receipt.');
  return [
    'Digital Invitation Studio · Simulated checkout receipt',
    'No payment collected. For local testing only.',
    'Order '+order.orderId,
    'Created '+new Date(order.created).toISOString(),
    s.tier+' website · '+s.template+' · version '+s.version,
    s.lifetime?'Lifetime hosting':s.months?s.months+' extra hosting months':'Base hosting',
    ...(s.quote?['Website '+testAmount(s.quote.base),'Hosting upgrade '+testAmount(s.quote.hosting)]:[]),
    amount===null?'Test price pending':'Simulated total '+testAmount(amount),
    'Reflects the original checkout. Later changes are excluded.'
  ].join('\r\n');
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
  integrated?:boolean;
  refund?:{action:'request'|'endorse'|'reject'|'refund';revision:number};
  activity:OrderUpdate[];
  hosting:{months:number;lifetime:boolean;state?:'waiting'|'active'|'lifetime'|'expired'|'revoked'|'preparationExpired';prepareUntil?:number;
    expiresAt?:number|null;expiring?:boolean;editUntil?:number;editingClosed?:boolean};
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
    total?:number|null;
    quote?:NonNullable<ReturnType<typeof testQuote>>;
  };
}
