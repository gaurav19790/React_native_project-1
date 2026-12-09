import assert from 'node:assert/strict';
import test from 'node:test';
import { foundationProbeEnabled } from '../src/lib/foundation-policy';

test('foundation isolation requires an explicit probe on the exact staging project', () => {
  assert.equal(foundationProbeEnabled({ probe: true, environment: 'staging', projectId: 'gymcoach-19790-staging' }), true);
  for (const value of [undefined, null, {}, { probe: 'true', environment: 'staging', projectId: 'gymcoach-19790-staging' },
    { probe: true, environment: 'production', projectId: 'gymcoach-19790-prod' },
    { probe: true, environment: 'staging', projectId: 'another-project' }])
    assert.equal(foundationProbeEnabled(value), false);
});
