import assert from 'node:assert/strict';
import test from 'node:test';
import { annualSavings, formatPrice } from '../../src/features/membership/pricing';

test('membership prices show actual billing amounts including zero-decimal currencies', () => {
  assert.equal(formatPrice({ plan: 'monthly', amount: 1900, currency: 'usd', interval: 'month' }, 'en-US'), '$19.00');
  assert.equal(formatPrice({ plan: 'annual', amount: 1900, currency: 'jpy', interval: 'year' }, 'en-US'), '¥1,900');
});
test('annual savings require comparable currencies and a genuine reduction', () => {
  const month = { plan: 'monthly' as const, amount: 1000, currency: 'usd', interval: 'month' as const };
  const year = { plan: 'annual' as const, amount: 9600, currency: 'usd', interval: 'year' as const };
  // Conservative integer display avoids rounding a discount upward.
  assert.equal(annualSavings([month, year]), 20);
  assert.equal(annualSavings([month, { ...year, amount: 12000 }]), null);
  assert.equal(annualSavings([month, { ...year, currency: 'eur' }]), null);
  assert.equal(annualSavings([month]), null);
});
