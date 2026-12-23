// Storefront estimates only. Checkout records only the server's reviewed simulation quote.
export const hostedPlans = {
  Standard: {base:999, months:2},
  Premium: {base:1999, months:4},
} as const;
export type HostedPlan = keyof typeof hostedPlans;
export const monthlyExtension = 99;
export const exclusiveRange = '₹5,999–₹11,999';
const rupees = new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0});
export function estimate(tier:HostedPlan, extra=0) {
  const total=hostedPlans[tier].base + extra*monthlyExtension;
  return Number.isSafeInteger(extra) && extra>=0 && Number.isSafeInteger(total) ? rupees.format(total) : 'Unavailable';
}

export function extraMonths(raw:unknown) {
  const n=Number(raw);
  return Number.isSafeInteger(n) && n>0 && n<=99999 ? n : 0;
}
