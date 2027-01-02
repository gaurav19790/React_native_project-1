import { expect, test } from '@playwright/test';
import { INITIAL_STATE } from '../../src/data/default-profile';
test.skip(process.env.EXPO_PUBLIC_LOCAL_PREVIEW === 'true', 'Customer export required.');
test('welcome signup and login require an account and expose no guest option', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Explore local demo' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Continue tour →', exact: true }).click();
  await page.getByRole('button', { name: 'Create account →', exact: true }).click();
  await expect(page.getByRole('textbox', { name: 'Email address', exact: true })).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Workout' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Explore local demo' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Explore local demo' })).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('tab', { name: 'Workout' })).toHaveCount(0);
});

test('a new account cannot see or import an old shared demo on a customer build', async ({ page }) => {
  test.skip(process.env.EXPO_PUBLIC_ACCOUNT_BACKEND !== 'firebase', 'Firebase account export required.');
  const uid = 'test-customer';
  const email = 'customer@example.invalid';
  const displayName = 'New Customer';
  const demo = JSON.stringify({
    onboardingComplete: true,
    profile: { name: 'Prior Owner', city: 'Pune', dateOfBirth: '1995-05-15' },
  });
  await page.addInitScript(({ demo, uid, state }) => {
    localStorage.setItem('gymcoach:welcome:v1', 'seen');
    localStorage.setItem('fitform:mvp-state:v1', demo);
    localStorage.setItem(`gymcoach:user:${uid}:v2`, JSON.stringify({ state, revision: 0, dirty: false }));
  }, { demo, uid, state: INITIAL_STATE });

  // Use a local Firebase response fixture. No sign-in or data leaves this test.
  const now = Math.floor(Date.now() / 1000);
  const idToken = [
    Buffer.from(JSON.stringify({ alg: 'RS256', kid: 'test' })).toString('base64url'),
    Buffer.from(JSON.stringify({
      sub: uid, user_id: uid, email, email_verified: true, iat: now, exp: now + 3600,
      firebase: { sign_in_provider: 'password', identities: { email: [email] } },
    })).toString('base64url'),
    'test-signature',
  ].join('.');
  await page.route('**/firestore.googleapis.com/**', route => route.abort('internetdisconnected'));
  await page.route('**/identitytoolkit.googleapis.com/**', async route => {
    const lookup = route.request().url().includes('accounts:lookup');
    await route.fulfill({ json: lookup
      ? { users: [{ localId: uid, email, displayName, emailVerified: true,
        providerUserInfo: [{ providerId: 'password', email, displayName, rawId: email }] }] }
      : { localId: uid, email, displayName, idToken, refreshToken: 'test-only-refresh-token', expiresIn: '3600', registered: true } });
  });

  await page.goto('/');
  await page.getByRole('button', { name: 'Already a member? Sign in' }).click();
  await page.getByRole('textbox', { name: 'Email address' }).fill(email);
  await page.getByLabel('Password', { exact: true }).fill('A-long-test-password1');
  await page.getByRole('button', { name: 'Sign in →', exact: true }).click();
  await expect(page.getByLabel('What should we call you?', { exact: true })).toHaveValue(displayName);
  await expect(page.getByText(/Prior Owner|Bring my plan into this account/)).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem('fitform:mvp-state:v1'))).toBe(demo);
});

test('the optional tour plays offline and returns to the same welcome screen', async ({ page }) => {
  await page.goto('/');
  const tour = page.getByRole('button', { name: 'Watch GymCoach tour' });
  await expect(tour).toBeVisible();
  await expect(page.locator('video')).toHaveCount(0);
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url());
    return url.origin === new URL(page.url()).origin ? route.continue() : route.abort();
  });
  await tour.click();
  const video = page.locator('video');
  await expect(video).toBeVisible();
  await expect.poll(() => video.evaluate((el: HTMLVideoElement) => el.currentTime), { timeout: 12000 }).toBeGreaterThan(0);
  expect(await video.evaluate((el: HTMLVideoElement) => el.duration)).toBeCloseTo(18, 0);
  await video.evaluate((el: HTMLVideoElement) => { el.currentTime = el.duration - 0.4; });
  await page.getByRole('button', { name: 'Replay tour' }).click();
  await expect.poll(() => video.evaluate((el: HTMLVideoElement) => !el.paused && el.currentTime < 5)).toBe(true);
  await page.getByRole('button', { name: 'Close video' }).click();
  await expect(video).toHaveCount(0);
  await expect(tour).toBeVisible();
  await expect(page.getByRole('button', { name: 'Continue tour →' })).toBeVisible();
});
