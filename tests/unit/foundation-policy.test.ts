import assert from 'node:assert/strict';
import test from 'node:test';
import { foundationProbeEnabled, sandboxUiEnabled, stagingAppEnabled, stagingControlsEnabled } from '../../src/config/foundation-policy';

test('database testing controls require the isolated staging app and an exact opt-in', () => {
  const staging = { stagingApp: true, environment: 'staging', projectId: 'gymcoach-19790-staging' };
  assert.equal(stagingControlsEnabled(staging, 'true'), true);
  for (const setting of [true, '1', 'false', undefined]) assert.equal(stagingControlsEnabled(staging, setting), false);
  assert.equal(stagingControlsEnabled({ ...staging, environment: 'production' }, 'true'), false);
  assert.equal(stagingControlsEnabled({ ...staging, projectId: 'gymcoach-19790-prod' }, 'true'), false);
  assert.equal(stagingControlsEnabled({ ...staging, stagingApp: false }, 'true'), false);
});

test('foundation isolation requires an explicit probe on the exact staging project', () => {
  assert.equal(foundationProbeEnabled({ probe: true, environment: 'staging', projectId: 'gymcoach-19790-staging' }), true);
  for (const value of [undefined, null, {}, { probe: 'true', environment: 'staging', projectId: 'gymcoach-19790-staging' },
    { probe: true, environment: 'production', projectId: 'gymcoach-19790-prod' },
    { probe: true, environment: 'staging', projectId: 'another-project' }])
    assert.equal(foundationProbeEnabled(value), false);
});
test('UI test mode is staging-only and cannot be enabled by a production or malformed manifest', () => {
  assert.equal(sandboxUiEnabled({ sandboxUI: true, environment: 'staging', projectId: 'gymcoach-19790-staging' }), true);
  for (const value of [null, {}, { sandboxUI: 'true', environment: 'staging', projectId: 'gymcoach-19790-staging' },
    { sandboxUI: true, environment: 'production', projectId: 'gymcoach-19790-prod' }])
    assert.equal(sandboxUiEnabled(value), false);
});
test('staging purchase isolation cannot activate for a production project', () => {
  assert.equal(stagingAppEnabled({ stagingApp: true, environment: 'staging', projectId: 'gymcoach-19790-staging' }), true);
  for (const value of [undefined, { stagingApp: true, environment: 'production', projectId: 'gymcoach-19790-prod' },
    { stagingApp: 'true', environment: 'staging', projectId: 'gymcoach-19790-staging' }])
    assert.equal(stagingAppEnabled(value), false);
});
