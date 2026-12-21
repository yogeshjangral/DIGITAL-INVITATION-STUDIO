import {pricePurchase} from '../server/fulfillment.mjs';
import {policyIssues} from '../server/hosting-policy.mjs';

// Hypothetical inputs only. Never reserve a purchase or persist an acceptance.
export function previewPrices(policy) {
  if (policyIssues(policy).length) throw Error('Incomplete policy');
  const created=policy.effectiveFrom;
  return ['Standard','Premium'].map(tier=>{
    const plan=policy[tier];
    const quote={tier,created,acceptedAt:created,acceptedTerms:policy.termsVersion,
      expires:policy.validUntil,kind:'purchase',months:plan.includedMonths,lifetime:false,
      prepareUntil:created+plan.prepareDays*86400000,editDays:plan.editDays,editMonths:plan.editMonths,reminderDays:plan.reminderDays};
    const price=change=>pricePurchase(policy,{...quote,...change});
    const lifetime=tier==='Premium' && plan.lifetimePaise!==null;
    return {
      tier, includedMonths:plan.includedMonths,
      basePaise:price({}),
      withOneExtraMonthPaise:plan.includedMonths<99999?price({months:plan.includedMonths+1}):null,
      extendOneMonthPaise:price({kind:'extend',months:1}),
      withLifetimePaise:lifetime?price({lifetime:true}):null,
      lifetimeUpgradePaise:lifetime?price({kind:'lifetime',months:0}):null
    };
  });
}
