import assert from 'node:assert/strict';
import test from 'node:test';
import { aiFeatureEnabled } from '../../supabase/functions/_shared/ai-policy';
test('AI stays off unless explicitly enabled; malformed settings cannot activate paid requests', () => {
  for (const value of [undefined, '', 'false', 'TRUE', '1']) assert.equal(aiFeatureEnabled(value), false);
  assert.equal(aiFeatureEnabled('true'), true);
});
