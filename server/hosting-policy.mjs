// Return only known field names. Never include submitted prices, paths or versions.
export function policyIssues(policy,tiers=['Standard','Premium']) {
  const issues=[];
  const positive=n=>Number.isSafeInteger(n) && n>0;
  for (const key of ['version','termsVersion']) {
    const value=policy?.[key];
    if (typeof value!=='string' || !value.trim() || value!==value.trim() || value.length>160) issues.push(key);
  }
  if (policy?.currency!=='INR') issues.push('currency');
  if (!positive(policy?.effectiveFrom)) issues.push('effectiveFrom');
  if (!positive(policy?.validUntil) || policy.validUntil<=policy.effectiveFrom ||
    policy.validUntil>8640000000000000) issues.push('validUntil');
  for (const tier of tiers) {
    const plan=policy?.[tier];
    for (const key of ['basePaise','monthlyPaise','includedMonths','prepareDays','editDays','reminderDays']) {
      const value=plan?.[key];
      if (key==='reminderDays' && value===null) continue;
      if (key==='editDays' && plan?.editMonths!=null) {
        if (value!=null || !positive(plan.editMonths) || plan.editMonths!==plan.includedMonths)
          issues.push(tier+'.editMonths');
        continue;
      }
      if (!positive(value) || (!key.endsWith('Paise') && value>99999)) issues.push(tier+'.'+key);
    }
    if (tier==='Premium' && plan?.lifetimePaise!==null && !positive(plan?.lifetimePaise))
      issues.push('Premium.lifetimePaise');
    if (tier==='Standard' && plan?.lifetimePaise!=null) issues.push('Standard.lifetimePaise');
  }
  return issues;
}
