import { expect, test } from '@playwright/test';
import { INITIAL_STATE } from '../../src/data/default-profile';
test.skip(process.env.EXPO_PUBLIC_ACCOUNT_BACKEND !== 'firebase', 'Firebase account export required.');
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('gymcoach:welcome:v1', 'seen'));
});
test('signup validation and wrong-password errors remain actionable without sending real mail', async ({ page }) => {
  const requests: string[] = [];
  await page.route('**/identitytoolkit.googleapis.com/**', async (route) => {
    requests.push(route.request().url());
    const signup = route.request().url().includes('accounts:signUp');
    await route.fulfill({ status: 400, contentType: 'application/json',
      body: JSON.stringify({ error: { code: 400, message: signup ? 'EMAIL_EXISTS' : 'INVALID_LOGIN_CREDENTIALS' } }) });
  });
  await page.goto('/');
  await page.getByRole('textbox', { name: 'Email address' }).fill('owner@example.invalid');
  await page.getByLabel('Password', { exact: true }).fill('short');
  await page.getByRole('button', { name: 'Create account →' }).click();
  await expect(page.getByRole('alert')).toContainText('at least 8');
  expect(requests).toHaveLength(0);
  await page.getByLabel('Password', { exact: true }).fill('A-long-test-password1');
  await page.getByRole('button', { name: 'Create account →' }).click();
  await expect(page.getByRole('alert')).toContainText('Try signing in or resetting');
  await page.getByRole('button', { name: 'Already a member? Sign in' }).click();
  await page.getByRole('button', { name: 'Sign in →', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Email or password is incorrect');
});
test('unverified Firebase sign-in cannot open fitness data or trigger Firestore requests', async ({ page }) => {
  const email = 'owner@example.invalid';
  const uid = 'test-unverified-owner';
  const now = Math.floor(Date.now() / 1000);
  const jwt = [Buffer.from(JSON.stringify({ alg: 'RS256', kid: 'test' })).toString('base64url'),
    Buffer.from(JSON.stringify({ sub: uid, user_id: uid, email, email_verified: false, iat: now, exp: now + 3600,
      aud: 'gymcoach-19790-staging', iss: 'https://securetoken.google.com/gymcoach-19790-staging',
      firebase: { sign_in_provider: 'password', identities: { email: [email] } } })).toString('base64url'), 'test-signature'].join('.');
  const cloud: string[] = [];
  page.on('request', (request) => { if (request.url().includes('firestore.googleapis.com')) cloud.push(request.url()); });
  await page.route('**/identitytoolkit.googleapis.com/**', async (route) => {
    const lookup = route.request().url().includes('accounts:lookup');
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(lookup
      ? { users: [{ localId: uid, email, emailVerified: false, providerUserInfo: [{ providerId: 'password', email, rawId: email }], createdAt: String(Date.now()) }] }
      : { localId: uid, email, idToken: jwt, refreshToken: 'test-only-refresh-token', expiresIn: '3600', registered: true }) });
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Already a member? Sign in' }).click();
  await page.getByRole('textbox', { name: 'Email address' }).fill(email);
  await page.getByLabel('Password', { exact: true }).fill('A-long-test-password1');
  await page.getByRole('button', { name: 'Sign in →', exact: true }).click();
  await expect(page.getByText('Confirm your email.', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'I confirmed my email' })).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Food' })).toHaveCount(0);
  expect(cloud).toEqual([]);
});

test('verified Google identity prefills a blank onboarding name and displays the signed-in email', async ({ page }) => {
  const email = 'google-owner@example.invalid';
  const uid = 'test-google-owner';
  const displayName = 'Google Training User';
  const now = Math.floor(Date.now() / 1000);
  const jwt = [Buffer.from(JSON.stringify({ alg: 'RS256', kid: 'test' })).toString('base64url'),
    Buffer.from(JSON.stringify({ sub: uid, user_id: uid, email, email_verified: true, iat: now, exp: now + 3600,
      aud: 'gymcoach-19790-staging', iss: 'https://securetoken.google.com/gymcoach-19790-staging',
      firebase: { sign_in_provider: 'google.com', identities: { email: [email] } } })).toString('base64url'), 'test-signature'].join('.');
  await page.addInitScript(({ key, state }) => localStorage.setItem(key, JSON.stringify({ state, revision: 0, dirty: false })),
    { key: `gymcoach:user:${uid}:v2`, state: INITIAL_STATE });
  await page.route('**/firestore.googleapis.com/**', route => route.abort('internetdisconnected'));
  await page.route('**/identitytoolkit.googleapis.com/**', async route => {
    const lookup = route.request().url().includes('accounts:lookup');
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(lookup
      ? { users: [{ localId: uid, email, displayName, emailVerified: true,
        providerUserInfo: [{ providerId: 'google.com', email, displayName, rawId: 'test-google-id' }], createdAt: String(Date.now()) }] }
      : { localId: uid, email, displayName, idToken: jwt, refreshToken: 'test-only-refresh-token', expiresIn: '3600', registered: true }) });
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Already a member? Sign in' }).click();
  await page.getByRole('textbox', { name: 'Email address' }).fill(email);
  await page.getByLabel('Password', { exact: true }).fill('A-long-test-password1');
  await page.getByRole('button', { name: 'Sign in →', exact: true }).click();
  await expect(page.getByLabel('What should we call you?', { exact: true })).toHaveValue(displayName);
  await expect(page.getByText(`Signed in as ${email}`, { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Date of birth', exact: true })).toContainText('Select date of birth');
});


test('credential labels stay visible and password visibility is controlled', async ({ page }, testInfo) => {
  await page.goto('/');
  await expect(page.getByText('Email address', { exact: true })).toBeVisible();
  await expect(page.getByText('GymCoach password', { exact: true })).toBeVisible();
  await expect(page.getByText('Use your full email address. No username required.')).toBeVisible();
  await expect(page.getByPlaceholder('you@example.com')).toBeVisible();
  await page.getByRole('textbox', { name: 'Email address', exact: true }).fill('member@example.invalid');
  await expect(page.getByText('Email address', { exact: true })).toBeVisible();
  const password = page.getByLabel('Password', { exact: true });
  await password.fill('Example-test-password1');
  await expect(password).toHaveAttribute('type', 'password');
  await page.getByRole('button', { name: 'Show password', exact: true }).click();
  await expect(password).toHaveJSProperty('type', 'text');
  await page.getByRole('button', { name: 'Hide password', exact: true }).click();
  await expect(password).toHaveAttribute('type', 'password');
  await page.getByRole('button', { name: 'Already a member? Sign in' }).click();
  await expect(page.getByText('Use the email and password you registered with GymCoach.')).toBeVisible();
  await expect(password).toHaveAttribute('type', 'password');
  await page.screenshot({ path: `artifacts/qa/screenshots/login-redesign-${testInfo.project.name}.png`, fullPage: true, animations: 'disabled' });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test('password reset keeps the email label and removes password and Google controls', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Already a member? Sign in' }).click();
  await page.getByRole('button', { name: 'Forgot password?', exact: true }).click();
  await expect(page.getByText('Email address', { exact: true })).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Email address', exact: true })).toBeVisible();
  await expect(page.getByLabel('Password', { exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Continue with Google', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Back to sign in' }).click();
  await expect(page.getByText('Welcome back.', { exact: true })).toBeVisible();
});
