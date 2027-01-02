import assert from 'node:assert/strict';
import test from 'node:test';
// @ts-expect-error Standalone Node security utility has no app dependency.
import { credentialFindings, forbiddenRepositoryPath } from '../../scripts/security-policy.mjs';

test('repository guard rejects private credentials while allowing public SDK configuration', () => {
  for (const path of ['.env', 'firebase/.env.production', 'credentials/android/upload.jks',
    'firebase/service-account.json', 'firebase/gymcoach-adminsdk-test.json', 'credentials.json',
    'firebase/ai-functions/.secret.local', 'firebase/ai-functions/.scan-usage.local.json', '.tester-accounts.local.json'])
    assert.equal(forbiddenRepositoryPath(path), true, path);
  for (const path of ['.env.example', 'firebase/.env.example', 'app.json', 'firebase/config/staging.json'])
    assert.equal(forbiddenRepositoryPath(path), false, path);
  assert.deepEqual(credentialFindings('goog_' + 'p'.repeat(32)), []);
  assert.deepEqual(credentialFindings('sb_publishable_' + 'p'.repeat(32)), []);
});

test('repository guard locates secrets without returning their values', () => {
  const fake = 'sk_' + 'a'.repeat(30);
  const findings = credentialFindings('header\n' + fake);
  assert.deepEqual(findings, [{ category: 'RevenueCat secret', line: 2 }]);
  assert.equal(JSON.stringify(findings).includes(fake), false);
  assert.equal(credentialFindings('"type": "service_' + 'account"').length, 1);
  assert.deepEqual(credentialFindings('AQ.'+'b'.repeat(40)),[{category:'Google AI secret',line:1}]);
});
