import { validatePrice } from './pricing.ts';

Deno.test('billing rejects inactive, free, metered or mismatched recurring prices', () => {
  const valid = { active: true, type: 'recurring', currency: 'usd', unit_amount: 1000, recurring: { interval: 'month', interval_count: 1, usage_type: 'licensed' } };
  if (validatePrice(valid, 'monthly').amount !== 1000) throw new Error('Price changed');
  for (const candidate of [{ ...valid, active: false }, { ...valid, unit_amount: 0 }, { ...valid, recurring: { ...valid.recurring, interval: 'year' } }, { ...valid, recurring: { ...valid.recurring, usage_type: 'metered' } }]) {
    let rejected = false; try { validatePrice(candidate, 'monthly'); } catch { rejected = true; }
    if (!rejected) throw new Error('Invalid price accepted');
  }
});
