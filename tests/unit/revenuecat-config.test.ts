import assert from 'node:assert/strict';
import test from 'node:test';
import { revenueCatApiKey } from '../../src/features/membership/revenuecat-config';

const config = {
  platform: 'android',
  development: true,
  useTestStore: false,
  testApiKey: 'test_example',
  androidApiKey: 'goog_example',
  iosApiKey: 'appl_example',
};
test('RevenueCat selects a test key only in explicit debug Test Store mode', () => {
  assert.equal(revenueCatApiKey(config), 'goog_example');
  assert.equal(revenueCatApiKey({ ...config, platform: 'ios' }), 'appl_example');
  assert.equal(revenueCatApiKey({ ...config, useTestStore: true }), 'test_example');
  assert.equal(
    revenueCatApiKey({ ...config, platform: 'ios', useTestStore: true }),
    'test_example',
  );
  assert.equal(revenueCatApiKey({ ...config, platform: 'web', useTestStore: true }), null);
  assert.equal(revenueCatApiKey({ ...config, androidApiKey: undefined }), null);
});
test('RevenueCat rejects test keys in release builds and secret or incorrect platform keys', () => {
  assert.throws(
    () => revenueCatApiKey({ ...config, development: false, useTestStore: true }),
    /debug development build/,
  );
  for (const androidApiKey of ['test_example', 'sk_secret', 'appl_wrong_platform'])
    assert.throws(() => revenueCatApiKey({ ...config, androidApiKey }));
  assert.throws(() => revenueCatApiKey({ ...config, useTestStore: true, testApiKey: '' }));
  assert.equal(revenueCatApiKey({ ...config, development: false }), 'goog_example');
});
