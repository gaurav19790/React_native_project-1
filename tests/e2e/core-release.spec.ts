import { expect, test } from '@playwright/test';
import { DEFAULT_PROFILE, INITIAL_STATE } from '../../src/data/default-profile';

test.skip(process.env.EXPO_PUBLIC_RELEASE_MODE !== 'core', 'Requires a web export built in core mode.');
test.beforeEach(async ({ page }) => {
  await page.addInitScript(state => {
    localStorage.setItem('gymcoach:welcome:v1', 'seen');
    localStorage.setItem('fitform:mvp-state:v1', JSON.stringify(state));
  }, { ...INITIAL_STATE, onboardingComplete: true,
    profile: { ...DEFAULT_PROFILE, name: 'Core test', city: 'Pune', dateOfBirth: '1996-06-15' } });
});
test('core release keeps tracking usable and hides camera and new purchase entry points', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Explore local demo' }).click();
  await page.getByRole('tab', { name: 'Workout' }).click();
  await expect(page.getByRole('button', { name: 'Exercise library & workout builder' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Check my form' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Push-up counter', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Exercise rep counter', exact: true })).toHaveCount(0);
  await page.getByRole('tab', { name: 'Profile' }).click();
  await page.getByRole('button', { name: 'Account & privacy', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Explore Coach Plus options' })).toHaveCount(0);
  await page.getByRole('tab', { name: 'Food' }).click();
  await page.getByRole('button', { name: 'Quick log', exact: true }).click();
  await expect(page.getByRole('textbox', { name: 'Meal calories', exact: true })).toBeVisible();
});
test('a direct disabled form route redirects without requesting camera access', async ({ page }) => {
  const cameraRequests: string[] = [];
  await page.addInitScript(() => {
    const media = navigator.mediaDevices;
    if (media) media.getUserMedia = async () => { throw new Error('Camera must not be requested'); };
  });
  page.on('pageerror', error => cameraRequests.push(error.message));
  await page.goto('/form-checker');
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('button', { name: 'Continue with Google' })).toBeVisible();
  expect(cameraRequests).toEqual([]);
});
