import assert from 'node:assert/strict';
import test from 'node:test';
import { DEFAULT_PROFILE } from '../../src/data/default-profile';
import { prefillAccountName } from '../../src/features/account/account-profile';

test('Google identity seeds only a blank name without inventing personal measurements', () => {
  const profile = { ...DEFAULT_PROFILE, dateOfBirth: '', weightKg: 82, city: 'Mumbai' };
  assert.deepEqual(prefillAccountName(profile, '  Gaurav Singh  '), { ...profile, name: 'Gaurav Singh' });
  assert.equal(prefillAccountName(profile, null), profile);
  assert.equal(prefillAccountName(profile, ' ').name, '');
});

test('saved or edited fitness name takes precedence over Google account name', () => {
  const profile = { ...DEFAULT_PROFILE, name: 'My training name' };
  assert.equal(prefillAccountName(profile, 'Google name'), profile);
  assert.equal(prefillAccountName(DEFAULT_PROFILE, 'x'.repeat(100)).name.length, 80);
});
