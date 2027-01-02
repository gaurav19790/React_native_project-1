import assert from 'node:assert/strict';
import test from 'node:test';
import { authRedirect, nativeAuthRedirect, readAuthCallback } from '../../src/features/account/auth-callback';

test('OAuth callbacks require the intended app destination and a single PKCE code', () => {
  assert.deepEqual(readAuthCallback('fitform://auth/callback?code=once', nativeAuthRedirect), { code: 'once' });
  assert.deepEqual(readAuthCallback('fitform:///auth/callback?code=once', nativeAuthRedirect), { code: 'once' });
  for (const url of ['other://auth/callback?code=stolen', 'fitform://attacker/callback?code=x', 'fitform://auth/callback?code=x&code=y', 'fitform://user@auth/callback?code=x', 'not-a-url'])
    assert.equal(readAuthCallback(url, nativeAuthRedirect), null);
  const web = authRedirect('web', 'https://gymcoach.example');
  assert.deepEqual(readAuthCallback(`${web}&code=verified`, web), { code: 'verified' });
  assert.equal(readAuthCallback('https://attacker.example/?auth_callback=1&code=x', web), null);
  assert.equal(readAuthCallback('https://gymcoach.example/?code=x', web), null);
  assert.throws(() => authRedirect('web', 'http://untrusted.example'));
  assert.equal(authRedirect('android'), nativeAuthRedirect);
});

test('failed and legacy email callbacks give a bounded error instead of importing arbitrary sessions', () => {
  const error = readAuthCallback('fitform://auth/callback#error=access_denied&error_description=Login%20canceled', nativeAuthRedirect);
  assert.deepEqual(error, { error: 'Login canceled' });
  const legacy = readAuthCallback('fitform://auth/callback#access_token=someone-elses-session&refresh_token=x', nativeAuthRedirect);
  assert.ok(legacy && 'error' in legacy);
  assert.ok(!JSON.stringify(legacy).includes('someone-elses-session'));
});
