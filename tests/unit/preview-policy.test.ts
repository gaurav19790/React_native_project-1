import assert from 'node:assert/strict';
import test from 'node:test';
import { localPreviewAllowed } from '../../src/config/preview-policy';
test('customer/native builds cannot enter preview even with a stale flag', () => {
  for (const platform of ['android', 'ios'])
    assert.equal(localPreviewAllowed(platform, true, 'true'), false);
  assert.equal(localPreviewAllowed('web', false, 'true'), false);
  assert.equal(localPreviewAllowed('web', true), false);
  assert.equal(localPreviewAllowed('web', true, 'true'), true);
});
